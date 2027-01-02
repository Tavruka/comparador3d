import type { VehicleDimensions, VehicleDimensionsInput } from './types.ts'

export const DIMENSION_KEYS = ['lengthMm', 'widthMm', 'heightMm', 'wheelbaseMm'] as const
export type NullableDimensions = Record<keyof VehicleDimensions, number | null>

const LEGACY_PLACEHOLDER = { lengthMm: 4050, widthMm: 1800, heightMm: 1450, wheelbaseMm: 2430 }

/** Os valores usados para pré-visualizar a cena não são medidas da fonte. */
export function withMeasuredDimensions<T extends {
  dimensions?: VehicleDimensionsInput
  estimated?: readonly string[]
  verification?: Partial<Record<keyof VehicleDimensions, string>>
}>(entry: T): Omit<T, 'dimensions'> & { dimensions: NullableDimensions } {
  const missing = new Set(entry.estimated ?? [])
  const placeholder = DIMENSION_KEYS.every((key) => entry.dimensions?.[key] === LEGACY_PLACEHOLDER[key])
  const read = (key: keyof VehicleDimensions): number | null => {
    const value = entry.dimensions?.[key]
    return !placeholder && !missing.has(key) && typeof value === 'number' && Number.isFinite(value) && value > 0
      ? value : null
  }
  const dimensions = {
    lengthMm: read('lengthMm'),
    widthMm: read('widthMm'),
    heightMm: read('heightMm'),
    wheelbaseMm: read('wheelbaseMm'),
  }
  const out = { ...entry, dimensions }
  if (entry.estimated?.some((key) => DIMENSION_KEYS.some((dimension) => dimension === key))) {
    out.estimated = entry.estimated.filter((key) => !DIMENSION_KEYS.some((dimension) => dimension === key))
  }
  if (entry.verification && DIMENSION_KEYS.some((key) => dimensions[key] === null && entry.verification?.[key])) {
    out.verification = { ...entry.verification }
    for (const key of DIMENSION_KEYS) if (dimensions[key] === null) delete out.verification[key]
  }
  return out
}
