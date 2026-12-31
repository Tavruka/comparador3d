/**
 * Cruzamento so-leitura entre ASTRA (.cache/astra/prepared/), RDW (data/sources/rdw.json)
 * e crawler oficial (data/sources/official.json).
 *
 * NAO altera official.json, rdw.json nem veiculos.json.
 *
 * Regras de seguranca implementadas:
 *   1. Chave primaria: `typeApprovalBase` (remove emendas `-YYYY/NNNN` e extensoes `*NN`).
 *   2. Campos TAS (binario, consumos, balanco traseiro, reboque) SO sao fundidos quando
 *      `variant` E motorizacao (`fuel` / `powertrain`) coincidem â€” evita misturar gasolina
 *      com PHEV/BEV como aconteceu na sonda inicial (ex.: Cupra Formentor / BMW i7).
 *   3. PHEVs usam preferencialmente `wltpWeightedFuelL100` / `wltpWeightedCo2Gkm` / `wltpPhevRangeKm`.
 *   4. Quando nao ha `typeApproval` (ex.: carro presente apenas no crawler), tenta match
 *      por `makeNorm` + `commercialNameNorm` (+ filtro opcional de motorizacao), marcado como `name_fallback`.
 *      Com diagnostico RDW v2 (`rdwConfirmed`), este fallback so e permitido a confirmados;
 *      os restantes ficam `unmatched` (referencias manuais mantem prioridade).
 *   5. Deteta conflitos de dimensoes com tolerancias explicitas:
 *      - ASTRA vs RDW: > 10 mm (RDW arredonda aos 10 mm)
 *      - ASTRA vs crawler: > 15 mm (pode indicar versao/geracao diferente)
 *   6. Com diagnostico RDW v2, TA/variante dos confirmados vem so do diagnostico
 *      (nunca de rdw.json), e so se herdam campos iguais em todas as candidatas compativeis.
 *
 * Uso:
 *   npx tsx server/crossCheckAstra.ts
 *   npx tsx server/crossCheckAstra.ts --official=data/sources/official.json --rdw=data/sources/rdw.json --out=data/sources/astra-cross-report.json
 *   npx tsx server/crossCheckAstra.ts --build-astra-db=data/sources/astra.json
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export type RangeOrNum = number | [number, number] | null;

export interface AstraEdRecord {
  source: 'astra_edatenblatt';
  typeApprovalBase: string | null;
  typeApprovalSample: string | null;
  make: string;
  makeNorm: string;
  commercialName: string;
  commercialNameNorm: string;
  variant: string | null;
  bodyCode: string | null;
  pureElectric: boolean;
  hybridClass: string | null;
  fuelCode: string | null;
  doors: number | null;
  seats: RangeOrNum;
  lengthMm: RangeOrNum;
  widthMm: RangeOrNum;
  heightMm: RangeOrNum;
  wheelbaseMm: RangeOrNum;
  rearOverhangMm: RangeOrNum;
  axleTrack1Mm: RangeOrNum;
  axleTrack2Mm: RangeOrNum;
  runningOrderKg: RangeOrNum;
  actualMassKg: RangeOrNum;
  maxMassKg: RangeOrNum;
  towingBrakedKg: RangeOrNum;
  towingUnbrakedKg: RangeOrNum;
  powerIceKw: RangeOrNum;
  powerEvKw: RangeOrNum;
  continuousPowerKw: RangeOrNum;
  topSpeedKmh: RangeOrNum;
  frontalAreaM2: RangeOrNum;
  wltpCo2Gkm: RangeOrNum;
  wltpFuelL100: RangeOrNum;
  wltpElecWhKm: RangeOrNum;
  wltpElecRangeKm: RangeOrNum;
  wltpElecRangeCityKm: RangeOrNum;
  wltpWeightedCo2Gkm: RangeOrNum;
  wltpWeightedFuelL100: RangeOrNum;
  wltpPhevElecWhKm: RangeOrNum;
  wltpPhevRangeKm: RangeOrNum;
  euroLevel: string | null;
  latestLastMod: string | null;
  sampleCount: number;
}

export interface AstraTasRecord {
  source: 'astra_tas';
  typeApprovalBase: string | null;
  typeApprovalRaw: string | null;
  make: string;
  makeNorm: string;
  commercialName: string;
  commercialNameNorm: string;
  variant: string | null;
  bodyCode: string | null;
  fuel: string | null;
  driveType: string | null;
  offVehicleCharging: string | null;
  doors: number | null;
  seats: RangeOrNum;
  mirrorPosition: string | null;
  lengthMm: RangeOrNum;
  widthMm: RangeOrNum;
  heightMm: RangeOrNum;
  wheelbaseMm: RangeOrNum;
  frontOverhangMm: RangeOrNum;
  rearOverhangMm: RangeOrNum;
  axleTrack1Mm: RangeOrNum;
  axleTrack2Mm: RangeOrNum;
  runningOrderKg: RangeOrNum;
  maxMassKg: RangeOrNum;
  towingBrakedKg: number | null;
  towingUnbrakedKg: number | null;
  roofLoadKg: number | null;
  powerKw: RangeOrNum;
  continuousPowerKw: RangeOrNum;
  torqueNm: RangeOrNum;
  topSpeedKmh: RangeOrNum;
  wltpFuelL100: RangeOrNum;
  wltpCo2Gkm: RangeOrNum;
  wltpElecWhKm: RangeOrNum;
  wltpElecRangeKm: RangeOrNum;
  soundDriveByDb: number | null;
  euroLevel: string | null;
  tyreRimsSample: string | null;
  latestApprovalDate: string | null;
  latestChange: string | null;
  recordCount: number;
}

export interface RdwRecord {
  id: string;
  brand: string;
  model: string;
  typeApproval?: string | null;
  variant?: string | null;
  dimensionsMm?: {
    lengthMm?: number | null;
    widthMm?: number | null;
    heightMm?: number | null;
    wheelbaseMm?: number | null;
  };
  massKg?: {
    emptyKg?: number | null;
    runningOrderKg?: number | null;
    maxPermissibleKg?: number | null;
  };
  doors?: number | null;
  seats?: number | null;
  topSpeedKmh?: number | null;
  fuel?: Array<{
    type?: string | null;
    netPowerKw?: number | null;
    wltpRangeKm?: number | null;
    wltpConsumptionWhKm?: number | null;
  }>;
}

export interface OfficialRecord {
  id: string;
  brand: string;
  model: string;
  year?: number | null;
  priceEur?: number | null;
  powerHp?: number | null;
  fuelType?: string | null;
  bodyStyle?: string | null;
  weightKg?: number | null;
  dimensions?: {
    lengthMm?: number | null;
    widthMm?: number | null;
    heightMm?: number | null;
    wheelbaseMm?: number | null;
  };
  sourceUrl?: string | null;
}

export type PowertrainClass = 'EV' | 'PHEV' | 'HEV' | 'ICE' | 'UNKNOWN';
export type MatchMethod = 'ta_and_variant' | 'ta_only' | 'name_fallback' | 'unmatched';

function parseArgs(argv: string[]) {
  const args: Record<string, string> = {};
  for (const a of argv) {
    const m = a.match(/^--([^=]+)=(.+)$/);
    if (m) args[m[1]] = m[2];
  }
  return {
    edPath: args.ed || path.join(process.cwd(), '.cache/astra/prepared/edatenblatt-m1.json'),
    tasPath: args.tas || path.join(process.cwd(), '.cache/astra/prepared/tas-m1-active.json'),
    rdwPath: args.rdw || path.join(process.cwd(), 'data/sources/rdw.json'),
    officialPath: args.official || path.join(process.cwd(), 'data/sources/official.json'),
    outPath: args.out || path.join(process.cwd(), 'data/sources/astra-cross-report.json'),
    astraDbOut: args['build-astra-db'] || null,
  };
}

export function normalizeTypeApprovalBase(s: string | null | undefined): string {
  if (!s) return '';
  const m = String(s).trim().toLowerCase().match(/^(e\d+\*\d{4}\/\d+)(?:-[^*]+)?\*(\d+)/);
  if (m) return `${m[1]}*${m[2]}`;
  return String(s).trim().toLowerCase();
}

function normText(s: string | null | undefined): string {
  return String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function numVal(v: RangeOrNum | undefined): number | null {
  if (v == null) return null;
  if (Array.isArray(v)) return v[0];
  return v;
}

function deltaFromRangeOrNum(astra: RangeOrNum | undefined, other: number | null | undefined): number | null {
  if (astra == null || other == null) return null;
  if (Array.isArray(astra)) {
    if (other >= astra[0] && other <= astra[1]) return 0;
    return other < astra[0] ? astra[0] - other : astra[1] - other;
  }
  return astra - other;
}

function classifyEdPowertrain(r: AstraEdRecord): PowertrainClass {
  if (r.pureElectric) return 'EV';
  const hy = (r.hybridClass || '').toUpperCase();
  if (hy.includes('OVC')) return 'PHEV';
  if (hy.includes('NOVC') || hy.includes('HEV')) return 'HEV';
  return 'ICE';
}

function classifyTasPowertrain(r: AstraTasRecord): PowertrainClass {
  const fuel = (r.fuel || '').toUpperCase();
  if (fuel === 'E' || fuel === 'EL') return 'EV';
  if ((r.offVehicleCharging || '').toUpperCase() === 'Y' || fuel.includes('P')) return 'PHEV';
  if (fuel.includes('H')) return 'HEV';
  if (fuel) return 'ICE';
  return 'UNKNOWN';
}

function classifyOfficialPowertrain(r: OfficialRecord | undefined): PowertrainClass {
  const ft = (r?.fuelType || '').toUpperCase();
  if (ft === 'EV' || ft === 'BEV' || ft.includes('ELEC')) return 'EV';
  if (ft === 'PHEV' || ft.includes('PLUG')) return 'PHEV';
  if (ft === 'HEV' || ft === 'MHEV' || ft.includes('HYB')) return 'HEV';
  if (ft) return 'ICE';
  return 'UNKNOWN';
}

function classifyRdwPowertrain(r: RdwRecord | undefined): PowertrainClass {
  const types = (r?.fuel || []).map((f) => (f.type || '').toLowerCase());
  const hasElec = types.some((t) => t.includes('elektr'));
  const hasComb = types.some((t) => t.includes('benz') || t.includes('diesel') || t.includes('lpg'));
  if (hasElec && !hasComb) return 'EV';
  if (hasElec && hasComb) {
    const hasRange = (r?.fuel || []).some((f) => f.wltpRangeKm != null && f.wltpRangeKm > 0);
    return hasRange ? 'PHEV' : 'HEV';
  }
  if (hasComb) return 'ICE';
  return 'UNKNOWN';
}

function compatiblePowertrain(a: PowertrainClass, b: PowertrainClass): boolean {
  if (a === 'UNKNOWN' || b === 'UNKNOWN') return true;
  if (a === b) return true;
  // Permite compatibilidade branda entre HEV e PHEV apenas se for mesma variante exata; nunca EV vs ICE/PHEV.
  return false;
}

function tokenScore(queryModel: string, candidateName: string): number {
  const q = new Set(normText(queryModel).split(' ').filter(Boolean));
  const c = new Set(normText(candidateName).split(' ').filter(Boolean));
  if (!q.size || !c.size) return 0;
  let hits = 0;
  for (const tok of q) if (c.has(tok)) hits++;
  return hits / q.size;
}

function findByName<T extends { makeNorm: string; commercialNameNorm: string; latestLastMod?: string | null; latestApprovalDate?: string | null }>(
  list: T[],
  brand: string,
  model: string,
  powertrainOf: (r: T) => PowertrainClass,
  targetPowertrain: PowertrainClass,
): T | null {
  const bNorm = normText(brand);
  const candidates = list.filter((r) => r.makeNorm === bNorm || r.makeNorm.includes(bNorm) || bNorm.includes(r.makeNorm));
  const scored = candidates
    .map((r) => ({
      r,
      score: tokenScore(model, r.commercialNameNorm),
      ptOk: compatiblePowertrain(powertrainOf(r), targetPowertrain),
      recency: r.latestLastMod || r.latestApprovalDate || '',
    }))
    .filter((x) => x.score >= 0.8 && x.ptOk)
    .sort((a, b) => b.score - a.score || b.recency.localeCompare(a.recency));
  return scored[0]?.r ?? null;
}

export interface CrossCheckConflict {
  field: string;
  pair: string;
  astra: RangeOrNum;
  other: number;
  deltaMm: number;
}

export interface CrossCheckRow {
  id: string;
  brand: string;
  model: string;
  powertrain: PowertrainClass;
  matchMethod: MatchMethod;
  tasStrictVariantMatched: boolean;
  typeApprovalBase: string | null;
  matchedName: string | null;
  matchedVariant: string | null;
  dimensionsMm: {
    astra: {
      lengthMm: RangeOrNum;
      widthMm: RangeOrNum;
      heightMm: RangeOrNum;
      wheelbaseMm: RangeOrNum;
      frontOverhangMm: RangeOrNum;
      rearOverhangMm: RangeOrNum;
    } | null;
    rdw: RdwRecord['dimensionsMm'] | null;
    official: OfficialRecord['dimensions'] | null;
  };
  conflicts: CrossCheckConflict[];
  extras: Record<string, unknown>;
  /** true quando a linha usa uma referência manual da curadoria em vez do matcher automático. */
  manualReference?: true;
}

