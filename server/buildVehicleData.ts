/**
 * Ferramenta interna: visita as páginas descobertas pelo crawler e grava as
 * fichas em data/sources/veiculos.json, que a aplicação lê.
 *
 *   npm run catalogo                                  # 1. descobre os links
 *   BRANDS=BMW LIMIT=10 npm run dados                  # 2. extrai as fichas
 *   LIMIT=0 CONCURRENCY=3 npm run dados                # todos os modelos da árvore
 *   ALL_MODELS=1 npm run dados                         # o mesmo que LIMIT=0
 *
 * Opcionais: REFRESH=1 (ignora a cache das fichas), CACHE_TTL_DAYS=7 (validade
 * da cache), COLLECT_IMAGES=1 (liga imagens), ARCHIVE_ONLY=1 (só arquiva texto).
 *
 * O paralelismo é só ENTRE marcas: dentro da mesma marca as páginas são
 * visitadas uma a uma, com pausa, para não sobrecarregar o site.
 * Cada modelo da árvore abre a visão geral e sempre a ficha técnica; o
 * `sourceUrl` gravado é o da página que forneceu as medidas, e o URL pai
 * fica na árvore local (`.cache/site-tree.json`). O texto completo fica
 * arquivado em `.cache/vehicle-text/`.
 */
import { readFile } from 'node:fs/promises'
import type { RawCatalogEntry } from '../src/lib/catalog'
import type { BrandCatalogEntry } from '../src/services/vehicle/brandStructure'
import { modelNameFromLink } from '../src/services/vehicle/linkDiscovery'
import { isOfficialManufacturerUrl } from '../src/services/vehicle/manufacturerSources'
import {
  CrawlerStartupError,
  openCrawlerSession,
  scrapeModelDetails,
  type CrawlerSession,
} from '../src/services/vehicle/manufacturerCrawler'
import {
  DEFAULT_BACKOFF_BASE_MS,
  DEFAULT_PAGE_DELAY_MS,
  DEFAULT_RETRIES,
  DEFAULT_SETTLE_MS,
} from '../src/services/vehicle/crawlPacing'
import { hasMeasuredDimensions, slugify } from '../src/services/vehicle/normalizer'
import { withMeasuredDimensions } from '../src/services/vehicle/rawDimensions'
import {
  groupCatalogIntoTree,
  mergeModelVisit,
  modelVisitTargets,
  type SiteTreeFile,
} from '../src/services/vehicle/siteTree'
import { isSupportPageUrl } from '../src/services/vehicle/supportPages'
import { readKnownCatalog, writeBrandStructure } from './brandStructure'
import { reportCrawlStep, writeCrawlJson } from './crawlRun'

const envNumber = (name: string, fallback: number): number => {
  const raw = process.env[name]
  if (raw == null || raw.trim() === '') return fallback
  const value = Number(raw)
  return Number.isFinite(value) && value >= 0 ? value : fallback
}

const OUT = 'data/sources/veiculos.json'
const INPUT = process.env.INPUT
const LIMIT = Number(process.env.LIMIT ?? 5) // modelos por marca; 0 = todos
const ALL_MODELS = process.env.ALL_MODELS === '1' || LIMIT === 0
const DELAY_MS = envNumber('DELAY_MS', DEFAULT_PAGE_DELAY_MS) // pausa base entre páginas da mesma marca
const SETTLE_MS = envNumber('SETTLE_MS', DEFAULT_SETTLE_MS) // espera depois de carregar
const RETRIES = envNumber('RETRIES', DEFAULT_RETRIES) // repetições após bloqueio anti-bot
const BACKOFF_MS = envNumber('BACKOFF_MS', DEFAULT_BACKOFF_BASE_MS) // base do recuo exponencial
const CONCURRENCY = Math.max(1, Number(process.env.CONCURRENCY ?? 2)) // marcas em paralelo
const ARCHIVE_ONLY = process.env.ARCHIVE_ONLY === '1' // só arquiva texto, não mexe no catálogo
const COLLECT_IMAGES = process.env.COLLECT_IMAGES === '1' // desligado por omissão (direitos de autor)
const REFRESH = process.env.REFRESH === '1' // ignora a cache das fichas (recolha diária forçada)
const REFRESH_INCOMPLETE = process.env.REFRESH_INCOMPLETE !== '0' && !ARCHIVE_ONLY
const SAVE_INCOMPLETE = process.env.SAVE_INCOMPLETE === '1' // grava ficha mesmo sem medidas completas
const CACHE_TTL_DAYS = Number(process.env.CACHE_TTL_DAYS ?? 7)
const CACHE_TTL_MS = Math.max(0, CACHE_TTL_DAYS) * 24 * 60 * 60 * 1000
const brands = process.env.BRANDS?.split(',').map((brand) => brand.trim())

