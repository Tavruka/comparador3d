import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { runCrossCheck } from "./crossCheckAstra.ts";
import type { AstraEdRecord, AstraTasRecord, CrossCheckManualMatch, CrossCheckRow, RdwConfirmedMatch, RdwRecord } from "./crossCheckAstra.ts";
import { buildBaseEntries, buildManualMatches, computeDataConfidence } from "./publishCatalog.ts";

type Any = any;
function readJson<T>(p:string):T { return JSON.parse(fs.readFileSync(p,"utf8")); }

function loadRdwConfirmed(pathFile:string): Record<string, RdwConfirmedMatch> | undefined {
  if (!fs.existsSync(pathFile)) return undefined;
  const raw = readJson<any>(pathFile);
  const out: Record<string, RdwConfirmedMatch> = {};
  for (const car of raw.cars ?? []) {
    const rep = car.compatibleCandidates?.[0];
    out[car.id] = { state: car.state, typeApprovalBase: rep?.typeApproval ? rep.typeApproval.replace(/\*\d+$/, "").toLowerCase() : null, variant: rep?.variant ?? null, confirmedFields: car.confirmedFields ?? {} };
  }
  return out;
}

function summarizeRow(row: CrossCheckRow | undefined) {
  if (!row) return { method: "unmatched", ta: null, variant: null, name: null, conflicts: 0, confidence: computeDataConfidence(null) };
  const m = { method: row.matchMethod, typeApprovalBase: row.typeApprovalBase, matchedVariant: row.matchedVariant, strictVariant: !!row.tasStrictVariantMatched, conflicts: row.conflicts?.length ?? 0 };
  return { method: row.matchMethod, ta: row.typeApprovalBase ?? null, variant: row.matchedVariant ?? null, name: row.matchedName ?? null, conflicts: row.conflicts?.length ?? 0, confidence: computeDataConfidence(m) };
}

function main() {
  const root = process.cwd();
  const official = readJson<Any[]>(path.join(root, "data/sources/official.json"));
  const raw = readJson<Any[]>(path.join(root, "data/sources/veiculos.json"));
  const rdw = readJson<RdwRecord[]>(path.join(root, "data/sources/rdw.json"));
  const curation = readJson<Any>(path.join(root, "data/curation/catalog-overrides.json"));
  const edList = readJson<AstraEdRecord[]>(path.join(root, ".cache/astra/prepared/edatenblatt-m1.json"));
  const tasList = readJson<AstraTasRecord[]>(path.join(root, ".cache/astra/prepared/tas-m1-active.json"));
  const rdwConfirmed = loadRdwConfirmed(path.join(root, "data/sources/rdw-variant-diagnosis-v2-summary.json"));
  const base = buildBaseEntries({ officialList: official, rawList: raw, rdwList: rdw, curation });
  const entries = base.entries;
  const manualMatches = buildManualMatches(curation);

  const before = runCrossCheck({ edList, tasList, rdwList: rdw, catalogList: entries as any, manualMatches });
  const after = runCrossCheck({ edList, tasList, rdwList: rdw, catalogList: entries as any, manualMatches, rdwConfirmed });
  const bMap = new Map(before.rows.map(r => [r.id, r]));
  const aMap = new Map(after.rows.map(r => [r.id, r]));

  const changes: Any[] = [];
  for (const e of entries) {
    const id = e.id;
    const b = summarizeRow(bMap.get(id));
    const a = summarizeRow(aMap.get(id));
    const same = b.method===a.method && b.ta===a.ta && b.variant===a.variant && b.conflicts===a.conflicts && b.confidence===a.confidence;
    if (same) continue;
    changes.push({ id, brand: e.brand, model: e.model, before: b, after: a,
      impact: {
        methodChanged: b.method !== a.method,
        variantChanged: b.variant !== a.variant || b.ta !== a.ta,
        confidenceChanged: b.confidence !== a.confidence,
        conflictsChanged: b.conflicts !== a.conflicts,
      }
    });
  }

  const summary = {
    generatedAt: new Date().toISOString(),
    total: entries.length,
    changed: changes.length,
    unchanged: entries.length - changes.length,
    byBeforeMethod: Object.fromEntries(Object.entries(changes.reduce((acc:any,c:any)=>{acc[c.before.method]=(acc[c.before.method]||0)+1;return acc;},{}))),
    byAfterMethod: Object.fromEntries(Object.entries(changes.reduce((acc:any,c:any)=>{acc[c.after.method]=(acc[c.after.method]||0)+1;return acc;},{}))),
    confidenceChanges: changes.filter(c=>c.impact.confidenceChanged).length,
    variantChanges: changes.filter(c=>c.impact.variantChanged).length,
    note: "Comparação antes/depois da Fase 2. 'Antes' = crossCheckAstra sem gate RDW confirmado. 'Depois' = só TA/variante RDW de ids confirmados no diagnóstico v2; fallback nome sempre low; híbrido confirmado não propaga potência/consumos."
  };

  const report = { summary, changes };
  fs.mkdirSync(path.join(root, "data/sources"), { recursive: true });
  fs.writeFileSync(path.join(root, "data/sources/astra-rdw-impact.json"), JSON.stringify(report, null, 2) + "\n", "utf8");

  const lines: string[] = [];
  lines.push("# Impacto Fase 2 (ASTRA × diagnóstico RDW v2)");
  lines.push("");
  lines.push(`Gerado: ${summary.generatedAt}`);
  lines.push("");
  lines.push(`- Total: ${summary.total}`);
  lines.push(`- Alterados: ${summary.changed}`);
  lines.push(`- Sem mudança: ${summary.unchanged}`);
  lines.push(`- Mudanças de confiança: ${summary.confidenceChanges}`);
  lines.push(`- Mudanças de variante/TA: ${summary.variantChanges}`);
  lines.push("");
  lines.push("## Alterados");
  lines.push("");
  lines.push("| id | marca/modelo | antes (método/TA/var/conf) | depois (método/TA/var/conf) |");
  lines.push("|---|---|---|---|");
  for (const c of changes) {
    const b = `${c.before.method} / ${c.before.ta ?? "-"} / ${c.before.variant ?? "-"} / conf=${c.before.confidence} / conflitos=${c.before.conflicts}`;
    const a = `${c.after.method} / ${c.after.ta ?? "-"} / ${c.after.variant ?? "-"} / conf=${c.after.confidence} / conflitos=${c.after.conflicts}`;
    lines.push(`| ${c.id} | ${c.brand} ${c.model} | ${b} | ${a} |`);
  }
  lines.push("");
  fs.writeFileSync(path.join(root, "docs/astra-rdw-impact.md"), lines.join("\n"), "utf8");
  console.log(JSON.stringify(summary));
}

main();