export interface CrossCheckManualMatch {
  method: MatchMethod;
  typeApprovalBase: string | null;
  matchedVariant: string | null;
}

export interface RdwDiagnosisCandidateRef {
  typeApproval?: string | null;
  variant?: string | null;
}

export interface RdwConfirmedMatch {
  typeApprovalBase: string | null;
  variant: string | null;
  confirmedFields?: Record<string, { value: any; evidence?: string }>;
  state: string;
  /** Candidatas compatíveis do diagnóstico; quando presentes, só se herdam campos iguais em todas. */
  compatibleCandidates?: RdwDiagnosisCandidateRef[];
}

function sameAcrossAll(vals: Array<string | null>): string | null {
  if (vals.length === 0) return null;
  const first = vals[0];
  if (!first) return null;
  return vals.every((v) => v === first) ? first : null;
}

/**
 * Identidade RDW confirmada a partir do diagnóstico v2. Nunca escolhe a primeira
 * candidata: com várias candidatas compatíveis, só herda campos iguais em todas.
 */
export function confirmedRdwIdentity(
  diag: Pick<RdwConfirmedMatch, 'typeApprovalBase' | 'variant' | 'compatibleCandidates' | 'confirmedFields'>,
): { typeApprovalBase: string | null; variant: string | null } {
  const cands = diag.compatibleCandidates;
  if (Array.isArray(cands) && cands.length > 0) {
    const ta = sameAcrossAll(
      cands.map((c) => (c?.typeApproval ? normalizeTypeApprovalBase(c.typeApproval) || null : null)),
    );
    const variant = sameAcrossAll(
      cands.map((c) => {
        const v = typeof c?.variant === 'string' ? c.variant.trim() : '';
        return v ? v.toUpperCase() : null;
      }),
    );
    return { typeApprovalBase: ta, variant };
  }
  const fieldTa = diag.typeApprovalBase ? normalizeTypeApprovalBase(diag.typeApprovalBase) || null : null;
  const fieldVariant = diag.variant ? diag.variant.trim() || null : null;
  return { typeApprovalBase: fieldTa, variant: fieldVariant };
}

