import type { CatalogEntry } from './catalog'

export interface BrandAccessFlag {
  authorized: boolean
}

export type MergeMode = 'public' | 'local'
export type DimKey = 'lengthMm' | 'widthMm' | 'heightMm' | 'wheelbaseMm'

const DIM_KEYS: readonly DimKey[] = ['lengthMm', 'widthMm', 'heightMm', 'wheelbaseMm']
const CROSS_CHECK_TOLERANCE_MM = 10

export interface OpenHomologationRecord {
  id: string
  brand: string
  model: string
  source: 'open_homologation_cc0'
  matchedName: string
  typeApproval: string | null
  variant: string | null
  bodyTypeEu: string | null
  firstRegDate: string | null
  dimensionsMm: {
    lengthMm: number
    widthMm: number
    heightMm: number
    wheelbaseMm: number | null
  }
  precisionMm: 10
  massKg: {
    emptyKg: number | null
    runningOrderKg: number | null
    maxPermissibleKg: number | null
  }
  doors: number | null
  seats: number | null
  topSpeedKmh: number | null
  fuel: Array<{
    type: string
    netPowerKw: number | null
    wltpRangeKm: number | null
    wltpConsumptionWhKm: number | null
  }>
  fetchedAt: string
}

export interface MergeNote {
  id: string
  brand: string
  kind: 'authorized' | 'open_only' | 'filled_wheelbase' | 'replaced_gross_weight' | 'divergent_dim'
  detail: string
}

export interface MergeOptions {
  mode?: MergeMode
  toleranceMm?: number
  access?: Record<string, BrandAccessFlag>
}

function powerHpFromOpen(open: OpenHomologationRecord): number | null {
  // Em híbridos há 2 entradas de motor: não somar potências sem regra de sistema.
  if (open.fuel.length !== 1) return null
  const kw = open.fuel[0]?.netPowerKw
  if (kw == null || !Number.isFinite(kw) || kw <= 0) return null
  return Math.round(kw * 1.35962)
}

function fuelTypeFromOpen(open: OpenHomologationRecord): CatalogEntry['fuelType'] {
  const types = open.fuel.map((f) => f.type.toLowerCase())
  const hasElectric = types.some((t) => t.includes('elektr'))
  const hasPetrol = types.some((t) => t.includes('benzine') || t.includes('petrol'))
  const hasDiesel = types.some((t) => t.includes('diesel'))
  if (hasElectric && !hasPetrol && !hasDiesel) return 'EV'
  if (hasElectric && (hasPetrol || hasDiesel)) return 'HEV'
  if (hasDiesel) return 'Diesel'
  return 'Petrol'
}

function wltpFromOpen(open: OpenHomologationRecord): {
  rangeWltpKm: number | null
  consumptionValue: number | null
  consumptionUnit: 'kWh/100 km' | null
} {
  const electric = open.fuel.find((f) => f.type.toLowerCase().includes('elektr'))
  const rangeWltpKm = electric?.wltpRangeKm ?? null
  // A base aberta guarda Wh/km; convertemos para kWh/100 km (÷ 10).
  const whKm = electric?.wltpConsumptionWhKm ?? null
  const consumptionValue = whKm != null && whKm > 0 ? Math.round((whKm / 10) * 10) / 10 : null
  return {
    rangeWltpKm,
    consumptionValue,
    consumptionUnit: consumptionValue != null ? 'kWh/100 km' : null,
  }
}

/**
 * Combina um registo da base privada/oficial com o registo aberto (CC0),
 * respeitando a flag de autorização da marca e sem nunca expor o nome
 * da entidade CC0 nem URLs de imagens.
 */
