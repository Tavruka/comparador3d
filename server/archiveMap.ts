/**
 * Mapa do arquivo local por marca → secção → tipo de página → veículo.
 *
 *   npm run dados:secoes              # grava .cache/archive-map.json
 *   BRAND=DS npm run dados:secoes     # imprime só uma marca (por omissão: todas)
 *
 * Não abre sites: lê `.cache/vehicle-text/index.ndjson`, a cache das fichas
 * (textos antigos fora do índice), `.cache/catalog-all.json` e
 * `.cache/site-tree.json`.
 */
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises'
import { basename, dirname } from 'node:path'
import {
  buildArchiveMap,
  type ArchiveCatalogEntry,
  type ArchivePageRef,
} from '../src/services/vehicle/archiveMap'
import { MANUFACTURER_SOURCES } from '../src/services/vehicle/manufacturerSources'
import type { SiteTreeFile } from '../src/services/vehicle/siteTree'

const TEXT_INDEX = '.cache/vehicle-text/index.ndjson'
const VEHICLE_CACHE = '.cache/vehicle-data.json'
const CATALOG = '.cache/catalog-all.json'
const TREE = '.cache/site-tree.json'
const OUT = '.cache/archive-map.json'
const BRAND_FILTER = process.env.BRAND?.trim().toLowerCase()

async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    return JSON.parse(await readFile(file, 'utf8')) as T
  } catch {
    return fallback
  }
}

async function readArchives(): Promise<ArchivePageRef[]> {
  const latest = new Map<string, ArchivePageRef>()
  const indexRaw = await readFile(TEXT_INDEX, 'utf8').catch(() => '')
  for (const line of indexRaw.split('\n')) {
    if (!line.trim()) continue
    try {
      const entry = JSON.parse(line) as { url?: string; file?: string; chars?: number }
      if (!entry.url || !entry.file) continue
      latest.set(entry.url, { url: entry.url, file: entry.file, chars: entry.chars ?? 0 })
    } catch {
      // Linha truncada: ignora.
    }
  }

  // Entradas antigas da cache de fichas apontam para textos fora do índice.
  const usedFiles = new Set([...latest.values()].map((entry) => basename(entry.file ?? '')))
  const cache = await readJson<Record<string, { value?: { rawTextFile?: string } }>>(VEHICLE_CACHE, {})
  for (const [key, entry] of Object.entries(cache)) {
    const file = entry?.value?.rawTextFile
    if (!file || usedFiles.has(basename(file))) continue
    const url = /^(?:crawl|scrape)\|(https?:\/\/[^|]+)\|/i.exec(key)?.[1]
    if (!url || latest.has(url)) continue
    const chars = await stat(file)
      .then((info) => info.size)
      .catch(() => 0)
    if (!chars) continue
    latest.set(url, { url, file, chars })
    usedFiles.add(basename(file))
  }

  return [...latest.values()].sort((a, b) => a.url.localeCompare(b.url))
}

function formatChars(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`
  if (value >= 1_000) return `${Math.round(value / 1_000)}k`
  return String(value)
}

const [archives, catalog, tree] = await Promise.all([
  readArchives(),
  readJson<ArchiveCatalogEntry[]>(CATALOG, []),
  readJson<SiteTreeFile>(TREE, { schemaVersion: 1, generatedAt: '', brands: [] }),
])

const map = buildArchiveMap({ archives, catalog, tree, sources: MANUFACTURER_SOURCES })
await mkdir(dirname(OUT), { recursive: true })
await writeFile(OUT, JSON.stringify(map, null, 2) + '\n', 'utf8')

const { summary } = map
console.log(
  `Mapa do arquivo: ${summary.brands} marcas · ${summary.pages} páginas arquivadas (${formatChars(summary.chars)} caracteres)\n` +
    `  na árvore: ${summary.inTree} · no catálogo: ${summary.inCatalog} · órfãs: ${summary.orphans} · sem marca: ${summary.unmatched}\n` +
    `  secções: ${summary.sections} · modelos na árvore: ${summary.treeModels} · veículos com texto: ${summary.vehicles}`,
)

const brands = BRAND_FILTER
  ? map.brands.filter((brand) => brand.brand.toLowerCase().includes(BRAND_FILTER))
  : map.brands

console.log('')
for (const brand of brands) {
  const modelInfo =
    brand.treeModels > 0
      ? `modelos ${brand.treeModels} (${brand.treeModelsInModelSection} em secções de modelo)`
      : 'sem modelos na árvore'
  console.log(
    `${brand.brand}: ${brand.pages} págs · ${formatChars(brand.chars)} · árvore ${brand.inTree} · catálogo ${brand.inCatalog} · órfãs ${brand.orphans} · ${modelInfo} · veículos ${brand.vehicles}`,
  )
  for (const section of brand.sections) {
    const types = section.types.map((item) => `${item.type} ${item.pages}`).join(', ')
    const vehicles = section.vehicles.length
      ? ` · veículos: ${section.vehicles.map((vehicle) => vehicle.key).slice(0, 8).join(', ')}${section.vehicles.length > 8 ? ', …' : ''}`
      : ''
    const treeModels = section.treeModels.length ? ` · modelos árvore ${section.treeModels.length}` : ''
    console.log(
      `    ${section.section}: ${section.pages} págs [${types}]${vehicles}${treeModels}${section.orphans ? ` · órfãs ${section.orphans}` : ''}`,
    )
    if (BRAND_FILTER) {
      for (const orphan of section.orphanPages.slice(0, 12)) {
        console.log(`        órfã: ${orphan.type} ${orphan.url}`)
      }
      if (section.orphanPages.length > 12) console.log(`        … +${section.orphanPages.length - 12} órfãs`)
    }
  }
}

if (map.unmatched.length) {
  console.log(`\nSem marca (${map.unmatched.length}):`)
  for (const page of map.unmatched.slice(0, BRAND_FILTER ? 0 : 12)) {
    console.log(`    ${page.host} · ${page.url}`)
  }
}

console.log(`\nGravado em ${OUT}`)