export interface CrossCheckInput {
  edList: AstraEdRecord[];
  tasList: AstraTasRecord[];
  rdwList?: RdwRecord[];
  catalogList?: OfficialRecord[];
  /**
   * Referências manuais da curadoria (por id): quando `typeApprovalBase` + `matchedVariant`
   * existem no eDatenblatt, substituem o matcher automático nessa linha do relatório.
   */
  manualMatches?: Record<string, CrossCheckManualMatch>;
  /**
   * Diagnóstico RDW v2: quando fornecido, só usa homologação/variante RDW de ids confirmados.
   * Ambíguos não herdam TA/variante (evita match errado).
   */
  rdwConfirmed?: Record<string, RdwConfirmedMatch>;
  generatedAt?: string;
}

export interface CrossCheckResult {
  generatedAt: string;
  summary: {
    generatedAt: string;
    totalCatalogIds: number;
    matchedTaAndVariant: number;
    matchedTaOnly: number;
    matchedNameFallback: number;
    unmatched: number;
    tasStrictVariantMatched: number;
    rowsWithConflicts: number;
    totalConflicts: number;
  };
  rows: CrossCheckRow[];
  astraDbRows: unknown[];
}

/**
 * Cruzamento em memoria (reutilizado por `publishCatalog.ts` e pela CLI).
 * Nao escreve ficheiros nem altera as listas recebidas.
 */
