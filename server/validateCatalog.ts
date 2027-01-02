/**
 * Validação do catálogo público + curadoria + relatório ASTRA + crawler em bruto.
 *
 * - `validatePublicCatalog()` é pura (testável): devolve `{ errors, warnings, stats }`.
 * - A CLI escreve `data/sources/validation-report.json`, `docs/estado-dados.md` e sai
 *   com código 1 se houver erros.
 *
 * Uso:
 *   npm run dados:validar
 *   npm run dados:validar -- --check   (não escreve ficheiros)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ALLOWED_ENTRY_KEYS,
  DIM_KEYS,
  PUBLIC_ENTRY_FIELDS,
  computeDataConfidence,
  isDefaultDims,
  isRealCrawlerCandidate,
} from './publishCatalog.ts';
import { versionNoteDeclaresWltpInterval } from '../src/lib/pageWltp.ts';
import type { CatalogEntryJson, Curation, CurationAstraMatch, DataConfidence } from './publishCatalog.ts';
import type { CrossCheckRow } from './crossCheckAstra.ts';

export const VALID_FUELS = ['EV', 'PHEV', 'HEV', 'Petrol', 'Diesel'] as const;
export const VALID_BODIES = ['Sedan', 'SUV', 'Hatchback', 'Estate', 'Coupe', 'Van', 'Cabrio'] as const;
export const VALID_CONFIDENCE: readonly DataConfidence[] = ['high', 'medium', 'low', 'needs_review', 'unverified'];
export const VALID_ASTRA_METHODS = ['ta_and_variant', 'ta_only', 'name_fallback', 'unmatched'] as const;
export const VALID_EXCLUSION_CATEGORIES = ['non_vehicle_page', 'invalid_name', 'duplicate_entry', 'unverified_dims'] as const;
export const VALID_OVERRIDE_CONFIDENCE = ['high', 'medium', 'low'] as const;

const REQUIRED_ENTRY_KEYS = [
  'id',
  'brand',
  'model',
  'year',
  'priceEur',
  'powerHp',
  'fuelType',
  'bodyStyle',
  'weightKg',
  'dimensions',
  'estimated',
  'source',
  'updatedAt',
  'astraMatch',
  'dataConfidence',
] as const;

const FORBIDDEN_BY_OVERRIDE = ['id', 'priceEur', 'astraMatch', 'dataConfidence', 'source', 'sourceUrl', 'updatedAt'];
const NON_VEHICLE_NAME_RE = /\b(MODELOS|COMPARAR|VERS[ÕO]ES|DESEMPENHO|EXPERI[ÊE]NCIA|HERAN[ÇC]A|BLACKYARD|SIMULAR|PRE[ÇC]OS)\b/;

const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;

type Json = Record<string, unknown>;

function isPlainObject(v: unknown): v is Json {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function isFiniteNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

function isHttpUrl(v: unknown): boolean {
  if (typeof v !== 'string') return false;
  try {
    const u = new URL(v);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

function isValidIsoDate(v: unknown): boolean {
  return typeof v === 'string' && v.trim().length > 0 && !Number.isNaN(Date.parse(v));
}

/** JSON com chaves ordenadas (comparação estável de objetos pequenos). */
export function stableStringify(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map((x) => stableStringify(x)).join(',')}]`;
  if (v && typeof v === 'object') {
    const obj = v as Record<string, unknown>;
    const keys = Object.keys(obj)
      .filter((k) => obj[k] !== undefined)
      .sort();
    return `{${keys.map((k) => `${JSON.stringify(k)}:${stableStringify(obj[k])}`).join(',')}}`;
  }
  return JSON.stringify(v);
}

function normAstraMatch(m: unknown): CurationAstraMatch | null {
  if (!isPlainObject(m)) return null;
  const out: CurationAstraMatch = {
    method: m.method as CurationAstraMatch['method'],
    typeApprovalBase: (m.typeApprovalBase as string | null) ?? null,
    matchedName: (m.matchedName as string | null) ?? null,
    matchedVariant: (m.matchedVariant as string | null) ?? null,
    strictVariant: !!m.strictVariant,
    conflicts: typeof m.conflicts === 'number' ? m.conflicts : 0,
  };
  if (typeof m.note === 'string' && m.note.length > 0) out.note = m.note;
  return out;
}

function expectedAstraMatch(row: CrossCheckRow, astraNote?: string): CurationAstraMatch {
  if (row.matchMethod === 'unmatched') {
    return {
      method: 'unmatched',
      typeApprovalBase: null,
      matchedName: null,
      matchedVariant: null,
      strictVariant: false,
      conflicts: 0,
      ...(astraNote ? { note: astraNote } : {}),
    };
  }
  return {
    method: row.matchMethod,
    typeApprovalBase: row.typeApprovalBase ?? null,
    matchedName: row.matchedName ?? null,
    matchedVariant: row.matchedVariant ?? null,
    strictVariant: !!row.tasStrictVariantMatched,
    conflicts: Array.isArray(row.conflicts) ? row.conflicts.length : 0,
    ...(astraNote ? { note: astraNote } : {}),
  };
}

function validateAstraMatchShape(m: unknown, where: string, errors: string[], allowUnmatched: boolean): void {
  if (!isPlainObject(m)) {
    errors.push(`${where}: astraMatch não é objeto`);
    return;
  }
  if (!(VALID_ASTRA_METHODS as readonly string[]).includes(String(m.method))) {
    errors.push(`${where}: astraMatch.method inválido (${String(m.method)})`);
  }
  if (!allowUnmatched && m.method === 'unmatched') errors.push(`${where}: astraMatch.method não pode ser unmatched`);
  for (const k of ['typeApprovalBase', 'matchedName', 'matchedVariant']) {
    if (!(k in m) || (m[k] !== null && typeof m[k] !== 'string')) errors.push(`${where}: astraMatch.${k} tem de ser string ou null`);
  }
  if (typeof m.strictVariant !== 'boolean') errors.push(`${where}: astraMatch.strictVariant tem de ser booleano`);
  if (!Number.isInteger(m.conflicts) || (m.conflicts as number) < 0) errors.push(`${where}: astraMatch.conflicts tem de ser inteiro >= 0`);
  if ('note' in m && m.note !== undefined && (typeof m.note !== 'string' || !m.note.trim())) {
    errors.push(`${where}: astraMatch.note tem de ser texto não vazio`);
  }
  if (m.method === 'unmatched' && ((m.conflicts as number) ?? 0) !== 0) errors.push(`${where}: unmatched com conflicts != 0`);
}

export interface CrawlerValidationReport {
  generatedAt: string;
  total: number;
  issues: Record<string, unknown[]>;
  counts: Record<string, number>;
}

/** Validação do crawler em bruto (`data/sources/veiculos.json`), como em `validation-report.json`. */
export function buildCrawlerValidationReport(rawList: CatalogEntryJson[], generatedAt: string): CrawlerValidationReport {
  const report: CrawlerValidationReport = {
    generatedAt,
    total: rawList.length,
    issues: {
      junkName: [],
      defaultDims: [],
      dupIds: [],
      dupName: [],
      badDims: [],
      missingBrand: [],
      badYear: [],
      inconsistent: [],
    },
    counts: {},
  };
  const norm = (s: unknown) =>
    String(s ?? '')
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, ' ')
      .trim();
  const seenIds = new Set<string>();
  const seenNames = new Map<string, string>();
  const junkRe = /(CAMPANHA|PROMO|AVALIACOES|UPGRADES|DIVIRTA|VISAO GERAL|STORIES OF PROGRESS|E POWER$|COMPETICAO|CONCESSION|CONFIGURADOR|TEST DRIVE|OFERTAS|SERVICO|SERVICE$)/i;

  for (const x of rawList) {
    const name = norm(`${x.brand ?? ''} ${x.model ?? ''}`);
    if (seenIds.has(x.id)) report.issues.dupIds.push(x.id);
    else seenIds.add(x.id);
    if (seenNames.has(name)) report.issues.dupName.push({ id: x.id, dupOf: seenNames.get(name), name });
    else seenNames.set(name, x.id);
    if (!x.brand || !norm(x.brand)) report.issues.missingBrand.push(x.id);
    if (junkRe.test(name) || /DIVIRTA-SE|VIS.O GERAL|E-POWER|H.BRID/.test(String(x.model ?? ''))) {
      report.issues.junkName.push({ id: x.id, name: `${x.brand} ${x.model}` });
    }
    const d = x.dimensions ?? {};
    if (isDefaultDims(d)) report.issues.defaultDims.push(x.id);
    const L = d.lengthMm;
    const W = d.widthMm;
    const H = d.heightMm;
    const WB = d.wheelbaseMm;
    const hasAny = [L, W, H, WB].some((n) => typeof n === 'number');
    if (hasAny) {
      const bad: string[] = [];
      if (L != null && (L < 2500 || L > 6000)) bad.push(`lengthMm=${L}`);
      if (W != null && (W < 1400 || W > 2200)) bad.push(`widthMm=${W}`);
      if (H != null && (H < 1200 || H > 2100)) bad.push(`heightMm=${H}`);
      if (WB != null && (WB < 1800 || WB > 4500)) bad.push(`wheelbaseMm=${WB}`);
      if (L != null && WB != null && WB >= L) bad.push('wheelbase>=length');
      if (L != null && W != null && W > L) bad.push('width>length');
      if (H != null && W != null && H > W && H > 2000) bad.push('heightSuspicious');
      if (L != null && W != null && H != null && L * W * H < 5e9) bad.push('volumeTooSmall');
      if (bad.length) report.issues.badDims.push({ id: x.id, name: `${x.brand} ${x.model}`, dims: d, bad });
    }
    const yr = x.year;
    if (yr != null && (yr < 1990 || yr > 2030)) report.issues.badYear.push({ id: x.id, year: yr });
    if (x.fuelType && /EL.TRIC/i.test(String(x.fuelType)) && Number(x.co2Gkm) > 50) {
      report.issues.inconsistent.push({ id: x.id, issue: 'electricButCO2', fuel: x.fuelType, co2: x.co2Gkm });
    }
    if (x.rangeWltpKm != null && Number(x.rangeWltpKm) > 1200) {
      report.issues.inconsistent.push({ id: x.id, issue: 'rangeTooHigh', range: x.rangeWltpKm });
    }
    if (x.powerHp != null && (Number(x.powerHp) < 20 || Number(x.powerHp) > 2500)) {
      report.issues.inconsistent.push({ id: x.id, issue: 'powerOutlier', hp: x.powerHp });
    }
  }
  report.counts = Object.fromEntries(Object.entries(report.issues).map(([k, v]) => [k, v.length]));
  return report;
}

export interface RepeatedDimsGroup {
  key: string;
  ids: string[];
}

export interface ValidationStats {
  total: number;
  official: number;
  crawler: number;
  additions: number;
  excluded: number;
  exclusionsByCategory: Record<string, number>;
  confidence: Record<DataConfidence, number>;
  overrides: number;
  manualAstraIds: string[];
  confidenceNonHigh: string[];
  astraSummary: Record<string, unknown>;
  conflictRows: Array<{ id: string; deltas: string }>;
  rdwMatched: number;
  rdwDeltaOver10: Array<{ id: string; field: string; catalog: number; rdw: number; delta: number }>;
  rawTotal: number;
  rawCounts: Record<string, number>;
  rawJunkCandidate: number;
  candidates: number;
  candidatesExcluded: number;
  repeatedDims: RepeatedDimsGroup[];
  missingSpecs: Record<string, number>;
  yearEstimated: number;
  estimatedFuel: number;
}

export interface CatalogValidationInput {
  catalog: CatalogEntryJson[];
  mergedLocal?: CatalogEntryJson[] | null;
  report: { summary: Json; rows: CrossCheckRow[] };
  curation: Curation;
  rawList: CatalogEntryJson[];
  officialList: CatalogEntryJson[];
  rdwList?: Array<{ id: string; dimensionsMm?: Record<string, number | null> }>;
  rawReport?: CrawlerValidationReport;
}

export interface ValidationResult {
  errors: string[];
  warnings: string[];
  stats: ValidationStats;
}

/**
 * Valida o catálogo público contra as fontes, a curadoria e o relatório ASTRA.
 * Nunca altera os objetos recebidos.
 */
export function validatePublicCatalog(input: CatalogValidationInput): ValidationResult {
  const { catalog, report, curation, rawList, officialList } = input;
  const rdwList = input.rdwList ?? [];
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!Array.isArray(catalog) || catalog.length === 0) {
    errors.push('catálogo público vazio ou inválido');
  }
  if (!Array.isArray(report?.rows)) errors.push('relatório ASTRA sem rows');
  if (!Array.isArray(curation?.exclusions)) errors.push('curadoria sem exclusions');
  if (!isPlainObject(curation?.overrides)) errors.push('curadoria sem overrides');

  const rawIds = new Set(rawList.map((r) => r.id));
  const officialIds = new Set(officialList.map((o) => o.id));
  const additionIds = new Set<string>((curation?.additions ?? []).map((a) => String(a.id)));
  const catalogById = new Map<string, CatalogEntryJson>();
  const dimsKeyToIds = new Map<string, string[]>();

  /* ---------------- curadoria: exclusões ---------------- */
  const excludedIds = new Set<string>();
  const exclusionsByCategory: Record<string, number> = {};
  for (const ex of curation?.exclusions ?? []) {
    const where = `exclusão ${ex?.id ?? '?'}`;
    if (!ex || typeof ex.id !== 'string' || !ex.id.trim()) {
      errors.push('exclusão sem id');
      continue;
    }
    if (excludedIds.has(ex.id)) errors.push(`${where}: id duplicado nas exclusões`);
    excludedIds.add(ex.id);
    if (!(VALID_EXCLUSION_CATEGORIES as readonly string[]).includes(ex.category)) {
      errors.push(`${where}: categoria inválida (${ex.category})`);
    }
    exclusionsByCategory[ex.category] = (exclusionsByCategory[ex.category] ?? 0) + 1;
    if (typeof ex.reason !== 'string' || !ex.reason.trim()) errors.push(`${where}: sem reason`);
    if (typeof ex.evidence !== 'string' || !ex.evidence.trim()) errors.push(`${where}: sem evidence`);
    if (ex.sourceUrl != null && !isHttpUrl(ex.sourceUrl)) errors.push(`${where}: sourceUrl inválido`);
    if (officialIds.has(ex.id)) errors.push(`${where}: não é permitido excluir um id oficial`);
    else if (!rawIds.has(ex.id)) errors.push(`${where}: id inexistente nas fontes`);
    if (catalog.some((e) => e.id === ex.id)) errors.push(`${where}: id excluído ainda está no catálogo público`);
  }

  /* ---------------- catálogo: checks por entrada ---------------- */
  const confidence: Record<DataConfidence, number> = { high: 0, medium: 0, low: 0, needs_review: 0, unverified: 0 };
  const confidenceNonHigh: string[] = [];
  const missingSpecs: Record<string, number> = {
    powerHp: 0,
    weightKg: 0,
    rangeWltpKm: 0,
    consumptionValue: 0,
    typeApproval: 0,
    emptyKg: 0,
    maxPermissibleKg: 0,
    doors: 0,
    seats: 0,
    topSpeedKmh: 0,
    torqueNm: 0,
    batteryKwh: 0,
    bootLitres: 0,
    accel0to100S: 0,
    co2Gkm: 0,
  };
  let yearEstimated = 0;
  let estimatedFuel = 0;
  const nameSeen = new Map<string, string>();

  for (const e of catalog) {
    const where = `catálogo ${e?.id ?? '?'}`;
    if (!isPlainObject(e) || typeof e.id !== 'string' || !/^[a-z0-9][a-z0-9-]*$/.test(e.id)) {
      errors.push(`${where}: id inválido`);
      continue;
    }
    if (catalogById.has(e.id)) errors.push(`${where}: id duplicado`);
    catalogById.set(e.id, e);

    for (const key of Object.keys(e)) {
      if (!ALLOWED_ENTRY_KEYS.has(key)) errors.push(`${where}: campo desconhecido '${key}'`);
      if (/price|preco|preço/i.test(key) && key !== 'priceEur') errors.push(`${where}: campo de preço não permitido '${key}'`);
    }
    for (const key of REQUIRED_ENTRY_KEYS) {
      if (!(key in e)) errors.push(`${where}: campo obrigatório em falta '${key}'`);
    }

    const brand = String(e.brand ?? '');
    const model = String(e.model ?? '');
    if (!brand.trim()) errors.push(`${where}: brand vazio`);
    if (!model.trim()) errors.push(`${where}: model vazio`);
    if (brand !== brand.toUpperCase()) errors.push(`${where}: brand não está em MAIÚSCULAS`);
    if (model !== model.toUpperCase()) errors.push(`${where}: model não está em MAIÚSCULAS`);
    if (brand !== brand.trim() || model !== model.trim()) errors.push(`${where}: brand/model com espaços nas pontas`);
    if (NON_VEHICLE_NAME_RE.test(`${brand} ${model}`)) {
      errors.push(`${where}: nome de página institucional não permitido ('${brand} ${model}')`);
    }
    const fullName = `${brand} ${model}`;
    if (nameSeen.has(fullName)) errors.push(`${where}: nome duplicado (${fullName}) também em ${nameSeen.get(fullName)}`);
    else nameSeen.set(fullName, e.id);

    // Preços: nunca no público.
    if (e.priceEur !== null) errors.push(`${where}: priceEur tem de ser null (obtido ${JSON.stringify(e.priceEur)})`);

    // Origem/rastreabilidade.
    if (!officialIds.has(e.id) && !additionIds.has(e.id)) {
      if (!rawIds.has(e.id)) errors.push(`${where}: sem origem em official.json nem em veiculos.json`);
      else {
        const raw = rawList.find((r) => r.id === e.id);
        if (raw && raw.junkCandidate) errors.push(`${where}: origem marcada junkCandidate`);
        if (raw && raw.dimensions && isDefaultDims(raw.dimensions)) errors.push(`${where}: origem com dimensões placeholder`);
        if (raw && !isRealCrawlerCandidate(raw)) errors.push(`${where}: origem não é candidato crawler com medidas reais`);
      }
    }

    // Ano e enums.
    if (!Number.isInteger(e.year) || (e.year as number) < 1990 || (e.year as number) > 2030) {
      errors.push(`${where}: year inválido (${JSON.stringify(e.year)})`);
    }
    if (!(VALID_FUELS as readonly string[]).includes(String(e.fuelType))) errors.push(`${where}: fuelType inválido (${e.fuelType})`);
    if (!(VALID_BODIES as readonly string[]).includes(String(e.bodyStyle))) errors.push(`${where}: bodyStyle inválido (${e.bodyStyle})`);

    // Numéricos opcionais e limites.
    const optNum: Array<[string, number, number]> = [
      ['powerHp', 20, 2500],
      ['weightKg', 500, 4500],
      ['emptyKg', 400, 4500],
      ['maxPermissibleKg', 600, 6000],
      ['rangeWltpKm', 50, 1500],
      // O consumo de gasolina ponderado de um plug-in pode arredondar a zero.
      ['consumptionValue', e.fuelType === 'PHEV' && e.consumptionUnit === 'l/100 km' ? 0 : 0.5, 100],
      ['topSpeedKmh', 50, 450],
      ['torqueNm', 50, 2500],
      ['batteryKwh', 0.5, 300],
      ['bootLitres', 50, 4000],
      ['frunkLitres', 5, 500],
      ['chargeAcKw', 1, 50],
      ['chargeDcKw', 5, 600],
      ['charge10to80Min', 5, 600],
      ['co2Gkm', 0, 600],
      ['accel0to100S', 1, 30],
      ['widthWithMirrorsMm', 1500, 2800],
    ];
    for (const [key, min, max] of optNum) {
      const v = e[key];
      if (v === undefined || v === null) {
        if (key in missingSpecs) missingSpecs[key]++;
        continue;
      }
      if (!isFiniteNumber(v) || v < min || v > max) errors.push(`${where}: ${key} fora dos limites (${JSON.stringify(v)})`);
    }
    for (const key of ['doors', 'seats']) {
      const v = e[key];
      if (v === undefined || v === null) {
        if (key in missingSpecs) missingSpecs[key]++;
        continue;
      }
      if (!Number.isInteger(v) || (v as number) < 1 || (v as number) > 9) errors.push(`${where}: ${key} inválido (${JSON.stringify(v)})`);
    }
    if (e.consumptionUnit !== undefined && e.consumptionUnit !== null && !['kWh/100 km', 'l/100 km'].includes(String(e.consumptionUnit))) {
      errors.push(`${where}: consumptionUnit inválido (${e.consumptionUnit})`);
    }
    if (e.typeApproval !== undefined && e.typeApproval !== null) {
      if (typeof e.typeApproval !== 'string' || !/^e\d+\*/i.test(e.typeApproval)) errors.push(`${where}: typeApproval inválido (${e.typeApproval})`);
    }

    // Dimensões.
    const d = e.dimensions;
    if (!isPlainObject(d)) {
      errors.push(`${where}: dimensions em falta`);
    } else {
      for (const k of Object.keys(d)) {
        if (!(DIM_KEYS as readonly string[]).includes(k)) errors.push(`${where}: dimensions.${k} desconhecido`);
      }
      const bounds: Record<string, [number, number]> = {
        lengthMm: [2500, 6500],
        widthMm: [1300, 2300],
        heightMm: [1000, 2600],
        wheelbaseMm: [1400, 4500],
      };
      for (const k of DIM_KEYS) {
        const v = d[k];
        if (k === 'wheelbaseMm' && v === null) continue;
        if (!isFiniteNumber(v) || v <= 0) errors.push(`${where}: dimensions.${k} em falta/inválido`);
        else if (v < bounds[k][0] || v > bounds[k][1]) errors.push(`${where}: dimensions.${k} fora dos limites (${v})`);
      }
      if (isFiniteNumber(d.lengthMm) && isFiniteNumber(d.wheelbaseMm) && d.wheelbaseMm >= d.lengthMm) {
        errors.push(`${where}: wheelbase >= length`);
      }
      if (isFiniteNumber(d.lengthMm) && isFiniteNumber(d.widthMm) && d.widthMm > d.lengthMm) {
        errors.push(`${where}: width > length`);
      }
      if (isDefaultDims(d)) errors.push(`${where}: dimensões placeholder 4050/1800/1450/2430`);
      if (isFiniteNumber(d.lengthMm) && isFiniteNumber(d.widthMm) && isFiniteNumber(d.heightMm) && d.lengthMm * d.widthMm * d.heightMm < 5e9) {
        errors.push(`${where}: dimensões suspeitas (volume demasiado pequeno)`);
      }
    }

    // Estimados e verificação.
    if (!Array.isArray(e.estimated)) {
      errors.push(`${where}: estimated tem de ser array`);
    } else {
      for (const k of e.estimated) {
        if (typeof k !== 'string') errors.push(`${where}: estimated contém valor não textual`);
        else if (['lengthMm', 'widthMm', 'heightMm'].includes(k)) {
          errors.push(`${where}: dimensão '${k}' não pode estar em estimated`);
        }
      }
      if ((e.estimated as string[]).includes('year')) yearEstimated++;
      if ((e.estimated as string[]).includes('fuelType')) estimatedFuel++;
    }
    if (e.weightKg != null && e.emptyKg != null && isFiniteNumber(e.weightKg) && isFiniteNumber(e.emptyKg) && e.emptyKg > e.weightKg) {
      errors.push(`${where}: emptyKg > weightKg`);
    }
    if (e.weightKg != null && e.maxPermissibleKg != null && isFiniteNumber(e.weightKg) && isFiniteNumber(e.maxPermissibleKg) && e.weightKg > e.maxPermissibleKg) {
      errors.push(`${where}: weightKg > maxPermissibleKg`);
    }
    if (e.verification !== undefined) {
      if (!isPlainObject(e.verification)) errors.push(`${where}: verification tem de ser objeto`);
      else {
        for (const [k, v] of Object.entries(e.verification)) {
          if (!(DIM_KEYS as readonly string[]).includes(k)) errors.push(`${where}: verification.${k} desconhecido`);
          if (v !== 'verified' && v !== 'to_confirm') errors.push(`${where}: verification.${k} inválido (${String(v)})`);
        }
      }
    }

    // Fonte.
    if (typeof e.source !== 'string' || !e.source.trim()) errors.push(`${where}: source em falta`);
    if (e.sourceUrl != null) errors.push(`${where}: sourceUrl não entra no catálogo público`);
    if (!isValidIsoDate(e.updatedAt)) errors.push(`${where}: updatedAt inválido (${String(e.updatedAt)})`);

    // astraMatch + dataConfidence.
    validateAstraMatchShape(e.astraMatch, where, errors, true);
    const conf = String(e.dataConfidence);
    if (!(VALID_CONFIDENCE as readonly string[]).includes(conf)) {
      errors.push(`${where}: dataConfidence inválido (${conf})`);
    } else {
      confidence[conf as DataConfidence]++;
      if (conf !== 'high') confidenceNonHigh.push(e.id);
      const derived = computeDataConfidence(e.astraMatch as Record<string, unknown>);
      if (conf !== derived) errors.push(`${where}: dataConfidence '${conf}' != derivado '${derived}'`);
    }

    // Privacidade / termos proibidos.
    const serialized = JSON.stringify(e);
    if (EMAIL_RE.test(serialized)) errors.push(`${where}: contém email`);
    if (/(^|[^a-z])rdw([^a-z]|$)/i.test(serialized)) errors.push(`${where}: menciona RDW`);
    if (/open_homologation/i.test(serialized)) errors.push(`${where}: menciona entidade de origem (open_homologation)`);
    if ('vin' in e || /"vin"\s*:/i.test(serialized)) errors.push(`${where}: contém campo VIN`);
    if ('imageUrls' in e) errors.push(`${where}: contém imageUrls`);

    // Agrupamento para aviso de medidas repetidas.
    if (isPlainObject(d) && isFiniteNumber(d.lengthMm) && isFiniteNumber(d.widthMm) && isFiniteNumber(d.heightMm) && isFiniteNumber(d.wheelbaseMm)) {
      const key = `${d.lengthMm}/${d.widthMm}/${d.heightMm}/${d.wheelbaseMm}`;
      if (!dimsKeyToIds.has(key)) dimsKeyToIds.set(key, []);
      dimsKeyToIds.get(key)!.push(e.id);
    }
  }

  /* ---------------- curadoria: overrides ---------------- */
  const overrides = curation?.overrides ?? {};
  const manualAstraIds: string[] = [];
  for (const [id, ov] of Object.entries(overrides)) {
    const where = `override ${id}`;
    const localIdsForOverride = new Set((input.mergedLocal ?? catalog).map((e) => e.id));
    if (!localIdsForOverride.has(id)) {
      errors.push(`${where}: id não existe no catálogo local`);
      continue;
    }
    if (!isPlainObject(ov)) {
      errors.push(`${where}: tem de ser objeto`);
      continue;
    }
    if (typeof ov.source !== 'string' || !ov.source.trim()) errors.push(`${where}: sem source`);
    if (typeof ov.reason !== 'string' || !ov.reason.trim()) errors.push(`${where}: sem reason`);
    if (!(VALID_OVERRIDE_CONFIDENCE as readonly string[]).includes(String(ov.confidence))) {
      errors.push(`${where}: confidence inválida (${String(ov.confidence)})`);
    }
    if (ov.fields !== undefined) {
      if (!isPlainObject(ov.fields)) errors.push(`${where}: fields tem de ser objeto`);
      else {
        for (const [k, v] of Object.entries(ov.fields)) {
          if (FORBIDDEN_BY_OVERRIDE.includes(k)) errors.push(`${where}: fields.${k} não é permitido (usar o campo próprio ou manter derivado)`);
          if (!ALLOWED_ENTRY_KEYS.has(k)) errors.push(`${where}: fields.${k} desconhecido`);
          if (k === 'dimensions') {
            if (!isPlainObject(v)) errors.push(`${where}: fields.dimensions tem de ser objeto`);
            else {
              for (const dk of Object.keys(v)) {
                if (!(DIM_KEYS as readonly string[]).includes(dk)) errors.push(`${where}: fields.dimensions.${dk} desconhecido`);
                else if (!isFiniteNumber(v[dk]) || (v[dk] as number) <= 0) errors.push(`${where}: fields.dimensions.${dk} inválido`);
              }
            }
          }
          if (k === 'verification') {
            if (!isPlainObject(v)) errors.push(`${where}: fields.verification tem de ser objeto`);
            else for (const [vk, vv] of Object.entries(v)) if (vv !== 'verified' && vv !== 'to_confirm') errors.push(`${where}: fields.verification.${vk} inválido`);
          }
        }
      }
    }
    if (ov.astraMatch !== undefined) {
      validateAstraMatchShape(ov.astraMatch, where, errors, false);
      manualAstraIds.push(id);
    }
    if (ov.astraNote !== undefined && (typeof ov.astraNote !== 'string' || !ov.astraNote.trim())) {
      errors.push(`${where}: astraNote tem de ser texto não vazio`);
    }
  }

  /* ---------------- relatório ASTRA ---------------- */
  const rows = Array.isArray(report?.rows) ? report.rows : [];
  const rowsById = new Map<string, CrossCheckRow>();
  const conflictRows: Array<{ id: string; deltas: string }> = [];
  for (const row of rows) {
    if (rowsById.has(row.id)) errors.push(`relatório ASTRA: id duplicado (${row.id})`);
    rowsById.set(row.id, row);
    for (const c of row.conflicts ?? []) {
      const tol = c.pair === 'astra_vs_rdw' ? 10 : c.pair === 'astra_vs_official' ? 15 : null;
      if (tol == null) errors.push(`relatório ASTRA ${row.id}: par de conflito desconhecido (${c.pair})`);
      else if (Math.abs(c.deltaMm) <= tol) errors.push(`relatório ASTRA ${row.id}: conflito ${c.field}/${c.pair} com delta ${c.deltaMm} dentro da tolerância ${tol} mm`);
    }
    if ((row.conflicts ?? []).length > 0) {
      conflictRows.push({ id: row.id, deltas: row.conflicts.map((c) => `${c.field} ${c.deltaMm > 0 ? '+' : ''}${c.deltaMm} mm (${c.pair})`).join('; ') });
    }
  }

  // Todos os ids do catálogo e do RDW têm de ter linha; e vice-versa.
  const localIds = new Set((input.mergedLocal ?? catalog).map((e) => e.id));
  const expectedReportIds = new Set<string>([...localIds, ...rdwList.map((r) => r.id)]);
  for (const id of expectedReportIds) {
    if (!rowsById.has(id)) errors.push(`relatório ASTRA: falta linha para ${id}`);
  }
  for (const id of rowsById.keys()) {
    if (!expectedReportIds.has(id)) errors.push(`relatório ASTRA: linha sem origem no catálogo/RDW (${id})`);
  }
  for (const r of rdwList) {
    if (!localIds.has(r.id)) errors.push(`RDW id sem entrada no catálogo local: ${r.id}`);
  }

  // Resumo do relatório coerente com as linhas.
  const summary = report?.summary ?? {};
  const recomputed: Record<string, unknown> = {
    totalCatalogIds: rows.length,
    matchedTaAndVariant: rows.filter((r) => r.matchMethod === 'ta_and_variant').length,
    matchedTaOnly: rows.filter((r) => r.matchMethod === 'ta_only').length,
    matchedNameFallback: rows.filter((r) => r.matchMethod === 'name_fallback').length,
    unmatched: rows.filter((r) => r.matchMethod === 'unmatched').length,
    tasStrictVariantMatched: rows.filter((r) => r.tasStrictVariantMatched).length,
    rowsWithConflicts: rows.filter((r) => (r.conflicts ?? []).length > 0).length,
    totalConflicts: rows.reduce((acc, r) => acc + (r.conflicts ?? []).length, 0),
  };
  for (const [k, v] of Object.entries(recomputed)) {
    if (summary[k] !== v) errors.push(`relatório ASTRA: summary.${k}=${JSON.stringify(summary[k])} != ${JSON.stringify(v)}`);
  }
  if (!isValidIsoDate(summary.generatedAt)) errors.push('relatório ASTRA: summary.generatedAt inválido');
  if (summary.totalCatalogIds !== (input.mergedLocal ?? catalog).length) errors.push('relatório ASTRA: totalCatalogIds != catálogo local');

  // astraMatch de cada entrada: derivado da linha do relatório (que já aplica as referências
  // manuais da curadoria via `manualMatches`) + nota da curadoria; e dims ASTRA estritas.
  for (const [id, e] of catalogById) {
    const row = rowsById.get(id);
    const ov = overrides[id];
    if (!row) continue;
    const note = ov?.astraMatch?.note ?? ov?.astraNote;
    const exp = ov?.semReferencia
      ? { ...normAstraMatch({ method: 'unmatched', typeApprovalBase: null, matchedName: null, matchedVariant: null, strictVariant: false, conflicts: 0, note }) }
      : expectedAstraMatch(row, note);
    if (stableStringify(normAstraMatch(e.astraMatch)) !== stableStringify(exp)) {
      errors.push(`catálogo ${id}: astraMatch não coincide com o relatório ASTRA/nota da curadoria`);
    }
    if (ov?.astraMatch) {
      if (stableStringify(normAstraMatch(ov.astraMatch)) !== stableStringify(exp)) {
        errors.push(`override ${id}: astraMatch manual não coincide com o relatório ASTRA (método, variante ou conflitos)`);
      }
      if (row.manualReference !== true) {
        errors.push(`override ${id}: referência manual não aplicada no relatório ASTRA (typeApprovalBase+variant fora do eDatenblatt?)`);
      }
    }

    // Dimensões: match ASTRA estrito tem de estar aplicado (escalar igual; intervalo contém).
    if (catalogById.has(id) && row.matchMethod === 'ta_and_variant' && row.dimensionsMm?.astra) {
      const astra = row.dimensionsMm.astra as Record<string, unknown>;
      const d = e.dimensions as Record<string, unknown>;
      for (const k of DIM_KEYS) {
        const av = astra[k];
        const dv = d?.[k];
        if (av == null || !isFiniteNumber(dv)) continue;
        if (Array.isArray(av)) {
          if (!(dv >= Number(av[0]) && dv <= Number(av[1]))) {
            errors.push(`catálogo ${id}: dimensions.${k}=${dv} fora do intervalo ASTRA [${av[0]}, ${av[1]}] (ta_and_variant)`);
          }
        } else if (isFiniteNumber(av) && Math.abs(dv - av) > 15 && e.verification?.[k] === 'verified') {
          errors.push(`catálogo ${id}: dimensions.${k}=${dv} fora da tolerância ASTRA ${av} (ta_and_variant)`);
        }
      }
    }
  }

  /* ---------------- público = local curado (sem URL/preço; WLTP em intervalo fica null) ---------------- */
  if (Array.isArray(input.mergedLocal) && input.mergedLocal.length > 0) {
    // `verification` é selo derivado (ASTRA/RDW) e pode não existir no local; compara-se só quando existe.
    const comparedFields = PUBLIC_ENTRY_FIELDS.filter(
      (k) =>
        k !== 'sourceUrl' &&
        k !== 'priceEur' &&
        k !== 'verification' &&
        k !== 'rangeWltpKm' &&
        k !== 'consumptionValue' &&
        k !== 'consumptionUnit',
    );
    for (const local of input.mergedLocal) {
      const entry = catalogById.get(local.id);
      if (!entry) {
        errors.push(`catálogo público: entrada local em falta (${local.id})`);
        continue;
      }
      for (const key of comparedFields) {
        if (stableStringify(entry[key]) !== stableStringify(local[key])) {
          errors.push(
            `catálogo público ${local.id}: ${key} público (${JSON.stringify(entry[key])}) != local curado (${JSON.stringify(local[key])})`,
          );
        }
      }
      if (local.verification !== undefined && stableStringify(entry.verification) !== stableStringify(local.verification)) {
        errors.push(
          `catálogo público ${local.id}: verification pública (${JSON.stringify(entry.verification)}) != local curado (${JSON.stringify(local.verification)})`,
        );
      }
      const intervalNote = versionNoteDeclaresWltpInterval(local.versionNote);
      if (intervalNote) {
        if (entry.rangeWltpKm != null) errors.push(`catálogo público ${local.id}: rangeWltpKm escalar com intervalo WLTP na nota local`);
        if (entry.consumptionValue != null) {
          errors.push(`catálogo público ${local.id}: consumptionValue escalar com intervalo WLTP na nota local`);
        }
        if (entry.consumptionUnit != null) {
          errors.push(`catálogo público ${local.id}: consumptionUnit preenchido sem consumptionValue escalar`);
        }
      } else {
        for (const key of ['rangeWltpKm', 'consumptionValue', 'consumptionUnit'] as const) {
          if (stableStringify(entry[key]) !== stableStringify(local[key])) {
            errors.push(
              `catálogo público ${local.id}: ${key} público (${JSON.stringify(entry[key])}) != local curado (${JSON.stringify(local[key])})`,
            );
          }
        }
      }
    }
  }

  /* ---------------- completude vs fontes ---------------- */
  const candidates = rawList.filter((r) => !officialIds.has(r.id) && isRealCrawlerCandidate(r));
  const candidateIds = new Set(candidates.map((c) => c.id));
  const expectedCrawlerIds = candidates.filter((c) => !excludedIds.has(c.id)).map((c) => c.id);
  const actualCrawlerIds = catalog.filter((e) => !officialIds.has(e.id) && !additionIds.has(e.id)).map((e) => e.id);
  for (const id of additionIds) {
    if (!catalogById.has(id)) errors.push(`catálogo: adição de curadoria em falta (${id})`);
  }
  for (const id of expectedCrawlerIds) {
    if (!catalogById.has(id)) errors.push(`catálogo: candidato crawler em falta (${id})`);
  }
  for (const id of actualCrawlerIds) {
    if (!candidateIds.has(id)) errors.push(`catálogo: entrada crawler sem origem elegível (${id})`);
  }
  for (const id of officialIds) {
    if (!localIds.has(id)) errors.push(`catálogo local: registo oficial em falta (${id})`);
    if (!catalogById.has(id)) errors.push(`catálogo: registo oficial em falta (${id})`);
  }

  /* ---------------- avisos + estatísticas ---------------- */
  const repeatedDims: RepeatedDimsGroup[] = [];
  for (const [key, ids] of [...dimsKeyToIds.entries()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))) {
    if (ids.length >= 3) repeatedDims.push({ key, ids });
  }
  for (const g of repeatedDims) warnings.push(`medidas repetidas em ${g.ids.length} entradas (${g.key}): ${g.ids.join(', ')}`);
  if (confidence.unverified > 0) warnings.push(`${confidence.unverified} entradas sem correspondência ASTRA (dataConfidence=unverified)`);
  if (confidence.low > 0) warnings.push(`${confidence.low} entradas com correspondência ASTRA fraca (dataConfidence=low)`);
  if (confidence.needs_review > 0) warnings.push(`${confidence.needs_review} entradas com conflitos ASTRA (needs_review)`);
  if (estimatedFuel > 0) warnings.push(`${estimatedFuel} entradas com fuelType estimado`);
  if (yearEstimated > 0) warnings.push(`${yearEstimated} entradas com ano estimado`);

  // RDW vs catálogo (deltas > 10 mm, informativo).
  const rdwDeltaOver10: ValidationStats['rdwDeltaOver10'] = [];
  let rdwMatched = 0;
  for (const r of rdwList) {
    const e = catalogById.get(r.id);
    if (!e) continue;
    rdwMatched++;
    for (const k of DIM_KEYS) {
      const rv = r.dimensionsMm?.[k];
      const cv = (e.dimensions as Record<string, unknown>)?.[k];
      if (isFiniteNumber(rv) && isFiniteNumber(cv) && Math.abs(cv - rv) > 10) {
        rdwDeltaOver10.push({ id: r.id, field: k, catalog: cv, rdw: rv, delta: cv - rv });
      }
    }
  }
  for (const x of rdwDeltaOver10) warnings.push(`RDW vs catálogo: ${x.id}.${x.field} Δ ${x.delta} mm (catálogo ${x.catalog}, RDW ${x.rdw}; arredondamento 10 mm)`);

  const rawReport = input.rawReport ?? buildCrawlerValidationReport(rawList, isValidIsoDate(summary.generatedAt) ? String(summary.generatedAt) : new Date().toISOString());

  const stats: ValidationStats = {
    total: catalog.length,
    official: catalog.filter((e) => officialIds.has(e.id)).length,
    crawler: actualCrawlerIds.length,
    additions: catalog.filter((e) => additionIds.has(e.id)).length,
    excluded: excludedIds.size,
    exclusionsByCategory,
    confidence,
    overrides: Object.keys(overrides).length,
    manualAstraIds: manualAstraIds.sort(),
    confidenceNonHigh: confidenceNonHigh.sort(),
    astraSummary: recomputed,
    conflictRows,
    rdwMatched,
    rdwDeltaOver10,
    rawTotal: rawList.length,
    rawCounts: rawReport.counts,
    rawJunkCandidate: rawList.filter((r) => r.junkCandidate).length,
    candidates: candidates.length,
    candidatesExcluded: candidates.filter((c) => excludedIds.has(c.id)).length,
    repeatedDims,
    missingSpecs,
    yearEstimated,
    estimatedFuel,
  };

  return { errors, warnings, stats };
}

/* ------------------------------------------------------------------ */
/* Documento de estado gerado a partir dos dados                       */
/* ------------------------------------------------------------------ */

export interface EstadoDadosInput {
  generatedAt: string;
  curation: Curation;
  stats: ValidationStats;
  catalog: CatalogEntryJson[];
  report: { summary: Json; rows: CrossCheckRow[] };
}

function fmtCounts(rec: Record<string, number>): string {
  return Object.entries(rec)
    .map(([k, v]) => `${k}=${v}`)
    .join(', ');
}

/** Gera `docs/estado-dados.md` (Markdown) a partir dos dados reais. */
export function renderEstadoDados(input: EstadoDadosInput): string {
  const { generatedAt, curation, stats, catalog, report } = input;
  const L: string[] = [];
  const push = (s = '') => L.push(s);

  push('# Estado da base de dados');
  push();
  push(`> Gerado automaticamente por \`npm run dados:validar\` em ${generatedAt}.`);
  push('> Não editar à mão: alterar fontes/curadoria (\`data/curation/catalog-overrides.json\`) e voltar a correr `npm run dados:publicar` e `npm run dados:validar`.');
  push();

  push('## Catálogo público — `public/data/veiculos-abertos.json`');
  push();
  push(`- **${stats.total} carros** = ${stats.official} oficiais (\`official.json\`) + ${stats.crawler} crawler (\`veiculos.json\` com medidas reais) + ${stats.additions} adições de curadoria.`);
  push('- Público = catálogo local curado, sem `sourceUrl`, preços nem campos internos; intervalos WLTP ficam sem escalar. ASTRA/base aberta são selo de qualidade (`verification`, `astraMatch`, `dataConfidence`), não condição de publicação.');
  push(`- **${stats.excluded} exclusões** de curadoria: ${fmtCounts(stats.exclusionsByCategory)}.`);
  push('- **Preços: 0** (`priceEur: null` em todas as entradas).');
  push('- Nomes de marca/modelo em MAIÚSCULAS, nomes de loja em PT; referências ASTRA apenas em `astraMatch`.');
  push(`- Confiança: ${fmtCounts(stats.confidence as unknown as Record<string, number>)}.`);
  push(`- Candidatos crawler com medidas reais: ${stats.candidates}; excluídos: ${stats.candidatesExcluded}; publicados: ${stats.crawler}.`);
  push();

  push('### Exclusões de curadoria');
  push();
  push('| id | categoria | motivo |');
  push('| --- | --- | --- |');
  for (const ex of curation.exclusions ?? []) {
    push(`| \`${ex.id}\` | ${ex.category} | ${String(ex.reason).replace(/\|/g, '/')} |`);
  }
  push();

  push('## Cruzamento ASTRA — `data/sources/astra-cross-report-public.json`');
  push();
  const s = stats.astraSummary;
  push(`- \`ta_and_variant\`: ${s.matchedTaAndVariant} · \`ta_only\`: ${s.matchedTaOnly} · \`name_fallback\`: ${s.matchedNameFallback} · \`unmatched\`: ${s.unmatched}`);
  push(`- \`tasStrictVariantMatched\`: ${s.tasStrictVariantMatched} · linhas com conflitos: ${s.rowsWithConflicts} (${s.totalConflicts} deltas).`);
  push('- O relatório usa o matcher automático **e** as referências manuais da curadoria (`override.astraMatch`, aplicadas quando `typeApprovalBase` + `matchedVariant` existem no eDatenblatt): ' + (stats.manualAstraIds.length ? stats.manualAstraIds.map((id) => `\`${id}\``).join(', ') : 'nenhuma') + '.');
  if (stats.conflictRows.length) {
    push('- Linhas com conflitos:');
    for (const c of stats.conflictRows) push(`  - \`${c.id}\`: ${c.deltas}`);
  } else {
    push('- Linhas com conflitos: nenhuma.');
  }
  push('- Regras: ASTRA eDatenblatt (1 mm) aplicada aos oficiais com `ta_and_variant` (intervalos mantêm o valor se dentro); `ta_only`/`name_fallback` não alteram dimensões; tolerâncias de alerta ASTRA vs RDW > 10 mm e ASTRA vs oficial > 15 mm.');
  push();

  push('## Confiança dos dados (`dataConfidence`)');
  push();
  push('- `high`: `ta_and_variant` sem conflitos.');
  push('- `medium`: `ta_only` sem conflitos, ou `name_fallback` com TAS estrito.');
  push('- `low`: `name_fallback` sem TAS estrito.');
  push('- `needs_review`: conflitos > 0.');
  push('- `unverified`: sem correspondência ASTRA.');
  push();
  push(`Distribuição: ${fmtCounts(stats.confidence as unknown as Record<string, number>)}.`);
  push();

  push('## RDW (interno — nunca exposto na UI)');
  push();
  push(`- ${stats.rdwMatched} carros com correspondência RDW por id.`);
  if (stats.rdwDeltaOver10.length) {
    for (const x of stats.rdwDeltaOver10) push(`- Delta > 10 mm: \`${x.id}.${x.field}\` catálogo ${x.catalog} vs RDW ${x.rdw} (Δ ${x.delta} mm).`);
  } else {
    push('- Sem deltas > 10 mm entre catálogo e RDW (RDW arredonda aos 10 mm).');
  }
  push();

  push('## Crawler em bruto — `data/sources/veiculos.json` + `data/sources/validation-report.json`');
  push();
  push(`- Total: ${stats.rawTotal} entradas; \`junkCandidate\` marcados: ${stats.rawJunkCandidate}.`);
  push(`- Validação automática: ${fmtCounts(stats.rawCounts)}.`);
  push('- `veiculos.json` é lido em só-leitura pelo publicador; correções manuais vivem na curadoria.');
  push();

  push('## Curadoria — overrides ativos');
  push();
  const ovEntries = Object.entries(curation.overrides ?? {});
  push(`${ovEntries.length} overrides em \`data/curation/catalog-overrides.json\`:`);
  push();
  for (const [id, ov] of ovEntries) {
    const parts: string[] = [];
    if (ov.fields) parts.push(`fields: ${Object.keys(ov.fields).join(', ')}`);
    if (ov.astraMatch) parts.push(`astraMatch manual (${ov.astraMatch.method}${ov.astraMatch.note ? ` — ${ov.astraMatch.note}` : ''})`);
    if (ov.astraNote) parts.push(`astraNote: ${ov.astraNote}`);
    push(`- \`${id}\` [${ov.confidence}] — ${parts.join(' · ') || 'nota'} (${ov.source})`);
  }
  push();

  push('## Avisos automáticos');
  push();
  const w = validateWarningsForDoc(stats);
  if (!w.length) push('- Nenhum.');
  else for (const x of w) push(`- ${x}`);
  push();

  push('## Pendências conhecidas (P1/P2)');
  push();
  push('- Completar especificações em falta (peso, binário, bateria, mala, portas/lugares, velocidade máxima, autonomia/consumo) só com versão confirmada. Intervalos WLTP oficiais ficam sem escalar.');
  push('- Arquivar texto oficial em falta dos oficiais sem cache (ver `data/curation/golden-set.json`).');
  push('- Confirmar motorização/versão em entradas ainda ambíguas (alguns BMW com URL ≠ ficha selecionada, Proace EV vs diesel, Toyota Mirai fuel-cell) e ajustar quando houver fonte.');
  push('- Impedir que a base aberta volte a gravar autonomia/consumo/massa de outra variante quando o override não anula esses campos.');
  push('- Decidir e implementar `identityStatus` / `dimsStatus` / `specStatus` (e eventual revisão de `dataConfidence`) com regras determinísticas.');
  push();

  push('## Ficheiros');
  push();
  push('- `data/curation/catalog-overrides.json` — exclusões + overrides manuais (única fonte de curadoria).');
  push('- `server/publishCatalog.ts` — publica `public/data/veiculos-abertos.json`, `data/sources/merged-local.json`, `data/sources/astra-cross-report-public.json`, `data/sources/astra-variants-index.json`.');
  push('- `server/validateCatalog.ts` — validação automática + geração deste documento e de `data/sources/validation-report.json`.');
  push('- `server/crossCheckAstra.ts` — cruzamento ASTRA/RDW/catálogo (reutilizado pelo publicador).');
  push('- `docs/curadoria-catalogo.md` — regras e operação da camada de curadoria.');
  push('- `docs/cruzamento-astra.md` — regras de correspondência ASTRA/RDW.');
  push('- `docs/propriedade-dados.md` — dono de cada campo e cruzamentos permitidos.');
  push('- `data/curation/golden-set.json` — proveniência do golden local e lacunas de arquivo.');
  push();

  return L.join('\n') + '\n';
}

