/**
 * Publica o catálogo público a partir das fontes em bruto (só-leitura) + camada de curadoria.
 *
 * Entradas:
 *   - data/sources/official.json           (16 registos oficiais, só-leitura)
 *   - data/sources/veiculos.json           (crawler em bruto, só-leitura)
 *   - data/sources/rdw.json                (homologação aberta, só-leitura; nunca sai no público)
 *   - data/curation/catalog-overrides.json (exclusões + overrides manuais por id)
 *   - .cache/astra/prepared/*.json         (ASTRA/FEDRO preparado; só-leitura)
 *
 * Saídas (determinísticas a partir das entradas + `generatedAt`):
 *   - public/data/veiculos-abertos.json
 *   - data/sources/merged-local.json
 *   - data/sources/astra-cross-report-public.json
 *   - data/sources/astra-variants-index.json
 *
 * Regras:
 *   - O catálogo público publica todas as entradas do catálogo local (oficiais, candidatos
 *     crawler com medidas reais e adições de curadoria), sem `priceEur`, sem `sourceUrl`
 *     e sem campos internos do crawler.
 *   - Os campos vêm da entrada local já curada; a fonte (página/ficha oficial, recolha
 *     própria) é atribuída de forma genérica nos termos, nunca pelo URL.
 *   - ASTRA e a base aberta são selo de qualidade (`verification`, `astraMatch`,
 *     `dataConfidence`), não condição de publicação.
 *   - Intervalos WLTP declarados na nota da versão ficam sem escalar (`null`).
 *   - Nomes de loja em MAIÚSCULAS; a nomenclatura ASTRA fica só em `astraMatch`.
 *   - Dimensões dos 16 oficiais: ASTRA eDatenblatt (1 mm) quando o match é `ta_and_variant`
 *     (variante exata); valores em intervalo mantêm-se se estiverem dentro do intervalo.
 *   - Overrides da curadoria são aplicados depois e prevalecem.
 *   - `dataConfidence` é derivado de `astraMatch`.
 *
 * Uso: npm run dados:publicar
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { mergeVehicleRecord } from '../src/lib/mergeVehicleSources.ts';
import { versionNoteDeclaresWltpInterval } from '../src/lib/pageWltp.ts';
import { confirmedRdwIdentity, runCrossCheck } from './crossCheckAstra.ts';
import type {
  AstraEdRecord,
  AstraTasRecord,
  CrossCheckManualMatch,
  CrossCheckRow,
  OfficialRecord,
  RdwConfirmedMatch,
  RdwDiagnosisCandidateRef,
  RdwRecord,
} from './crossCheckAstra.ts';

export type DataConfidence = 'high' | 'medium' | 'low' | 'needs_review' | 'unverified';

export interface CurationExclusion {
  id: string;
  category: string;
  reason: string;
  sourceUrl?: string;
  evidence: string;
}

export interface CurationAstraMatch {
  method: 'ta_and_variant' | 'ta_only' | 'name_fallback' | 'unmatched';
  typeApprovalBase: string | null;
  matchedName: string | null;
  matchedVariant: string | null;
  strictVariant: boolean;
  conflicts: number;
  note?: string;
}

export interface CurationOverride {
  source: string;
  reason: string;
  confidence: 'high' | 'medium' | 'low';
  fields?: Record<string, unknown>;
  /** A base aberta só tem outra variante: a entrada fica sem correspondência. */
  semReferencia?: boolean;
  astraMatch?: CurationAstraMatch;
  astraNote?: string;
}