type CatalogLink = NonNullable<BrandCatalogEntry['links']>[number]

const catalog: BrandCatalogEntry[] = INPUT ? JSON.parse(await readFile(INPUT, 'utf8')) : await readKnownCatalog()
const previous: RawCatalogEntry[] = await readFile(OUT, 'utf8')
  .then(JSON.parse)
  .catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return []
    throw error
  })
const found = new Map(previous.map((vehicle) => [vehicle.id, vehicle]))

const tree: SiteTreeFile = INPUT ? groupCatalogIntoTree(catalog) : await readFile('.cache/site-tree.json', 'utf8')
  .then((raw) => {
    const stored = JSON.parse(raw) as SiteTreeFile
    return stored.brands.some((brand) => brand.models.length) ? stored : groupCatalogIntoTree(catalog)
  })
  .catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return groupCatalogIntoTree(catalog)
    throw error
  })

// URLs já seguidas por marca: são visitadas primeiro para atualizar os dados
// existentes; as restantes (novas) ocupam as vagas que sobrarem até LIMIT.
const trackedByBrand = new Map<string, Set<string>>()
for (const vehicle of previous) {
  if (!vehicle.sourceUrl || !vehicle.brand) continue
  const set = trackedByBrand.get(vehicle.brand) ?? new Set<string>()
  set.add(vehicle.sourceUrl)
  trackedByBrand.set(vehicle.brand, set)
}