export function mergeVehicleRecord(
  official: CatalogEntry,
  open: OpenHomologationRecord | undefined,
  options: MergeOptions = {},
): { entry: CatalogEntry; notes: MergeNote[] } {
  const mode = options.mode ?? 'public'
  const tolerance = options.toleranceMm ?? CROSS_CHECK_TOLERANCE_MM
  const authorized = options.access?.[official.brand]?.authorized === true
  const allowOfficial = mode === 'local' || authorized
  const notes: MergeNote[] = []

  // Modo público com marca não autorizada: apenas dados abertos CC0 + link oficial.
  if (!allowOfficial && open) {
    const estimated: string[] = ['year']
    const wb = open.dimensionsMm.wheelbaseMm
    if (wb == null) estimated.push('wheelbaseMm')
    const wltp = wltpFromOpen(open)
    notes.push({ id: official.id, brand: official.brand, kind: 'open_only', detail: 'só dados abertos CC0' })
    const entry: CatalogEntry = {
      id: official.id,
      brand: official.brand,
      model: official.model,
      year: official.year,
      priceEur: null,
      powerHp: powerHpFromOpen(open),
      fuelType: fuelTypeFromOpen(open),
      bodyStyle: official.bodyStyle,
      weightKg: open.massKg.runningOrderKg ?? open.massKg.emptyKg,
      emptyKg: open.massKg.emptyKg,
      maxPermissibleKg: open.massKg.maxPermissibleKg,
      doors: open.doors,
      seats: open.seats,
      topSpeedKmh: open.topSpeedKmh,
      typeApproval: open.typeApproval,
      rangeWltpKm: wltp.rangeWltpKm,
      consumptionValue: wltp.consumptionValue,
      consumptionUnit: wltp.consumptionUnit,
      dimensions: {
        lengthMm: open.dimensionsMm.lengthMm,
        widthMm: open.dimensionsMm.widthMm,
        heightMm: open.dimensionsMm.heightMm,
        wheelbaseMm: wb ?? Math.round(open.dimensionsMm.lengthMm * 0.6),
      },
      estimated,
      verification: {
        lengthMm: 'to_confirm',
        widthMm: 'to_confirm',
        heightMm: 'to_confirm',
        ...(wb != null ? { wheelbaseMm: 'to_confirm' as const } : {}),
      },
      source: 'preset',
      sourceUrl: official.sourceUrl,
      updatedAt: open.fetchedAt,
    }
    return { entry, notes }
  }

  if (authorized) {
    notes.push({ id: official.id, brand: official.brand, kind: 'authorized', detail: 'marca autorizada' })
  }

  const dims = { ...official.dimensions }
  const estimated = new Set(official.estimated ?? [])
  const verification: NonNullable<CatalogEntry['verification']> = {}

  for (const key of DIM_KEYS) {
    const openVal = open?.dimensionsMm[key] ?? null
    const wasEstimated = estimated.has(key)

    if (wasEstimated && openVal != null) {
      dims[key] = openVal
      estimated.delete(key)
      verification[key] = 'to_confirm'
      if (key === 'wheelbaseMm') {
        notes.push({
          id: official.id,
          brand: official.brand,
          kind: 'filled_wheelbase',
          detail: `entre eixos estimado ${official.dimensions.wheelbaseMm} -> ${openVal} mm`,
        })
      }
      continue
    }

    if (wasEstimated) continue

    const officialValue = dims[key]
    if (openVal != null && officialValue != null) {
      const diff = Math.abs(officialValue - openVal)
      if (diff <= tolerance) {
        verification[key] = 'verified'
      } else {
        verification[key] = 'to_confirm'
        notes.push({
          id: official.id,
          brand: official.brand,
          kind: 'divergent_dim',
          detail: `${key}: oficial ${officialValue} vs aberta ${openVal} mm (Δ ${officialValue - openVal} mm)`,
        })
      }
    } else {
      verification[key] = 'to_confirm'
    }
  }

  let weightKg = official.weightKg ?? null
  if (open) {
    const openRunning = open.massKg.runningOrderKg ?? open.massKg.emptyKg
    const openMax = open.massKg.maxPermissibleKg
    const looksLikeGross =
      weightKg != null &&
      openMax != null &&
      openRunning != null &&
      Math.abs(weightKg - openMax) <= 30 &&
      weightKg - openRunning > 200
    if (looksLikeGross && openRunning != null) {
      notes.push({
        id: official.id,
        brand: official.brand,
        kind: 'replaced_gross_weight',
        detail: `peso ${weightKg} kg parece peso bruto (máx ${openMax}); usado ${openRunning} kg`,
      })
      weightKg = openRunning
    } else if (weightKg == null && openRunning != null) {
      weightKg = openRunning
    }
  }

  const wltp = open ? wltpFromOpen(open) : { rangeWltpKm: null, consumptionValue: null, consumptionUnit: null }

  const entry: CatalogEntry = {
    id: official.id,
    brand: official.brand,
    model: official.model,
    year: official.year,
    priceEur: official.priceEur,
    powerHp: official.powerHp,
    fuelType: official.fuelType,
    bodyStyle: official.bodyStyle,
    weightKg,
    emptyKg: official.emptyKg ?? open?.massKg.emptyKg ?? null,
    maxPermissibleKg: official.maxPermissibleKg ?? open?.massKg.maxPermissibleKg ?? null,
    doors: official.doors ?? open?.doors ?? null,
    seats: official.seats ?? open?.seats ?? null,
    topSpeedKmh: official.topSpeedKmh ?? open?.topSpeedKmh ?? null,
    accel0to100S: official.accel0to100S ?? null,
    torqueNm: official.torqueNm ?? null,
    typeApproval: official.typeApproval ?? open?.typeApproval ?? null,
    widthWithMirrorsMm: official.widthWithMirrorsMm ?? null,
    bootLitres: official.bootLitres ?? null,
    frunkLitres: official.frunkLitres ?? null,
    batteryKwh: official.batteryKwh ?? null,
    // No catálogo local a página/crawler manda: a base aberta não preenche WLTP em falta.
    rangeWltpKm: official.rangeWltpKm ?? (mode === 'local' ? null : wltp.rangeWltpKm),
    consumptionValue: official.consumptionValue ?? (mode === 'local' ? null : wltp.consumptionValue),
    consumptionUnit: official.consumptionUnit ?? (mode === 'local' ? null : wltp.consumptionUnit),
    chargeAcKw: official.chargeAcKw ?? null,
    chargeDcKw: official.chargeDcKw ?? null,
    charge10to80Min: official.charge10to80Min ?? null,
    co2Gkm: official.co2Gkm ?? null,
    features: official.features,
    dimensions: dims,
    estimated: [...estimated],
    verification,
    source: official.source,
    sourceUrl: official.sourceUrl,
    updatedAt: official.updatedAt,
  }
  return { entry, notes }
}

/** Faz o merge das duas listas, ignorando qualquer marca sem fonte aberta no modo público. */
export function mergeCatalogs(
  officialList: CatalogEntry[],
  openList: OpenHomologationRecord[],
  options: MergeOptions = {},
): { entries: CatalogEntry[]; notes: MergeNote[]; skipped: string[] } {
  const mode = options.mode ?? 'public'
  const openById = new Map(openList.map((row) => [row.id, row]))
  const entries: CatalogEntry[] = []
  const notes: MergeNote[] = []
  const skipped: string[] = []

  for (const official of officialList) {
    const open = openById.get(official.id)
    const authorized = options.access?.[official.brand]?.authorized === true

    if (mode === 'public' && !authorized && !open) {
      skipped.push(official.id)
      continue
    }

    const result = mergeVehicleRecord(official, open, options)
    entries.push(result.entry)
    notes.push(...result.notes)
  }

  return { entries, notes, skipped }
}