function validateWarningsForDoc(stats: ValidationStats): string[] {
  const out: string[] = [];
  for (const g of stats.repeatedDims) out.push(`Medidas repetidas em ${g.ids.length} entradas (${g.key}): ${g.ids.join(', ')}`);
  if (stats.confidence.unverified > 0) out.push(`${stats.confidence.unverified} entradas sem correspondência ASTRA (dataConfidence=unverified)`);
  if (stats.confidence.low > 0) out.push(`${stats.confidence.low} entradas com correspondência ASTRA fraca (dataConfidence=low)`);
  if (stats.confidence.needs_review > 0) out.push(`${stats.confidence.needs_review} entradas com conflitos ASTRA (needs_review)`);
  if (stats.yearEstimated > 0) out.push(`${stats.yearEstimated} entradas com ano estimado`);
  if (stats.estimatedFuel > 0) out.push(`${stats.estimatedFuel} entradas com fuelType estimado`);
  for (const x of stats.rdwDeltaOver10) out.push(`RDW vs catálogo: ${x.id}.${x.field} Δ ${x.delta} mm (catálogo ${x.catalog}, RDW ${x.rdw})`);
  const miss = Object.entries(stats.missingSpecs)
    .filter(([, n]) => n > 0)
    .map(([k, n]) => `${k}=${n}`);
  if (miss.length) out.push(`Especificações em falta (null): ${miss.join(', ')}`);
  return out;
}

