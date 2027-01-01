/**
 * Exemplo: constrói o catálogo de links de marcas (descoberta de links).
 *
 *   npx tsx server/buildCatalog.example.ts
 *
 * Resultado:
 * - `.cache/catalog/<marca>.json` por marca (um ficheiro por marca, seguro para paralelismo)
 * - `.cache/catalog-all.json` (agregado)
 * - `.cache/site-tree.json` (árvore local)
 *
 * A última tentativa fica em `.cache/catalog-refresh.json`. Só resultados
 * com links válidos são integrados no catálogo completo.
 *
 * Ritmo por omissão deliberadamente lento para reduzir bloqueios anti-bot.
 * RETRIES/BACKOFF_MS controlam o recuo perante 403/429/503/Akamai/Cloudflare.
 *
 * Opcional:
 *   BRANDS="BMW,Tesla" REFRESH=1 CONCURRENCY=2 npx tsx server/buildCatalog.example.ts
 */
import { mkdir, readFile, readdir } from 'node:fs/promises'
import path from 'node:path'
import { discoverAllCatalogLinks, type BrandCatalogResult } from '../src/services/vehicle/catalogBatch'
import {
  DEFAULT_BACKOFF_BASE_MS,
  DEFAULT_BRAND_DELAY_MS,
  DEFAULT_PAGE_DELAY_MS,
  DEFAULT_RETRIES,
  DEFAULT_SETTLE_MS,
} from '../src/services/vehicle/crawlPacing'
import { brandSlug, type BrandCatalogEntry } from '../src/services/vehicle/brandStructure'
import { CrawlerStartupError } from '../src/services/vehicle/manufacturerCrawler'
import { isOfficialManufacturerUrl } from '../src/services/vehicle/manufacturerSources'
import { readKnownCatalog, writeBrandStructure } from './brandStructure'
import { reportCrawlStep, writeCrawlJson } from './crawlRun'

const envNumber = (name: string, fallback: number): number => {
  const raw = process.env[name]
  if (raw == null || raw.trim() === '') return fallback
  const value = Number(raw)
  return Number.isFinite(value) && value >= 0 ? value : fallback
}

type CatalogEntryFile = Omit<BrandCatalogResult, 'tree'>

const CATALOG_DIR = '.cache/catalog'
const CATALOG_ALL = '.cache/catalog-all.json'
const CATALOG_REFRESH = '.cache/catalog-refresh.json'

async function readBrandFiles(): Promise<CatalogEntryFile[]> {
  let names: string[]
  try {
    names = (await readdir(CATALOG_DIR)).filter((name) => name.endsWith('.json')).sort()
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return []
    throw error
  }
  const entries = await Promise.all(names.map(async (name) =>
    JSON.parse(await readFile(path.join(CATALOG_DIR, name), 'utf8')) as CatalogEntryFile,
  ))
  return entries
    .filter((entry) => entry.brand && !entry.error)
    .map((entry) => ({ ...entry, links: entry.links.filter((link) => isOfficialManufacturerUrl(entry.brand, link.url)) }))
    .filter((entry) => entry.links.length)
}

const brands = process.env.BRANDS?.split(',')
  .map((brand) => brand.trim())
  .filter(Boolean)
const hosts = process.env.HOSTS?.split(',')
  .map((host) => host.trim())
  .filter(Boolean)
const refresh = process.env.REFRESH === '1'
const concurrency = Math.max(1, Math.floor(envNumber('CONCURRENCY', 1)))

async function main(): Promise<void> {
  const results = await discoverAllCatalogLinks({
    maxListingPages: 1,
    timeoutMs: 20_000,
    delayMs: envNumber('DELAY_MS', DEFAULT_PAGE_DELAY_MS),
    settleMs: envNumber('SETTLE_MS', DEFAULT_SETTLE_MS),
    retries: envNumber('RETRIES', DEFAULT_RETRIES),
    backoffBaseMs: envNumber('BACKOFF_MS', DEFAULT_BACKOFF_BASE_MS),
    brandDelayMs: envNumber('BRAND_DELAY_MS', DEFAULT_BRAND_DELAY_MS),
    concurrency,
    brands,
    hosts,
    refresh,
    onProgress: (message) => console.log(message),
  })

  const runEntries: CatalogEntryFile[] = results.map(({ tree: _tree, ...entry }) => entry)
  await mkdir('.cache', { recursive: true })
  await writeCrawlJson(CATALOG_REFRESH, runEntries)

  const usable = runEntries.filter((entry) => !entry.error && entry.links.length > 0)
  const failures = runEntries.filter((entry) => entry.error).length
  const empty = runEntries.length - usable.length - failures
  const links = usable.reduce((total, entry) => total + entry.links.length, 0)

  if (usable.length) {
    const [known, brandFiles] = await Promise.all([readKnownCatalog(), readBrandFiles()])
    const merged = new Map<string, BrandCatalogEntry>()
    for (const entry of [...brandFiles, ...known, ...usable]) merged.set(entry.brand, entry)
    await mkdir(CATALOG_DIR, { recursive: true })
    for (const entry of usable) {
      await writeCrawlJson(path.join(CATALOG_DIR, `${brandSlug(entry.brand)}.json`), entry)
    }
    await writeCrawlJson(CATALOG_ALL, [...merged.values()])
    await writeBrandStructure()
  }

  reportCrawlStep({
    status: !usable.length ? 'falhou' : failures || empty ? 'parcial' : 'ok',
    detail: runEntries.length
      ? `${usable.length}/${runEntries.length} marcas com links utilizáveis (${links} links, ${failures} com erro, ${empty} vazias)`
      : 'Nenhuma marca corresponde à seleção.',
    counts: { marcas: runEntries.length, marcasComLinks: usable.length, marcasComErro: failures, marcasVazias: empty, links },
  })
}

try {
  await main()
} catch (error) {
  if (!(error instanceof CrawlerStartupError)) throw error
  reportCrawlStep({ status: 'falhou', detail: error.message })
}
