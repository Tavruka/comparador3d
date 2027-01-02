/**
 * Reprocessa o texto já arquivado pelo crawler (`.cache/vehicle-text/`) sem
 * voltar a abrir os sites, e atualiza a cache e `data/sources/veiculos.json`.
 *
 *   npm run dados:reprocessar                      # grava cache, veiculos.json e estrutura
 *   npm run dados:reprocessar -- --dry-run         # só mostra o que mudaria
 *   npm run dados:reprocessar -- --no-archive-map  # ignora .cache/archive-map.json
 *   npm run dados:reprocessar -- --brand=DS        # filtra por marca
 *   DRY_RUN=1 npm run dados:reprocessar
 *
 * - Relê o texto de cada ficha em cache (`rawTextFile`, visão geral no índice
 *   de `.cache/vehicle-text/` e ficha técnica quando existir).
 * - Quando `.cache/archive-map.json` existir (salvo `--no-archive-map`), usa as
 *   páginas classificadas (`specifications` → `overview` → `versions`, nunca
 *   `offers`, `support` nem `configurador`) para completar entradas sem ficha
 *   técnica e encaminha `overviewUrl`/`specsUrl` ao parser da marca.
 * - Corre o leitor atual (`vehicleFromText`/`parseSpecs`) e junta visão geral
 *   + ficha técnica campo a campo (`mergeVehicleData`).
 * - Preserva identidade, ano modelo, imagens, URLs e restantes metadados.
 */
import { readFile, writeFile } from 'node:fs/promises'
import type { RawCatalogEntry } from '../src/lib/catalog'
import { withMeasuredDimensions } from '../src/services/vehicle/rawDimensions'
import {
  normalizeArchiveUrl,
  type ArchiveMapFile,
  type ArchivePageRow,
} from '../src/services/vehicle/archiveMap'
import { foldText, slugify } from '../src/services/vehicle/normalizer'
import { cacheGetText } from '../src/services/vehicle/persistentCache'
import {
  preserveMeasuredDimensions,
  reprocessVehicleEntry,
  type ArchivedVehicleEntry,
  type ReprocessedVehicle,
} from '../src/services/vehicle/reprocessText'
import type { VehicleData } from '../src/services/vehicle/types'
import { writeBrandStructure } from './brandStructure'

const CACHE = '.cache/vehicle-data.json'
const ARCHIVE_MAP = '.cache/archive-map.json'
const VEHICLES = 'data/sources/veiculos.json'
const DRY_RUN = process.env.DRY_RUN === '1' || process.argv.includes('--dry-run')
const NO_ARCHIVE_MAP = process.argv.includes('--no-archive-map')
const BRAND_ARG = process.argv.find((arg) => arg.startsWith('--brand='))
const BRAND_FILTER = BRAND_ARG ? foldText(BRAND_ARG.slice('--brand='.length)) : null

const EXTRA_KEYS = ['bootLitres', 'torqueNm', 'co2Gkm', 'batteryKwh', 'rangeWltpKm'] as const
const PARSED_KEYS = [
  'priceEur',
  'powerHp',
  'fuelType',
  'weightKg',
  'dimensions',
  'estimated',
  ...EXTRA_KEYS,
] as const

interface CacheEntry {
  at: number
  value?: ArchivedVehicleEntry
}

type CacheStore = Record<string, CacheEntry>

interface EntryOutcome {
  key: string
  keyUrl: string
  at: number
  slug: string
  before: VehicleData
  beforeComplete: boolean | undefined
  value: ArchivedVehicleEntry
  result: ReprocessedVehicle
}

async function readTextFile(file: string): Promise<string | null> {
  try {
    return await readFile(file, 'utf8')
  } catch {
    return null
  }
}

function readJson<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function pickParsedFields(vehicle: Partial<RawCatalogEntry>): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const key of PARSED_KEYS) {
    if (vehicle[key] !== undefined) out[key] = vehicle[key]
  }
  return out
}

