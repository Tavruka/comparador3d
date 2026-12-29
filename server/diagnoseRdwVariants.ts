import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { vehicleIdentity, sameBaseModel, versionCompatible, normBrand, normText } from "./vehicleIdentity.ts";

export type DiagnosisState =
  | "confirmado"
  | "ambiguo"
  | "sem_registo"
  | "nome_nao_reconhecido"
  | "potencia_incompativel"
  | "versao_incompativel"
  | "conflito";

const API = "https://opendata.rdw.nl/resource";
const UA = "axis3d-open-homologation-diagnosis/0.2";
const CACHE_DIR = path.join(process.cwd(), ".cache/rdw-variants-v2");

function sleep(ms: number) { return new Promise((r) => setTimeout(r, ms)); }
function ensureDir(p: string) { fs.mkdirSync(p, { recursive: true }); }
export function readJson<T>(p: string): T { return JSON.parse(fs.readFileSync(p, "utf8")); }
function writeJson(p: string, v: unknown) { ensureDir(path.dirname(p)); fs.writeFileSync(p, JSON.stringify(v, null, 2) + "\n", "utf8"); }
function slug(s: string) { return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
  return (await res.json()) as T;
}

async function cached<T>(name: string, url: string): Promise<T> {
  const file = path.join(CACHE_DIR, name);
  if (fs.existsSync(file)) return readJson<T>(file);
  const data = await fetchJson<T>(url);
  writeJson(file, data);
  await sleep(120);
  return data;
}

function toInt(v: unknown): number | null { const n = Number(v); return Number.isFinite(n) && n > 0 ? Math.round(n) : null; }
function toNum(v: unknown): number | null { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : null; }

export interface CatalogCar {
  id: string; brand: string; model: string; year?: number; powerHp?: number | null;
  fuelType?: string | null; bodyStyle?: string | null; version?: string | null;
  versionNote?: string | null; dimensions?: { lengthMm?: number; widthMm?: number; heightMm?: number; wheelbaseMm?: number | null };
  astraMatch?: any; dataConfidence?: string; typeApproval?: string | null;
}

export interface RdwGroupRow {
  merk: string; handelsbenaming: string; typegoedkeuringsnummer?: string; variant?: string; uitvoering?: string;
  lengte?: string; breedte?: string; hoogte_voertuig?: string; wielbasis?: string;
  count?: string | number;
  sample_kenteken?: string;
}

export interface RdwFuelRow {
  kenteken?: string; brandstof_volgnummer?: string; brandstof_omschrijving?: string;
  nettomaximumvermogen?: string; netto_max_vermogen_elektrisch?: string;
  nominaal_continu_maximumvermogen?: string; max_vermogen_15_minuten?: string;
  elektrisch_verbruik_enkel_elektrisch_wltp?: string; actie_radius_enkel_elektrisch_wltp?: string;
  elektrisch_verbruik_extern_opladen_wltp?: string; actie_radius_extern_opladen_wltp?: string;
  brandstof_verbruik_gecombineerd_wltp?: string; emissie_co2_gecombineerd_wltp?: string;
  klasse_hybride_elektrisch_voertuig?: string;
}

export interface CandidateGroup {
  key: string;
  merk: string;
  handelsbenaming: string;
  typeApproval: string | null;
  variant: string | null;
  uitvoering: string | null;
  dimensionsMm: { lengthMm: number | null; widthMm: number | null; heightMm: number | null; wheelbaseMm: number | null };
  count: number;
  sampleKenteken: string | null;
  fuelSample: RdwFuelRow[] | null;
}

