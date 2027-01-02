/**
 * Reprocessamento do texto arquivado pelo crawler (sem abrir sites).
 *
 * Recebe a ficha já extraída (identidade e ano modelo) e os textos arquivados
 * da visão geral e da ficha técnica, volta a correr o leitor atual e junta os
 * dois lados campo a campo. Módulo puro para poder ser testado no Node.
 */

import { mergeVehicleData } from './mergeVehicleData.ts'
import type { VehicleData, VehicleDimensionsInput } from './types.ts'
import { vehicleFromText, type VehicleTextOptions } from './vehicleFromText.ts'

export interface ArchivedVehicleEntry {
  vehicle: VehicleData
  complete?: boolean
  rawText?: string
  rawTextFile?: string
  imageUrls?: string[]
  sourceUrl?: string
  parentUrl?: string
  specificationsUrl?: string
  specsVisited?: boolean
  pages?: unknown[]
  versions?: unknown[]
  [key: string]: unknown
}

export interface ArchivedVehicleTexts {
  /** Texto da página de visão geral do modelo. */
  overview?: string | null
  /** URL da página de visão geral (passada ao parser da marca). */
  overviewUrl?: string
  /** Texto da ficha técnica (ou da única página arquivada). */
  specs?: string | null
  /** URL da ficha técnica (passada ao parser da marca). */
  specsUrl?: string
}

export interface ReprocessedVehicle {
  vehicle: VehicleData
  complete: boolean
  issues: string[]
  /** Verdadeiro quando juntou visão geral + ficha técnica. */
  merged: boolean
}

function present(text: string | null | undefined): string | null {
  if (typeof text !== 'string') return null
  const trimmed = text.trim()
  return trimmed ? trimmed : null
}

const DIMENSION_KEYS = ['lengthMm', 'widthMm', 'heightMm', 'wheelbaseMm'] as const

/**
 * Não deixa o reprocessamento substituir medidas reais já conhecidas por
 * valores estimados (por omissão) quando o texto arquivado não as traz. Se o
 * texto trouxer uma medida real, essa prevalece.
 */
export function preserveMeasuredDimensions(
  existing: { dimensions: VehicleDimensionsInput; estimated?: string[] },
  parsed: VehicleData,
): VehicleData {
  const existingEstimated = new Set(existing.estimated ?? [])
  const parsedEstimated = new Set(parsed.estimated ?? [])
  const dimensions = { ...parsed.dimensions }
  const estimated = new Set(parsed.estimated ?? [])
  for (const key of DIMENSION_KEYS) {
    const previous = existing.dimensions?.[key]
    if (
      parsedEstimated.has(key) &&
      !existingEstimated.has(key) &&
      typeof previous === 'number' &&
      Number.isFinite(previous)
    ) {
      dimensions[key] = previous
      estimated.delete(key)
    }
  }
  const vehicle: VehicleData = { ...parsed, dimensions }
  if (estimated.size) vehicle.estimated = [...estimated]
  else delete vehicle.estimated
  return vehicle
}

export function reprocessVehicleEntry(
  entry: Pick<ArchivedVehicleEntry, 'vehicle'>,
  texts: ArchivedVehicleTexts,
): ReprocessedVehicle | null {
  const existing = entry?.vehicle
  if (!existing) return null

  const query = `${existing.brand ?? ''} ${existing.model ?? ''}`.trim()
  const existingEstimated = existing.estimated ?? []
  const options: VehicleTextOptions = {
    brand: existing.brand,
    model: existing.model,
    // O texto arquivado não guarda o título: preserva-se o ano já conhecido e
    // se ele era estimado (o normalizador não o volta a marcar sozinho).
    year: existing.year,
    estimated: existingEstimated.includes('year') ? ['year'] : [],
  }

  const overviewText = present(texts.overview)
  let specsText = present(texts.specs)
  if (overviewText && specsText && overviewText === specsText) specsText = null

  const overviewUrl = texts.overviewUrl ?? (specsText === null ? texts.specsUrl : undefined)
  const overviewOptions: VehicleTextOptions = overviewUrl ? { ...options, url: overviewUrl } : options
  const specsOptions: VehicleTextOptions = texts.specsUrl ? { ...options, url: texts.specsUrl } : options

  const overview = overviewText ? vehicleFromText(query, overviewText, '', overviewOptions) : null
  const specs = specsText ? vehicleFromText(query, specsText, '', specsOptions) : null

  if (overview && specs) {
    return {
      vehicle: mergeVehicleData(overview.vehicle, specs.vehicle),
      complete: overview.complete || specs.complete,
      issues: [...new Set([...overview.issues, ...specs.issues])],
      merged: true,
    }
  }

  const single = overview ?? specs
  if (!single) return null
  return { vehicle: single.vehicle, complete: single.complete, issues: single.issues, merged: false }
}