export function runCrossCheck(input: CrossCheckInput): CrossCheckResult {
  const edList = input.edList;
  const tasList = input.tasList;
  const rdwList = input.rdwList ?? [];
  const officialList = input.catalogList ?? [];

  const edByTa = new Map<string, AstraEdRecord[]>();
  for (const r of edList) {
    if (!r.typeApprovalBase) continue;
    const arr = edByTa.get(r.typeApprovalBase) || [];
    arr.push(r);
    edByTa.set(r.typeApprovalBase, arr);
  }
  const tasByTa = new Map<string, AstraTasRecord[]>();
  for (const r of tasList) {
    if (!r.typeApprovalBase) continue;
    const arr = tasByTa.get(r.typeApprovalBase) || [];
    arr.push(r);
    tasByTa.set(r.typeApprovalBase, arr);
  }

  const rdwById = new Map(rdwList.map((r) => [r.id, r]));
  const offById = new Map(officialList.map((r) => [r.id, r]));
  const allIds = [
    ...new Set([
      ...rdwList.map((r) => r.id),
      ...officialList.map((r) => r.id),
      ...Object.keys(input.rdwConfirmed ?? {}),
    ]),
  ];

  const reportRows: CrossCheckRow[] = [];
  const astraDbRows: unknown[] = [];

  for (const id of allIds) {
    const rdw = rdwById.get(id);
    const off = offById.get(id);
    const brand = off?.brand || rdw?.brand || '';
    const model = off?.model || rdw?.model || '';
    const rdwDiag = input.rdwConfirmed?.[id];
    const rdwDiagnosisActive = input.rdwConfirmed !== undefined;
    const rdwDiagConfirmed = rdwDiag?.state === 'confirmado';
    // Fase 2: com diagnóstico v2, TA/variante vêm só do diagnóstico dos ids confirmados
    // (nunca de rdw.json, mesmo que o id não exista em rdw.json). Ambíguos/outros não herdam.
    // Sem diagnóstico (CLI/relatório legacy), mantém o comportamento anterior baseado em rdw.json.
    const rdwIdentity = rdwDiagConfirmed ? confirmedRdwIdentity(rdwDiag!) : null;
    const taBase = rdwDiagnosisActive
      ? (rdwIdentity?.typeApprovalBase ?? '')
      : normalizeTypeApprovalBase(rdw?.typeApproval);
    const rdwVariantTrusted = rdwDiagnosisActive
      ? (rdwIdentity?.variant ?? null)
      : (rdw?.variant || null);
    const targetPt = classifyOfficialPowertrain(off) !== 'UNKNOWN'
      ? classifyOfficialPowertrain(off)
      : classifyRdwPowertrain(rdw);

    // 0) Referencia manual da curadoria: prevalece sobre o matcher automatico quando
    //    o par typeApprovalBase + variant existe no eDatenblatt.
    let edMatch: AstraEdRecord | null = null;
    let edMethod: MatchMethod = 'unmatched';
    let manualReference = false;
    const manual = input.manualMatches?.[id];
    if (manual?.typeApprovalBase && manual.matchedVariant) {
      const cands = edByTa.get(manual.typeApprovalBase) || [];
      const hit = cands.find((c) => c.variant === manual.matchedVariant) || null;
      if (hit) {
        edMatch = hit;
        edMethod = manual.method;
        manualReference = true;
      }
    }

    // 1) Match eDatenblatt (precisao 1 mm, fonte primaria ASTRA)
    if (!manualReference) {
      if (taBase) {
        const cands = edByTa.get(taBase) || [];
        const exactVar = rdwVariantTrusted ? cands.find((c) => c.variant === rdwVariantTrusted) : undefined;
        if (exactVar) {
          edMatch = exactVar;
          edMethod = 'ta_and_variant';
        } else {
          const ptCands = cands.filter((c) => compatiblePowertrain(classifyEdPowertrain(c), targetPt));
          if (ptCands.length > 0) {
            edMatch = ptCands.sort((a, b) => (b.latestLastMod || '').localeCompare(a.latestLastMod || ''))[0];
            edMethod = 'ta_only';
          }
        }
      }
      // Fase 2: com diagnóstico v2, os não confirmados não podem receber variante/TA por
      // fallback de nome (ficam unmatched). Referências manuais já foram aplicadas acima.
      const allowNameFallback = !rdwDiagnosisActive || rdwDiagConfirmed;
      if (!edMatch && brand && model && allowNameFallback) {
        edMatch = findByName(edList, brand, model, classifyEdPowertrain, targetPt);
        if (edMatch) edMethod = 'name_fallback';
      }
    }

    // 2) Match TAS estrito: SO funde dados TAS (binario, consumos, balancos) quando variant
    //    E motorizacao coincidem (evita leak gasolina -> PHEV/EV).
    //    Em `ta_only` com diagnóstico confirmado, o eDatenblatt só tem outra variante da mesma
    //    TA (ex.: kia-seltos-sport: diagnóstico C5P12, eDatenblatt C5P14): não herdar dados
    //    dependentes dessa variante; a TAS estrita passa a usar a variante confirmada.
    const variantMismatch = rdwDiagnosisActive && rdwDiagConfirmed && edMethod === 'ta_only'
      && !!rdwVariantTrusted && !!edMatch?.variant && edMatch.variant !== rdwVariantTrusted;
    const edData = variantMismatch ? null : edMatch;
    const chosenVariant = variantMismatch
      ? rdwVariantTrusted
      : (edMatch?.variant || rdwVariantTrusted || null);
    const chosenTaBase = taBase || edMatch?.typeApprovalBase || '';
    const chosenPt = edData ? classifyEdPowertrain(edData) : targetPt;

    let tasStrictMatch: AstraTasRecord | null = null;
    if (chosenTaBase && chosenVariant) {
      const cands = tasByTa.get(chosenTaBase) || [];
      tasStrictMatch = cands.find(
        (c) => c.variant === chosenVariant && compatiblePowertrain(classifyTasPowertrain(c), chosenPt),
      ) || null;
    }

    // Balancos sao geometricos (nao dependem de binario/consumo), mas ainda assim exigem variant exata
    // ou mesmo typeApprovalBase com comprimento igual a Â±5 mm.
    let tasRearOverhang: RangeOrNum = edData?.rearOverhangMm ?? tasStrictMatch?.rearOverhangMm ?? null;
    if (tasRearOverhang == null && chosenTaBase && edData) {
      const edLen = numVal(edData.lengthMm);
      const geo = (tasByTa.get(chosenTaBase) || []).find(
        (c) => c.rearOverhangMm != null && edLen != null && Math.abs((numVal(c.lengthMm) ?? -9999) - edLen) <= 5,
      );
      if (geo) tasRearOverhang = geo.rearOverhangMm;
    }

    // 3) Verificacao de conflitos (ASTRA vs RDW vs crawler)
    const conflicts: Array<{ field: string; pair: string; astra: RangeOrNum; other: number; deltaMm: number }> = [];
    const dimPairs: Array<['lengthMm' | 'widthMm' | 'heightMm' | 'wheelbaseMm', string]> = [
      ['lengthMm', 'lengthMm'],
      ['widthMm', 'widthMm'],
      ['heightMm', 'heightMm'],
      ['wheelbaseMm', 'wheelbaseMm'],
    ];
    if (edData) {
      for (const [k] of dimPairs) {
        const aVal = edData[k];
        const rVal = rdw?.dimensionsMm?.[k] ?? null;
        const dRdw = deltaFromRangeOrNum(aVal, rVal);
        if (dRdw != null && Math.abs(dRdw) > 10 && rVal != null) {
          conflicts.push({ field: k, pair: 'astra_vs_rdw', astra: aVal, other: rVal, deltaMm: dRdw });
        }
        const oVal = off?.dimensions?.[k] ?? null;
        const dOff = deltaFromRangeOrNum(aVal, oVal);
        if (dOff != null && Math.abs(dOff) > 15 && oVal != null) {
          conflicts.push({ field: k, pair: 'astra_vs_official', astra: aVal, other: oVal, deltaMm: dOff });
        }
      }
    }

    // 4) Selecao WLTP sem misturar PHEV com ICE
    const isPhev = chosenPt === 'PHEV';
    const isHybridPt = chosenPt === 'PHEV' || chosenPt === 'HEV';
    const rdwDiagConfirmedHybrid = isHybridPt && !manualReference && rdwDiag?.state === 'confirmado';
    const wltpFuelL100 = rdwDiagConfirmedHybrid ? null : (isPhev
      ? (edData?.wltpWeightedFuelL100 ?? null)
      : (edData?.wltpFuelL100 ?? tasStrictMatch?.wltpFuelL100 ?? null));
    const wltpCo2Gkm = rdwDiagConfirmedHybrid ? null : (isPhev
      ? (edData?.wltpWeightedCo2Gkm ?? null)
      : (edData?.wltpCo2Gkm ?? tasStrictMatch?.wltpCo2Gkm ?? null));
    const wltpElecRangeKm = rdwDiagConfirmedHybrid ? null : (isPhev
      ? (edData?.wltpPhevRangeKm ?? null)
      : (edData?.wltpElecRangeKm ?? tasStrictMatch?.wltpElecRangeKm ?? null));
    const wltpElecWhKm = rdwDiagConfirmedHybrid ? null : (isPhev
      ? (edData?.wltpPhevElecWhKm ?? null)
      : (edData?.wltpElecWhKm ?? tasStrictMatch?.wltpElecWhKm ?? null));

    reportRows.push({
      id,
      brand,
      model,
      powertrain: chosenPt,
      matchMethod: edMethod,
      tasStrictVariantMatched: !!tasStrictMatch,
      typeApprovalBase: chosenTaBase || null,
      matchedName: edMatch?.commercialName || null,
      matchedVariant: edData?.variant || null,
      dimensionsMm: {
        astra: edData ? {
          lengthMm: edData.lengthMm,
          widthMm: edData.widthMm,
          heightMm: edData.heightMm,
          wheelbaseMm: edData.wheelbaseMm,
          frontOverhangMm: tasStrictMatch?.frontOverhangMm ?? null,
          rearOverhangMm: tasRearOverhang,
        } : null,
        rdw: rdw?.dimensionsMm ?? null,
        official: off?.dimensions ?? null,
      },
      conflicts,
      extras: {
        axleTrack1Mm: edData?.axleTrack1Mm ?? tasStrictMatch?.axleTrack1Mm ?? null,
        axleTrack2Mm: edData?.axleTrack2Mm ?? tasStrictMatch?.axleTrack2Mm ?? null,
        frontalAreaM2: edData?.frontalAreaM2 ?? null,
        torqueNm: rdwDiagConfirmedHybrid ? null : (tasStrictMatch?.torqueNm ?? null),
        wltpFuelL100,
        wltpCo2Gkm,
        wltpElecWhKm,
        wltpElecRangeKm,
        wltpElecRangeCityKm: edData?.wltpElecRangeCityKm ?? null,
        euroLevel: edData?.euroLevel ?? tasStrictMatch?.euroLevel ?? null,
        towingBrakedKg: edData?.towingBrakedKg ?? tasStrictMatch?.towingBrakedKg ?? null,
        towingUnbrakedKg: edData?.towingUnbrakedKg ?? tasStrictMatch?.towingUnbrakedKg ?? null,
      },
      ...(manualReference ? { manualReference: true as const } : {}),
    });

    if (edData) {
      astraDbRows.push({
        id,
        brand,
        model,
        source: 'astra_ogd',
        matchMethod: edMethod,
        powertrain: chosenPt,
        matchedName: edData.commercialName,
        typeApprovalBase: chosenTaBase || null,
        variant: edData.variant,
        dimensionsMm: {
          lengthMm: edData.lengthMm,
          widthMm: edData.widthMm,
          heightMm: edData.heightMm,
          wheelbaseMm: edData.wheelbaseMm,
          frontOverhangMm: tasStrictMatch?.frontOverhangMm ?? null,
          rearOverhangMm: tasRearOverhang,
          axleTrack1Mm: edData.axleTrack1Mm ?? tasStrictMatch?.axleTrack1Mm ?? null,
          axleTrack2Mm: edData.axleTrack2Mm ?? tasStrictMatch?.axleTrack2Mm ?? null,
        },
        precisionMm: 1,
        massKg: {
          runningOrderKg: edData.runningOrderKg,
          actualMassKg: edData.actualMassKg,
          maxPermissibleKg: edData.maxMassKg,
        },
        doors: edData.doors,
        seats: edData.seats,
        topSpeedKmh: edData.topSpeedKmh,
        powerKw: rdwDiagConfirmedHybrid ? { iceKw: null, evKw: null, continuousKw: null } : {
          iceKw: edData.powerIceKw,
          evKw: edData.powerEvKw,
          continuousKw: edData.continuousPowerKw,
        },
        torqueNm: rdwDiagConfirmedHybrid ? null : (tasStrictMatch?.torqueNm ?? null),
        frontalAreaM2: edData.frontalAreaM2,
        wltp: {
          fuelL100: wltpFuelL100,
          co2Gkm: wltpCo2Gkm,
          elecWhKm: wltpElecWhKm,
          elecRangeKm: wltpElecRangeKm,
          elecRangeCityKm: rdwDiagConfirmedHybrid ? null : edData.wltpElecRangeCityKm,
        },
        towingKg: {
          braked: edData.towingBrakedKg ?? tasStrictMatch?.towingBrakedKg ?? null,
          unbraked: edData.towingUnbrakedKg ?? tasStrictMatch?.towingUnbrakedKg ?? null,
        },
        euroLevel: edData.euroLevel ?? tasStrictMatch?.euroLevel ?? null,
        sourceLastMod: edData.latestLastMod,
      });
    }
  }

  const generatedAt = input.generatedAt ?? new Date().toISOString();
  const summary = {
    generatedAt,
    totalCatalogIds: allIds.length,
    matchedTaAndVariant: reportRows.filter((r) => r.matchMethod === 'ta_and_variant').length,
    matchedTaOnly: reportRows.filter((r) => r.matchMethod === 'ta_only').length,
    matchedNameFallback: reportRows.filter((r) => r.matchMethod === 'name_fallback').length,
    unmatched: reportRows.filter((r) => r.matchMethod === 'unmatched').length,
    tasStrictVariantMatched: reportRows.filter((r) => r.tasStrictVariantMatched).length,
    rowsWithConflicts: reportRows.filter((r) => r.conflicts.length > 0).length,
    totalConflicts: reportRows.reduce((acc, r) => acc + r.conflicts.length, 0),
  };

  return { generatedAt, summary, rows: reportRows, astraDbRows };
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const edList: AstraEdRecord[] = JSON.parse(fs.readFileSync(opts.edPath, 'utf8'));
  const tasList: AstraTasRecord[] = JSON.parse(fs.readFileSync(opts.tasPath, 'utf8'));
  const rdwList: RdwRecord[] = fs.existsSync(opts.rdwPath) ? JSON.parse(fs.readFileSync(opts.rdwPath, 'utf8')) : [];
  const catalogList: OfficialRecord[] = fs.existsSync(opts.officialPath) ? JSON.parse(fs.readFileSync(opts.officialPath, 'utf8')) : [];

  const result = runCrossCheck({ edList, tasList, rdwList, catalogList });

  fs.mkdirSync(path.dirname(opts.outPath), { recursive: true });
  fs.writeFileSync(opts.outPath, JSON.stringify({ summary: result.summary, rows: result.rows }, null, 2));
  console.log(`Relatorio escrito em ${opts.outPath}`);
  console.log(JSON.stringify(result.summary, null, 2));

  if (opts.astraDbOut) {
    fs.mkdirSync(path.dirname(opts.astraDbOut), { recursive: true });
    fs.writeFileSync(opts.astraDbOut, JSON.stringify(result.astraDbRows, null, 2));
    console.log(`Base compacta ASTRA escrita em ${opts.astraDbOut} (${result.astraDbRows.length} carros)`);
  }
}

const isMain = process.argv[1] != null && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) main();
