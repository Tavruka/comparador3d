/**
 * Normalização e fallback dos dados de veículos.
 *
 * A cena 3D não aceita `null`, `0` ou medidas fora de escala: esta camada
 * limpa texto com unidades ("4 620 mm", "44.900 €"), converte para as unidades
 * do contrato (mm, kg, cv, €) e preenche o que faltar com estimativas
 * plausíveis. As estimativas usadas são registadas em `issues`.
 *
 * Este ficheiro só tem imports de tipos (removidos em runtime), para poder ser
 * testado diretamente no Node.
 */

import type { BodyStyle, FuelType, VehicleData, VehicleDataInput, VehicleSource } from './types'

/** Intervalos plausíveis: descartam números apanhados por engano. */
export const VEHICLE_LIMITS = {
  lengthMm: [2000, 7000],
  widthMm: [1200, 2400],
  heightMm: [1000, 2800],
  wheelbaseMm: [1600, 4500],
  weightKg: [400, 4500],
  powerHp: [20, 2500],
  priceEur: [1000, 5_000_000],
  bootLitres: [50, 4000],
  torqueNm: [50, 2500],
  co2Gkm: [0, 600],
  batteryKwh: [5, 300],
  rangeWltpKm: [50, 1500],
} as const

type LimitKey = keyof typeof VEHICLE_LIMITS

const BODY_STYLES: readonly BodyStyle[] = ['Sedan', 'SUV', 'Hatchback', 'Estate', 'Coupe', 'Van', 'Cabrio']
const FUEL_TYPES: readonly FuelType[] = ['EV', 'PHEV', 'HEV', 'Petrol', 'Diesel']
const SOURCES: readonly VehicleSource[] = ['wikidata', 'stagehand', 'preset']

const DEFAULT_LENGTH_MM: Record<BodyStyle, number> = {
  SUV: 4600,
  Sedan: 4700,
  Hatchback: 4050,
  Estate: 4700,
  Coupe: 4500,
  Van: 4700,
  Cabrio: 4300,
}