export interface Curation {
  schemaVersion: number;
  description?: string;
  updatedAt?: string;
  notes?: string[];
  exclusions: CurationExclusion[];
  /** Variantes que não existem nas fontes; cada uma traz a ficha completa e o seu URL. */
  additions?: CatalogEntryJson[];
  overrides: Record<string, CurationOverride>;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export type CatalogEntryJson = Record<string, any>;

export const DIM_KEYS = ['lengthMm', 'widthMm', 'heightMm', 'wheelbaseMm'] as const;
export type DimKey = (typeof DIM_KEYS)[number];

export const DEFAULT_DIMS: Record<DimKey, number> = {
  lengthMm: 4050,
  widthMm: 1800,
  heightMm: 1450,
  wheelbaseMm: 2430,
};

/** Ordem canónica dos campos no catálogo público. */
export const PUBLIC_ENTRY_FIELDS = [
  'id',
  'brand',
  'model',
  'year',
  'priceEur',
  'powerHp',
  'fuelType',
  'bodyStyle',
  'weightKg',
  'emptyKg',
  'maxPermissibleKg',
  'doors',
  'seats',
  'topSpeedKmh',
  'accel0to100S',
  'torqueNm',
  'typeApproval',
  'widthWithMirrorsMm',
  'bootLitres',
  'frunkLitres',
  'batteryKwh',
  'rangeWltpKm',
  'consumptionValue',
  'consumptionUnit',
  'chargeAcKw',
  'chargeDcKw',
  'charge10to80Min',
  'co2Gkm',
  'dimensions',
  'estimated',
  'verification',
  'source',
  'sourceUrl',
  'updatedAt',
  'version',
  'versionNote',
  'powerNote',
  'astraMatch',
  'dataConfidence',
] as const;

export const ALLOWED_ENTRY_KEYS = new Set<string>(PUBLIC_ENTRY_FIELDS);

/** Campos internos do crawler que nunca passam para o catálogo público. */
const CRAWLER_INTERNAL_FIELDS = new Set(['imageUrls', 'dimensionStatus', 'junkCandidate', 'versionConflict', 'priceEur']);

export function isDefaultDims(d: Partial<Record<DimKey, number | null | undefined>> | null | undefined): boolean {
  if (!d) return false;
  return DIM_KEYS.every((k) => d[k] === DEFAULT_DIMS[k]);
}

/**
 * Entrada do crawler elegível para o catálogo público: tem medidas reais
 * de comprimento, largura e altura. O entre-eixos pode ficar nulo.
 */
export function isRealCrawlerCandidate(x: CatalogEntryJson | null | undefined): boolean {
  if (!x || typeof x !== 'object') return false;
  if (x.junkCandidate) return false;
  const d = x.dimensions;
  if (!d || typeof d !== 'object') return false;
  if (isDefaultDims(d)) return false;
  for (const k of DIM_KEYS) {
    if (k === 'wheelbaseMm' && d[k] === null) continue;
    if (typeof d[k] !== 'number' || !Number.isFinite(d[k]) || d[k] <= 0) return false;
  }
  const estimated = Array.isArray(x.estimated) ? x.estimated : [];
  if (['lengthMm', 'widthMm', 'heightMm'].some((k) => estimated.includes(k))) return false;
  return true;
}

export function dropEstimatedWheelbase(entry: CatalogEntryJson): void {
  if (!entry.estimated?.includes('wheelbaseMm')) return;
  entry.dimensions = { ...entry.dimensions, wheelbaseMm: null };
  entry.estimated = entry.estimated.filter((key: string) => key !== 'wheelbaseMm');
  if (entry.verification) entry.verification = { ...entry.verification, wheelbaseMm: 'to_confirm' };
}

/** Confiança derivada apenas de `astraMatch` (determinística). */
export function computeDataConfidence(
  m: { method?: string | null; strictVariant?: boolean | null; conflicts?: number | null } | null | undefined,
): DataConfidence {
  const method = m?.method ?? 'unmatched';
  if (method === 'unmatched') return 'unverified';
  if ((m?.conflicts ?? 0) > 0) return 'needs_review';
  if (method === 'ta_and_variant') return 'high';
  if (method === 'ta_only') return 'medium';
  if (method === 'name_fallback') return 'low'; // nunca promover fallback por nome
  return 'unverified';
}

/** Aplica `override.fields` a uma entrada (merge parcial em `dimensions` e `verification`). */
export function applyOverrideFields(entry: CatalogEntryJson, fields: Record<string, unknown> | undefined): void {
  if (!fields) return;
  for (const [key, value] of Object.entries(fields)) {
    if (key === 'dimensions' && value && typeof value === 'object' && !Array.isArray(value)) {
      entry.dimensions = { ...(entry.dimensions ?? {}), ...(value as Record<string, unknown>) };
    } else if (key === 'verification' && value && typeof value === 'object' && !Array.isArray(value)) {
      entry.verification = { ...(entry.verification ?? {}), ...(value as Record<string, unknown>) };
    } else {
      entry[key] = value;
    }
  }
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

/** Normaliza a ordem dos campos e descarta chaves internas/desconhecidas. */
function orderEntry(obj: Record<string, unknown>, omitSourceUrl = false): CatalogEntryJson {
  const out: CatalogEntryJson = {};
  for (const key of PUBLIC_ENTRY_FIELDS) {
    if (omitSourceUrl && key === 'sourceUrl') continue;
    if (Object.prototype.hasOwnProperty.call(obj, key) && obj[key] !== undefined) out[key] = obj[key];
  }
  return out;
}

function nearlyEqual(a: unknown, b: unknown, tolerance: number): boolean {
  return typeof a === 'number' && typeof b === 'number' && Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= tolerance;
}

function rdwPowerHp(rdw: RdwRecord | undefined): number | null {
  const kw = rdw?.fuel?.find((f) => f.netPowerKw != null)?.netPowerKw;
  return typeof kw === 'number' ? Math.round(kw * 1.35962) : null;
}

function dimCorroborated(crawler: unknown, astra: unknown, rdw: unknown): boolean {
  if (typeof crawler !== 'number') return false;
  if (Array.isArray(astra) && crawler >= Number(astra[0]) && crawler <= Number(astra[1])) return true;
  if (nearlyEqual(crawler, astra, 15)) return true;
  if (nearlyEqual(crawler, rdw, 10)) return true;
  return false;
}

/**
 * Calcula `verification` das 4 dimensões alinhando local e público:
 *   - dimensões já marcadas `to_confirm` (ex.: `wheelbaseMm` estimado ou intervalo ASTRA fora)
 *     mantêm `to_confirm`;
 *   - `astra` só corrobora quando a entrada tem match ativo (`astraMatch.method !== 'unmatched'`);
 *   - com diagnóstico RDW v2, a base aberta só corrobora através dos `confirmedFields` do
 *     próprio diagnóstico (nunca do `rdw.json` antigo); sem diagnóstico mantém-se o
 *     comportamento legacy (`rdw.dimensionsMm`).
 */
export function computeDimVerification(
  entry: CatalogEntryJson,
  rdw: RdwRecord | undefined,
  row: CrossCheckRow | undefined,
  rdwConfirmed?: Record<string, RdwConfirmedMatch>,
  prev?: Record<string, string>,
): Record<string, string> {
  const verification: Record<string, string> = {};
  const astra = entry.astraMatch?.method === 'unmatched'
    ? undefined
    : (row?.dimensionsMm?.astra as Record<string, unknown> | undefined);
  const diag = rdwConfirmed?.[entry.id];
  for (const key of DIM_KEYS) {
    if (prev?.[key] === 'to_confirm') {
      verification[key] = 'to_confirm';
      continue;
    }
    let baseValue: unknown;
    if (rdwConfirmed) {
      const confirmed = diag?.confirmedFields?.[key]?.value;
      baseValue = typeof confirmed === 'number' && Number.isFinite(confirmed) ? confirmed : undefined;
    } else {
      baseValue = rdw?.dimensionsMm?.[key];
    }
    verification[key] = dimCorroborated(entry.dimensions?.[key], astra?.[key], baseValue)
      ? 'verified'
      : 'to_confirm';
  }
  return verification;
}

/**
 * Catálogo público: cópia curada das entradas locais (oficiais, crawler elegível e adições),
 * sem `priceEur`, sem `sourceUrl` e sem campos internos do crawler. ASTRA/base aberta ficam
 * apenas como selo de qualidade (`verification`). Se a nota da versão declara um intervalo
 * WLTP, os escalares de autonomia/consumo ficam `null` (nunca se reduz um intervalo a um valor).
 */
export function buildPublicCatalogEntries(
  localEntries: CatalogEntryJson[],
  rdwList: RdwRecord[],
  rows: CrossCheckRow[],
  rdwConfirmed?: Record<string, RdwConfirmedMatch>,
): CatalogEntryJson[] {
  const rdwById = new Map(rdwList.map((r) => [r.id, r]));
  const rowById = new Map(rows.map((r) => [r.id, r]));
  const out: CatalogEntryJson[] = [];

  for (const local of localEntries) {
    const rdw = rdwById.get(local.id);
    const row = rowById.get(local.id);
    const entry = cleanCrawlerEntry(local);
    dropEstimatedWheelbase(entry);
    entry.priceEur = null;
    delete entry.sourceUrl;

    const prev = isPlainObject(local.verification) ? (local.verification as Record<string, string>) : undefined;
    entry.verification = computeDimVerification(entry, rdw, row, rdwConfirmed, prev);

    if (versionNoteDeclaresWltpInterval(local.versionNote)) {
      if (entry.rangeWltpKm != null) entry.rangeWltpKm = null;
      if (entry.consumptionValue != null) entry.consumptionValue = null;
    }
    if (entry.consumptionValue == null && entry.consumptionUnit != null) entry.consumptionUnit = null;

    out.push(orderEntry(entry, true));
  }
  return out;
}

function cleanCrawlerEntry(raw: CatalogEntryJson): CatalogEntryJson {
  const out: CatalogEntryJson = {};
  for (const key of PUBLIC_ENTRY_FIELDS) {
    if (CRAWLER_INTERNAL_FIELDS.has(key)) continue;
    if (Object.prototype.hasOwnProperty.call(raw, key) && raw[key] !== undefined) out[key] = raw[key];
  }
  out.id = raw.id;
  out.brand = String(raw.brand ?? '').trim().toUpperCase();
  out.model = String(raw.model ?? '').trim().toUpperCase();
  out.priceEur = null;
  const d = raw.dimensions ?? {};
  out.dimensions = {
    lengthMm: d.lengthMm,
    widthMm: d.widthMm,
    heightMm: d.heightMm,
    wheelbaseMm: d.wheelbaseMm,
  };
  out.estimated = Array.isArray(raw.estimated) ? [...raw.estimated] : [];
  return out;
}

function buildOfficialEntry(official: CatalogEntryJson, rdw: RdwRecord | undefined): CatalogEntryJson {
  const { entry } = mergeVehicleRecord(official as any, rdw as any, { mode: 'local' });
  const out: CatalogEntryJson = { ...(entry as unknown as Record<string, unknown>) };
  out.brand = String(out.brand ?? '').trim().toUpperCase();
  out.model = String(out.model ?? '').trim().toUpperCase();
  out.priceEur = null;
  const d = out.dimensions ?? {};
  out.dimensions = {
    lengthMm: d.lengthMm,
    widthMm: d.widthMm,
    heightMm: d.heightMm,
    wheelbaseMm: d.wheelbaseMm,
  };
  out.estimated = Array.isArray(out.estimated) ? [...out.estimated] : [];
  out.verification = isPlainObject(out.verification) ? { ...out.verification } : {};
  dropEstimatedWheelbase(out);
  return out;
}

export interface BaseBuildResult {
  entries: CatalogEntryJson[];
  officialIds: Set<string>;
  crawlerIds: string[];
  excludedIds: string[];
}

/**
 * Monta as entradas base (sem ASTRA): oficiais via `mergeVehicleRecord` com a base aberta (RDW)
 * e candidatos do crawler com medidas reais, excluindo os ids da curadoria.
 */
export function buildBaseEntries(input: {
  officialList: CatalogEntryJson[];
  rawList: CatalogEntryJson[];
  rdwList: RdwRecord[];
  curation: Curation;
}): BaseBuildResult {
  const { officialList, rawList, rdwList, curation } = input;
  const rdwById = new Map(rdwList.map((r) => [r.id, r]));
  const officialIds = new Set(officialList.map((o) => o.id));
  const excludedIds = new Set((curation.exclusions ?? []).map((e) => e.id));

  const rawById = new Map(rawList.map((r) => [r.id, r]));
  for (const id of excludedIds) {
    if (!officialIds.has(id) && !rawById.has(id)) {
      throw new Error(`Exclusão de curadoria com id inexistente nas fontes: ${id}`);
    }
    if (officialIds.has(id)) {
      throw new Error(`Exclusão de curadoria sobre um id oficial (não suportado): ${id}`);
    }
  }

  const entries: CatalogEntryJson[] = [];
  for (const official of officialList) {
    if (excludedIds.has(official.id)) continue;
    entries.push(buildOfficialEntry(official, rdwById.get(official.id)));
  }

  const crawlerIds: string[] = [];
  for (const raw of rawList) {
    if (officialIds.has(raw.id)) continue;
    if (!isRealCrawlerCandidate(raw)) continue;
    if (excludedIds.has(raw.id)) continue;
    crawlerIds.push(raw.id);
    entries.push(cleanCrawlerEntry(raw));
  }

  for (const added of curation.additions ?? []) {
    if (entries.some((e) => e.id === added.id)) throw new Error(`Adição de curadoria com id repetido: ${added.id}`);
    entries.push({ ...added, dimensions: { ...added.dimensions }, priceEur: null });
  }

  for (const id of Object.keys(curation.overrides ?? {})) {
    if (excludedIds.has(id)) throw new Error(`Override de curadoria sobre um id excluído: ${id}`);
    if (!entries.some((e) => e.id === id)) throw new Error(`Override de curadoria com id fora do catálogo: ${id}`);
  }

  return { entries, officialIds, crawlerIds, excludedIds: [...excludedIds] };
}

/**
 * Aplica dimensões ASTRA eDatenblatt (1 mm) aos registos oficiais cujo match é
 * `ta_and_variant` (variante exata). Intervalos: mantém o valor atual se estiver dentro
 * do intervalo; caso contrário mantém-no mas marca `to_confirm` (o relatório assinala conflito).
 */
export function applyAstraToOfficialEntries(
  entries: CatalogEntryJson[],
  officialIds: Set<string>,
  rowsById: Map<string, CrossCheckRow>,
): void {
  for (const entry of entries) {
    if (!officialIds.has(entry.id)) continue;
    const row = rowsById.get(entry.id);
    if (!row || row.matchMethod !== 'ta_and_variant') continue;
    const astra = row.dimensionsMm?.astra;
    if (!astra) continue;
    const verification: Record<string, string> = { ...(entry.verification ?? {}) };
    const estimated: string[] = Array.isArray(entry.estimated) ? [...entry.estimated] : [];
    for (const key of DIM_KEYS) {
      const val = astra[key];
      if (val == null) continue;
      const cur = entry.dimensions?.[key];
      if (Array.isArray(val)) {
        verification[key] = typeof cur === 'number' && cur >= val[0] && cur <= val[1] ? 'verified' : 'to_confirm';
      } else {
        entry.dimensions[key] = val;
        verification[key] = 'verified';
      }
      const idx = estimated.indexOf(key);
      if (idx >= 0) estimated.splice(idx, 1);
    }
    entry.verification = verification;
    entry.estimated = estimated;
  }
}

function buildAstraMatchFromRow(row: CrossCheckRow, note?: string): CurationAstraMatch | null {
  if (row.matchMethod === 'unmatched') return null;
  const m: CurationAstraMatch = {
    method: row.matchMethod as CurationAstraMatch['method'],
    typeApprovalBase: row.typeApprovalBase ?? null,
    matchedName: row.matchedName ?? null,
    matchedVariant: row.matchedVariant ?? null,
    strictVariant: !!row.tasStrictVariantMatched,
    conflicts: Array.isArray(row.conflicts) ? row.conflicts.length : 0,
  };
  if (note) m.note = note;
  return m;
}

/** Recolhe as referências ASTRA manuais da curadoria para o cruzamento (relatório). */
export function buildManualMatches(curation: Curation): Record<string, CrossCheckManualMatch> {
  const out: Record<string, CrossCheckManualMatch> = {};
  for (const [id, ov] of Object.entries(curation.overrides ?? {})) {
    if (!ov?.astraMatch) continue;
    out[id] = {
      method: ov.astraMatch.method,
      typeApprovalBase: ov.astraMatch.typeApprovalBase ?? null,
      matchedVariant: ov.astraMatch.matchedVariant ?? null,
    };
  }
  return out;
}

/**
 * Preenche `astraMatch` e `dataConfidence` a partir das linhas do relatório; as notas
 * (`override.astraMatch.note` ou `override.astraNote`) são anexadas. As referências
 * manuais entram no relatório via `buildManualMatches`, pelo que o catálogo e o
 * relatório partilham a mesma correspondência.
 */
export function attachAstraMetadata(
  entries: CatalogEntryJson[],
  rowsById: Map<string, CrossCheckRow>,
  curation: Curation,
): void {
  for (const entry of entries) {
    const ov = curation.overrides?.[entry.id];
    const note = ov?.astraMatch?.note ?? ov?.astraNote;
    const row = ov?.semReferencia ? undefined : rowsById.get(entry.id);
    const astraMatch: CurationAstraMatch = (row ? buildAstraMatchFromRow(row, note) : null) ?? {
      method: 'unmatched',
      typeApprovalBase: null,
      matchedName: null,
      matchedVariant: null,
      strictVariant: false,
      conflicts: 0,
      ...(note ? { note } : {}),
    };
    entry.astraMatch = astraMatch;
    entry.dataConfidence = computeDataConfidence(astraMatch);
  }
}

/* ------------------------------------------------------------------ */
/* Índice de variantes ASTRA por carro do catálogo (docs internas)     */
/* ------------------------------------------------------------------ */

function normVIndex(s: unknown): string {
  return String(s ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, ' ')
    .trim();
}

function makeKeyVIndex(s: unknown): string {
  const n = normVIndex(s);
  const map: Record<string, string> = {
    VOLKSWAGEN: 'VW',
    VW: 'VW',
    'MERCEDES BENZ': 'MERCEDES',
    'MERCEDES BENZ AG': 'MERCEDES',
  };
  return map[n] ?? n;
}

function modelTokensVIndex(s: unknown): string[] {
  return normVIndex(s)
    .split(' ')
    .filter((t) => t && !['THE', 'NEW', 'ALL', 'ELECTRIC', 'ELETRICO', '100'].includes(t));
}

function modelMatchVIndex(catBrand: string, catModel: string, row: Record<string, any>): boolean {
  const b = makeKeyVIndex(catBrand);
  const rb = makeKeyVIndex(row.make ?? row.manufacturer ?? '');
  if (b !== rb) return false;
  const ct = modelTokensVIndex(catModel);
  const rt = modelTokensVIndex([row.commercialName, row.model, row.makeModel].filter(Boolean).join(' '));
  if (!ct.length || !rt.length) return false;
  return ct.every((t) => rt.includes(t)) || rt.some((t) => ct.join(' ') === t);
}

export function buildVariantsIndex(
  catalog: CatalogEntryJson[],
  edList: AstraEdRecord[],
  tasList: AstraTasRecord[],
  generatedAt: string,
) {
  const items = [];
  for (const car of catalog) {
    const edRows = edList
      .filter((r) => modelMatchVIndex(car.brand, car.model, r as unknown as Record<string, any>))
      .map((r: any) => ({
        source: 'eDatenblatt',
        make: r.make,
        commercialName: r.commercialName,
        model: r.model,
        typeApprovalBase: r.typeApprovalBase,
        variant: r.variant,
        lengthMm: r.lengthMm,
        widthMm: r.widthMm,
        heightMm: r.heightMm,
        wheelbaseMm: r.wheelbaseMm,
        massRunningOrderKg: r.massRunningOrderKg,
        seats: r.seats,
        body: r.bodyWork,
      }));
    const tasRows = tasList
      .filter((r) => modelMatchVIndex(car.brand, car.model, r as unknown as Record<string, any>))
      .slice(0, 80)
      .map((r: any) => ({
        source: 'TAS',
        make: r.make,
        commercialName: r.commercialName,
        model: r.model,
        typeApprovalBase: r.typeApprovalBase,
        variant: r.variant,
        lengthMm: r.lengthMm,
        widthMm: r.widthMm,
        heightMm: r.heightMm,
        wheelbaseMm: r.wheelbaseMm,
        massRunningOrderKg: r.massRunningOrderKg,
        seats: r.seats,
        fuelCode: r.fuelCode,
        powerKw: r.powerKw,
        torqueNm: r.torqueNm,
        topSpeedKmh: r.topSpeedKmh,
        wltpElecRangeKm: r.wltpElecRangeKm,
      }));
    items.push({
      catalogId: car.id,
      brand: car.brand,
      model: car.model,
      catalogDims: car.dimensions,
      edCount: edRows.length,
      tasCount: tasRows.length,
      edVariants: edRows.slice(0, 40),
      tasVariants: tasRows.slice(0, 40),
    });
  }
  return { generatedAt, total: items.length, items };
}

/* ------------------------------------------------------------------ */
/* Pipeline completo (sem escrever ficheiros)                          */
/* ------------------------------------------------------------------ */

export interface CatalogPaths {
  root?: string;
  official?: string;
  raw?: string;
  rdw?: string;
  rdwDiagnosis?: string;
  curation?: string;
  ed?: string;
  tas?: string;
  now?: string;
}

export interface CatalogData {
  entries: CatalogEntryJson[];
  report: { summary: CrossCheckRowReportSummary; rows: CrossCheckRow[] };
  variantsIndex: ReturnType<typeof buildVariantsIndex>;
  curation: Curation;
  stats: { official: number; crawler: number; excluded: number; total: number };
}

type CrossCheckRowReportSummary = ReturnType<typeof runCrossCheck>['summary'];

function readJson<T>(p: string): T {
  return JSON.parse(fs.readFileSync(p, 'utf8')) as T;
}

export interface RdwDiagnosisCarLike {
  id?: string;
  state: string;
  confirmedFields?: Record<string, unknown>;
  compatibleCandidates?: RdwDiagnosisCandidateRef[];
}

/**
 * Converte um carro do diagnóstico RDW v2 para o formato do cruzamento.
 * Nunca escolhe a primeira candidata: TA/variante só são herdados quando iguais
 * em todas as candidatas compatíveis (ou quando o resumo já os traz em confirmedFields
 * e não há lista de candidatas).
 */
export function rdwConfirmedFromDiagnosisCar(car: RdwDiagnosisCarLike): RdwConfirmedMatch {
  const confirmedFields: NonNullable<RdwConfirmedMatch['confirmedFields']> = {};
  for (const [key, entry] of Object.entries(car.confirmedFields ?? {})) {
    if (isPlainObject(entry) && 'value' in entry) {
      confirmedFields[key] = {
        value: entry.value,
        ...(typeof entry.evidence === 'string' ? { evidence: entry.evidence } : {}),
      };
    }
  }
  const candidates = Array.isArray(car.compatibleCandidates)
    ? car.compatibleCandidates
        .filter((c): c is RdwDiagnosisCandidateRef => !!c && typeof c === 'object')
        .map((c) => ({ typeApproval: c.typeApproval ?? null, variant: c.variant ?? null }))
    : [];
  const fallbackTa = typeof confirmedFields.typeApprovalBase?.value === 'string'
    ? confirmedFields.typeApprovalBase.value
    : null;
  const fallbackVariant = typeof confirmedFields.variant?.value === 'string'
    ? confirmedFields.variant.value
    : null;
  const identity = confirmedRdwIdentity({
    typeApprovalBase: fallbackTa,
    variant: fallbackVariant,
    compatibleCandidates: candidates.length ? candidates : undefined,
  });
  return {
    state: car.state,
    typeApprovalBase: identity.typeApprovalBase,
    variant: identity.variant,
    confirmedFields,
    ...(candidates.length ? { compatibleCandidates: candidates } : {}),
  };
}

export function rdwConfirmedFromDiagnosis(raw: { cars?: RdwDiagnosisCarLike[] }): Record<string, RdwConfirmedMatch> {
  const out: Record<string, RdwConfirmedMatch> = {};
  for (const car of raw.cars ?? []) {
    if (!car?.id) continue;
    out[car.id] = rdwConfirmedFromDiagnosisCar(car);
  }
  return out;
}

export function loadRdwConfirmed(pathFile: string): Record<string, RdwConfirmedMatch> | undefined {
  if (!fs.existsSync(pathFile)) return undefined;
  const raw = readJson<{ cars?: RdwDiagnosisCarLike[] }>(pathFile);
  return rdwConfirmedFromDiagnosis(raw);
}

export function resolvePaths(opts: CatalogPaths = {}) {
  const root = opts.root ?? process.cwd();
  return {
    root,
    official: opts.official ?? path.join(root, 'data/sources/official.json'),
    raw: opts.raw ?? path.join(root, 'data/sources/veiculos.json'),
    rdw: opts.rdw ?? path.join(root, 'data/sources/rdw.json'),
    rdwDiagnosis: opts.rdwDiagnosis ?? path.join(root, 'data/sources/rdw-variant-diagnosis-v2-summary.json'),
    curation: opts.curation ?? path.join(root, 'data/curation/catalog-overrides.json'),
    ed: opts.ed ?? path.join(root, '.cache/astra/prepared/edatenblatt-m1.json'),
    tas: opts.tas ?? path.join(root, '.cache/astra/prepared/tas-m1-active.json'),
  };
}

export function astraPreparedAvailable(opts: CatalogPaths = {}): boolean {
  const p = resolvePaths(opts);
  return fs.existsSync(p.ed) && fs.existsSync(p.tas);
}

/**
 * Constrói o catálogo público em memória: base + ASTRA estrita + overrides + relatório +
 * índice de variantes. Não escreve ficheiros nem altera as fontes.
 */
export function buildCatalogData(opts: CatalogPaths = {}): CatalogData {
  const p = resolvePaths(opts);
  if (!fs.existsSync(p.ed) || !fs.existsSync(p.tas)) {
    throw new Error(
      `Dados ASTRA preparados não encontrados (${p.ed} / ${p.tas}). Correr antes: node server/prepareAstra.mjs`,
    );
  }
  const officialList = readJson<CatalogEntryJson[]>(p.official);
  const rawList = readJson<CatalogEntryJson[]>(p.raw);
  const rdwList = readJson<RdwRecord[]>(p.rdw);
  const curation = readJson<Curation>(p.curation);
  if (curation.schemaVersion !== 1) throw new Error(`schemaVersion de curadoria não suportada: ${curation.schemaVersion}`);
  const edList = readJson<AstraEdRecord[]>(p.ed);
  const tasList = readJson<AstraTasRecord[]>(p.tas);

  const base = buildBaseEntries({ officialList, rawList, rdwList, curation });
  const entries = base.entries;

  // 1) Primeiro cruzamento: obtém o match ASTRA de cada registo oficial.
  const manualMatches = buildManualMatches(curation);
  const rdwConfirmed = loadRdwConfirmed(p.rdwDiagnosis);
  const first = runCrossCheck({
    edList,
    tasList,
    rdwList,
    catalogList: entries as unknown as OfficialRecord[],
    manualMatches,
    rdwConfirmed,
  });
  const firstById = new Map(first.rows.map((r) => [r.id, r]));

  // 2) Dimensões ASTRA (1 mm) nos oficiais com variante exata.
  applyAstraToOfficialEntries(entries, base.officialIds, firstById);

  // 3) Overrides da curadoria prevalecem.
  for (const entry of entries) {
    const ov = curation.overrides?.[entry.id];
    if (ov?.fields) applyOverrideFields(entry, ov.fields);
    dropEstimatedWheelbase(entry);
  }

  // 4) Cruzamento final (relatório público) já sobre os dados curados.
  const generatedAt = opts.now ?? new Date().toISOString();
  const second = runCrossCheck({
    edList,
    tasList,
    rdwList,
    catalogList: entries as unknown as OfficialRecord[],
    manualMatches,
    rdwConfirmed,
    generatedAt,
  });
  const secondById = new Map(second.rows.map((r) => [r.id, r]));

  // 5) Metadados internos (astraMatch/dataConfidence) e ordem canónica dos campos.
  attachAstraMetadata(entries, secondById, curation);

  // 5b) Alinha `verification` local com o mesmo gate RDW/ASTRA usado na publicação.
  const rdwById = new Map(rdwList.map((r) => [r.id, r]));
  for (const entry of entries) {
    if (entry.verification === undefined) continue;
    const prev = isPlainObject(entry.verification) ? (entry.verification as Record<string, string>) : undefined;
    entry.verification = computeDimVerification(entry, rdwById.get(entry.id), secondById.get(entry.id), rdwConfirmed, prev);
  }

  const ordered = entries.map((e) => orderEntry(e));

  const variantsIndex = buildVariantsIndex(ordered, edList, tasList, generatedAt);

  return {
    entries: ordered,
    report: { summary: second.summary, rows: second.rows },
    variantsIndex,
    curation,
    stats: {
      official: ordered.length - base.crawlerIds.length - (curation.additions?.length ?? 0),
      crawler: base.crawlerIds.length,
      excluded: curation.exclusions.length,
      total: ordered.length,
    },
  };
}

function writeJson(file: string, data: unknown): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n', 'utf8');
}

function main(): void {
  const root = process.cwd();
  const data = buildCatalogData({ root });
  const p = resolvePaths({ root });

  const rdwList = readJson<RdwRecord[]>(p.rdw);
  const rdwConfirmed = loadRdwConfirmed(p.rdwDiagnosis);
  const publicEntries = buildPublicCatalogEntries(data.entries, rdwList, data.report.rows, rdwConfirmed);
  writeJson(path.join(root, 'public/data/veiculos-abertos.json'), publicEntries);
  writeJson(path.join(root, 'data/sources/merged-local.json'), data.entries);
  writeJson(path.join(root, 'data/sources/astra-cross-report-public.json'), data.report);
  writeJson(path.join(root, 'data/sources/astra-variants-index.json'), data.variantsIndex);

  const conf: Record<string, number> = {};
  for (const e of data.entries) conf[e.dataConfidence] = (conf[e.dataConfidence] ?? 0) + 1;

  console.log(`Catálogo local: ${data.stats.total} carros, com URL de verificação.`);
  console.log(`Catálogo público: ${publicEntries.length} carros do catálogo local, sem preços nem URL de origem.`);
  console.log(`Sem preços (priceEur=null em todos).`);
  console.log(`Confiança: ${Object.entries(conf).map(([k, v]) => `${k}=${v}`).join(', ')}`);
  console.log(`ASTRA: ${JSON.stringify(data.report.summary)}`);
  console.log('Ficheiros escritos: public/data/veiculos-abertos.json, data/sources/merged-local.json, data/sources/astra-cross-report-public.json, data/sources/astra-variants-index.json');
  console.log(`Fontes: ${path.relative(root, p.official)}, ${path.relative(root, p.raw)}, ${path.relative(root, p.curation)}`);
}

const isMain = process.argv[1] != null && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) main();