/* ------------------------------------------------------------------ */
/* CLI                                                                 */
/* ------------------------------------------------------------------ */

function readJson<T>(p: string): T {
  return JSON.parse(fs.readFileSync(p, 'utf8')) as T;
}

function runCli(argv: string[]): number {
  const checkOnly = argv.includes('--check');
  const root = process.cwd();
  const p = {
    publicCatalog: path.join(root, 'public/data/veiculos-abertos.json'),
    mergedLocal: path.join(root, 'data/sources/merged-local.json'),
    report: path.join(root, 'data/sources/astra-cross-report-public.json'),
    curation: path.join(root, 'data/curation/catalog-overrides.json'),
    raw: path.join(root, 'data/sources/veiculos.json'),
    official: path.join(root, 'data/sources/official.json'),
    rdw: path.join(root, 'data/sources/rdw.json'),
    rawReport: path.join(root, 'data/sources/validation-report.json'),
    doc: path.join(root, 'docs/estado-dados.md'),
  };
  for (const [name, file] of Object.entries(p)) {
    if (['rawReport', 'doc'].includes(name)) continue;
    if (!fs.existsSync(file)) {
      console.error(`Ficheiro em falta: ${file}`);
      return 1;
    }
  }
  const catalog = readJson<CatalogEntryJson[]>(p.publicCatalog);
  const mergedLocal = readJson<CatalogEntryJson[]>(p.mergedLocal);
  const report = readJson<CatalogValidationInput['report']>(p.report);
  const curation = readJson<Curation>(p.curation);
  const rawList = readJson<CatalogEntryJson[]>(p.raw);
  const officialList = readJson<CatalogEntryJson[]>(p.official);
  const rdwList = readJson<NonNullable<CatalogValidationInput['rdwList']>>(p.rdw);

  const generatedAt = new Date().toISOString();
  const rawReport = buildCrawlerValidationReport(rawList, generatedAt);
  const result = validatePublicCatalog({ catalog, mergedLocal, report, curation, rawList, officialList, rdwList, rawReport });

  if (!Array.isArray(mergedLocal) || mergedLocal.length === 0) {
    result.errors.push('catálogo local vazio ou inválido');
  } else {
    const localById = new Map(mergedLocal.map((e) => [e.id, e]));
    for (const entry of catalog) {
      const local = localById.get(entry.id);
      if (!local) result.errors.push(`catálogo local: falta ${entry.id}`);
      else if (typeof local.sourceUrl !== 'string' || !/^https:\/\//.test(local.sourceUrl)) {
        result.errors.push(`catálogo local ${entry.id}: sourceUrl de verificação em falta`);
      }
    }
    for (const local of mergedLocal) {
      if (typeof local.sourceUrl !== 'string' || !/^https:\/\//.test(local.sourceUrl)) {
        result.errors.push(`catálogo local ${local.id}: sourceUrl de verificação em falta`);
      }
    }
  }

  if (!checkOnly) {
    fs.writeFileSync(p.rawReport, JSON.stringify(rawReport, null, 2) + '\n', 'utf8');
    const md = renderEstadoDados({ generatedAt, curation, stats: result.stats, catalog, report });
    fs.writeFileSync(p.doc, md, 'utf8');
  }

  const s = result.stats;
  console.log(`Catálogo público: ${s.total} (${s.official} oficiais + ${s.crawler} crawler + ${s.additions} adições); exclusões: ${s.excluded}; overrides: ${s.overrides}`);
  console.log(`Confiança: ${fmtCounts(s.confidence as unknown as Record<string, number>)}`);
  console.log(`ASTRA: ${fmtCounts(s.astraSummary as Record<string, number>)}`);
  console.log(`Erros: ${result.errors.length} | Avisos: ${result.warnings.length}`);
  for (const e of result.errors.slice(0, 40)) console.log(`  ERRO: ${e}`);
  if (result.errors.length > 40) console.log(`  ... e mais ${result.errors.length - 40} erros`);
  for (const w of result.warnings.slice(0, 20)) console.log(`  aviso: ${w}`);
  if (result.warnings.length > 20) console.log(`  ... e mais ${result.warnings.length - 20} avisos`);
  if (!checkOnly) console.log(`Escritos: ${path.relative(root, p.rawReport)} e ${path.relative(root, p.doc)}`);
  return result.errors.length ? 1 : 0;
}

const isMain = process.argv[1] != null && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) process.exitCode = runCli(process.argv.slice(2));