function modelCandidateScore(brand: string, link: CatalogLink): number {
  const url = link.url
  const text = `${link.text ?? ''}`.trim()
  const lower = url.toLowerCase()
  let score = 0

  // páginas de modelo/detalhe tendem a ter estes sinais
  if (/\/(models?|modelos|carros|gama|veiculos|vehicles|showroom)\//i.test(lower)) score += 4
  if (/\/(suv|sedan|hatchback|estate|coupe|cabrio|eletric|hybrid|hev|phev|ev)\b/i.test(lower)) score += 1
  if (/\/(overview|visao-geral|descobrir|discover|detalhe|details|spec|ficha|dados-tecnicos|technical-data|caracteristicas)\b/i.test(lower)) score += 2
  // preferir páginas de modelo concreto (mais segmentos) em vez de listagens
  const segments = new URL(url).pathname.split('/').filter(Boolean).length
  score += Math.min(segments, 6) * 0.3
  // texto curto tipo nome de modelo é bom sinal
  if (text.length > 0 && text.length <= 40) score += 1
  // penalizar páginas de apoio (configurador, serviços, notícias, usados…)
  if (isSupportPageUrl(url)) score -= 8
  if (/\.(pdf|jpg|png|svg|zip)(\?|$)/i.test(lower)) score -= 10
  if (/youtube\.com|linkedin\.com|facebook\.com|instagram\.com|onetrust\.com|google\.com/i.test(lower)) score -= 10
  // configuradores raramente têm specs legíveis
  if (/configur/i.test(lower)) score -= 6
  // páginas "overview" de gama sem modelo específico
  if (/\/(overview|models|modelos|gama)\.html?$|\/models\/?$|\/modelos\/?$/i.test(lower)) score -= 5
  // evitar âncoras vazias/externas irrelevantes
  if (!modelNameFromLink(brand, { url, text })) score -= 6
  return score
}

function linksToVisit(brand: string, links: readonly CatalogLink[]): CatalogLink[] {
  const tracked = trackedByBrand.get(brand) ?? new Set<string>()
  const fromTree = modelVisitTargets(tree, brand)
  const pool = fromTree.length
    ? fromTree.map((target) => ({ url: target.url, text: target.text }))
    : links
  const seen = new Set<string>()
  // O filtro também se aplica ao que já está gravado: entradas antigas de
  // páginas de apoio (serviços, notícias, configurador…) não voltam a ser visitadas.
  const unique = pool.filter((link) => {
    if (!link?.url || seen.has(link.url) || !isOfficialManufacturerUrl(brand, link.url)) return false
    seen.add(link.url)
    return !isSupportPageUrl(link.url)
  })

  const trackedHit = (url: string): boolean => {
    if (tracked.has(url)) return true
    const model = tree.brands
      .find((entry) => entry.brand === brand)
      ?.models.find(
        (item) =>
          item.overviewUrl === url ||
          item.specificationsUrl === url ||
          item.pages.some((page) => page.url === url),
      )
    if (!model) return false
    return [model.overviewUrl, model.specificationsUrl, ...model.pages.map((page) => page.url)]
      .filter((value): value is string => Boolean(value))
      .some((value) => tracked.has(value) || [...tracked].some((seen) => seen.startsWith(value) || value.startsWith(seen)))
  }

  const known = unique.filter((link) => trackedHit(link.url))
  const fresh = unique
    .filter((link) => !trackedHit(link.url))
    .map((link) => ({ link, score: modelCandidateScore(brand, link) }))
    .filter((entry) => entry.score > -2)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.link)

  const ordered = [...known, ...fresh]
  return ALL_MODELS ? ordered : ordered.slice(0, LIMIT)
}

const counts = { tentadas: 0, lidas: 0, gravadas: 0, incompletas: 0, falhas: 0 }
let startupFailure: CrawlerStartupError | undefined

