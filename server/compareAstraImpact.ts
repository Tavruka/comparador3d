import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { confirmedRdwIdentity } from "./crossCheckAstra.ts";
import type { CrossCheckRow, RdwRecord } from "./crossCheckAstra.ts";
import { buildCatalogData, buildPublicCatalogEntries, loadRdwConfirmed, resolvePaths } from "./publishCatalog.ts";
import type { CatalogEntryJson } from "./publishCatalog.ts";

type Any = Record<string, any>;

type Direction = "gain" | "loss" | "change";

interface FieldDiff {
  field: string;
  label: string;
  before: unknown;
  after: unknown;
  direction: Direction;
}

interface Snapshot {
  method: string;
  typeApprovalBase: string | null;
  matchedVariant: string | null;
  matchedName: string | null;
  strictVariant: boolean;
  conflicts: number;
  confidence: string | null;
  dimensions: Record<string, number | null>;
  verification: Record<string, string> | null;
  estimated: string[];
  manualReference: boolean;
}

interface EntryChange {
  id: string;
  brand: string;
  model: string;
  diagnosisState: string | null;
  manualReference: boolean;
  isConfirmed: boolean;
  before: Snapshot;
  after: Snapshot;
  diffs: FieldDiff[];
  gains: string[];
  losses: string[];
  changedFields: string[];
}

interface ConfirmedImpact extends EntryChange {
  diagnosis: { typeApprovalBase: string | null; variant: string | null };
  outcome: "gain" | "loss" | "mixed" | "change" | "unchanged";
  note: string;
}

const METHOD_RANK: Record<string, number> = { unmatched: 0, name_fallback: 1, ta_only: 2, ta_and_variant: 3 };
const CONFIDENCE_RANK: Record<string, number> = { unverified: 0, needs_review: 0, low: 1, medium: 2, high: 3 };
const DIM_LABELS: Record<string, string> = {
  lengthMm: "comprimento",
  widthMm: "largura",
  heightMm: "altura",
  wheelbaseMm: "entre-eixos",
};

function readJson<T>(p: string): T {
  return JSON.parse(fs.readFileSync(p, "utf8")) as T;
}

function upper(v: unknown): string {
  return v == null || v === "" ? "—" : String(v);
}

function snapshot(entry: CatalogEntryJson | undefined, row: CrossCheckRow | undefined): Snapshot {
  const m = entry?.astraMatch ?? {};
  const d = entry?.dimensions ?? {};
  const verification =
    entry?.verification && typeof entry.verification === "object" && !Array.isArray(entry.verification)
      ? (entry.verification as Record<string, string>)
      : null;
  return {
    method: typeof m.method === "string" ? m.method : "unmatched",
    typeApprovalBase: m.typeApprovalBase ?? null,
    matchedVariant: m.matchedVariant ?? null,
    matchedName: m.matchedName ?? null,
    strictVariant: !!m.strictVariant,
    conflicts: typeof m.conflicts === "number" ? m.conflicts : 0,
    confidence: typeof entry?.dataConfidence === "string" ? entry.dataConfidence : null,
    dimensions: {
      lengthMm: d.lengthMm ?? null,
      widthMm: d.widthMm ?? null,
      heightMm: d.heightMm ?? null,
      wheelbaseMm: d.wheelbaseMm ?? null,
    },
    verification,
    estimated: Array.isArray(entry?.estimated) ? [...entry.estimated] : [],
    manualReference: !!row?.manualReference,
  };
}

function rankDirection(before: number, after: number): Direction {
  return after > before ? "gain" : after < before ? "loss" : "change";
}

