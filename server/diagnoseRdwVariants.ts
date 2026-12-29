import fs from "node:fs";
import path from "node:path";
import { vehicleIdentity, modelsCompatible, sameBaseModel, versionCompatible, fuelCompatible, dimensionDeltaMm, normBrand, stripBrandPrefix, normText } from "./vehicleIdentity.ts";

type Json = Record<string, any>;

const API = "https://opendata.rdw.nl/resource";
const UA = "axis3d-open-homologation-diagnosis/0.1";
const CACHE_DIR = path.join(process.cwd(), ".cache/rdw-variants");

function sleep(ms: number) { return new Promise((r) => setTimeout(r, ms)); }
function ensureDir(p: string) { fs.mkdirSync(p, { recursive: true }); }
function readJson<T>(p: string): T { return JSON.parse(fs.readFileSync(p, "utf8")); }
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

interface CatalogCar {
  id: string; brand: string; model: string; year?: number; powerHp?: number | null;
  fuelType?: string | null; bodyStyle?: string | null; version?: string | null;
  versionNote?: string | null; dimensions?: { lengthMm?: number; widthMm?: number; heightMm?: number; wheelbaseMm?: number | null };
  astraMatch?: any; dataConfidence?: string; typeApproval?: string | null;
}

interface RdwBaseRow {
  kenteken: string; merk: string; handelsbenaming: string; typegoedkeuringsnummer?: string; variant?: string; uitvoering?: string;
  lengte?: string; breedte?: string; hoogte_voertuig?: string; wielbasis?: string;
  massa_ledig_voertuig?: string; massa_rijklaar?: string; toegestane_maximum_massa_voertuig?: string;
  aantal_deuren?: string; aantal_zitplaatsen?: string; maximale_constructiesnelheid?: string;
  datum_eerste_toelating?: string; europese_voertuigcategorie?: string;
}
interface RdwFuelRow {
  kenteken?: string; brandstof_volgnummer?: string; brandstof_omschrijving?: string;
  nettomaximumvermogen?: string; netto_max_vermogen_elektrisch?: string;
  nominaal_continu_maximumvermogen?: string; max_vermogen_15_minuten?: string;
  elektrisch_verbruik_enkel_elektrisch_wltp?: string; actie_radius_enkel_elektrisch_wltp?: string;
  elektrisch_verbruik_extern_opladen_wltp?: string; actie_radius_extern_opladen_wltp?: string;
  brandstof_verbruik_gecombineerd_wltp?: string; emissie_co2_gecombineerd_wltp?: string;
  klasse_hybride_elektrisch_voertuig?: string;
}

interface CandidateGroup {
  key: string;
  merk: string;
  handelsbenaming: string;
  typeApproval: string | null;
  variant: string | null;
  dimensionsMm: { lengthMm: number | null; widthMm: number | null; heightMm: number | null; wheelbaseMm: number | null };
  count: number;
  sampleKentekens: string[];
  fuelSample: RdwFuelRow[] | null;
  fuelSampleKenteken: string | null;
}

interface GroupEval {
  groupKey: string;
  merk: string;
  handelsbenaming: string;
  typeApproval: string | null;
  variant: string | null;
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
  reasons: string[];
}

interface CarDiagnosis {
  id: string;
  brand: string;
  model: string;
  catalog: { year?: number; powerHp?: number | null; fuelType?: string | null; version?: string | null; versionNote?: string | null; dimensionsMm?: CatalogCar["dimensions"] };
  query: { where: string; totalRows: number; groups: number };
  state: "confirmado" | "ambiguo" | "sem_registo" | "conflito";
  reason: string;
  confirmedFields: Record<string, { value: any; evidence: string }>;
  candidates: GroupEval[];
  notes: string[];
}

