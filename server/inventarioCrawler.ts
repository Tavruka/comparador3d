/**
 * Inventário local do crawler, só com a cache já gravada.
 *
 *   npm run dados:inventario
 *
 * Não abre sites. Lê a árvore, o catálogo de links, as fichas e o texto
 * arquivado. Escreve `.cache/crawler-inventory.json`.
 */
import { readFile, writeFile } from 'node:fs/promises'
import { parseSpecs } from '../src/lib/parseSpecs.ts'
import {
  buildCrawlerInventory,
  type InventoryArchive,
  type InventoryVehicle,
} from '../src/services/vehicle/crawlerInventory.ts'
import type { SiteTreeFile } from '../src/services/vehicle/siteTree.ts'

const TREE = '.cache/site-tree.json'
const CATALOG = '.cache/catalog-all.json'
const VEHICLES = 'data/sources/veiculos.json'
const TEXT_INDEX = '.cache/vehicle-text/index.ndjson'
const OUT = '.cache/crawler-inventory.json'

async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    return JSON.parse(await readFile(file, 'utf8')) as T
  } catch {
    return fallback
  }
}

async function readArchives(): Promise<InventoryArchive[]> {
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
  const archives: InventoryArchive[] = []
  for (const [url, file] of latest) {
    try {
      const text = await readFile(file, 'utf8')
      archives.push({ url, specs: parseSpecs(text).specs })
    } catch {
      archives.push({ url })
    }
  }
  return archives
}

const tree = await readJson<SiteTreeFile>(TREE, { schemaVersion: 1, generatedAt: '', brands: [] })
const catalog = await readJson<Array<{ brand: string; links?: unknown[] }>>(CATALOG, [])
const vehicles = await readJson<InventoryVehicle[]>(VEHICLES, [])
const archives = await readArchives()
const inventory = buildCrawlerInventory({ tree, catalog, vehicles, archives })
await writeFile(OUT, JSON.stringify(inventory, null, 2) + '\n', 'utf8')

const s = inventory.summary
console.log(
  `${OUT}: ${s.models} modelos em ${s.brands} marcas · ${s.catalogLinks} links · ` +
    `${s.modelsComPaginaArquivada} com página arquivada · ${s.modelsComTextoMedidas} com medidas no texto · ` +
    `${s.modelsComFichaMedidas} com ficha e medidas · ${s.modelsSoLink} só com link · ` +
    `marcas sem links: ${s.brandsSemLinks.join(', ') || 'nenhuma'}`,
)
