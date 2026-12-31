import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { vehicleIdentity, sameBaseModel, versionCompatible, normBrand, normText, isMotorVersionToken } from "./vehicleIdentity.ts";

export type DiagnosisState =
  | "confirmado"
  | "ambiguo"
  | "sem_registo"
  | "nome_nao_reconhecido"
  | "potencia_incompativel"
  | "versao_incompativel"
  | "so_geracao_antiga"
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

function hashUrl(url: string): string {
  let h = 2166136261;
  for (let i = 0; i < url.length; i++) { h ^= url.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(16).padStart(8, "0");
}

async function cached<T>(name: string, url: string): Promise<T> {
  const file = path.join(CACHE_DIR, `${name}-${hashUrl(url)}.json`);
  if (fs.existsSync(file)) return readJson<T>(file);
  const data = await fetchJson<T>(url);
  writeJson(file, data);
  await sleep(120);
  return data;
}

function toInt(v: unknown): number | null { const n = Number(v); return Number.isFinite(n) && n > 0 ? Math.round(n) : null; }
function toNum(v: unknown): number | null { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : null; }

export function parseRdwDate(v: unknown): string | null {
  const s = String(v ?? "").trim();
  if (!/^\d{8}$/.test(s)) return null;
  const y = Number(s.slice(0, 4)); const m = Number(s.slice(4, 6)); const d = Number(s.slice(6, 8));
  if (y < 1980 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return null;
  return s; // YYYYMMDD
}

export function rdwDateToIso(yyyymmdd: string | null): string | null {
  const s = parseRdwDate(yyyymmdd);
  if (!s) return null;
  return `${s.slice(0,4)}-${s.slice(4,6)}-${s.slice(6,8)}`;
}

export function isRecentRegistration(maxDateYyyymmdd: string | null, now = new Date(), months = 24): boolean | "unknown" {
  const s = parseRdwDate(maxDateYyyymmdd);
  if (!s) return "unknown";
  const dt = new Date(Date.UTC(Number(s.slice(0,4)), Number(s.slice(4,6)) - 1, Number(s.slice(6,8))));
  if (Number.isNaN(dt.getTime())) return "unknown";
  const cutoff = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  cutoff.setUTCMonth(cutoff.getUTCMonth() - months);
  return dt >= cutoff;
}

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
  first_reg_min?: string;
  first_reg_max?: string;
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
  firstRegMin: string | null; // YYYYMMDD
  firstRegMax: string | null; // YYYYMMDD
  fuelSample: RdwFuelRow[] | null;
}

export interface DimensionDiff {
  field: "lengthMm" | "widthMm" | "heightMm" | "wheelbaseMm";
  catalog: number | null;
  rdw: number | null;
  deltaMm: number | null;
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
    recentRegistration: boolean | "unknown";
  };
  compatible: boolean;
  rejectReason: "nome_nao_reconhecido" | "versao_incompativel" | "potencia_incompativel" | "so_geracao_antiga" | "conflito" | null;
  firstRegMin: string | null;
  firstRegMax: string | null;
  dimensionDiffs: DimensionDiff[];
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

export function catalogMotorVersionTokens(car: Pick<CatalogCar, "model" | "version" | "brand">): string[] {
  return catalogVersionTokens(car).filter(isMotorVersionToken);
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
    const regMin = parseRdwDate(r.first_reg_min);
    const regMax = parseRdwDate(r.first_reg_max);
    const g = map.get(key);
    if (g) {
      g.count += Number.isFinite(cnt) ? cnt : 1;
      if (regMin && (!g.firstRegMin || regMin < g.firstRegMin)) g.firstRegMin = regMin;
      if (regMax && (!g.firstRegMax || regMax > g.firstRegMax)) g.firstRegMax = regMax;
    } else {
      map.set(key, {
        key, merk: r.merk, handelsbenaming: r.handelsbenaming,
        typeApproval: r.typegoedkeuringsnummer ?? null, variant: r.variant ?? null, uitvoering: r.uitvoering ?? null,
        dimensionsMm: dims, count: Number.isFinite(cnt) ? cnt : 1,
        sampleKenteken: r.sample_kenteken ?? null,
        firstRegMin: regMin,
        firstRegMax: regMax,
        fuelSample: null,
      });
    }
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
  const diffs = dimensionDiffs(catalog, dims);
  const compared = diffs.filter((d) => d.catalog != null);
  if (compared.length === 0) return "unknown";
  const mismatches = compared.filter((d) => d.rdw == null || d.deltaMm == null || Math.abs(d.deltaMm) > 10);
  if (mismatches.length === 0) return "match";
  if (mismatches.length < compared.length) return "close";
  return "conflict";
}

export function dimensionDiffs(catalog: CatalogCar["dimensions"], dims: CandidateGroup["dimensionsMm"]): DimensionDiff[] {
  const fields: Array<"lengthMm" | "widthMm" | "heightMm" | "wheelbaseMm"> = ["lengthMm", "widthMm", "heightMm", "wheelbaseMm"];
  const out: DimensionDiff[] = [];
  for (const field of fields) {
    const a = (catalog as any)?.[field];
    const b = (dims as any)?.[field];
    const catalogVal = typeof a === "number" && Number.isFinite(a) ? a : null;
    const rdwVal = typeof b === "number" && Number.isFinite(b) ? b : null;
    const deltaMm = catalogVal != null && rdwVal != null ? Math.round((rdwVal - catalogVal) * 10) / 10 : null;
    if (catalogVal != null || rdwVal != null) out.push({ field, catalog: catalogVal, rdw: rdwVal, deltaMm });
  }
  return out;
}

export function evalGroup(car: CatalogCar, g: CandidateGroup, now = new Date()): GroupEval {
  const carIdent = vehicleIdentity(car.brand, car.model);
  const carVersionTokens = catalogVersionTokens(car);
  const carMotorTokens = catalogMotorVersionTokens(car);
  const carIdentFull = { ...carIdent, versionTokens: carVersionTokens, fullKey: carVersionTokens.length ? carIdent.baseKey + "__" + carVersionTokens.join(" ") : carIdent.baseKey };

  const rdwIdent = vehicleIdentity(g.merk, g.handelsbenaming);
  const rdwIdent2 = vehicleIdentity(g.merk, `${g.merk} ${g.handelsbenaming}`);
  const rdwVer = rdwIdent.versionTokens.length > 0 ? rdwIdent : rdwIdent2;
  const rdwMotorTokens = rdwVer.versionTokens.filter(isMotorVersionToken);

  const baseOk = sameBaseModel(carIdentFull, rdwIdent) || sameBaseModel(carIdentFull, rdwIdent2);

  // versão/motorização: só tokens de motorização bloqueiam. Equipamento (TECH/DRIVE/GT-LINE/URBAN) é ignorado.
  let versionOk: boolean | "unknown" = "unknown";
  if (!baseOk) {
    versionOk = false;
  } else if (carMotorTokens.length === 0) {
    versionOk = "unknown"; // só equipamento ou sem versão => não bloquear
  } else {
    if (rdwMotorTokens.length === 0) {
      versionOk = false; // catálogo tem motorização mas registo não a explicita
    } else {
      const carMotorIdent = { ...carIdentFull, versionTokens: carMotorTokens };
      const rdwMotorIdent = { ...rdwVer, versionTokens: rdwMotorTokens };
      versionOk = versionCompatible(carMotorIdent, rdwMotorIdent);
    }
  }

  const reasons: string[] = [];
  let rejectReason: GroupEval["rejectReason"] = null;
  if (!baseOk) { reasons.push(`modelo base diferente: catálogo="${carIdentFull.baseKey}" rdw="${rdwIdent.baseKey}"`); rejectReason = "nome_nao_reconhecido"; }
  if (baseOk && versionOk === false) {
    reasons.push(`motorização/versão incompatível ou não confirmada: catálogo="${carMotorTokens.join(" ") || carVersionTokens.join(" ")}" rdw="${rdwMotorTokens.join(" ") || rdwVer.versionTokens.join(" ")}"`);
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
  const diffs = dimensionDiffs(car.dimensions, g.dimensionsMm);
  const significantDiffs = diffs.filter((d) => d.catalog != null && (d.rdw == null || d.deltaMm == null || Math.abs(d.deltaMm) > 10));
  if (significantDiffs.length > 0) {
    const detail = significantDiffs.map((d) => `${d.field}: catálogo=${d.catalog ?? "?"} rdw=${d.rdw ?? "?"} delta=${d.deltaMm ?? "?"}mm`).join("; ");
    reasons.push(`medidas_divergentes: ${detail}`);
  }

  const recent = isRecentRegistration(g.firstRegMax, now, 24);
  if (recent === false) { reasons.push(`geração antiga: última matrícula ${rdwDateToIso(g.firstRegMax) ?? g.firstRegMax} (>24 meses)`); if (!rejectReason) rejectReason = "so_geracao_antiga"; }
  if (recent === "unknown") { reasons.push("data de primeira matrícula em falta (não pode confirmar)"); }

  // Medidas não excluem quando identidade/motorização/combustível/potência coincidem.
  // Grupos sem matrícula recente (ou sem data) não são candidatos elegíveis.
  const compatible = baseOk && versionOk !== false && fuelOk !== false && powerOk !== false && recent === true;

  return {
    groupKey: g.key, merk: g.merk, handelsbenaming: g.handelsbenaming, typeApproval: g.typeApproval, variant: g.variant, uitvoering: g.uitvoering,
    dimensionsMm: g.dimensionsMm, count: g.count, sampleKenteken: g.sampleKenteken,
    fuelTypes, hybridClass, maxPowerKw: maxKw, maxPowerHp: maxHp, continuousPowerKw: continuousKw,
    checks: { baseModel: baseOk, version: versionOk, fuel: fuelOk, power: powerOk, dimensions: dims, recentRegistration: recent },
    compatible, rejectReason, dimensionDiffs: diffs, reasons,
    firstRegMin: g.firstRegMin ?? null,
    firstRegMax: g.firstRegMax ?? null,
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

  // Estado calculado só a partir de grupos cujo modelo base coincide.
  const baseGroups = evals.filter((e) => e.checks.baseModel);
  const pool = baseGroups.length > 0 ? baseGroups : evals;
  const compatible = pool.filter((e) => e.compatible);
  const families = new Map<string, GroupEval[]>();
  for (const c of compatible) { const k = familyKey(c); const arr = families.get(k) ?? []; arr.push(c); families.set(k, arr); }

  if (compatible.length === 0) {
    if (baseGroups.length === 0) {
      return { state: "nome_nao_reconhecido", reason: `nenhuma candidata corresponde ao modelo base (${evals.length} grupo(s))` };
    }
    const reasons = baseGroups.map((e) => e.rejectReason).filter(Boolean) as NonNullable<GroupEval["rejectReason"]>[];
    const counts = { nome_nao_reconhecido: 0, versao_incompativel: 0, potencia_incompativel: 0, so_geracao_antiga: 0, conflito: 0 };
    for (const r of reasons) counts[r as keyof typeof counts] = (counts[r as keyof typeof counts] ?? 0) + 1;
    const parts = Object.entries(counts).filter(([, v]) => v > 0).map(([k, v]) => k + "=" + v);
    // Se só há geração antiga (ou antiga + sem data) entre grupos do modelo base
    const nonOld = baseGroups.filter((g) => g.checks.recentRegistration !== false);
    const oldOnly = baseGroups.length > 0 && nonOld.length === 0;
    if (oldOnly) {
      return { state: "so_geracao_antiga", reason: `modelo encontrado mas só com matrículas antigas (>24 meses) (${baseGroups.length} grupo(s)): ${parts.join(", ")}` };
    }
    const dominant = (Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "conflito") as DiagnosisState;
    const state: DiagnosisState = (dominant === "versao_incompativel" || dominant === "potencia_incompativel" || dominant === "so_geracao_antiga") ? dominant : "conflito";
    return { state, reason: `sem candidata compatível entre grupos do mesmo modelo (${baseGroups.length} grupo(s)): ${parts.join(", ") || "sem motivo"}` };
  }

  if (families.size !== 1) {
    const fuel = (car.fuelType ?? "").toUpperCase();
    const isHybrid = fuel === "HEV" || fuel === "PHEV" || fuel === "MHEV";
    if (isHybrid) {
      const withoutDims = new Set(compatible.map((c) => [taBase(c.typeApproval) ?? "", (c.variant ?? "").toUpperCase(), normText(c.handelsbenaming), String(c.checks.fuel), String(c.checks.power)].join("|")));
      if (withoutDims.size === 1) {
        return { state: "ambiguo", reason: `${families.size} famílias compatíveis mas distinguíveis apenas por medidas (${compatible.length} grupos); híbrido fica ambíguo` };
      }
    }
    return { state: "ambiguo", reason: `${families.size} famílias compatíveis (${compatible.length} grupos); falta evidência para escolher variante única` };
  }

  const rep = [...families.values()][0][0];
  const ta = taBase(rep.typeApproval);
  const variant = (rep.variant ?? "").trim();
  if (!ta || !variant) return { state: "ambiguo", reason: "família única mas homologação/variante em falta" };
  if (truncated) return { state: "ambiguo", reason: "resultado RDW truncado; não é seguro confirmar unicidade" };

  const fuel = (car.fuelType ?? "").toUpperCase();
  const isHybrid = fuel === "HEV" || fuel === "PHEV" || fuel === "MHEV";
  const compatGroups = [...families.values()][0];

  const dimDivGroups = compatGroups.filter((g) => g.checks.dimensions !== "match" && g.checks.dimensions !== "unknown");
  if (dimDivGroups.length > 0) {
    const sample = dimDivGroups[0].dimensionDiffs.filter((d) => d.catalog != null && (d.rdw == null || d.deltaMm == null || Math.abs(d.deltaMm) > 10))
      .map((d) => d.field + ":cat=" + d.catalog + "/rdw=" + d.rdw + "(Δ" + d.deltaMm + "mm)").join(", ");
    return { state: "ambiguo", reason: "medidas_divergentes (" + dimDivGroups.length + " grupo(s)); não confirmar automaticamente. " + sample };
  }

  if (!isHybrid) {
    const powerVerified = compatGroups.every((g) => g.checks.power === true);
    if (!powerVerified) return { state: "ambiguo", reason: "família única mas potência não verificada para todas as uitvoeringen" };
  } else {
    const dimsOk = compatGroups.every((g) => g.checks.dimensions === "match");
    if (!dimsOk) return { state: "ambiguo", reason: "híbrido: família única mas medidas não coincidem totalmente (tolerância 10 mm)" };
  }

  return { state: "confirmado", reason: `uma única família compatível: ${rep.handelsbenaming} variant=${variant} taBase=${ta} (${compatible.length} grupo(s)/uitvoeringen)` };
}

async function fetchAllGroups(where: string, carId: string): Promise<{ rows: RdwGroupRow[]; truncated: boolean; pages: number }> {
  // datum_eerste_toelating (YYYYMMDD) = primeira matrícula. min/max por grupo para detetar geração ativa.
  const base = `${API}/m9d7-ebf2.json?$select=${encodeURIComponent("merk,handelsbenaming,typegoedkeuringsnummer,variant,uitvoering,lengte,breedte,hoogte_voertuig,wielbasis,count(*) as count,min(kenteken) as sample_kenteken,min(datum_eerste_toelating) as first_reg_min,max(datum_eerste_toelating) as first_reg_max")}&$group=${encodeURIComponent("merk,handelsbenaming,typegoedkeuringsnummer,variant,uitvoering,lengte,breedte,hoogte_voertuig,wielbasis")}&$where=${encodeURIComponent(where)}&$order=${encodeURIComponent("handelsbenaming,variant,uitvoering,lengte,breedte,hoogte_voertuig,wielbasis")}&$limit=500`;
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

  const evals = groups.map((g) => evalGroup(car, g, new Date()));
  const { state, reason } = decideState(car, evals, { truncated, fetchError, totalRows: rows.length });
  const confirmed = confirmedFieldsFrom(evals);

  return {
    id: car.id, brand: car.brand, model: car.model,
    catalog: { year: car.year, powerHp: car.powerHp, fuelType: car.fuelType, version: car.version, versionNote: car.versionNote, dimensionsMm: car.dimensions },
    query: { where, totalRows: rows.length, groups: groups.length, truncated, pages },
    state, reason, confirmedFields: confirmed, candidates: evals, notes: [],
  };
}

export const DIAGNOSIS_SUMMARY_NOTE =
  "Resumo compacto (sem candidatos completos). O JSON completo é gerado localmente por server/diagnoseRdwVariants.ts e não é versionado.";

/** Campos de um carro do diagnóstico no resumo compacto versionado. */
export function compactDiagnosisCar(car: CarDiagnosis) {
  const candidates = Array.isArray(car.candidates) ? car.candidates : [];
  const compatible = candidates.filter((c) => c.compatible);
  return {
    id: car.id,
    brand: car.brand,
    model: car.model,
    catalog: car.catalog,
    state: car.state,
    reason: car.reason,
    confirmedFields: car.confirmedFields,
    compatibleCandidates: compatible.map((c) => {
      const out: Record<string, unknown> = {
        handelsbenaming: c.handelsbenaming,
        typeApproval: c.typeApproval,
        variant: c.variant,
        uitvoering: c.uitvoering,
        dimensionsMm: c.dimensionsMm,
        maxPowerHp: c.maxPowerHp,
        fuelTypes: c.fuelTypes,
        firstRegMin: c.firstRegMin,
        firstRegMax: c.firstRegMax,
      };
      // Só divergências significativas (> 10 mm ou em falta), como no resumo já versionado.
      const significant = (c.dimensionDiffs ?? []).filter(
        (d) => d.catalog != null && (d.rdw == null || d.deltaMm == null || Math.abs(d.deltaMm) > 10),
      );
      if (significant.length > 0) out.dimensionDiffs = significant;
      return out;
    }),
    candidateCounts: {
      total: candidates.length,
      compatible: compatible.length,
      baseModel: candidates.filter((c) => c.checks?.baseModel).length,
    },
  };
}

export function buildDiagnosisSummary(report: { generatedAt: string; cars: CarDiagnosis[] }) {
  const results = report.cars ?? [];
  const byState: Record<string, number> = {};
  for (const r of results) byState[r.state] = (byState[r.state] ?? 0) + 1;
  const byBrand: Record<string, Record<string, number>> = {};
  for (const r of results) { byBrand[r.brand] ??= {}; byBrand[r.brand][r.state] = (byBrand[r.brand][r.state] ?? 0) + 1; }
  return {
    generatedAt: report.generatedAt,
    summary: { total: results.length, byState, byBrand },
    note: DIAGNOSIS_SUMMARY_NOTE,
    cars: results.map(compactDiagnosisCar),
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

  const fullPath = path.join(process.cwd(), "data/sources/rdw-variant-diagnosis-v2.json");
  const summaryPath = path.join(process.cwd(), "data/sources/rdw-variant-diagnosis-v2-summary.json");
  const mdPath = path.join(process.cwd(), "docs/rdw-variant-diagnosis-v2.md");

  // Execuções filtradas (--ids/--limit) fazem merge com o diagnóstico completo existente
  // em vez de o substituir; a ordem segue o catálogo público.
  let mergedResults = results;
  if ((ids || limit) && fs.existsSync(fullPath)) {
    const existing = readJson<{ cars?: CarDiagnosis[] }>(fullPath).cars ?? [];
    const byId = new Map(existing.map((c) => [c.id, c]));
    for (const r of results) byId.set(r.id, r);
    const order = new Map(catalog.map((c, i) => [c.id, i]));
    mergedResults = [...byId.values()].sort(
      (a, b) => (order.get(a.id) ?? Number.MAX_SAFE_INTEGER) - (order.get(b.id) ?? Number.MAX_SAFE_INTEGER),
    );
  }

  const byState: Record<string, number> = {};
  for (const r of mergedResults) byState[r.state] = (byState[r.state] ?? 0) + 1;
  const byBrand: Record<string, Record<string, number>> = {};
  for (const r of mergedResults) { byBrand[r.brand] ??= {}; byBrand[r.brand][r.state] = (byBrand[r.brand][r.state] ?? 0) + 1; }
  const summary = { total: mergedResults.length, byState, byBrand };
  const report = { generatedAt: new Date().toISOString(), summary, cars: mergedResults };
  writeJson(fullPath, report);
  ensureDir(path.dirname(mdPath));
  fs.writeFileSync(mdPath, toMarkdown(report), "utf8");
  fs.writeFileSync(summaryPath, JSON.stringify(buildDiagnosisSummary(report)) + "\n", "utf8");
  console.log("\nSUMMARY " + JSON.stringify(summary));
  console.log("Wrote data/sources/rdw-variant-diagnosis-v2.json, data/sources/rdw-variant-diagnosis-v2-summary.json and docs/rdw-variant-diagnosis-v2.md");
}

const isMain = typeof process !== "undefined" && process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) main().catch((e) => { console.error(e); process.exit(1); });