function buildWhere(car: CatalogCar): string {
  const b = car.brand.toUpperCase().replace(/'/g, "''");
  // Use base model token for LIKE to be broad, then filter precisely.
  const ident = vehicleIdentity(car.brand, car.model);
  const base = ident.baseTokens[0] || normText(car.model).split(" ")[0] || car.model.toUpperCase();
  const like = base.replace(/'/g, "''");
  return `merk='${b}' AND handelsbenaming like '%${like}%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL`;
}

function taBase(ta: string | null | undefined): string | null {
  if (!ta) return null;
  const v = String(ta).trim();
  const m = v.match(/^(e\d+\*[\w/]+\*\d{5})(?:\*\d+)?(?:-.*)?$/i);
  return m ? m[1].toLowerCase() : v.toLowerCase();
}

function groupRows(rows: RdwBaseRow[]): CandidateGroup[] {
  const map = new Map<string, CandidateGroup>();
  for (const r of rows) {
    const dims = {
      lengthMm: toInt(r.lengte) != null ? toInt(r.lengte)! * 10 : null,
      widthMm: toInt(r.breedte) != null ? toInt(r.breedte)! * 10 : null,
      heightMm: toInt(r.hoogte_voertuig) != null ? toInt(r.hoogte_voertuig)! * 10 : null,
      wheelbaseMm: toInt(r.wielbasis) != null ? toInt(r.wielbasis)! * 10 : null,
    };
    // Agrupar por TA base + variante + medidas + nome comercial (mantém extensões visíveis no sample)
    const key = [normBrand(r.merk), normText(r.handelsbenaming), taBase(r.typegoedkeuringsnummer) ?? "", (r.variant ?? "").toUpperCase(), dims.lengthMm, dims.widthMm, dims.heightMm, dims.wheelbaseMm].join("|");
    const g = map.get(key);
    if (g) { g.count++; if (g.sampleKentekens.length < 3 && !g.sampleKentekens.includes(r.kenteken)) g.sampleKentekens.push(r.kenteken); }
    else map.set(key, { key, merk: r.merk, handelsbenaming: r.handelsbenaming, typeApproval: r.typegoedkeuringsnummer ?? null, variant: r.variant ?? null, dimensionsMm: dims, count: 1, sampleKentekens: [r.kenteken], fuelSample: null, fuelSampleKenteken: null });
  }
  return [...map.values()].sort((a,b)=> b.count-a.count || (a.variant||'').localeCompare(b.variant||'') || (a.typeApproval||'').localeCompare(b.typeApproval||''));
}

function extractMaxPowerKw(fuelRows: RdwFuelRow[]): { maxKw: number | null; continuousKw: number | null; fuelTypes: string[]; hybridClass: string | null } {
  const fuelTypes = fuelRows.map((f) => f.brandstof_omschrijving ?? 'unknown');
  let maxKw: number | null = null;
  let continuousKw: number | null = null;
  let hybridClass: string | null = null;
  for (const f of fuelRows) {
    const desc = (f.brandstof_omschrijving ?? '').toLowerCase();
    const isElec = desc.includes('elektr');
    const candidates: Array<number | null> = [];
    if (isElec) {
      candidates.push(toNum(f.netto_max_vermogen_elektrisch));
      candidates.push(toNum(f.nettomaximumvermogen));
      const cont = toNum(f.nominaal_continu_maximumvermogen);
      if (cont != null) continuousKw = continuousKw == null ? cont : Math.max(continuousKw, cont);
    } else {
      candidates.push(toNum(f.nettomaximumvermogen));
    }
    for (const c of candidates) if (c != null) maxKw = maxKw == null ? c : Math.max(maxKw, c);
    if (f.klasse_hybride_elektrisch_voertuig) hybridClass = String(f.klasse_hybride_elektrisch_voertuig);
  }
  return { maxKw, continuousKw, fuelTypes, hybridClass };
}

function fuelCompatibleLocal(catalogFuel: string | null | undefined, fuelTypes: string[], hybridClass: string | null): boolean | "unknown" {
  const fuel = (catalogFuel ?? '').toUpperCase();
  const types = fuelTypes.map((t) => (t ?? '').toLowerCase());
  const hasElec = types.some((t) => t.includes('elektr'));
  const hasComb = types.some((t) => t.includes('benz') || t.includes('diesel') || t.includes('lpg') || t.includes('cng') || t.includes('waterstof'));
  const hc = (hybridClass ?? '').toUpperCase();
  if (types.length === 0) return 'unknown';
  if (fuel === 'EV') return hasElec && !hasComb;
  if (fuel === 'PHEV') return (hasElec && hasComb) || hc === 'OVC-HEV';
  if (fuel === 'HEV' || fuel === 'MHEV') {
    if (hc === 'NOVC-HEV' || hc === 'OVC-HEV') return true;
    if (hasElec && hasComb) return true; // NOVC-HEV reported as two fuels
    // pure combustion without hybrid class: pode ser NOVC-HEV mal reportado; não excluir
    if (hasComb && !hasElec) return 'unknown';
    return 'unknown';
  }
  if (fuel === 'PETROL') return types.some((t) => t.includes('benz')) && !hasElec && !hc;
  if (fuel === 'DIESEL') return types.some((t) => t.includes('diesel')) && !hasElec && !hc;
  return 'unknown';
}

function dimCheck(catalog: CatalogCar["dimensions"], dims: CandidateGroup["dimensionsMm"]): "match" | "close" | "conflict" | "unknown" {
  const pairs: Array<[number | undefined, number | null]> = [
    [catalog?.lengthMm, dims.lengthMm], [catalog?.widthMm, dims.widthMm], [catalog?.heightMm, dims.heightMm], [catalog?.wheelbaseMm, dims.wheelbaseMm ?? null],
  ];
  let compared = 0; let conflicts = 0; let matches = 0;
  for (const [a,b] of pairs) {
    const d = dimensionDeltaMm(a, b);
    if (d == null) continue;
    compared++;
    if (d <= 10) matches++;
    else conflicts++;
  }
  if (compared === 0) return "unknown";
  if (conflicts === 0) return "match";
  if (matches > 0 && conflicts > 0) return "close";
  return "conflict";
}

function evalGroup(car: CatalogCar, g: CandidateGroup): GroupEval {
  const carIdent = vehicleIdentity(car.brand, car.model);
  // RDW name: combine merk + handelsbenaming, but handelsbenaming may repeat brand
  const rdwIdent = vehicleIdentity(g.merk, g.handelsbenaming);
  // For RDW, handelsbenaming sometimes IS the full name (e.g. "IX3 50 XDRIVE"); brand is separate.
  // Also try with brand-prefixed name for robustness.
  const rdwIdent2 = vehicleIdentity(g.merk, `${g.merk} ${g.handelsbenaming}`);

  const baseOk = sameBaseModel(carIdent, rdwIdent) || sameBaseModel(carIdent, rdwIdent2);
  // version: if car has version tokens, require compatibility
  const versionOk = !baseOk ? false : (versionCompatible(carIdent, rdwIdent) || versionCompatible(carIdent, rdwIdent2));

  const reasons: string[] = [];
  if (!baseOk) reasons.push(`modelo base diferente: catálogo="${carIdent.baseKey}" rdw="${rdwIdent.baseKey}"`);
  if (baseOk && versionOk === false) reasons.push(`versão incompatível: catálogo="${carIdent.versionTokens.join(' ')}" rdw="${rdwIdent.versionTokens.join(' ')}"`);

  const { maxKw, continuousKw, fuelTypes, hybridClass } = g.fuelSample ? extractMaxPowerKw(g.fuelSample) : { maxKw: null, continuousKw: null, fuelTypes: [] as string[], hybridClass: null as string | null };
  const maxHp = maxKw != null ? Math.round(maxKw * 1.35962 * 10) / 10 : null;

  const fuelOk = g.fuelSample ? fuelCompatibleLocal(car.fuelType, fuelTypes, hybridClass) : "unknown";
  if (fuelOk === false) reasons.push(`motorização incompatível: catálogo=${car.fuelType} rdw=[${fuelTypes.join(', ')}]`);

  let powerOk: boolean | "skip" | "unknown" = "unknown";
  const fuel = (car.fuelType ?? '').toUpperCase();
  const isHybrid = fuel === 'HEV' || fuel === 'PHEV' || fuel === 'MHEV';
  if (isHybrid) { powerOk = "skip"; }
  else if (typeof car.powerHp === 'number' && maxKw != null) {
    const hp = maxKw * 1.35962;
    powerOk = Math.abs(hp - car.powerHp) <= 3;
    if (!powerOk) reasons.push(`potência incompatível: catálogo=${car.powerHp}cv rdw=${hp.toFixed(1)}cv (${maxKw}kW máx)`);
  } else {
    powerOk = "unknown";
  }

  const dims = dimCheck(car.dimensions, g.dimensionsMm);
  if (dims === "conflict") reasons.push(`dimensões em conflito (>10mm em todos os campos comparados)`);

  // compatible = base+version ok AND fuel not false AND power not false. dims conflict alone does not exclude if other evidence weak? 
  // Prompt: "As medidas servem para confirmar (tolerância de 10 mm), não para escolher sozinhas." and "Filtrar candidatas por: modelo base, versão, motorização e, em elétricos e combustão, potência..."
  const compatible = baseOk && versionOk !== false && fuelOk !== false && powerOk !== false;
  if (compatible && dims === "conflict") reasons.push(`aviso: dimensões não confirmam (possível outra geração/variante)`);

  return {
    groupKey: g.key, merk: g.merk, handelsbenaming: g.handelsbenaming, typeApproval: g.typeApproval, variant: g.variant,
    dimensionsMm: g.dimensionsMm, count: g.count, sampleKenteken: g.fuelSampleKenteken,
    fuelTypes, hybridClass, maxPowerKw: maxKw, maxPowerHp: maxHp, continuousPowerKw: continuousKw,
    checks: { baseModel: baseOk, version: (carIdent.versionTokens.length===0 || rdwIdent.versionTokens.length===0) ? "unknown" : versionOk, fuel: fuelOk, power: powerOk, dimensions: dims },
    compatible, reasons,
  };
}

function confirmedFieldsFrom(groups: GroupEval[]): Record<string, { value: any; evidence: string }> {
  const compat = groups.filter(g => g.compatible);
  const src = compat.length > 0 ? compat : groups;
  const out: Record<string, { value: any; evidence: string }> = {};
  const same = <T>(vals: T[]) => vals.length > 0 && vals.every(v => JSON.stringify(v) === JSON.stringify(vals[0]));
  const ta = src.map(g => g.typeApproval).filter(Boolean);
  if (same(ta)) out.typeApproval = { value: ta[0], evidence: `${ta.length} grupo(s) compatível(eis) com o mesmo type-approval` };
  const variant = src.map(g => g.variant).filter(Boolean);
  if (same(variant)) out.variant = { value: variant[0], evidence: `${variant.length} grupo(s) compatível(eis) com a mesma variant` };
  for (const k of ["lengthMm","widthMm","heightMm","wheelbaseMm"] as const) {
    const vals = src.map(g => (g.dimensionsMm as any)[k]).filter((v:any)=>typeof v==='number');
    if (same(vals)) out[k] = { value: vals[0], evidence: `${vals.length} grupo(s) compatível(eis) com o mesmo ${k}` };
  }
  return out;
}

async function diagnoseCar(car: CatalogCar): Promise<CarDiagnosis> {
  const where = buildWhere(car);
  const qKey = `q-${slug(car.id)}.json`;
  const baseUrl = `${API}/m9d7-ebf2.json?$where=${encodeURIComponent(where)}&$limit=500`;
  let rows: RdwBaseRow[] = [];
  let fetchError: string | null = null;
  try {
    const first = await cached<RdwBaseRow[]>(qKey, baseUrl);
    rows = [...first];
    // paginação simples (raro >500)
    let offset = 500;
    while (first.length === 500 && offset < 5000) {
      const pageKey = `q-${slug(car.id)}-p${offset}.json`;
      const page = await cached<RdwBaseRow[]>(pageKey, baseUrl + `&$offset=${offset}`);
      rows.push(...page);
      if (page.length < 500) break;
      offset += 500;
    }
  } catch (e: any) {
    fetchError = e?.message || String(e);
    rows = [];
  }

  const groups = groupRows(rows);
  for (const g of groups) {
    const kenteken = g.sampleKentekens[0];
    g.fuelSampleKenteken = kenteken ?? null;
    if (!kenteken) { g.fuelSample = []; continue; }
    const fuelUrl = `${API}/8ys7-d773.json?kenteken=${encodeURIComponent(kenteken)}`;
    try { g.fuelSample = await cached<RdwFuelRow[]>(`fuel-${kenteken}.json`, fuelUrl); }
    catch { g.fuelSample = []; }
  }

  const evals = groups.map(g => evalGroup(car, g));
  const compatible = evals.filter(e => e.compatible);
  const confirmed = confirmedFieldsFrom(evals);

  // Famílias distintas = TA base + variante + nome comercial normalizado
  const familyKey = (e: GroupEval) => [taBase(e.typeApproval) ?? '', (e.variant ?? '').toUpperCase(), normText(e.handelsbenaming)].join('|');
  const families = new Map<string, GroupEval[]>();
  for (const c of compatible) { const k = familyKey(c); const arr = families.get(k) ?? []; arr.push(c); families.set(k, arr); }
  const familyList = [...families.entries()];

  let state: CarDiagnosis["state"];
  let reason: string;
  if (fetchError) { state = "sem_registo"; reason = `erro ao consultar RDW: ${fetchError}`; }
  else if (rows.length === 0) { state = "sem_registo"; reason = "nenhum registo RDW encontrado para o modelo base"; }
  else if (compatible.length === 0) { state = "conflito"; reason = `existem ${evals.length} grupo(s) RDW mas nenhum compatível com versão/motorização/potência`; }
  else if (familyList.length === 1) {
    const rep = familyList[0][1][0];
    state = "confirmado";
    reason = `uma única família compatível: ${rep.handelsbenaming} variant=${rep.variant ?? "?"} taBase=${taBase(rep.typeApproval) ?? "?"} (${familyList[0][1].length} grupo(s)/extensões)`;
  }
  else {
    state = "ambiguo";
    reason = `${familyList.length} famílias compatíveis (${compatible.length} grupos); falta evidência para escolher variante única`;
  }

  return {
    id: car.id, brand: car.brand, model: car.model,
    catalog: { year: car.year, powerHp: car.powerHp, fuelType: car.fuelType, version: car.version, versionNote: car.versionNote, dimensionsMm: car.dimensions },
    query: { where, totalRows: rows.length, groups: groups.length },
    state, reason, confirmedFields: confirmed, candidates: evals, notes: [],
  };
}

function toMarkdown(report: { generatedAt: string; summary: any; cars: CarDiagnosis[] }): string {
  const L: string[] = [];
  L.push(`# Diagnóstico RDW (variantes)`);
  L.push('');
  L.push(`Gerado: ${report.generatedAt}`);
  L.push('');
  L.push(`## Resumo`);
  L.push('');
  L.push(`- Total: ${report.summary.total}`);
  L.push(`- confirmado: ${report.summary.confirmado}`);
  L.push(`- ambiguo: ${report.summary.ambiguo}`);
  L.push(`- sem_registo: ${report.summary.sem_registo}`);
  L.push(`- conflito: ${report.summary.conflito}`);
  L.push('');
  L.push(`## Casos ambíguos / conflito / sem registo`);
  L.push('');
  for (const car of report.cars.filter(c => c.state !== 'confirmado')) {
    L.push(`### ${car.id} — ${car.brand} ${car.model} [${car.state}]`);
    L.push('');
    L.push(`- Catálogo: ${car.catalog.powerHp ?? '?'} cv, ${car.catalog.fuelType ?? '?'}, dims ${JSON.stringify(car.catalog.dimensionsMm ?? {})}`);
    L.push(`- Motivo: ${car.reason}`);
    L.push(`- Query: \`${car.query.where}\` (${car.query.totalRows} linhas, ${car.query.groups} grupos)`);
    const compat = car.candidates.filter(c=>c.compatible);
    const show = (compat.length ? compat : car.candidates).slice(0, 12);
    for (const c of show) {
      L.push(`  - ${c.compatible ? '✅' : '❌'} ${c.handelsbenaming} | variant=${c.variant ?? '?'} ta=${c.typeApproval ?? '?'} | ${c.dimensionsMm.lengthMm}x${c.dimensionsMm.widthMm}x${c.dimensionsMm.heightMm} wb=${c.dimensionsMm.wheelbaseMm ?? '?'} | ${c.maxPowerKw ?? '?'}kW/${c.maxPowerHp ?? '?'}cv cont=${c.continuousPowerKw ?? '?'}kW | fuel=[${c.fuelTypes.join(',')}] | ${c.reasons.join('; ') || 'compatível'}`);
    }
    L.push('');
  }
  L.push(`## Confirmados`);
  L.push('');
  for (const car of report.cars.filter(c => c.state === 'confirmado')) {
    const c = car.candidates.find(x=>x.compatible)!;
    L.push(`- ${car.id}: ${c.handelsbenaming} variant=${c.variant ?? '?'} ta=${c.typeApproval ?? '?'} (${c.maxPowerHp ?? '?'}cv, ${c.fuelTypes.join(',')})`);
  }
  L.push('');
  return L.join('\n');
}

async function main() {
  const args = process.argv.slice(2);
  const limitArg = args.find(a=>a.startsWith('--limit='));
  const idsArg = args.find(a=>a.startsWith('--ids='));
  const limit = limitArg ? Number(limitArg.split('=')[1]) : null;
  const ids = idsArg ? new Set(idsArg.split('=')[1].split(',').map(s=>s.trim()).filter(Boolean)) : null;

  ensureDir(CACHE_DIR);
  const catalog = readJson<CatalogCar[]>(path.join(process.cwd(), 'public/data/veiculos-abertos.json'));
  let cars = catalog;
  if (ids) cars = cars.filter(c => ids.has(c.id));
  if (limit) cars = cars.slice(0, limit);

  const results: CarDiagnosis[] = [];
  for (let i=0; i<cars.length; i++) {
    const car = cars[i];
    console.log(`[${i+1}/${cars.length}] ${car.id}`);
    try {
      const d = await diagnoseCar(car);
      results.push(d);
      console.log(`  -> ${d.state}: ${d.reason}`);
    } catch (e: any) {
      results.push({ id: car.id, brand: car.brand, model: car.model, catalog: { year: car.year, powerHp: car.powerHp, fuelType: car.fuelType, version: car.version, versionNote: car.versionNote, dimensionsMm: car.dimensions }, query: { where: '', totalRows: 0, groups: 0 }, state: 'sem_registo', reason: `erro: ${e?.message||e}`, confirmedFields: {}, candidates: [], notes: [] });
      console.log(`  -> erro: ${e?.message||e}`);
    }
  }

  const summary = {
    total: results.length,
    confirmado: results.filter(r=>r.state==='confirmado').length,
    ambiguo: results.filter(r=>r.state==='ambiguo').length,
    sem_registo: results.filter(r=>r.state==='sem_registo').length,
    conflito: results.filter(r=>r.state==='conflito').length,
  };
  const report = { generatedAt: new Date().toISOString(), summary, cars: results };
  writeJson(path.join(process.cwd(), 'data/sources/rdw-variant-diagnosis.json'), report);
  fs.writeFileSync(path.join(process.cwd(), 'docs/rdw-variant-diagnosis.md'), toMarkdown(report), 'utf8');
  console.log('\nSUMMARY', JSON.stringify(summary));
  console.log('Wrote data/sources/rdw-variant-diagnosis.json and docs/rdw-variant-diagnosis.md');
}
main().catch(e=>{ console.error(e); process.exit(1); });