function diffSnapshots(before: Snapshot, after: Snapshot): FieldDiff[] {
  const diffs: FieldDiff[] = [];
  const push = (field: string, label: string, b: unknown, a: unknown, direction: Direction) => {
    diffs.push({ field, label, before: b, after: a, direction });
  };

  if (before.method !== after.method) {
    push(
      "astraMatch.method",
      `método ASTRA: ${before.method} → ${after.method}`,
      before.method,
      after.method,
      rankDirection(METHOD_RANK[before.method] ?? 0, METHOD_RANK[after.method] ?? 0),
    );
  }
  if (before.typeApprovalBase !== after.typeApprovalBase) {
    const direction: Direction = !before.typeApprovalBase && after.typeApprovalBase
      ? "gain"
      : before.typeApprovalBase && !after.typeApprovalBase
        ? "loss"
        : "change";
    push(
      "astraMatch.typeApprovalBase",
      `TA: ${upper(before.typeApprovalBase)} → ${upper(after.typeApprovalBase)}`,
      before.typeApprovalBase,
      after.typeApprovalBase,
      direction,
    );
  }
  if (before.matchedVariant !== after.matchedVariant) {
    const direction: Direction = !before.matchedVariant && after.matchedVariant
      ? "gain"
      : before.matchedVariant && !after.matchedVariant
        ? "loss"
        : "change";
    push(
      "astraMatch.matchedVariant",
      `variante: ${upper(before.matchedVariant)} → ${upper(after.matchedVariant)}`,
      before.matchedVariant,
      after.matchedVariant,
      direction,
    );
  }
  if (before.matchedName !== after.matchedName) {
    const direction: Direction = !before.matchedName && after.matchedName
      ? "gain"
      : before.matchedName && !after.matchedName
        ? "loss"
        : "change";
    push(
      "astraMatch.matchedName",
      `nome ASTRA: ${upper(before.matchedName)} → ${upper(after.matchedName)}`,
      before.matchedName,
      after.matchedName,
      direction,
    );
  }
  if (before.strictVariant !== after.strictVariant) {
    push(
      "astraMatch.strictVariant",
      `TAS estrito: ${before.strictVariant ? "sim" : "não"} → ${after.strictVariant ? "sim" : "não"}`,
      before.strictVariant,
      after.strictVariant,
      after.strictVariant ? "gain" : "loss",
    );
  }
  if (before.conflicts !== after.conflicts) {
    push(
      "astraMatch.conflicts",
      `conflitos ASTRA: ${before.conflicts} → ${after.conflicts}`,
      before.conflicts,
      after.conflicts,
      after.conflicts < before.conflicts ? "gain" : "loss",
    );
  }
  if (before.confidence !== after.confidence) {
    push(
      "dataConfidence",
      `confiança: ${upper(before.confidence)} → ${upper(after.confidence)}`,
      before.confidence,
      after.confidence,
      rankDirection(CONFIDENCE_RANK[before.confidence ?? ""] ?? 0, CONFIDENCE_RANK[after.confidence ?? ""] ?? 0),
    );
  }
  for (const key of Object.keys(DIM_LABELS)) {
    if (before.dimensions[key] !== after.dimensions[key]) {
      push(
        `dimensions.${key}`,
        `dimensão ${DIM_LABELS[key]}: ${upper(before.dimensions[key])} → ${upper(after.dimensions[key])} mm`,
        before.dimensions[key],
        after.dimensions[key],
        "change",
      );
    }
  }
  const verKeys = new Set([
    ...Object.keys(before.verification ?? {}),
    ...Object.keys(after.verification ?? {}),
  ]);
  for (const key of verKeys) {
    const b = before.verification?.[key] ?? null;
    const a = after.verification?.[key] ?? null;
    if (b === a) continue;
    const direction: Direction = b !== "verified" && a === "verified"
      ? "gain"
      : b === "verified" && a !== "verified"
        ? "loss"
        : "change";
    push(`verification.${key}`, `verificação ${key}: ${upper(b)} → ${upper(a)}`, b, a, direction);
  }
  const beforeEst = before.estimated.join(",");
  const afterEst = after.estimated.join(",");
  if (beforeEst !== afterEst) {
    const direction: Direction = after.estimated.length < before.estimated.length
      ? "gain"
      : after.estimated.length > before.estimated.length
        ? "loss"
        : "change";
    push(
      "estimated",
      `estimados: ${beforeEst || "—"} → ${afterEst || "—"}`,
      before.estimated,
      after.estimated,
      direction,
    );
  }
  return diffs;
}

