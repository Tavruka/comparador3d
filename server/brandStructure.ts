/**
 * I/O da estrutura por marca e por veículo (`data/sources/marcas.json`) e da
 * árvore local do crawler (`.cache/site-tree.json`).
 *
 * Lê as fichas finais (`data/sources/veiculos.json`), o catálogo descoberto
 * (`.cache/catalog-all.json`, se existir) e `MANUFACTURER_SOURCES`, e grava o
 * resultado agrupado por marca. Não altera `veiculos.json` nem o catálogo.
 * A árvore com URLs oficiais fica só em `.cache/` (não entra no site público).
 */
import { mkdir, readFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import type { RawCatalogEntry } from '../src/lib/catalog'
import {
  buildBrandStructure,
  type BrandCatalogEntry,
  type BrandStructureFile,
} from '../src/services/vehicle/brandStructure'
import { isOfficialManufacturerUrl, MANUFACTURER_SOURCES } from '../src/services/vehicle/manufacturerSources'
import {
  groupCatalogIntoTree,
  type ArchivedPageText,
  type SiteTreeFile,
} from '../src/services/vehicle/siteTree'
import { writeCrawlJson } from './crawlRun'

const VEHICLES = 'data/sources/veiculos.json'
const CATALOG = '.cache/catalog-all.json'
const TEXT_INDEX = '.cache/vehicle-text/index.ndjson'
const VEHICLE_CACHE = '.cache/vehicle-data.json'
const OUT = process.env.BRAND_STRUCTURE_OUT ?? 'data/sources/marcas.json'
const TREE_OUT = process.env.SITE_TREE_OUT ?? '.cache/site-tree.json'

async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    return JSON.parse(await readFile(file, 'utf8')) as T
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return fallback
    throw error
  }
}

/** A estrutura no Git serve de base quando a cache ainda não existe ou falhou. */
export async function readKnownCatalog(): Promise<BrandCatalogEntry[]> {
  const [snapshot, catalog] = await Promise.all([
    readJson<BrandStructureFile | null>(OUT, null),
    readJson<Array<BrandCatalogEntry & { error?: string | null }>>(CATALOG, []),
  ])
  const known = new Map<string, BrandCatalogEntry>()
  const add = (entry: BrandCatalogEntry): void => {
    const links = entry.links?.filter((link) => isOfficialManufacturerUrl(entry.brand, link.url))
    if (!links?.length) return
    known.set(entry.brand, {
      ...entry,
      startUrl: entry.startUrl && isOfficialManufacturerUrl(entry.brand, entry.startUrl) ? entry.startUrl : undefined,
      links,
    })
  }
  for (const brand of snapshot?.brands ?? []) {
    if (brand.catalog.length) {
      add({ brand: brand.brand, startUrl: brand.sourceUrl ?? undefined, links: brand.catalog })
    }
  }
  for (const entry of catalog) {
    if (!entry.error) add(entry)
  }
  return [...known.values()]
}

async function readArchivedPages(): Promise<ArchivedPageText[]> {
  let raw = ''
  try {
    raw = await readFile(TEXT_INDEX, 'utf8')
  } catch {
    return []
  }

  const latest = new Map<string, string>()
  for (const line of raw.split('\n')) {
    if (!line.trim()) continue
    try {
      const entry = JSON.parse(line) as { url?: string; file?: string }
      if (entry.url && entry.file) latest.set(entry.url, entry.file)
    } catch {
      // Linha truncada: ignora.
    }
  }

  const archives: ArchivedPageText[] = []
  const seenFiles = new Set<string>()
  for (const [url, file] of latest) {
    try {
      archives.push({ url, text: await readFile(file, 'utf8') })
      seenFiles.add(file)
    } catch {
      // Texto já apagado: ignora.
    }
  }

  // Entradas antigas da cache de crawl apontam para textos com nome em hash.
  const cache = await readJson<Record<string, { value?: { rawTextFile?: string } }>>(VEHICLE_CACHE, {})
  for (const [key, entry] of Object.entries(cache)) {
    const file = entry?.value?.rawTextFile
    if (!file || seenFiles.has(file)) continue
    const crawlUrl = /^crawl\|(https?:\/\/[^|]+)\|/i.exec(key)?.[1]
    if (!crawlUrl) continue
    try {
      archives.push({ url: crawlUrl, text: await readFile(file, 'utf8') })
      seenFiles.add(file)
    } catch {
      // Texto já apagado: ignora.
    }
  }
  return archives
}

export async function buildKnownSiteTree(
  catalog?: readonly BrandCatalogEntry[],
): Promise<SiteTreeFile> {
  const links = catalog ?? (await readKnownCatalog())
  const archives = await readArchivedPages()
  return groupCatalogIntoTree(links, { archives })
}

export async function writeSiteTree(catalog?: readonly BrandCatalogEntry[]): Promise<SiteTreeFile> {
  const tree = await buildKnownSiteTree(catalog)
  await mkdir(dirname(TREE_OUT), { recursive: true })
  await writeCrawlJson(TREE_OUT, tree)
  return tree
}

export async function writeBrandStructure(tree?: SiteTreeFile): Promise<BrandStructureFile> {
  const [vehicles, catalog] = await Promise.all([
    readJson<RawCatalogEntry[]>(VEHICLES, []),
    readKnownCatalog(),
  ])
  const file = buildBrandStructure({ vehicles, catalog, sources: MANUFACTURER_SOURCES })
  await mkdir(dirname(OUT), { recursive: true })
  await writeCrawlJson(OUT, file)
  if (tree) {
    await mkdir(dirname(TREE_OUT), { recursive: true })
    await writeCrawlJson(TREE_OUT, tree)
  } else {
    await writeSiteTree(catalog)
  }
  return file
}

export { OUT as BRAND_STRUCTURE_OUT, TREE_OUT as SITE_TREE_OUT }
