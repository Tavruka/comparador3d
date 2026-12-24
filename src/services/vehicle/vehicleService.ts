/**
 * Fachada da camada de dados de veículos.
 *
 * Ordem de pesquisa: base local (instantânea, offline) e depois Wikidata
 * (público, sem chave). Uma falha de um provider não esconde os resultados do
 * outro: os erros voltam em `errors`.
 */

import { foldText } from './normalizer'
import { PRESET_VEHICLES } from './presetVehicles'
import { searchWikidataVehicles, type WikidataSearchOptions } from './wikidataProvider'
import { VehicleServiceError, type VehicleData } from './types'

export interface SearchVehiclesOptions {
  limit?: number
  includePresets?: boolean
  includeWikidata?: boolean
  /** Opções do provider Wikidata (endpoint, timeout, fetch de teste…). */
  wikidata?: Omit<WikidataSearchOptions, 'signal'>
  /** Cancela a pesquisa a partir da UI. */
  signal?: AbortSignal
}

export interface VehicleSearchResult {
  vehicles: VehicleData[]
  /** Providers que falharam, sem impedir os restantes resultados. */
  errors: string[]
}

/** Cache dos veículos obtidos em pesquisas, para `getVehicleById`. */
const knownVehicles = new Map<string, VehicleData>()

/** Pesquisa por tokens, sem distinção de maiúsculas ou acentos. */
export function matchesVehicle(vehicle: VehicleData, query: string): boolean {
  const tokens = foldText(query).split(' ').filter(Boolean)
  if (!tokens.length) return true

  const haystack = foldText(
    [
      vehicle.brand,
      vehicle.model,
      vehicle.bodyStyle,
      vehicle.fuelType,
      vehicle.year,
      vehicle.fuelType === 'EV' ? 'eletrico electric' : '',
      vehicle.fuelType === 'PHEV' ? 'hibrido plug-in' : '',
      vehicle.fuelType === 'HEV' ? 'hibrido hybrid' : '',
    ].join(' '),
  )

  return tokens.every((token) => haystack.includes(token))
}

/** Pesquisa só na base local (síncrona e offline). */
export function searchPresetVehicles(query: string, limit = 24): VehicleData[] {
  return PRESET_VEHICLES.filter((vehicle) => matchesVehicle(vehicle, query)).slice(0, Math.max(0, limit))
}

/** Lista completa da base local (cópia, para não alterar a constante). */
export function listPresetVehicles(): VehicleData[] {
  return PRESET_VEHICLES.map((vehicle) => ({
    ...vehicle,
    dimensions: { ...vehicle.dimensions },
  }))
}

function dedupeKey(vehicle: VehicleData): string {
  return [vehicle.brand, vehicle.model, vehicle.year].map(foldText).join('|')
}

function dedupe(vehicles: VehicleData[]): VehicleData[] {
  const seen = new Set<string>()
  const unique: VehicleData[] = []

  for (const vehicle of vehicles) {
    const key = dedupeKey(vehicle)
    if (seen.has(key)) continue
    seen.add(key)
    unique.push(vehicle)
  }
  return unique
}

/**
 * Pesquisa veículos na base local e no Wikidata.
 * Nunca lança por falha de um provider: devolve o que conseguiu e o erro.
 */
export async function searchVehicles(
  query: string,
  options: SearchVehiclesOptions = {},
): Promise<VehicleSearchResult> {
  const term = String(query ?? '').trim()
  if (!term) return { vehicles: [], errors: [] }

  const {
    limit = 24,
    includePresets = true,
    includeWikidata = true,
    wikidata = {},
    signal,
  } = options

  const found: VehicleData[] = includePresets ? searchPresetVehicles(term, limit) : []
  const errors: string[] = []

  if (includeWikidata) {
    try {
      found.push(...(await searchWikidataVehicles(term, { ...wikidata, ...(signal ? { signal } : {}) })))
    } catch (error) {
      errors.push(
        error instanceof VehicleServiceError
          ? error.message
          : 'Falha inesperada na pesquisa ao Wikidata.',
      )
    }
  }

  const vehicles = dedupe(found).slice(0, Math.max(0, limit))
  for (const vehicle of vehicles) knownVehicles.set(vehicle.id, vehicle)

  return { vehicles, errors }
}

/**
 * Obtém um veículo já conhecido: preset local ou resultado de uma pesquisa
 * anterior nesta sessão. (Não vai à rede.)
 */
export function getVehicleById(id: string): VehicleData | null {
  return PRESET_VEHICLES.find((vehicle) => vehicle.id === id) ?? knownVehicles.get(id) ?? null
}

/** Limpa o cache de resultados (útil em testes). */
export function clearVehicleCache(): void {
  knownVehicles.clear()
}

export const vehicleService = {
  search: searchVehicles,
  searchPresets: searchPresetVehicles,
  listPresets: listPresetVehicles,
  getById: getVehicleById,
  matches: matchesVehicle,
} as const