/** Uma marca de cada vez: um único browser para todas as páginas da marca. */
async function processBrand({ brand, links = [] }: BrandCatalogEntry): Promise<void> {
  const targets = linksToVisit(brand, links)
    .map((link) => ({ link, model: modelNameFromLink(brand, { url: link.url, text: link.text ?? '' }) }))
    .filter((target): target is { link: (typeof links)[number]; model: string } => Boolean(target.model))
  if (!targets.length) return

  // O browser (e o ritmo) só é criado quando há uma página para abrir; se
  // todas as fichas estiverem em cache, não se arranca o Chrome.
  let sessionPromise: Promise<CrawlerSession> | undefined
  const getSession = (): Promise<CrawlerSession> => {
    sessionPromise ??= openCrawlerSession({
      headless: true,
      delayMs: DELAY_MS,
      settleMs: SETTLE_MS,
      retries: RETRIES,
      backoffBaseMs: BACKOFF_MS,
      onProgress: (message) => console.log(`  ${brand}: ${message}`),
    }).catch((error) => {
      sessionPromise = undefined
      throw error
    })
    return sessionPromise
  }

  try {
    for (const { link, model } of targets) {
      if (startupFailure) break
      counts.tentadas++

      try {
        const scraped = await scrapeModelDetails(`${brand} ${model}`, link.url, {
          collectImages: COLLECT_IMAGES,
          refresh: REFRESH,
          refreshIncomplete: REFRESH_INCOMPLETE,
          cacheTtlMs: CACHE_TTL_MS,
          createSession: getSession,
        })
        const { imageUrls, sourceUrl, parentUrl, specificationsUrl, versions, ...vehicle } = scraped
        if (!sourceUrl || !isOfficialManufacturerUrl(brand, sourceUrl)) {
          throw new Error('A ficha não tem uma página de origem no site oficial da marca.')
        }
        counts.lidas++
        mergeModelVisit(tree, brand, {
          overviewUrl: parentUrl ?? link.url,
          specificationsUrl: specificationsUrl ?? sourceUrl,
          versions: versions?.filter((version) =>
            isOfficialManufacturerUrl(brand, version.parent) &&
            (!version.url || isOfficialManufacturerUrl(brand, version.url)),
          ),
        })

        if (ARCHIVE_ONLY) {
          console.log(`· ${brand} ${model}`)
        } else {
          const realSize = hasMeasuredDimensions(vehicle)
          if (!realSize) counts.incompletas++
          if (!realSize && !SAVE_INCOMPLETE) {
            console.log(`- ${brand} ${model}: uma ou mais das quatro medidas continuam por confirmar`)
            continue
          }

          const id = slugify(`${brand}-${model}`)
          const existing = found.get(id)
          // Mantém a grafia já existente quando só difere em maiúsculas (ex.: iX2).
          const displayModel =
            existing?.model && existing.model.toLowerCase() === model.toLowerCase() ? existing.model : model
          found.set(id, withMeasuredDimensions({
            ...existing,
            ...vehicle,
            id,
            brand,
            model: displayModel,
            year: vehicle.estimated?.includes('year') && existing?.year != null ? existing.year : vehicle.year,
            // A recolha de fichas técnicas não recolhe fotos nem modelos 3D.
            // Mantém estes caminhos quando atualiza os restantes dados do veículo.
            // bodyStyle preservado: correções manuais (ex.: SUV vs Sedan) não devem
            // ser repostas por uma nova recolha.
            bodyStyle: existing?.bodyStyle ?? vehicle.bodyStyle,
            modelUrl: existing?.modelUrl,
            images: existing?.images,
            imageUrls: imageUrls?.length ? imageUrls : existing?.imageUrls,
            sourceUrl: sourceUrl ?? specificationsUrl ?? link.url,
            updatedAt: new Date().toISOString(),
          }))
          counts.gravadas++
          console.log(`${realSize ? '+' : '~'} ${brand} ${model}${realSize ? '' : ' (incompleto, guardado)'}`)
        }
      } catch (error) {
        counts.falhas++
        if (error instanceof CrawlerStartupError) startupFailure ??= error
        console.log(`! ${brand} ${model}: ${(error as Error).message}`)
      }
      // A pausa entre páginas é feita pelo `session.navigate` (com jitter).
    }
  } finally {
    if (sessionPromise) {
      const session = await sessionPromise.catch(() => undefined)
      await session?.close().catch(() => undefined)
    }
  }
}

const queue = catalog.filter((entry) => !brands || brands.includes(entry.brand))
const workers = Math.min(CONCURRENCY, queue.length)

await Promise.all(
  Array.from({ length: workers }, async () => {
    while (queue.length && !startupFailure) {
      const entry = queue.shift()
      if (!entry) break
      await processBrand(entry)
    }
  }),
)

if (counts.gravadas) await writeCrawlJson(OUT, [...found.values()])
if (counts.lidas) await writeBrandStructure(tree)

const written = ARCHIVE_ONLY ? counts.lidas : counts.gravadas
const detail = `${counts.tentadas} fichas tentadas, ${counts.lidas} lidas, ${counts.gravadas} gravadas, ${counts.incompletas} incompletas e ${counts.falhas} falhas`
reportCrawlStep({
  status: !counts.lidas ? 'falhou' : !written || counts.falhas || counts.incompletas ? 'parcial' : 'ok',
  detail: startupFailure ? `${detail}. ${startupFailure.message}` : detail,
  counts,
})