function buildChange(input: {
  id: string;
  brand: string;
  model: string;
  diagnosisState: string | null;
  isConfirmed: boolean;
  before: Snapshot;
  after: Snapshot;
}): EntryChange {
  const diffs = diffSnapshots(input.before, input.after);
  return {
    ...input,
    manualReference: input.after.manualReference || input.before.manualReference,
    diffs,
    gains: diffs.filter((d) => d.direction === "gain").map((d) => d.label),
    losses: diffs.filter((d) => d.direction === "loss").map((d) => d.label),
    changedFields: diffs.map((d) => d.label),
  };
}

function outcomeOf(c: EntryChange): ConfirmedImpact["outcome"] {
  if (c.losses.length > 0 && c.gains.length > 0) return "mixed";
  if (c.losses.length > 0) return "loss";
  if (c.gains.length > 0) return "gain";
  if (c.diffs.length > 0) return "change";
  return "unchanged";
}

function main() {
  const root = process.cwd();
  const generatedAt = new Date().toISOString();
  const p = resolvePaths({ root });
  const rdwConfirmed = loadRdwConfirmed(p.rdwDiagnosis) ?? {};

  // Próxima publicação calculada em memória (não escreve o catálogo público nem fontes).
  // A verificação das dimensões só existe no catálogo público (buildPublicCatalogEntries),
  // por isso o "depois" usa também essa projeção em memória.
  const next = buildCatalogData({ root, now: generatedAt });
  const rdwList = readJson<RdwRecord[]>(p.rdw);
  const nextPublic = buildPublicCatalogEntries(next.entries, rdwList, next.report.rows, rdwConfirmed);
  const nextRows = new Map<string, CrossCheckRow>(next.report.rows.map((r) => [r.id, r]));
  const nextById = new Map<string, CatalogEntryJson>(next.entries.map((e) => [e.id, e]));
  const nextPublicById = new Map<string, CatalogEntryJson>(nextPublic.map((e) => [e.id, e]));

  const publishedEntries = readJson<CatalogEntryJson[]>(path.join(root, "data/sources/merged-local.json"));
  // O catálogo público publicado tem o `verification` efetivamente servido; usar como
  // baseline quando existe (as restantes colunas coincidem com merged-local).
  let publishedPublicEntries: CatalogEntryJson[] = [];
  try {
    publishedPublicEntries = readJson<CatalogEntryJson[]>(path.join(root, "public/data/veiculos-abertos.json"));
  } catch {
    publishedPublicEntries = [];
  }
  const baselineEntries = publishedPublicEntries.length > 0 ? publishedPublicEntries : publishedEntries;
  let publishedRows: CrossCheckRow[] = [];
  try {
    publishedRows = readJson<{ rows?: CrossCheckRow[] }>(
      path.join(root, "data/sources/astra-cross-report-public.json"),
    ).rows ?? [];
  } catch {
    publishedRows = [];
  }
  const publishedRowsById = new Map<string, CrossCheckRow>(publishedRows.map((r) => [r.id, r]));
  const publishedById = new Map<string, CatalogEntryJson>(publishedEntries.map((e) => [e.id, e]));

  const changes: EntryChange[] = [];
  const seen = new Set<string>();
  for (const pub of baselineEntries) {
    const id = pub.id;
    seen.add(id);
    const afterEntry = nextPublicById.get(id) ?? nextById.get(id);
    const diagnosis = rdwConfirmed[id];
    const change = buildChange({
      id,
      brand: String(pub.brand ?? ""),
      model: String(pub.model ?? ""),
      diagnosisState: diagnosis?.state ?? null,
      isConfirmed: diagnosis?.state === "confirmado",
      before: snapshot(pub, publishedRowsById.get(id)),
      after: snapshot(afterEntry, nextRows.get(id)),
    });
    if (change.diffs.length > 0) changes.push(change);
  }
  for (const entry of next.entries) {
    if (seen.has(entry.id)) continue;
    const afterEntry = nextPublicById.get(entry.id) ?? entry;
    const diagnosis = rdwConfirmed[entry.id];
    const change = buildChange({
      id: entry.id,
      brand: String(entry.brand ?? ""),
      model: String(entry.model ?? ""),
      diagnosisState: diagnosis?.state ?? null,
      isConfirmed: diagnosis?.state === "confirmado",
      before: snapshot(undefined, undefined),
      after: snapshot(afterEntry, nextRows.get(entry.id)),
    });
    if (change.diffs.length > 0) changes.push(change);
  }

  const changeById = new Map(changes.map((c) => [c.id, c]));
  const confirmedIds = Object.entries(rdwConfirmed)
    .filter(([, match]) => match.state === "confirmado")
    .map(([id]) => id);
  const confirmed: ConfirmedImpact[] = confirmedIds.map((id) => {
    const diagnosis = rdwConfirmed[id];
    const identity = confirmedRdwIdentity(diagnosis);
    const existing = changeById.get(id);
    const pub = publishedById.get(id);
    const afterEntry = nextPublicById.get(id) ?? nextById.get(id);
    const base: EntryChange = existing ?? buildChange({
      id,
      brand: String(pub?.brand ?? afterEntry?.brand ?? ""),
      model: String(pub?.model ?? afterEntry?.model ?? ""),
      diagnosisState: diagnosis.state,
      isConfirmed: true,
      before: snapshot(pub, publishedRowsById.get(id)),
      after: snapshot(afterEntry, nextRows.get(id)),
    });
    const outcome = outcomeOf(base);
    const sameIdentity = base.after.typeApprovalBase === identity.typeApprovalBase
      && base.after.matchedVariant === identity.variant;
    let note = "Ganho com identidade TA/variante do diagnóstico v2.";
    if (base.manualReference) {
      note = sameIdentity
        ? `Referência manual prevalece (${base.after.method} ${base.after.matchedVariant ?? "—"}); coincide em TA/variante com o diagnóstico v2.`
        : `Referência manual prevalece (${base.after.method} ${base.after.matchedVariant ?? "—"}); diagnóstico v2 indica ${identity.typeApprovalBase ?? "—"} / ${identity.variant ?? "—"}.`;
    } else if (outcome === "unchanged") {
      note = "Já publicado coincide com o diagnóstico v2.";
    } else if (outcome === "loss") {
      note = "Perde dados face ao já publicado.";
    } else if (outcome === "mixed") {
      note = "Ganhos e perdas face ao já publicado.";
    } else if (outcome === "change") {
      note = "Alteração de dados sem ganho/perda de correspondência.";
    } else if (!sameIdentity) {
      note = base.after.method === "ta_only" && base.after.matchedVariant == null
        ? `TA do diagnóstico v2 (${identity.typeApprovalBase ?? "—"}); o eDatenblatt só tem outra variante da mesma TA, por isso o match fica ta_only sem herdar dados dessa variante (diagnóstico indica ${identity.variant ?? "—"}).`
        : `TA do diagnóstico v2 (${identity.typeApprovalBase ?? "—"}); ASTRA só tem correspondência ${base.after.method} com variante ${base.after.matchedVariant ?? "—"} (diagnóstico indica ${identity.variant ?? "—"}).`;
    }
    return {
      ...base,
      diagnosis: { typeApprovalBase: identity.typeApprovalBase, variant: identity.variant },
      outcome,
      note,
    };
  });

  const publishedLosses = changes.filter((c) => c.losses.length > 0);
  const summary = {
    generatedAt,
    baseline: "public/data/veiculos-abertos.json + data/sources/merged-local.json + data/sources/astra-cross-report-public.json (já publicado)",
    next: "buildCatalogData + buildPublicCatalogEntries em memória (sem escrever o catálogo público)",
    totalCatalog: baselineEntries.length,
    changed: changes.length,
    unchanged: baselineEntries.length - changes.length,
    confirmedCount: confirmed.length,
    confirmedWithGains: confirmed.filter((c) => c.gains.length > 0).length,
    confirmedWithLosses: confirmed.filter((c) => c.losses.length > 0).length,
    confirmedUnchanged: confirmed.filter((c) => c.outcome === "unchanged").length,
    losingPublishedData: publishedLosses.length,
    note:
      "Comparação entre o catálogo já publicado e a próxima publicação calculada em memória com a Fase 2 corrigida. " +
      "Não publica nem altera o catálogo público. Confirmados usam TA/variante do diagnóstico v2; não confirmados não usam fallback de nome (ficam unmatched); referências manuais mantêm prioridade; em ta_only com variante diferente não se herdam dados dependentes dessa variante; a verificação das dimensões usa só confirmedFields do diagnóstico (nunca o rdw.json antigo).",
  };

  const report = { summary, confirmed, publishedLosses, changes };
  fs.mkdirSync(path.join(root, "data/sources"), { recursive: true });
  fs.writeFileSync(path.join(root, "data/sources/astra-rdw-impact.json"), JSON.stringify(report, null, 2) + "\n", "utf8");

  const snapText = (s: Snapshot) =>
    `${s.method} / ${upper(s.typeApprovalBase)} / ${upper(s.matchedVariant)} / conf=${upper(s.confidence)} / conflitos=${s.conflicts}`;

  const lines: string[] = [];
  lines.push("# Impacto Fase 2 (ASTRA × diagnóstico RDW v2)");
  lines.push("");
  lines.push(`Gerado: ${summary.generatedAt}`);
  lines.push("");
  lines.push("Comparação entre o catálogo já publicado (`public/data/veiculos-abertos.json`, `data/sources/merged-local.json` e `data/sources/astra-cross-report-public.json`) e a próxima publicação calculada em memória (`buildCatalogData` + `buildPublicCatalogEntries`); **não publica** nem altera o catálogo público.");
  lines.push("");
  lines.push("## Resumo");
  lines.push("");
  lines.push(`- Total: ${summary.totalCatalog}`);
  lines.push(`- Alterados face ao publicado: ${summary.changed}`);
  lines.push(`- Sem mudança: ${summary.unchanged}`);
  lines.push(`- Confirmados no diagnóstico v2: ${summary.confirmedCount}`);
  lines.push(`- Confirmados com ganhos: ${summary.confirmedWithGains}`);
  lines.push(`- Confirmados com perdas: ${summary.confirmedWithLosses}`);
  lines.push(`- Confirmados sem alteração: ${summary.confirmedUnchanged}`);
  lines.push(`- Carros que perdem dados já publicados: ${summary.losingPublishedData}`);
  lines.push("");
  lines.push(`## Ganhos e perdas dos ${summary.confirmedCount} confirmados`);
  lines.push("");
  lines.push("| id | marca/modelo | ref. manual | diagnóstico (TA / variante) | publicado (método / TA / var / conf) | depois (método / TA / var / conf) | ganhos | perdas | nota |");
  lines.push("|---|---|---|---|---|---|---|---|---|");
  for (const c of confirmed) {
    lines.push(
      `| ${c.id} | ${c.brand} ${c.model} | ${c.manualReference ? "sim" : "não"} | ${upper(c.diagnosis.typeApprovalBase)} / ${upper(c.diagnosis.variant)} | ${snapText(c.before)} | ${snapText(c.after)} | ${c.gains.join("; ") || "—"} | ${c.losses.join("; ") || "—"} | ${c.note} |`,
    );
  }
  lines.push("");
  lines.push("## Carros que perdem dados já publicados");
  lines.push("");
  lines.push("| id | marca/modelo | estado diagnóstico | publicado (método / TA / var / conf) | depois (método / TA / var / conf) | dados perdidos |");
  lines.push("|---|---|---|---|---|---|");
  for (const c of publishedLosses) {
    lines.push(
      `| ${c.id} | ${c.brand} ${c.model} | ${c.diagnosisState ?? "sem diagnóstico"} | ${snapText(c.before)} | ${snapText(c.after)} | ${c.losses.join("; ")} |`,
    );
  }
  lines.push("");
  fs.writeFileSync(path.join(root, "docs/astra-rdw-impact.md"), lines.join("\n"), "utf8");
  console.log(JSON.stringify(summary));
}

const isMain = process.argv[1] != null && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) main();
