/**
 * Pesquisa pública e gratuita no Wikidata (sem API key).
 *
 * Usa o endpoint SPARQL público do Wikidata por GET, com
 * `Accept: application/sparql-results+json`. Devolve já normalizado para o
 * contrato `VehicleData`.
 *
 * Propriedades lidas:
 *  - P2043 comprimento, P2049 largura, P2048 altura, P3039 distância entre eixos
 *    (convertidas para mm; o Wikidata às vezes guarda metros)
 *  - P2067 peso (kg)
 *  - P571 (inception) ou P580 (start time) para o ano
 *  - P176 para a marca (manufacturer)
 */

import {
  foldText,
  inferFuelType,
  normalizeVehicleData,
  normalizeYear,
  toKilograms,
  toMillimeters,
} from './normalizer'
import { VehicleServiceError, type VehicleData, type VehicleDimensions } from './types'

/** Endpoint SPARQL público do wikidata.org. */
export const WIKIDATA_SPARQL_ENDPOINT = 'https://query.wikidata.org/sparql'

const AUTOMOBILE_QID = 'Q3231690'
const DEFAULT_TIMEOUT_MS = 8000
const DEFAULT_LIMIT = 12
const MIN_QUERY_LENGTH = 2
const DEFAULT_CACHE_TTL_MS = 5 * 60 * 1000

/** Respostas recentes: pesquisas repetidas não voltam a pedir ao Wikidata. */
const responseCache = new Map<string, { at: number; vehicles: VehicleData[] }>()
/** Pedidos iguais em curso: dois consumidores partilham uma única chamada. */
const inFlightRequests = new Map<string, Promise<VehicleData[]>>()

/** Limpa a cache de respostas e os pedidos em curso (útil em testes). */
export function clearWikidataCache(): void {
  responseCache.clear()
  inFlightRequests.clear()
}

function cloneVehicles(vehicles: VehicleData[]): VehicleData[] {
  return vehicles.map((vehicle) => ({ ...vehicle, dimensions: { ...vehicle.dimensions } }))
}

export interface WikidataSearchOptions {
  /** Endpoint alternativo (útil em testes ou proxies). */
  endpoint?: string
  /** Tempo máximo da consulta, em milissegundos. */
  timeoutMs?: number
  limit?: number
  /** Permite cancelar a pesquisa a partir da UI. */
  signal?: AbortSignal
  /** Injeção de `fetch` em testes. */
  fetchImpl?: typeof fetch
  /** Tempo de vida da cache em ms; 0 desativa. Por omissão: 5 minutos. */
  cacheTtlMs?: number
}

interface SparqlValue {
  type: string
  value: string
  datatype?: string
  'xml:lang'?: string
}

interface SparqlResponse {
  results?: {
    bindings?: Array<Record<string, SparqlValue>>
  }
}

interface WikidataVehicleRow {
  qid: string
  label: string
  manufacturer: string
  inception?: string
  start?: string
  length?: string
  width?: string
  height?: string
  wheelbase?: string
  mass?: string
}

/** Escapa um literal SPARQL: evita que a pesquisa injete triplos na consulta. */
function sparqlString(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
}