export interface GroupEval {
  groupKey: string;
  merk: string;
  handelsbenaming: string;
  typeApproval: string | null;
  variant: string | null;
  uitvoering: string | null;
  dimensionsMm: CandidateGroup["dimensionsMm"];
  count: number;
  sampleKenteken: string | null;
  fuelTypes: string[];
  hybridClass: string | null;
  maxPowerKw: number | null;
  maxPowerHp: number | null;
  continuousPowerKw: number | null;
  checks: {
    baseModel: boolean;
    version: boolean | "unknown";
    fuel: boolean | "unknown";
    power: boolean | "skip" | "unknown";
    dimensions: "match" | "close" | "conflict" | "unknown";
  };
  compatible: boolean;
  rejectReason: "nome_nao_reconhecido" | "versao_incompativel" | "potencia_incompativel" | "conflito" | null;
  reasons: string[];
}

export interface CarDiagnosis {
  id: string;
  brand: string;
  model: string;
  catalog: { year?: number; powerHp?: number | null; fuelType?: string | null; version?: string | null; versionNote?: string | null; dimensionsMm?: CatalogCar["dimensions"] };
  query: { where: string; totalRows: number; groups: number; truncated: boolean; pages: number };
  state: DiagnosisState;
  reason: string;
  confirmedFields: Record<string, { value: any; evidence: string }>;
  candidates: GroupEval[];
  notes: string[];
}

export function taBase(ta: string | null | undefined): string | null {
  if (!ta) return null;
  const v = String(ta).trim();
  const m = v.match(/^(e\d+\*[\w/]+\*\d{5})(?:\*\d+)?(?:-.*)?$/i);
  return m ? m[1].toLowerCase() : v.toLowerCase();
}

export function catalogVersionTokens(car: Pick<CatalogCar, "model" | "version" | "brand">): string[] {
  const id = vehicleIdentity(car.brand, car.model);
  const tokens = [...id.versionTokens];
  if (car.version && String(car.version).trim()) {
    const v = vehicleIdentity(car.brand, `${car.model} ${car.version}`);
    for (const t of v.versionTokens) if (!tokens.includes(t)) tokens.push(t);
  }
  return tokens;
}

