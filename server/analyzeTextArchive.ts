/**
 * Analisa o texto arquivado e completa o que falta nos veículos, sem voltar a
 * abrir os sites.
 *
 *   npm run analisar
 *
 * - Lê a cache de fichas (`crawl|...`/`scrape|...`) e o `rawTextFile` de cada uma.
 * - Corre o `parseSpecs` sobre o texto completo arquivado.
 * - Atualiza preço, potência e peso em falta no `data/sources/veiculos.json`
 *   (quando a página corresponde ao `sourceUrl` do veículo).
 * - Escreve `.cache/text-analysis.json` com tudo o que encontrou, para depois
 *   se promoverem mais páginas a veículos.
 */
import { readFile, writeFile } from 'node:fs/promises'
import type { CatalogEntry } from '../src/lib/catalog'
import { parseSpecs, type ParsedSpecs } from '../src/lib/parseSpecs'
import { writeBrandStructure } from './brandStructure'

const CACHE = '.cache/vehicle-data.json'
const OUT = '.cache/text-analysis.json'
const VEHICLES = 'data/sources/veiculos.json'

interface CacheEntry {
  at: number
  value?: { rawTextFile?: string }
}

interface TextAnalysis {
  url: string
  file: string
  specs: ParsedSpecs
  warnings: string[]
}

const cache: Record<string, CacheEntry> = await readFile(CACHE, 'utf8')
  .then(JSON.parse)
  .catch(() => ({}))
const vehicles: CatalogEntry[] = await readFile(VEHICLES, 'utf8')
  .then(JSON.parse)
  .catch(() => [])

const analyses: TextAnalysis[] = []
const byUrl = new Map<string, TextAnalysis>()

for (const [key, entry] of Object.entries(cache)) {
  if (!key.startsWith('crawl|') && !key.startsWith('scrape|')) continue

  const url = key.split('|')[1]
  const file = entry.value?.rawTextFile
  if (!url || !file) continue

  try {
    const text = await readFile(file, 'utf8')
    const { specs, warnings } = parseSpecs(text)
    const analysis = { url, file, specs, warnings }
    analyses.push(analysis)
    byUrl.set(url, analysis)
  } catch {
    // Ficheiro de texto já apagado: ignora.
  }
}

await writeFile(OUT, JSON.stringify(analyses, null, 2), 'utf8')

let updated = 0
for (const vehicle of vehicles) {
  if (!vehicle.sourceUrl) continue
  const specs = byUrl.get(vehicle.sourceUrl)?.specs
  if (!specs) continue

  if (vehicle.priceEur == null && specs.preco_eur != null) {
    vehicle.priceEur = specs.preco_eur
    updated++
  }
  if (vehicle.powerHp == null && specs.potencia_cv != null) {
    vehicle.powerHp = specs.potencia_cv
    updated++
  }
  if (vehicle.weightKg == null && specs.peso_kg != null) {
    vehicle.weightKg = specs.peso_kg
    updated++
  }
}

if (updated) await writeFile(VEHICLES, JSON.stringify(vehicles, null, 2), 'utf8')
await writeBrandStructure()

const withPrice = analyses.filter((analysis) => analysis.specs.preco_eur != null).length
const withSize = analyses.filter(
  (analysis) =>
    analysis.specs.comprimento != null &&
    analysis.specs.largura != null &&
    analysis.specs.altura != null,
).length

console.log(
  `${analyses.length} páginas analisadas · ${withSize} com medidas · ${withPrice} com preço · ${updated} campos completados em ${VEHICLES}`,
)