type AllowedArchiveType = 'specifications' | 'overview' | 'versions'
const ARCHIVE_PRIORITY: readonly AllowedArchiveType[] = ['specifications', 'overview', 'versions']
const CONFIGURATOR_URL = /\/(?:configurador|configurator|build|configure)(?:\/|$|[.?#])/i

interface ArchiveVehicleCandidates {
  specifications?: ArchivePageRow
  overview?: ArchivePageRow
  versions?: ArchivePageRow
}

function isEligibleArchivePage(
  page: ArchivePageRow,
): page is ArchivePageRow & { type: AllowedArchiveType } {
  if (page.type !== 'specifications' && page.type !== 'overview' && page.type !== 'versions') {
    return false
  }
  return !CONFIGURATOR_URL.test(page.url)
}

function pickBestPage(
  current: ArchivePageRow | undefined,
  candidate: ArchivePageRow,
): ArchivePageRow {
  if (!current) return candidate
  return (candidate.chars ?? 0) > (current.chars ?? 0) ? candidate : current
}

function buildArchiveUrlIndex(archiveMap: ArchiveMapFile | null): Map<string, ArchiveVehicleCandidates> {
  const index = new Map<string, ArchiveVehicleCandidates>()
  if (!archiveMap?.brands) return index

  for (const brand of archiveMap.brands) {
    for (const section of brand.sections ?? []) {
      for (const vehicle of section.vehicles ?? []) {
        const candidates: ArchiveVehicleCandidates = {}
        for (const page of vehicle.pages ?? []) {
          if (!isEligibleArchivePage(page)) continue
          candidates[page.type] = pickBestPage(candidates[page.type], page)
        }
        if (!candidates.specifications && !candidates.overview && !candidates.versions) continue
        for (const page of vehicle.pages ?? []) {
          const norm = normalizeArchiveUrl(page.url)
          const existing = index.get(norm)
          if (!existing) {
            index.set(norm, candidates)
            continue
          }
          index.set(norm, {
            specifications: candidates.specifications
              ? pickBestPage(existing.specifications, candidates.specifications)
              : existing.specifications,
            overview: candidates.overview
              ? pickBestPage(existing.overview, candidates.overview)
              : existing.overview,
            versions: candidates.versions
              ? pickBestPage(existing.versions, candidates.versions)
              : existing.versions,
          })
        }
      }
    }
  }
  return index
}

function lookupArchiveCandidates(
  index: Map<string, ArchiveVehicleCandidates>,
  urls: Array<string | undefined>,
): ArchiveVehicleCandidates | undefined {
  for (const url of urls) {
    if (!url) continue
    const hit = index.get(normalizeArchiveUrl(url))
    if (hit) return hit
  }
  return undefined
}

async function readArchivePageText(page: ArchivePageRow): Promise<string | null> {
  if (page.file) {
    const text = await readTextFile(page.file)
    if (text) return text
  }
  return cacheGetText(page.url)
}

function matchesBrandFilter(brand: string | undefined): boolean {
  if (!BRAND_FILTER) return true
  if (!brand) return false
  const folded = foldText(brand)
  return folded === BRAND_FILTER || folded.includes(BRAND_FILTER)
}

const [rawCache, rawVehicles, rawArchiveMap] = await Promise.all([
  readFile(CACHE, 'utf8').catch(() => ''),
  readFile(VEHICLES, 'utf8').catch(() => ''),
  NO_ARCHIVE_MAP ? Promise.resolve('') : readFile(ARCHIVE_MAP, 'utf8').catch(() => ''),
])
const cache = readJson<CacheStore>(rawCache, {})
const vehicles = readJson<RawCatalogEntry[]>(rawVehicles, [])
const archiveMap = rawArchiveMap ? readJson<ArchiveMapFile | null>(rawArchiveMap, null) : null
const archiveUrlIndex = buildArchiveUrlIndex(archiveMap)

const outcomes: EntryOutcome[] = []
const urlIndex = new Map<string, EntryOutcome[]>()
const slugIndex = new Map<string, EntryOutcome[]>()
const exactKey = new Map<string, EntryOutcome>()

function indexUrl(url: string | undefined, outcome: EntryOutcome): void {
  if (!url) return
  const list = urlIndex.get(url)
  if (list) {
    if (!list.includes(outcome)) list.push(outcome)
  } else {
    urlIndex.set(url, [outcome])
  }
}

function newest(list: EntryOutcome[]): EntryOutcome {
  return [...list].sort((a, b) => b.at - a.at)[0]
}

let entriesWithVehicle = 0
let skippedNoText = 0
let cacheChanged = 0
let completeChanged = 0
let mergedCount = 0
let archiveMapHits = 0
let archiveMapSpecsUpgrades = 0
let archiveMapOverviewUpgrades = 0
let archiveMapVersionsUpgrades = 0

for (const [key, entry] of Object.entries(cache)) {
  if (!key.startsWith('crawl|') && !key.startsWith('scrape|')) continue
  const value = entry?.value
  if (!value?.vehicle) continue
  if (!matchesBrandFilter(value.vehicle.brand)) continue
  entriesWithVehicle++

  const keyUrl = key.split('|')[1] ?? ''
  const rawText = value.rawTextFile
    ? await readTextFile(value.rawTextFile)
    : typeof value.rawText === 'string'
      ? value.rawText
      : null

  let overview: string | null = null
  let overviewUrl: string | undefined
  let specs: string | null = null
  let specsUrl: string | undefined
  if (value.specsVisited) {
    // Visão geral no arquivo (URL pai); ficha técnica no `rawTextFile`.
    overviewUrl = value.parentUrl ?? keyUrl
    overview = await cacheGetText(overviewUrl)
    specsUrl = value.specificationsUrl ?? value.sourceUrl ?? keyUrl
    specs = rawText ?? (value.sourceUrl ? await cacheGetText(value.sourceUrl) : null)
  } else {
    specsUrl = value.specificationsUrl ?? value.sourceUrl ?? keyUrl
    specs = rawText
    if (value.parentUrl && value.parentUrl !== keyUrl) {
      overviewUrl = value.parentUrl
      overview = await cacheGetText(value.parentUrl)
    }

    const candidates = lookupArchiveCandidates(archiveUrlIndex, [
      value.specificationsUrl,
      value.sourceUrl,
      value.parentUrl,
      keyUrl,
    ])
    if (candidates) {
      archiveMapHits++
      if (candidates.specifications) {
        const archiveSpecs = await readArchivePageText(candidates.specifications)
        if (archiveSpecs) {
          if (!overview && specs && specsUrl && normalizeArchiveUrl(specsUrl) !== normalizeArchiveUrl(candidates.specifications.url)) {
            overview = specs
            overviewUrl = specsUrl
          }
          specs = archiveSpecs
          specsUrl = candidates.specifications.url
          archiveMapSpecsUpgrades++
        }
      } else if (!specs) {
        for (const pageType of ARCHIVE_PRIORITY) {
          const page = candidates[pageType]
          if (!page) continue
          const pageText = await readArchivePageText(page)
          if (!pageText) continue
          specs = pageText
          specsUrl = page.url
          if (pageType === 'overview') archiveMapOverviewUpgrades++
          else if (pageType === 'versions') archiveMapVersionsUpgrades++
          break
        }
      }
      if (!overview && candidates.overview && normalizeArchiveUrl(candidates.overview.url) !== normalizeArchiveUrl(specsUrl ?? '')) {
        const archiveOverview = await readArchivePageText(candidates.overview)
        if (archiveOverview) {
          overview = archiveOverview
          overviewUrl = candidates.overview.url
          archiveMapOverviewUpgrades++
        }
      }
    }
  }

  const result = reprocessVehicleEntry(value, { overview, overviewUrl, specs, specsUrl })
  if (!result) {
    skippedNoText++
    continue
  }

  const before = value.vehicle
  const beforeComplete = value.complete
  const beforeSnapshot = JSON.stringify({ vehicle: before, complete: beforeComplete })
  value.vehicle = result.vehicle
  value.complete = result.complete
  if (JSON.stringify({ vehicle: value.vehicle, complete: value.complete }) !== beforeSnapshot) {
    cacheChanged++
  }
  if (beforeComplete !== result.complete) completeChanged++
  if (result.merged) mergedCount++

  const outcome: EntryOutcome = {
    key,
    keyUrl,
    at: entry.at,
    slug: slugify(`${before.brand}-${before.model}`),
    before,
    beforeComplete,
    value,
    result,
  }
  outcomes.push(outcome)
  exactKey.set(key, outcome)
  indexUrl(keyUrl, outcome)
  indexUrl(value.sourceUrl, outcome)
  indexUrl(value.parentUrl, outcome)
  const slugList = slugIndex.get(outcome.slug)
  if (slugList) slugList.push(outcome)
  else slugIndex.set(outcome.slug, [outcome])
}

/**
 * Encontra a entrada de cache correspondente a uma ficha de `veiculos.json`.
 * Prefere o URL; quando o URL é partilhado por várias versões, desempata pela
 * identidade (marca+modelo) e depois pela entrada mais recente.
 */
function findOutcome(vehicle: RawCatalogEntry): EntryOutcome | undefined {
  const url = vehicle.sourceUrl
  const slugHits = slugIndex.get(vehicle.id) ?? []
  const bySlug = (): EntryOutcome | undefined => (slugHits.length ? newest(slugHits) : undefined)

  if (url) {
    const exact = exactKey.get(`crawl|${url}|auto||trim`) ?? exactKey.get(`scrape|${url}|auto||trim`)
    if (exact) {
      if (exact.slug === vehicle.id) return exact
      // O mesmo URL pode estar associado a outra versão (ex.: MINI Clubman com
      // o URL do Aceman): a identidade da ficha manda sobre o URL.
      return bySlug() ?? exact
    }
  }

  const urlHits = url ? (urlIndex.get(url) ?? []) : []
  if (urlHits.length === 1) {
    const only = urlHits[0]
    if (only.slug === vehicle.id) return only
    return bySlug() ?? only
  }
  if (urlHits.length > 1) {
    const matching = urlHits.filter((outcome) => outcome.slug === vehicle.id)
    if (matching.length) return newest(matching)
    return bySlug() ?? newest(urlHits)
  }
  return bySlug()
}

let vehiclesUpdated = 0
let vehiclesUnmatched = 0
let preservedDimensionFields = 0
let preservedDimensionVehicles = 0
const bodyStyleChanges: Array<{ id: string; before: string; after: string }> = []
const DIMENSION_KEYS = ['lengthMm', 'widthMm', 'heightMm', 'wheelbaseMm'] as const

for (let i = 0; i < vehicles.length; i++) {
  const vehicle = vehicles[i]
  if (!matchesBrandFilter(vehicle.brand)) continue
  const outcome = findOutcome(vehicle)
  if (!outcome) {
    vehiclesUnmatched++
    continue
  }

  const parsed = preserveMeasuredDimensions(withMeasuredDimensions(vehicle), outcome.result.vehicle)
  const preservedFields = DIMENSION_KEYS.filter(
    (key) =>
      outcome.result.vehicle.estimated?.includes(key) &&
      !(parsed.estimated ?? []).includes(key) &&
      parsed.dimensions[key] === vehicle.dimensions[key],
  ).length
  if (preservedFields > 0) {
    preservedDimensionVehicles++
    preservedDimensionFields += preservedFields
  }
  const next: RawCatalogEntry = {
    ...vehicle,
    priceEur: parsed.priceEur,
    powerHp: parsed.powerHp,
    fuelType: parsed.fuelType,
    weightKg: parsed.weightKg,
    dimensions: parsed.dimensions,
    // A carroçaria pode ter sido corrigida na curadoria: mantém-se a existente.
    bodyStyle: vehicle.bodyStyle ?? parsed.bodyStyle,
  }
  if (vehicle.bodyStyle && parsed.bodyStyle && vehicle.bodyStyle !== parsed.bodyStyle) {
    bodyStyleChanges.push({ id: vehicle.id, before: vehicle.bodyStyle, after: parsed.bodyStyle })
  }

  if (parsed.estimated?.length) next.estimated = parsed.estimated
  else delete next.estimated

  for (const key of EXTRA_KEYS) {
    const value = parsed[key]
    if (value != null) next[key] = value
    else delete next[key]
  }

  const measured = withMeasuredDimensions(next)
  if (JSON.stringify(pickParsedFields(measured)) !== JSON.stringify(pickParsedFields(vehicle))) {
    vehiclesUpdated++
  }
  vehicles[i] = measured
}

const fieldChanges: Record<string, number> = {}
const bump = (key: string): void => {
  fieldChanges[key] = (fieldChanges[key] ?? 0) + 1
}
const priceTransitions = new Map<string, number>()
for (const outcome of outcomes) {
  const before = outcome.before
  const after = outcome.result.vehicle
  if (before.priceEur !== after.priceEur) {
    bump('priceEur')
    const label = `${before.priceEur ?? '—'} → ${after.priceEur ?? '—'}`
    priceTransitions.set(label, (priceTransitions.get(label) ?? 0) + 1)
  }
  if (before.powerHp !== after.powerHp) bump('powerHp')
  if (before.weightKg !== after.weightKg) bump('weightKg')
  if (before.fuelType !== after.fuelType) bump('fuelType')
  if (JSON.stringify(before.dimensions) !== JSON.stringify(after.dimensions)) bump('dimensions')
  if (JSON.stringify(before.estimated ?? []) !== JSON.stringify(after.estimated ?? [])) bump('estimated')
  if (JSON.stringify(before.bodyStyle) !== JSON.stringify(after.bodyStyle)) bump('bodyStyle(extraído)')
  for (const key of EXTRA_KEYS) {
    if ((before[key] ?? null) !== (after[key] ?? null)) bump(key)
  }
}

const countWith = (predicate: (vehicle: VehicleData) => boolean): number =>
  outcomes.filter((outcome) => predicate(outcome.result.vehicle)).length
const withPrice = countWith((vehicle) => vehicle.priceEur != null)
const fuelEstimated = countWith((vehicle) => Boolean(vehicle.estimated?.includes('fuelType')))
const withExtras = (key: (typeof EXTRA_KEYS)[number]): number =>
  countWith((vehicle) => vehicle[key] != null)

if (!DRY_RUN) {
  if (cacheChanged > 0) await writeFile(CACHE, JSON.stringify(cache), 'utf8')
  if (vehiclesUpdated > 0) {
    await writeFile(VEHICLES, JSON.stringify(vehicles, null, 2), 'utf8')
    await writeBrandStructure()
  }
}

const priceCount = [...priceTransitions.entries()].sort((a, b) => b[1] - a[1])
console.log(
  `${DRY_RUN ? '[dry-run] ' : ''}${BRAND_FILTER ? `[brand=${BRAND_ARG?.slice('--brand='.length)}] ` : ''}${entriesWithVehicle} fichas em cache · ${outcomes.length} reprocessadas (${mergedCount} com visão geral + ficha técnica) · ${skippedNoText} sem texto · ${cacheChanged} entradas de cache alteradas · ${completeChanged} com \`complete\` alterado`,
)
if (archiveMap) {
  console.log(
    `archive-map: ativo (${archiveUrlIndex.size} URLs elegíveis) · ${archiveMapHits} correspondências · upgrades: specs=${archiveMapSpecsUpgrades} · overview=${archiveMapOverviewUpgrades} · versions=${archiveMapVersionsUpgrades}`,
  )
} else {
  console.log(`archive-map: ${NO_ARCHIVE_MAP ? 'desativado (--no-archive-map)' : 'não encontrado'}`)
}
console.log(
  `veiculos.json: ${vehiclesUpdated} fichas atualizadas · ${vehicles.filter((v) => matchesBrandFilter(v.brand)).length - vehiclesUpdated - vehiclesUnmatched} sem alterações · ${vehiclesUnmatched} sem correspondência em cache`,
)
console.log(
  `campos alterados (cache): ${Object.entries(fieldChanges)
    .sort((a, b) => b[1] - a[1])
    .map(([key, count]) => `${key}=${count}`)
    .join(' · ') || 'nenhum'}`,
)
console.log(
  `resultado: com preço=${withPrice} · fuelType estimado=${fuelEstimated} · bagageira=${withExtras('bootLitres')} · binário=${withExtras('torqueNm')} · CO₂=${withExtras('co2Gkm')} · bateria=${withExtras('batteryKwh')} · autonomia=${withExtras('rangeWltpKm')}`,
)
if (priceCount.length) {
  console.log(`preços (${priceCount.length} transições):`)
  for (const [label, count] of priceCount.slice(0, 40)) console.log(`  ${label} × ${count}`)
  if (priceCount.length > 40) console.log(`  … e ${priceCount.length - 40} outras`)
}
if (bodyStyleChanges.length) {
  console.log(
    `carroçaria (mantida em veiculos.json; ${bodyStyleChanges.length} diferem do texto): ${bodyStyleChanges
      .slice(0, 10)
      .map((item) => `${item.id} (${item.before}≠${item.after})`)
      .join(', ')}${bodyStyleChanges.length > 10 ? '…' : ''}`,
  )
}
if (preservedDimensionFields > 0) {
  console.log(
    `medidas reais mantidas em veiculos.json (texto sem leitura real): ${preservedDimensionFields} campos em ${preservedDimensionVehicles} fichas`,
  )
}
if (DRY_RUN) console.log('Nada foi escrito (--dry-run).')
