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
 * Com BRANDS/HOSTS, o resultado parcial é integrado no catálogo completo
 * (e guardado também em `.cache/catalog-refresh.json`).
 *
 * Ritmo por omissão deliberadamente lento para reduzir bloqueios anti-bot.
 * RETRIES/BACKOFF_MS controlam o recuo perante 403/429/503/Akamai/Cloudflare.
 *
 * Opcional:
 *   BRANDS="BMW,Tesla" REFRESH=1 CONCURRENCY=2 npx tsx server/buildCatalog.example.ts
 */
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { discoverAllCatalogLinks, type BrandCatalogResult } from '../src/services/vehicle/catalogBatch'
import {
  DEFAULT_BACKOFF_BASE_MS,
  DEFAULT_BRAND_DELAY_MS,
  DEFAULT_PAGE_DELAY_MS,
  DEFAULT_RETRIES,
  DEFAULT_SETTLE_MS,
} from '../src/services/vehicle/crawlPacing'
import { writeBrandStructure } from './brandStructure'

const envNumber = (name: string, fallback: number): number => {
  const raw = process.env[name]
  if (raw == null || raw.trim() === '') return fallback
  const value = Number(raw)
  return Number.isFinite(value) && value >= 0 ? value : fallback
}

function slug(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'marca'
}

type CatalogEntryFile = Omit<BrandCatalogResult, 'tree'>

const CATALOG_DIR = '.cache/catalog'
const CATALOG_ALL = '.cache/catalog-all.json'
const CATALOG_REFRESH = '.cache/catalog-refresh.json'

async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    return JSON.parse(await readFile(file, 'utf8')) as T
  } catch {
    return fallback
  }
}

async function writeBrandFile(entry: CatalogEntryFile): Promise<string> {
  await mkdir(CATALOG_DIR, { recursive: true })
  const file = path.join(CATALOG_DIR, `${slug(entry.brand)}.json`)
  await writeFile(file, JSON.stringify(entry, null, 2) + '\n', 'utf8')
  return file
}

async function readBrandFiles(): Promise<CatalogEntryFile[]> {
  try {
    const names = (await readdir(CATALOG_DIR)).filter((name) => name.endsWith('.json')).sort()
    const entries: CatalogEntryFile[] = []
    for (const name of names) {
      const entry = await readJson<CatalogEntryFile | null>(path.join(CATALOG_DIR, name), null)
      if (entry?.brand) entries.push(entry)
    }
    return entries
  } catch {
    return []
  }
}

function mergeCatalog(
  previous: CatalogEntryFile[],
  updates: CatalogEntryFile[],
): CatalogEntryFile[] {
  const merged = new Map(previous.map((entry) => [entry.brand, entry]))
  for (const entry of updates) merged.set(entry.brand, entry)
  const order = previous.map((entry) => entry.brand)
  for (const entry of updates) if (!order.includes(entry.brand)) order.push(entry.brand)
  return order.map((brand) => merged.get(brand)).filter((entry): entry is CatalogEntryFile => Boolean(entry))
}

const brands = process.env.BRANDS?.split(',')
  .map((brand) => brand.trim())
  .filter(Boolean)
const hosts = process.env.HOSTS?.split(',')
  .map((host) => host.trim())
  .filter(Boolean)
const refresh = process.env.REFRESH === '1'
const concurrency = Math.max(1, Math.floor(envNumber('CONCURRENCY', 1)))

await mkdir('.cache', { recursive: true })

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
  onBrand: async (result) => {
    const entry: CatalogEntryFile = {
      brand: result.brand,
      group: result.group,
      startUrl: result.startUrl,
      links: result.links,
      fromCache: result.fromCache,
      error: result.error,
      diff: result.diff,
    }
    const file = await writeBrandFile(entry)
    if (result.diff) {
      const changed = result.diff.entryChanged ? ' (entrada de gama mudou)' : ''
      console.log(`  ${result.brand}: +${result.diff.added.length} / -${result.diff.removed.length}${changed} -> ${file}`)
    } else {
      console.log(`  ${result.brand}: guardado -> ${file}`)
    }
  },
})

const runEntries: CatalogEntryFile[] = results.map(({ tree: _tree, ...entry }) => entry)
const partial = Boolean(brands?.length || hosts?.length)

if (partial) {
  // Recolha parcial: guarda refresh e integra no catálogo completo sem perder as outras marcas.
  await writeFile(CATALOG_REFRESH, JSON.stringify(runEntries, null, 2) + '\n', 'utf8')
  const previous = await readJson<CatalogEntryFile[]>(CATALOG_ALL, [])
  const merged = mergeCatalog(previous, runEntries)
  await writeFile(CATALOG_ALL, JSON.stringify(merged, null, 2) + '\n', 'utf8')
  console.log(`\nParcial: ${runEntries.length} marcas; ${CATALOG_ALL} atualizado.`)
} else {
  // Total: agrega a partir dos ficheiros por marca (inclui o que acabou de ser escrito).
  const fromFiles = await readBrandFiles()
  const byBrand = new Map(fromFiles.map((entry) => [entry.brand, entry]))
  for (const entry of runEntries) byBrand.set(entry.brand, entry)
  const orderedBrands = results.map((result) => result.brand)
  for (const entry of fromFiles) {
    if (!orderedBrands.includes(entry.brand)) orderedBrands.push(entry.brand)
  }
  const merged = orderedBrands
    .map((brand) => byBrand.get(brand))
    .filter((entry): entry is CatalogEntryFile => Boolean(entry))
  await writeFile(CATALOG_ALL, JSON.stringify(merged, null, 2) + '\n', 'utf8')
  console.log(`\nTotal: ${merged.length} marcas em ${CATALOG_ALL} (ficheiros por marca em ${CATALOG_DIR}/).`)
}

await writeBrandStructure()

const withLinks = results.filter((result) => result.links.length > 0)
const failed = results.filter((result) => result.error)
console.log(`\n${withLinks.length}/${results.length} marcas com links; ${failed.length} falharam.`)
