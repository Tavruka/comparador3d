/**
 * I/O da estrutura por marca e por veículo (`data/sources/marcas.json`).
 *
 * Lê as fichas finais (`data/sources/veiculos.json`), o catálogo descoberto
 * (`.cache/catalog-all.json`, se existir) e `MANUFACTURER_SOURCES`, e grava o
 * resultado agrupado por marca. Não altera `veiculos.json` nem o catálogo.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import type { CatalogEntry } from '../src/lib/catalog'
import {
  buildBrandStructure,
  type BrandCatalogEntry,
  type BrandStructureFile,
} from '../src/services/vehicle/brandStructure'
import { MANUFACTURER_SOURCES } from '../src/services/vehicle/manufacturerSources'

const VEHICLES = 'data/sources/veiculos.json'
const CATALOG = '.cache/catalog-all.json'
const OUT = process.env.BRAND_STRUCTURE_OUT ?? 'data/sources/marcas.json'

async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    return JSON.parse(await readFile(file, 'utf8')) as T
  } catch {
    return fallback
  }
}

export async function writeBrandStructure(): Promise<BrandStructureFile> {
  const [vehicles, catalog] = await Promise.all([
    readJson<CatalogEntry[]>(VEHICLES, []),
    readJson<BrandCatalogEntry[]>(CATALOG, []),
  ])
  const file = buildBrandStructure({ vehicles, catalog, sources: MANUFACTURER_SOURCES })
  await mkdir(dirname(OUT), { recursive: true })
  await writeFile(OUT, JSON.stringify(file, null, 2) + '\n', 'utf8')
  return file
}

export { OUT as BRAND_STRUCTURE_OUT }
