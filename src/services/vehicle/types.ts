/**
 * Contrato de dados da camada de veículos.
 *
 * A cena 3D e os cartões do HUD dependem exatamente destes campos: qualquer
 * provider (Wikidata, Stagehand ou presets locais) tem de normalizar o seu
 * resultado para `VehicleData` antes de o entregar à UI.
 */

export type FuelType = 'EV' | 'PHEV' | 'HEV' | 'Petrol' | 'Diesel'

export type BodyStyle = 'Sedan' | 'SUV' | 'Hatchback' | 'Estate' | 'Coupe' | 'Van' | 'Cabrio'

export type VehicleSource = 'wikidata' | 'stagehand' | 'preset'

export interface VehicleDimensions {
  /** Comprimento total, em milímetros. */
  lengthMm: number
  /** Largura sem espelhos retrovisores, em milímetros. */
  widthMm: number
  /** Altura total, em milímetros. */
  heightMm: number
  /** Distância entre eixos, em milímetros. */
  wheelbaseMm: number
}

export interface VehicleData {
  id: string
  brand: string
  model: string
  year: number
  /** Preço de referência em Portugal, IVA incluído, em euros. */
  priceEur: number | null
  /** Potência em cavalos (cv). */
  powerHp: number | null
  fuelType: FuelType
  bodyStyle: BodyStyle
  weightKg?: number | null
  /** Capacidade da bagageira, em litros. */
  bootLitres?: number | null
  /** Binário máximo, em Nm. */
  torqueNm?: number | null
  /** Emissões de CO₂, em g/km. */
  co2Gkm?: number | null
  /** Capacidade da bateria, em kWh. */
  batteryKwh?: number | null
  /** Autonomia WLTP, em km. */
  rangeWltpKm?: number | null
  dimensions: VehicleDimensions
  source: VehicleSource
  /** Campos preenchidos por estimativa, não lidos da fonte. */
  estimated?: string[]
}

/** Dimensões tolerantes: campos em falta, nulos ou ainda em texto com unidades. */
export type VehicleDimensionsInput = {
  [K in keyof VehicleDimensions]?: VehicleDimensions[K] | null
}

/** Entrada tolerante do normalizador: campos em falta ou dimensões parciais. */
export type VehicleDataInput = Partial<Omit<VehicleData, 'dimensions'>> & {
  dimensions?: VehicleDimensionsInput
}

export const FUEL_TYPES: readonly FuelType[] = ['EV', 'PHEV', 'HEV', 'Petrol', 'Diesel']

export const BODY_STYLES: readonly BodyStyle[] = ['Sedan', 'SUV', 'Hatchback', 'Estate', 'Coupe', 'Van', 'Cabrio']

export const VEHICLE_SOURCES: readonly VehicleSource[] = ['wikidata', 'stagehand', 'preset']

/** Erro único da camada de dados: os providers embrulham aqui as suas falhas. */
export class VehicleServiceError extends Error {
  readonly provider?: string
  readonly cause?: unknown

  constructor(message: string, options: { provider?: string; cause?: unknown } = {}) {
    super(message)
    this.name = 'VehicleServiceError'
    this.provider = options.provider
    this.cause = options.cause
  }
}
