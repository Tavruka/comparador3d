/**
 * Junta as fichas da visão geral e da ficha técnica campo a campo.
 *
 * A ficha técnica costuma ter as medidas reais e a visão geral o preço e as
 * imagens. Substituir uma pela outra perdia esses dados: aqui cada campo é
 * escolhido pela qualidade da fonte (não estimado ganha a estimado).
 *
 * Módulo puro: só importa tipos.
 */

import type { VehicleData, VehicleDimensions } from './types.ts'

const ESTIMATED_KEYS = ['year', 'fuelType', 'lengthMm', 'widthMm', 'heightMm', 'wheelbaseMm'] as const
const DIMENSION_KEYS = ['lengthMm', 'widthMm', 'heightMm', 'wheelbaseMm'] as const

function estimatedSet(vehicle: VehicleData): Set<string> {
  return new Set(vehicle.estimated ?? [])
}

/** Escolhe o lado não estimado; se ambos estão no mesmo estado, fica a ficha técnica. */
function pickField<T>(
  overviewValue: T,
  overviewEstimated: boolean,
  detailedValue: T,
  detailedEstimated: boolean,
): { value: T; estimated: boolean } {
  if (overviewEstimated && !detailedEstimated) return { value: detailedValue, estimated: false }
  if (!overviewEstimated && detailedEstimated) return { value: overviewValue, estimated: false }
  return { value: detailedValue, estimated: detailedEstimated }
}

/** Quantas das medidas de altura/largura vieram realmente da página. */
function bodyStyleScore(vehicle: VehicleData): number {
  const estimated = estimatedSet(vehicle)
  let score = 0
  if (vehicle.dimensions.heightMm != null && !estimated.has('heightMm')) score++
  if (vehicle.dimensions.widthMm != null && !estimated.has('widthMm')) score++
  return score
}

function pickOptional(detailed: number | null | undefined, overview: number | null | undefined): number | null | undefined {
  return detailed != null ? detailed : overview
}

export function mergeVehicleData(overview: VehicleData, detailed: VehicleData): VehicleData {
  const overviewEstimated = estimatedSet(overview)
  const detailedEstimated = estimatedSet(detailed)

  const year = pickField(
    overview.year,
    overviewEstimated.has('year'),
    detailed.year,
    detailedEstimated.has('year'),
  )
  const fuelType = pickField(
    overview.fuelType,
    overviewEstimated.has('fuelType'),
    detailed.fuelType,
    detailedEstimated.has('fuelType'),
  )

  const dimensions = { ...detailed.dimensions } as VehicleDimensions
  const dimensionEstimated: Record<(typeof DIMENSION_KEYS)[number], boolean> = {
    lengthMm: false,
    widthMm: false,
    heightMm: false,
    wheelbaseMm: false,
  }
  for (const key of DIMENSION_KEYS) {
    const picked = pickField(
      overview.dimensions[key],
      overviewEstimated.has(key),
      detailed.dimensions[key],
      detailedEstimated.has(key),
    )
    dimensions[key] = picked.value
    dimensionEstimated[key] = picked.estimated
  }
  // Uma mistura de páginas nunca pode dar uma distância entre eixos maior que o carro.
  if (dimensions.wheelbaseMm >= dimensions.lengthMm) {
    if (detailed.dimensions.wheelbaseMm < dimensions.lengthMm) {
      dimensions.wheelbaseMm = detailed.dimensions.wheelbaseMm
      dimensionEstimated.wheelbaseMm = detailedEstimated.has('wheelbaseMm')
    } else {
      dimensions.lengthMm = detailed.dimensions.lengthMm
      dimensions.wheelbaseMm = detailed.dimensions.wheelbaseMm
      dimensionEstimated.lengthMm = detailedEstimated.has('lengthMm')
      dimensionEstimated.wheelbaseMm = detailedEstimated.has('wheelbaseMm')
    }
  }

  const bodyStyle =
    bodyStyleScore(overview) > bodyStyleScore(detailed) ? overview.bodyStyle : detailed.bodyStyle

  const estimated: string[] = []
  if (year.estimated) estimated.push('year')
  if (fuelType.estimated) estimated.push('fuelType')
  for (const key of DIMENSION_KEYS) {
    if (dimensionEstimated[key]) estimated.push(key)
  }
  const handled = new Set<string>(ESTIMATED_KEYS)
  for (const key of [...(overview.estimated ?? []), ...(detailed.estimated ?? [])]) {
    if (!handled.has(key) && !estimated.includes(key)) estimated.push(key)
  }

  const bootLitres = pickOptional(detailed.bootLitres, overview.bootLitres)
  const torqueNm = pickOptional(detailed.torqueNm, overview.torqueNm)
  const co2Gkm = pickOptional(detailed.co2Gkm, overview.co2Gkm)
  const batteryKwh = pickOptional(detailed.batteryKwh, overview.batteryKwh)
  const rangeWltpKm = pickOptional(detailed.rangeWltpKm, overview.rangeWltpKm)

  return {
    id: detailed.id || overview.id,
    brand: detailed.brand || overview.brand,
    model: detailed.model || overview.model,
    year: year.value,
    priceEur: detailed.priceEur ?? overview.priceEur,
    powerHp: detailed.powerHp ?? overview.powerHp,
    fuelType: fuelType.value,
    bodyStyle,
    weightKg: detailed.weightKg ?? overview.weightKg,
    ...(bootLitres != null ? { bootLitres } : {}),
    ...(torqueNm != null ? { torqueNm } : {}),
    ...(co2Gkm != null ? { co2Gkm } : {}),
    ...(batteryKwh != null ? { batteryKwh } : {}),
    ...(rangeWltpKm != null ? { rangeWltpKm } : {}),
    dimensions,
    source: detailed.source ?? overview.source,
    ...(estimated.length ? { estimated } : {}),
  }
}