/** Minúsculas e sem diacríticos: "Híbrido" -> "hibrido". */
export function foldText(value: unknown): string {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

function within(key: LimitKey, value: number): boolean {
  const [min, max] = VEHICLE_LIMITS[key]
  return Number.isFinite(value) && value >= min && value <= max
}

/**
 * Lê o primeiro número de um texto, aceitando "4620", "4 620", "4.620",
 * "4,620", "44.900 €", "44.900,00" e "44,900.50".
 * O último separador é decimal quando há ambos, ou quando o grupo final não
 * tem exatamente 3 dígitos (exceto em valores como "0,125").
 */
export function parseNumeric(raw: unknown): number | null {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null
  if (typeof raw !== 'string') return null

  const text = raw.replace(/[\u00a0\u2007\u2009\u202f]/g, ' ')
  const match = /-?\d[\d\s.,']*\d|-?\d/.exec(text)
  if (!match) return null

  let value = match[0].replace(/[\s']/g, '')
  const comma = value.lastIndexOf(',')
  const dot = value.lastIndexOf('.')

  if (comma >= 0 && dot >= 0) {
    const decimal = comma > dot ? ',' : '.'
    const thousands = decimal === ',' ? /\./g : /,/g
    value = value.replace(thousands, '')
    if (decimal === ',') value = value.replace(',', '.')
  } else if (comma >= 0 || dot >= 0) {
    const separator = comma >= 0 ? ',' : '.'
    const parts = value.split(separator)
    const integerPart = parts[0]
    const lastPart = parts[parts.length - 1]
    const isDecimal =
      parts.length === 2 && (lastPart.length !== 3 || integerPart === '0' || integerPart === '-0')
    value = isDecimal ? `${integerPart}.${lastPart}` : parts.join('')
  }

  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

const NUMBER_TOKEN = /-?\d[\d\s.,']*\d|-?\d/

/**
 * Unidade associada ao número: primeiro a que vem logo a seguir
 * ("4 620 mm", "150 kW"); senão a primeira do texto ("Comprimento (mm): 4 620").
 */
function unitAfter(raw: unknown, pattern: RegExp): string {
  if (typeof raw !== 'string') return ''
  const match = NUMBER_TOKEN.exec(raw)
  const after = match ? raw.slice(match.index + match[0].length) : ''
  return pattern.exec(after)?.[1]?.toLowerCase() ?? pattern.exec(raw)?.[1]?.toLowerCase() ?? ''
}

const LENGTH_UNIT = /(?<![a-z])(millimet(?:er|re)s?|mm|centimet(?:er|re)s?|cm|metros?|m)(?![a-z])/i
const MASS_UNIT = /(?<![a-z])(kg|quilogramas?|t|ton(?:s|eladas?)?)(?![a-z])/i
const POWER_UNIT = /(?<![a-z])(kw|hp|bhp|ps|cv|ch)(?![a-z])/i

/** Converte um comprimento para milímetros inteiros. */
export function toMillimeters(raw: unknown): number | null {
  const value = parseNumeric(raw)
  if (value == null) return null

  const unit = unitAfter(raw, LENGTH_UNIT)

  let mm = value
  if (unit.startsWith('c')) mm = value * 10
  else if (unit === 'm' || unit.startsWith('met')) mm = value * 1000
  else if (!unit && Math.abs(value) > 0 && Math.abs(value) < 10) mm = value * 1000

  return Math.round(mm)
}

/** Converte um peso para quilogramas inteiros (aceita toneladas). */
export function toKilograms(raw: unknown): number | null {
  const value = parseNumeric(raw)
  if (value == null) return null

  const unit = unitAfter(raw, MASS_UNIT)
  const tonnes = unit === 't' || unit.startsWith('ton')
  const kg = tonnes ? (Math.abs(value) < 100 ? value * 1000 : value) : Math.abs(value) < 10 ? value * 1000 : value
  const rounded = Math.round(kg)

  return within('weightKg', rounded) ? rounded : null
}

/** Converte potência para cv, aceitando kW, hp ou cv. */
export function toHorsepower(raw: unknown): number | null {
  const value = parseNumeric(raw)
  if (value == null) return null

  const unit = unitAfter(raw, POWER_UNIT)
  let cv = value
  if (unit === 'kw') cv = value * 1.35962
  else if (unit === 'hp' || unit === 'bhp' || unit === 'ps') cv = value * 1.01387

  const rounded = Math.round(cv)
  return within('powerHp', rounded) ? rounded : null
}

/** Converte um preço para euros inteiros. */
export function toEuros(raw: unknown): number | null {
  const value = parseNumeric(raw)
  if (value == null) return null

  const rounded = Math.round(value)
  return within('priceEur', rounded) ? rounded : null
}

/** Ano a partir de número ou data ISO ("2024-01-01"). */
export function normalizeYear(raw: unknown): number {
  const current = new Date().getFullYear()
  const value = parseNumeric(raw)
  if (value == null) return current

  const year = Math.round(value)
  return year >= 1950 && year <= current + 2 ? year : current
}

export function inferFuelType(raw: unknown): FuelType {
  const exact = FUEL_TYPES.find((f) => foldText(f) === foldText(raw))
  if (exact) return exact

  const text = foldText(raw)
  if (!text) return 'Petrol'
  if (/phev|plug.?in|hibrid[ao].*(plug|carreg)/.test(text)) return 'PHEV'
  if (/hev|mhev|hybrid|hibrid|micro.?hybrid/.test(text)) return 'HEV'
  if (/(^|\W)ev(\W|$)|electric|eletr|bev|100%.*el/.test(text)) return 'EV'
  if (/diesel|gasoleo|tdi|hdi|dci|cdi|bluehdi/.test(text)) return 'Diesel'
  return 'Petrol'
}

export interface BodyStyleHints {
  heightMm?: unknown
  lengthMm?: unknown
}

export function inferBodyStyle(raw: unknown, extraText = '', hints: BodyStyleHints = {}): BodyStyle {
  const exact = BODY_STYLES.find((b) => foldText(b) === foldText(raw))
  if (exact) return exact

  const text = foldText(`${raw ?? ''} ${extraText}`)
  if (/suv|crossover|\bsav\b|4x4|jipe|off.?road|\bcuv\b/.test(text)) return 'SUV'
  if (/estate|station.?wagon|wagon|\bbreak\b|avant|touring|\bsw\b|familial/.test(text)) return 'Estate'
  if (/coupe|fastback|gran.?coupe|roadster|convertible|cabrio/.test(text)) return 'Coupe'
  if (/sedan|berlina|saloon|limousine|notchback/.test(text)) return 'Sedan'
  if (/hatch|citadino|compact|utilit|city|mini/.test(text)) return 'Hatchback'

  const height = toMillimeters(hints.heightMm)
  const validHeight =
    height != null && height >= VEHICLE_LIMITS.heightMm[0] && height <= VEHICLE_LIMITS.heightMm[1]
  if (validHeight) {
    if (height >= 1580) return 'SUV'
    if (height <= 1350) return 'Coupe'
  }

  // Sem palavras-chave fiáveis: um carro comprido e baixo é quase sempre um sedan.
  const length = toMillimeters(hints.lengthMm)
  if (length != null && length >= 4450 && length <= VEHICLE_LIMITS.lengthMm[1]) {
    return validHeight && height < 1400 ? 'Coupe' : 'Sedan'
  }

  return 'Hatchback'
}

export function slugify(value: string): string {
  return foldText(value)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function cleanText(value: unknown): string {
  return String(value ?? '').replace(/\s+/g, ' ').trim()
}

function pickSource(raw: unknown): VehicleSource {
  return SOURCES.find((s) => foldText(s) === foldText(raw)) ?? 'preset'
}

function measured(raw: unknown, key: 'lengthMm' | 'widthMm' | 'heightMm' | 'wheelbaseMm'): number | null {
  const value = toMillimeters(raw)
  return value != null && within(key, value) ? value : null
}

/** Campo extra opcional (bagageira, binário, CO₂, bateria, autonomia). */
function optionalMeasured(
  raw: unknown,
  key: 'bootLitres' | 'torqueNm' | 'co2Gkm' | 'batteryKwh' | 'rangeWltpKm',
  convert: (value: number) => number,
): number | null {
  if (raw == null) return null
  const parsed = parseNumeric(raw)
  if (parsed == null) return null
  const value = convert(parsed)
  return within(key, value) ? value : null
}

function withFallback(value: number | null, estimate: number, message: string, issues: string[]): number {
  if (value != null) return value
  issues.push(message)
  return estimate
}

/**
 * Garante um `VehicleData` utilizável pela cena 3D.
 *
 * Regras de fallback:
 *  - comprimento: média do segmento (SUVs 4600, sedans 4700, citadinos 4050…)
 *  - distância entre eixos: 60% do comprimento
 *  - altura: 1620 mm em SUVs, 1450 mm nas restantes carroçarias
 *  - largura: 1850 mm em SUVs, 1800 mm nas restantes
 *
 * Todas as estimativas são anotadas em `issues`.
 */
export function normalizeVehicleData(
  raw: Partial<VehicleData> | VehicleDataInput,
  issues: string[] = [],
): VehicleData {
  const input = (raw ?? {}) as VehicleDataInput
  const brand = cleanText(input.brand) || 'Marca desconhecida'
  const model = cleanText(input.model) || 'Modelo desconhecido'
  const year = normalizeYear(input.year)
  const fuelType = inferFuelType(input.fuelType)

  const rawLengthMm = measured(input.dimensions?.lengthMm, 'lengthMm')
  const bodyStyle = inferBodyStyle(input.bodyStyle, `${brand} ${model}`, {
    heightMm: input.dimensions?.heightMm,
    lengthMm: rawLengthMm,
  })

  const lengthMm = withFallback(
    rawLengthMm,
    DEFAULT_LENGTH_MM[bodyStyle],
    `Comprimento em falta ou inválido: estimado ${DEFAULT_LENGTH_MM[bodyStyle]} mm.`,
    issues,
  )

  const widthFallback = bodyStyle === 'SUV' || bodyStyle === 'Van' ? 1850 : 1800
  const widthMm = withFallback(
    measured(input.dimensions?.widthMm, 'widthMm'),
    widthFallback,
    `Largura em falta ou inválida: estimada ${widthFallback} mm.`,
    issues,
  )

  const heightFallback = bodyStyle === 'SUV' ? 1620 : bodyStyle === 'Van' ? 1850 : 1450
  const heightMm = withFallback(
    measured(input.dimensions?.heightMm, 'heightMm'),
    heightFallback,
    `Altura em falta ou inválida: estimada ${heightFallback} mm.`,
    issues,
  )

  const wheelbaseRaw = measured(input.dimensions?.wheelbaseMm, 'wheelbaseMm')
  const wheelbaseMm =
    wheelbaseRaw != null && wheelbaseRaw < lengthMm
      ? wheelbaseRaw
      : withFallback(
          null,
          Math.round(lengthMm * 0.6),
          'Distância entre eixos em falta ou inválida: estimada em 60% do comprimento.',
          issues,
        )

  const weightKg = toKilograms(input.weightKg)
  const priceEur = toEuros(input.priceEur)
  const powerHp = toHorsepower(input.powerHp)
  const bootLitres = optionalMeasured(input.bootLitres, 'bootLitres', Math.round)
  const torqueNm = optionalMeasured(input.torqueNm, 'torqueNm', Math.round)
  const co2Gkm = optionalMeasured(input.co2Gkm, 'co2Gkm', Math.round)
  const batteryKwh = optionalMeasured(input.batteryKwh, 'batteryKwh', (value) => Math.round(value * 10) / 10)
  const rangeWltpKm = optionalMeasured(input.rangeWltpKm, 'rangeWltpKm', Math.round)
  const source = pickSource(input.source)

  const id = cleanText(input.id) || slugify(`${brand}-${model}-${year}`)

  const missing: [string, boolean][] = [
    ['year', input.year == null],
    ['fuelType', !input.fuelType],
    ['lengthMm', rawLengthMm == null],
    ['widthMm', measured(input.dimensions?.widthMm, 'widthMm') == null],
    ['heightMm', measured(input.dimensions?.heightMm, 'heightMm') == null],
    ['wheelbaseMm', wheelbaseRaw == null || wheelbaseRaw >= lengthMm],
  ]
  // Renormalizar uma ficha já estimada não a torna real.
  const estimated = [...new Set([...(input.estimated ?? []), ...missing.filter(([, m]) => m).map(([k]) => k)])]

  return {
    ...(estimated.length ? { estimated } : {}),
    id,
    brand,
    model,
    year,
    priceEur,
    powerHp,
    fuelType,
    bodyStyle,
    weightKg,
    ...(bootLitres != null ? { bootLitres } : {}),
    ...(torqueNm != null ? { torqueNm } : {}),
    ...(co2Gkm != null ? { co2Gkm } : {}),
    ...(batteryKwh != null ? { batteryKwh } : {}),
    ...(rangeWltpKm != null ? { rangeWltpKm } : {}),
    dimensions: { lengthMm, widthMm, heightMm, wheelbaseMm },
    source,
  }
}

/** As quatro medidas foram lidas da fonte e a distância entre eixos é coerente. */
export function hasMeasuredDimensions(vehicle: Pick<VehicleData, 'dimensions' | 'estimated'>): boolean {
  const { dimensions, estimated } = vehicle
  const keys = ['lengthMm', 'widthMm', 'heightMm', 'wheelbaseMm'] as const
  return keys.every((key) => {
    const value = dimensions?.[key]
    const [min, max] = VEHICLE_LIMITS[key]
    return Number.isFinite(value) && value >= min && value <= max && !estimated?.includes(key)
  }) && dimensions.wheelbaseMm < dimensions.lengthMm
}