/** Consulta SPARQL usada pelo provider (exportada para testes). */
export function buildWikidataQuery(query: string, limit: number = DEFAULT_LIMIT): string {
  // Limita o tamanho do termo: evita URLs gigantes e consultas patológicas.
  const term = sparqlString(query.trim().slice(0, 120))
  const safeLimit = Math.max(1, Math.min(50, Math.round(Number.isFinite(limit) ? limit : DEFAULT_LIMIT)))

  return `SELECT ?item ?itemLabel ?manufacturerLabel ?inception ?start ?length ?width ?height ?wheelbase ?mass
WHERE {
  ?item wdt:P31/wdt:P279* wd:${AUTOMOBILE_QID} .
  ?item rdfs:label ?matchLabel .
  FILTER(LANG(?matchLabel) IN ("en", "pt"))
  FILTER(CONTAINS(LCASE(?matchLabel), LCASE("${term}")))
  OPTIONAL { ?item wdt:P176 ?manufacturer . }
  OPTIONAL { ?item wdt:P571 ?inception . }
  OPTIONAL { ?item wdt:P580 ?start . }
  OPTIONAL { ?item p:P2043/psn:P2043/wikibase:quantityAmount ?length . }
  OPTIONAL { ?item p:P2049/psn:P2049/wikibase:quantityAmount ?width . }
  OPTIONAL { ?item p:P2048/psn:P2048/wikibase:quantityAmount ?height . }
  OPTIONAL { ?item p:P3039/psn:P3039/wikibase:quantityAmount ?wheelbase . }
  OPTIONAL { ?item p:P2067/psn:P2067/wikibase:quantityAmount ?mass . }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "pt,en". }
}
LIMIT ${safeLimit}`
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
  fetchImpl: typeof fetch,
  externalSignal?: AbortSignal,
): Promise<Response> {
  const controller = new AbortController()
  const waitMs = Number.isFinite(timeoutMs) ? timeoutMs : DEFAULT_TIMEOUT_MS
  const timer = setTimeout(() => controller.abort(), Math.max(1, waitMs))
  const abort = () => controller.abort()

  if (externalSignal?.aborted) controller.abort()
  else externalSignal?.addEventListener('abort', abort, { once: true })

  try {
    return await fetchImpl(url, { ...init, signal: controller.signal })
  } finally {
    clearTimeout(timer)
    externalSignal?.removeEventListener('abort', abort)
  }
}

function collectRows(data: SparqlResponse): WikidataVehicleRow[] {
  const rows = new Map<string, WikidataVehicleRow>()

  for (const binding of data.results?.bindings ?? []) {
    const qid = binding.item?.value?.split('/').pop()
    if (!qid || !/^Q\d+$/.test(qid)) continue

    const row = rows.get(qid) ?? { qid, label: '', manufacturer: '' }
    if (!row.label && binding.itemLabel?.value) row.label = binding.itemLabel.value
    if (!row.manufacturer && binding.manufacturerLabel?.value) row.manufacturer = binding.manufacturerLabel.value
    row.inception ??= binding.inception?.value
    row.start ??= binding.start?.value
    row.length ??= binding.length?.value
    row.width ??= binding.width?.value
    row.height ??= binding.height?.value
    row.wheelbase ??= binding.wheelbase?.value
    row.mass ??= binding.mass?.value
    rows.set(qid, row)
  }

  return [...rows.values()]
}

function rowToVehicle(row: WikidataVehicleRow): VehicleData | null {
  // Sem comprimento não há como colocar o carro à escala na cena.
  const lengthMm = toMillimeters(row.length)
  if (lengthMm == null) return null

  const dimensions: Partial<VehicleDimensions> = { lengthMm }
  const widthMm = toMillimeters(row.width)
  const heightMm = toMillimeters(row.height)
  const wheelbaseMm = toMillimeters(row.wheelbase)
  if (widthMm != null) dimensions.widthMm = widthMm
  if (heightMm != null) dimensions.heightMm = heightMm
  if (wheelbaseMm != null) dimensions.wheelbaseMm = wheelbaseMm

  return normalizeVehicleData({
    id: `wikidata-${row.qid}`,
    brand: row.manufacturer,
    model: row.label || row.qid,
    year: normalizeYear(row.inception ?? row.start),
    priceEur: null,
    powerHp: null,
    fuelType: inferFuelType(row.label),
    weightKg: toKilograms(row.mass),
    dimensions,
    source: 'wikidata',
  })
}