export function catalogModelForQuery(car: Pick<CatalogCar, "brand" | "model" | "version">): { where: string; baseKey: string; versionTokens: string[] } {
  const id = vehicleIdentity(car.brand, car.model);
  const versionTokens = catalogVersionTokens(car);
  const baseKey = id.baseKey;
  // LIKE com nome base completo (C HR -> %C%HR%, YARIS CROSS -> %YARIS%CROSS%)
  const like = baseKey.replace(/'/g, "''").replace(/ /g, "%");
  const b = normBrand(car.brand).replace(/'/g, "''");
  const where = `merk='${b}' AND handelsbenaming like '%${like}%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL`;
  return { where, baseKey, versionTokens };
}

export function groupRows(rows: RdwGroupRow[]): CandidateGroup[] {
  const map = new Map<string, CandidateGroup>();
  for (const r of rows) {
    const dims = {
      lengthMm: toInt(r.lengte) != null ? toInt(r.lengte)! * 10 : null,
      widthMm: toInt(r.breedte) != null ? toInt(r.breedte)! * 10 : null,
      heightMm: toInt(r.hoogte_voertuig) != null ? toInt(r.hoogte_voertuig)! * 10 : null,
      wheelbaseMm: toInt(r.wielbasis) != null ? toInt(r.wielbasis)! * 10 : null,
    };
    const key = [normBrand(r.merk), normText(r.handelsbenaming), taBase(r.typegoedkeuringsnummer) ?? "", (r.variant ?? "").toUpperCase(), (r.uitvoering ?? "").toUpperCase(), dims.lengthMm, dims.widthMm, dims.heightMm, dims.wheelbaseMm].join("|");
    const cnt = typeof r.count === "number" ? r.count : Number(r.count ?? 1);
    const g = map.get(key);
    if (g) { g.count += Number.isFinite(cnt) ? cnt : 1; }
    else map.set(key, {
      key, merk: r.merk, handelsbenaming: r.handelsbenaming,
      typeApproval: r.typegoedkeuringsnummer ?? null, variant: r.variant ?? null, uitvoering: r.uitvoering ?? null,
      dimensionsMm: dims, count: Number.isFinite(cnt) ? cnt : 1,
      sampleKenteken: r.sample_kenteken ?? null, fuelSample: null,
    });
  }
  return [...map.values()].sort((a, b) => b.count - a.count || (a.variant || "").localeCompare(b.variant || "") || (a.uitvoering || "").localeCompare(b.uitvoering || ""));
}

export function extractMaxPowerKw(fuelRows: RdwFuelRow[]): { maxKw: number | null; continuousKw: number | null; fuelTypes: string[]; hybridClass: string | null } {
  const fuelTypes = fuelRows.map((f) => f.brandstof_omschrijving ?? "unknown");
  let maxKw: number | null = null;
  let continuousKw: number | null = null;
  let hybridClass: string | null = null;
  for (const f of fuelRows) {
    const desc = (f.brandstof_omschrijving ?? "").toLowerCase();
    const isElec = desc.includes("elektr");
    const candidates: Array<number | null> = [];
    if (isElec) {
      // Campo principal: nettomaximumvermogen (máx. 30 min / nominal) e netto_max_vermogen_elektrisch.
      // nominaal_continu_maximumvermogen é contínuo (15 min) — não usar como máximo.
      candidates.push(toNum(f.netto_max_vermogen_elektrisch));
      candidates.push(toNum(f.nettomaximumvermogen));
      const cont = toNum(f.nominaal_continu_maximumvermogen) ?? toNum(f.max_vermogen_15_minuten);
      if (cont != null) continuousKw = continuousKw == null ? cont : Math.max(continuousKw, cont);
    } else {
      candidates.push(toNum(f.nettomaximumvermogen));
    }
    for (const c of candidates) if (c != null) maxKw = maxKw == null ? c : Math.max(maxKw, c);
    if (f.klasse_hybride_elektrisch_voertuig) hybridClass = String(f.klasse_hybride_elektrisch_voertuig);
  }
  return { maxKw, continuousKw, fuelTypes, hybridClass };
}

export function fuelCompatibleLocal(catalogFuel: string | null | undefined, fuelTypes: string[], hybridClass: string | null): boolean | "unknown" {
  const fuel = (catalogFuel ?? "").toUpperCase();
  const types = fuelTypes.map((t) => (t ?? "").toLowerCase());
  const hasElec = types.some((t) => t.includes("elektr"));
  const hasComb = types.some((t) => t.includes("benz") || t.includes("diesel") || t.includes("lpg") || t.includes("cng") || t.includes("waterstof"));
  const hc = (hybridClass ?? "").toUpperCase();
  if (types.length === 0) return "unknown";
  if (fuel === "EV") return hasElec && !hasComb;
  if (fuel === "PHEV") return (hasElec && hasComb) || hc === "OVC-HEV";
  if (fuel === "HEV" || fuel === "MHEV") {
    if (hc === "NOVC-HEV" || hc === "OVC-HEV") return true;
    if (hasElec && hasComb) return true;
    if (hasComb && !hasElec) return "unknown";
    return "unknown";
  }
  if (fuel === "PETROL") return types.some((t) => t.includes("benz")) && !hasElec && !hc;
  if (fuel === "DIESEL") return types.some((t) => t.includes("diesel")) && !hasElec && !hc;
  return "unknown";
}

export function dimCheck(catalog: CatalogCar["dimensions"], dims: CandidateGroup["dimensionsMm"]): "match" | "close" | "conflict" | "unknown" {
  const pairs: Array<[number | undefined, number | null]> = [
    [catalog?.lengthMm, dims.lengthMm], [catalog?.widthMm, dims.widthMm], [catalog?.heightMm, dims.heightMm], [catalog?.wheelbaseMm, dims.wheelbaseMm ?? null],
  ];
  let compared = 0; let conflicts = 0; let matches = 0;
  for (const [a, b] of pairs) {
    if (typeof a !== "number" || !Number.isFinite(a)) continue; // catálogo sem valor: não compara
    compared++;
    if (typeof b !== "number" || !Number.isFinite(b)) { conflicts++; continue; } // falta no RDW = desacordo
    const d = Math.abs(a - b);
    if (d <= 10) matches++; else conflicts++;
  }
  if (compared === 0) return "unknown";
  if (conflicts === 0) return "match";
  if (matches > 0) return "close";
  return "conflict";
}

export function evalGroup(car: CatalogCar, g: CandidateGroup): GroupEval {
  const carIdent = vehicleIdentity(car.brand, car.model);
  const carVersionTokens = catalogVersionTokens(car);
  const carIdentFull = { ...carIdent, versionTokens: carVersionTokens, fullKey: carVersionTokens.length ? carIdent.baseKey + "__" + carVersionTokens.join(" ") : carIdent.baseKey };

  const rdwIdent = vehicleIdentity(g.merk, g.handelsbenaming);
  const rdwIdent2 = vehicleIdentity(g.merk, `${g.merk} ${g.handelsbenaming}`);

  const baseOk = sameBaseModel(carIdentFull, rdwIdent) || sameBaseModel(carIdentFull, rdwIdent2);

  let versionOk: boolean | "unknown" = "unknown";
  if (!baseOk) {
    versionOk = false;
  } else if (carVersionTokens.length === 0) {
    versionOk = "unknown";
  } else {
    const rdwVer = rdwIdent.versionTokens.length > 0 ? rdwIdent : rdwIdent2;
    if (rdwVer.versionTokens.length === 0) {
      versionOk = false; // catálogo tem versão mas registo não a explicita
    } else {
      versionOk = versionCompatible(carIdentFull, rdwVer);
    }
  }

  const reasons: string[] = [];
  let rejectReason: GroupEval["rejectReason"] = null;
  if (!baseOk) { reasons.push(`modelo base diferente: catálogo="${carIdentFull.baseKey}" rdw="${rdwIdent.baseKey}"`); rejectReason = "nome_nao_reconhecido"; }
  if (baseOk && versionOk === false) {
    const rdwVer = rdwIdent.versionTokens.length > 0 ? rdwIdent : rdwIdent2;
    reasons.push(`versão incompatível/não confirmada: catálogo="${carVersionTokens.join(" ")}" rdw="${rdwVer.versionTokens.join(" ")}"`);
    rejectReason = "versao_incompativel";
  }

  const { maxKw, continuousKw, fuelTypes, hybridClass } = g.fuelSample ? extractMaxPowerKw(g.fuelSample) : { maxKw: null, continuousKw: null, fuelTypes: [] as string[], hybridClass: null as string | null };
  const maxHp = maxKw != null ? Math.round(maxKw * 1.35962 * 10) / 10 : null;

  const fuelOk = g.fuelSample ? fuelCompatibleLocal(car.fuelType, fuelTypes, hybridClass) : "unknown";
  if (fuelOk === false) { reasons.push(`motorização incompatível: catálogo=${car.fuelType} rdw=[${fuelTypes.join(", ")}] hc=${hybridClass ?? ""}`); if (!rejectReason) rejectReason = "conflito"; }

  let powerOk: boolean | "skip" | "unknown" = "unknown";
  const fuel = (car.fuelType ?? "").toUpperCase();
  const isHybrid = fuel === "HEV" || fuel === "PHEV" || fuel === "MHEV";
  if (isHybrid) {
    powerOk = "skip";
  } else if (typeof car.powerHp === "number" && maxKw != null) {
    const hp = maxKw * 1.35962;
    powerOk = Math.abs(hp - car.powerHp) <= 3;
    if (!powerOk) { reasons.push(`potência incompatível: catálogo=${car.powerHp}cv rdw=${hp.toFixed(1)}cv (${maxKw}kW máx, cont=${continuousKw ?? "?"}kW)`); if (!rejectReason) rejectReason = "potencia_incompativel"; }
  } else {
    powerOk = "unknown";
  }

  const dims = dimCheck(car.dimensions, g.dimensionsMm);
  if (dims === "conflict") { reasons.push("dimensões em conflito (>10mm ou valor em falta)"); if (!rejectReason) rejectReason = "conflito"; }

  // dims "close" = existe desacordo (delta>10mm ou valor em falta) => não compatível
  const compatible = baseOk && versionOk !== false && fuelOk !== false && powerOk !== false && (dims === "match" || dims === "unknown");

  return {
    groupKey: g.key, merk: g.merk, handelsbenaming: g.handelsbenaming, typeApproval: g.typeApproval, variant: g.variant, uitvoering: g.uitvoering,
    dimensionsMm: g.dimensionsMm, count: g.count, sampleKenteken: g.sampleKenteken,
    fuelTypes, hybridClass, maxPowerKw: maxKw, maxPowerHp: maxHp, continuousPowerKw: continuousKw,
    checks: { baseModel: baseOk, version: versionOk, fuel: fuelOk, power: powerOk, dimensions: dims },
    compatible, rejectReason, reasons,
  };
}

export function confirmedFieldsFrom(groups: GroupEval[]): Record<string, { value: any; evidence: string }> {
  const compat = groups.filter((g) => g.compatible);
  if (compat.length === 0) return {};
  const out: Record<string, { value: any; evidence: string }> = {};
  const same = <T,>(vals: T[]) => vals.length > 0 && vals.every((v) => JSON.stringify(v) === JSON.stringify(vals[0]));
  const ta = compat.map((g) => taBase(g.typeApproval)).filter(Boolean) as string[];
  if (same(ta)) out.typeApprovalBase = { value: ta[0], evidence: `${ta.length} grupo(s) compatível(eis) com a mesma homologação base` };
  const variant = compat.map((g) => (g.variant ?? "").toUpperCase()).filter(Boolean);
  if (same(variant)) out.variant = { value: variant[0], evidence: `${variant.length} grupo(s) compatível(eis) com a mesma variante` };
  for (const k of ["lengthMm", "widthMm", "heightMm", "wheelbaseMm"] as const) {
    const vals = compat.map((g) => (g.dimensionsMm as any)[k]);
    if (vals.some((v) => typeof v !== "number" || !Number.isFinite(v))) continue;
    if (same(vals)) out[k] = { value: vals[0], evidence: `${vals.length} grupo(s) compatível(eis) com o mesmo ${k}` };
  }
  const pwr = compat.map((g) => g.maxPowerHp).filter((v): v is number => typeof v === "number");
  if (pwr.length === compat.length && same(pwr.map((v) => Math.round(v)))) out.maxPowerHp = { value: pwr[0], evidence: `${pwr.length} grupo(s) compatível(eis) com a mesma potência máxima` };
  return out;
}

export function familyKey(e: GroupEval): string {
  return [taBase(e.typeApproval) ?? "", (e.variant ?? "").toUpperCase(), normText(e.handelsbenaming)].join("|");
}

export function decideState(car: CatalogCar, evals: GroupEval[], opts: { truncated: boolean; fetchError: string | null; totalRows: number }): { state: DiagnosisState; reason: string } {
  const { truncated, fetchError, totalRows } = opts;
  if (fetchError) return { state: "sem_registo", reason: `erro ao consultar RDW: ${fetchError}` };
  if (totalRows === 0) return { state: "sem_registo", reason: "nenhum registo RDW encontrado para o modelo base" };

  const compatible = evals.filter((e) => e.compatible);
  const families = new Map<string, GroupEval[]>();
  for (const c of compatible) { const k = familyKey(c); const arr = families.get(k) ?? []; arr.push(c); families.set(k, arr); }

  if (compatible.length === 0) {
    const reasons = evals.map((e) => e.rejectReason).filter(Boolean) as NonNullable<GroupEval["rejectReason"]>[];
    const counts = { nome_nao_reconhecido: 0, versao_incompativel: 0, potencia_incompativel: 0, conflito: 0 };
    for (const r of reasons) counts[r]++;
    const parts = Object.entries(counts).filter(([, v]) => v > 0).map(([k, v]) => `${k}=${v}`);
    const dominant = (Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "conflito") as DiagnosisState;
    const state: DiagnosisState = (dominant === "nome_nao_reconhecido" || dominant === "versao_incompativel" || dominant === "potencia_incompativel") ? dominant : "conflito";
    return { state, reason: `sem candidata compatível (${evals.length} grupo(s)): ${parts.join(", ") || "sem motivo"}` };
  }

  if (families.size !== 1) {
    return { state: "ambiguo", reason: `${families.size} famílias compatíveis (${compatible.length} grupos); falta evidência para escolher variante única` };
  }

  const rep = [...families.values()][0][0];
  const ta = taBase(rep.typeApproval);
  const variant = (rep.variant ?? "").trim();
  if (!ta || !variant) return { state: "ambiguo", reason: "família única mas homologação/variante em falta" };
  if (truncated) return { state: "ambiguo", reason: "resultado RDW truncado; não é seguro confirmar unicidade" };

  const fuel = (car.fuelType ?? "").toUpperCase();
  const isHybrid = fuel === "HEV" || fuel === "PHEV" || fuel === "MHEV";
  if (!isHybrid) {
    const powerVerified = [...families.values()][0].every((g) => g.checks.power === true);
    if (!powerVerified) return { state: "ambiguo", reason: "família única mas potência não verificada para todas as uitvoeringen" };
  } else {
    const dimsOk = [...families.values()][0].every((g) => g.checks.dimensions === "match");
    if (!dimsOk) return { state: "ambiguo", reason: "híbrido: família única mas medidas não coincidem totalmente (tolerância 10 mm)" };
  }

  return { state: "confirmado", reason: `uma única família compatível: ${rep.handelsbenaming} variant=${variant} taBase=${ta} (${compatible.length} grupo(s)/uitvoeringen)` };
}

async function fetchAllGroups(where: string, carId: string): Promise<{ rows: RdwGroupRow[]; truncated: boolean; pages: number }> {
  const base = `${API}/m9d7-ebf2.json?$select=${encodeURIComponent("merk,handelsbenaming,typegoedkeuringsnummer,variant,uitvoering,lengte,breedte,hoogte_voertuig,wielbasis,count(*) as count,min(kenteken) as sample_kenteken")}&$group=${encodeURIComponent("merk,handelsbenaming,typegoedkeuringsnummer,variant,uitvoering,lengte,breedte,hoogte_voertuig,wielbasis")}&$where=${encodeURIComponent(where)}&$order=${encodeURIComponent("handelsbenaming,variant,uitvoering,lengte,breedte,hoogte_voertuig,wielbasis")}&$limit=500`;
  const rows: RdwGroupRow[] = [];
  let offset = 0;
  let pages = 0;
  let truncated = false;
  while (true) {
    const pageKey = `q-${slug(carId)}-p${offset}.json`;
    const url = base + `&$offset=${offset}`;
    const page = await cached<RdwGroupRow[]>(pageKey, url);
    pages++;
    rows.push(...page);
    if (page.length < 500) break;
    offset += 500;
    if (offset >= 5000) { truncated = true; break; } // limite de segurança
  }
  // se a última página veio cheia e paramos por cap, é truncado
  if (!truncated && rows.length > 0 && rows.length % 500 === 0 && pages > 0) {
    // pode ainda haver mais; mas o loop acima já parou só no <500 ou cap
  }
  return { rows, truncated, pages };
}

export async function diagnoseCar(car: CatalogCar): Promise<CarDiagnosis> {
  const { where } = catalogModelForQuery(car);
  let rows: RdwGroupRow[] = [];
  let fetchError: string | null = null;
  let truncated = false;
  let pages = 0;
  try {
    const r = await fetchAllGroups(where, car.id);
    rows = r.rows; truncated = r.truncated; pages = r.pages;
  } catch (e: any) {
    fetchError = e?.message || String(e);
    rows = [];
  }

  const groups = groupRows(rows);
  for (const g of groups) {
    const kenteken = g.sampleKenteken;
    if (!kenteken) { g.fuelSample = []; continue; }
    const fuelUrl = `${API}/8ys7-d773.json?kenteken=${encodeURIComponent(kenteken)}`;
    try { g.fuelSample = await cached<RdwFuelRow[]>(`fuel-${kenteken}.json`, fuelUrl); }
    catch { g.fuelSample = []; }
  }

  const evals = groups.map((g) => evalGroup(car, g));
  const { state, reason } = decideState(car, evals, { truncated, fetchError, totalRows: rows.length });
  const confirmed = confirmedFieldsFrom(evals);

  return {
    id: car.id, brand: car.brand, model: car.model,
    catalog: { year: car.year, powerHp: car.powerHp, fuelType: car.fuelType, version: car.version, versionNote: car.versionNote, dimensionsMm: car.dimensions },
    query: { where, totalRows: rows.length, groups: groups.length, truncated, pages },
    state, reason, confirmedFields: confirmed, candidates: evals, notes: [],
  };
}

function toMarkdown(report: { generatedAt: string; summary: any; cars: CarDiagnosis[] }): string {
  const L: string[] = [];
  L.push(`# Diagnóstico RDW v2 (variantes)`);
  L.push("");
  L.push(`Gerado: ${report.generatedAt}`);
  L.push("");
  L.push(`## Resumo`);
  L.push("");
  for (const [k, v] of Object.entries(report.summary.byState ?? {})) L.push(`- ${k}: ${v}`);
  L.push(`- total: ${report.summary.total}`);
  L.push("");
  L.push(`## Por marca`);
  L.push("");
  for (const [brand, counts] of Object.entries(report.summary.byBrand ?? {})) L.push(`- ${brand}: ${JSON.stringify(counts)}`);
  L.push("");
  L.push(`## Casos não confirmados`);
  L.push("");
  for (const car of report.cars.filter((c) => c.state !== "confirmado")) {
    L.push(`### ${car.id} — ${car.brand} ${car.model} [${car.state}]`);
    L.push("");
    L.push(`- Catálogo: ${car.catalog.powerHp ?? "?"} cv, ${car.catalog.fuelType ?? "?"}, version=${car.catalog.version ?? ""}, dims ${JSON.stringify(car.catalog.dimensionsMm ?? {})}`);
    L.push(`- Motivo: ${car.reason}`);
    L.push(`- Query: \`${car.query.where}\` (${car.query.totalRows} linhas, ${car.query.groups} grupos, pages=${car.query.pages}, truncated=${car.query.truncated})`);
    L.push(`- Campos confirmados: ${Object.keys(car.confirmedFields).length ? JSON.stringify(car.confirmedFields) : "(nenhum)"}`);
    const compat = car.candidates.filter((c) => c.compatible);
    const show = (compat.length ? compat : car.candidates).slice(0, 12);
    for (const c of show) {
      L.push(`  - ${c.compatible ? "✅" : "❌"} ${c.handelsbenaming} | v=${c.variant ?? "?"} uit=${c.uitvoering ?? "?"} ta=${c.typeApproval ?? "?"} | ${c.dimensionsMm.lengthMm}x${c.dimensionsMm.widthMm}x${c.dimensionsMm.heightMm} wb=${c.dimensionsMm.wheelbaseMm ?? "?"} | ${c.maxPowerKw ?? "?"}kW/${c.maxPowerHp ?? "?"}cv cont=${c.continuousPowerKw ?? "?"}kW | fuel=[${c.fuelTypes.join(",")}] hc=${c.hybridClass ?? ""} | base=${c.checks.baseModel} ver=${c.checks.version} fuelOk=${c.checks.fuel} pwr=${c.checks.power} dims=${c.checks.dimensions} | ${c.reasons.join("; ") || "compatível"}`);
    }
    L.push("");
  }
  L.push(`## Confirmados`);
  L.push("");
  for (const car of report.cars.filter((c) => c.state === "confirmado")) {
    const c = car.candidates.find((x) => x.compatible);
    L.push(`- ${car.id}: ${c?.handelsbenaming ?? "?"} variant=${c?.variant ?? "?"} uit=${c?.uitvoering ?? "?"} ta=${c?.typeApproval ?? "?"} (${c?.maxPowerHp ?? "?"}cv, ${c?.fuelTypes.join(",") ?? ""})`);
  }
  L.push("");
  return L.join("\n");
}

async function main() {
  const args = process.argv.slice(2);
  const limitArg = args.find((a) => a.startsWith("--limit="));
  const idsArg = args.find((a) => a.startsWith("--ids="));
  const limit = limitArg ? Number(limitArg.split("=")[1]) : null;
  const ids = idsArg ? new Set(idsArg.split("=")[1].split(",").map((s) => s.trim()).filter(Boolean)) : null;

  ensureDir(CACHE_DIR);
  const catalog = readJson<CatalogCar[]>(path.join(process.cwd(), "public/data/veiculos-abertos.json"));
  let cars = catalog;
  if (ids) cars = cars.filter((c) => ids.has(c.id));
  if (limit) cars = cars.slice(0, limit);

  const results: CarDiagnosis[] = [];
  for (let i = 0; i < cars.length; i++) {
    const car = cars[i];
    console.log(`[${i + 1}/${cars.length}] ${car.id}`);
    try {
      const d = await diagnoseCar(car);
      results.push(d);
      console.log(`  -> ${d.state}: ${d.reason}`);
    } catch (e: any) {
      results.push({ id: car.id, brand: car.brand, model: car.model, catalog: { year: car.year, powerHp: car.powerHp, fuelType: car.fuelType, version: car.version, versionNote: car.versionNote, dimensionsMm: car.dimensions }, query: { where: "", totalRows: 0, groups: 0, truncated: false, pages: 0 }, state: "sem_registo", reason: `erro: ${e?.message || e}`, confirmedFields: {}, candidates: [], notes: [] });
      console.log(`  -> erro: ${e?.message || e}`);
    }
  }

  const byState: Record<string, number> = {};
  for (const r of results) byState[r.state] = (byState[r.state] ?? 0) + 1;
  const byBrand: Record<string, Record<string, number>> = {};
  for (const r of results) { byBrand[r.brand] ??= {}; byBrand[r.brand][r.state] = (byBrand[r.brand][r.state] ?? 0) + 1; }
  const summary = { total: results.length, byState, byBrand };
  const report = { generatedAt: new Date().toISOString(), summary, cars: results };
  writeJson(path.join(process.cwd(), "data/sources/rdw-variant-diagnosis-v2.json"), report);
  fs.writeFileSync(path.join(process.cwd(), "docs/rdw-variant-diagnosis-v2.md"), toMarkdown(report), "utf8");
  console.log("\nSUMMARY " + JSON.stringify(summary));
  console.log("Wrote data/sources/rdw-variant-diagnosis-v2.json and docs/rdw-variant-diagnosis-v2.md");
}

const isMain = typeof process !== "undefined" && process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) main().catch((e) => { console.error(e); process.exit(1); });