/** 0 = melhor correspondência. */
function relevance(vehicle: VehicleData, term: string): number {
  const query = foldText(term)
  const model = foldText(vehicle.model)
  const full = foldText(`${vehicle.brand} ${vehicle.model}`)
  if (model === query || full === query) return 0
  if (model.startsWith(query) || full.startsWith(query)) return 1
  if (model.includes(query) || full.includes(query)) return 2
  return 3
}

async function requestWikidataVehicles(
  term: string,
  endpoint: string,
  timeoutMs: number,
  limit: number,
  signal: AbortSignal | undefined,
  fetchImpl: typeof fetch,
): Promise<VehicleData[]> {
  const sparql = buildWikidataQuery(term, limit)
  const separator = endpoint.includes('?') ? '&' : '?'
  const url = `${endpoint}${separator}query=${encodeURIComponent(sparql)}&format=json`

  try {
    const response = await fetchWithTimeout(
      url,
      {
        method: 'GET',
        headers: { Accept: 'application/sparql-results+json' },
      },
      timeoutMs,
      fetchImpl,
      signal,
    )

    if (!response.ok) {
      throw new VehicleServiceError(`O Wikidata respondeu com o estado ${response.status}.`, {
        provider: 'wikidata',
      })
    }

    const data = (await response.json()) as SparqlResponse
    return collectRows(data)
      .map(rowToVehicle)
      .filter((vehicle): vehicle is VehicleData => vehicle !== null)
      .sort((a, b) => relevance(a, term) - relevance(b, term))
      .slice(0, limit)
  } catch (error) {
    if (error instanceof VehicleServiceError) throw error

    const aborted = (error as { name?: string } | null)?.name === 'AbortError'
    throw new VehicleServiceError(
      aborted
        ? `O Wikidata não respondeu em ${timeoutMs} ms. Tenta novamente ou usa a base local.`
        : 'Não foi possível consultar o Wikidata. Verifica a ligação à Internet.',
      { provider: 'wikidata', cause: error },
    )
  }
}

/**
 * Procura automóveis no Wikidata pelo nome/marca.
 *
 * Minimiza pedidos: respostas com menos de `cacheTtlMs` são reutilizadas e
 * pesquisas iguais simultâneas partilham uma única chamada à rede.
 * Devolve uma lista possivelmente vazia; lança `VehicleServiceError` apenas em
 * falhas de rede, tempo limite ou respostas inválidas.
 */
export async function searchWikidataVehicles(
  query: string,
  options: WikidataSearchOptions = {},
): Promise<VehicleData[]> {
  const term = query.trim()
  if (term.length < MIN_QUERY_LENGTH) return []

  const {
    endpoint = WIKIDATA_SPARQL_ENDPOINT,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    limit = DEFAULT_LIMIT,
    signal,
    fetchImpl = fetch,
    cacheTtlMs = DEFAULT_CACHE_TTL_MS,
  } = options

  const cacheKey = `${endpoint}|${limit}|${term.toLowerCase()}`
  if (cacheTtlMs > 0) {
    const cached = responseCache.get(cacheKey)
    if (cached && Date.now() - cached.at < cacheTtlMs) return cloneVehicles(cached.vehicles)
    if (cached) responseCache.delete(cacheKey)
  }

  // Com um sinal de cancelamento próprio não se partilha o pedido, para que
  // abortar uma pesquisa não cancele as outras.
  if (!signal) {
    const pending = inFlightRequests.get(cacheKey)
    if (pending) return cloneVehicles(await pending)
  }

  const request = requestWikidataVehicles(term, endpoint, timeoutMs, limit, signal, fetchImpl)
  if (!signal) {
    inFlightRequests.set(cacheKey, request)
    void request
      .finally(() => {
        if (inFlightRequests.get(cacheKey) === request) inFlightRequests.delete(cacheKey)
      })
      .catch(() => undefined)
  }

  const vehicles = await request
  if (cacheTtlMs > 0) responseCache.set(cacheKey, { at: Date.now(), vehicles })
  return cloneVehicles(vehicles)
}
