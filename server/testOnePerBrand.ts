/**
 * Testa o scraper (1 veículo por marca) em modo só leitura:
 * - não altera `data/sources/veiculos.json` nem `data/sources/official.json`
 * - usa `chromiumSandbox: true` e `collectImages: false` (definido no crawler)
 * - compara o resultado com `data/sources/official.json` e `data/sources/rdw.json`
 *
 * Uso:
 *   npx tsx server/testOnePerBrand.ts
 *   npx tsx server/testOnePerBrand.ts --brands=BMW,Polestar
 */
import { readFile } from 'node:fs/promises'
import type { CatalogEntry } from '../src/lib/catalog'
import { scrapeModelDetails } from '../src/services/vehicle/manufacturerCrawler'

const OFFICIAL = 'data/sources/official.json'
const RDW = 'data/sources/rdw.json'

interface RdwRow {
  id: string
  matchedName: string
  dimensionsMm: {
    lengthMm: number
    widthMm: number
    heightMm: number
    wheelbaseMm: number | null
  }
  massKg: { runningOrderKg: number | null }
}

const args = process.argv.slice(2)
const brandsArg = args.find((a) => a.startsWith('--brands='))?.slice('--brands='.length)
const filter = brandsArg ? new Set(brandsArg.split(',').map((b) => b.trim()).filter(Boolean)) : null

const official: CatalogEntry[] = JSON.parse(await readFile(OFFICIAL, 'utf8'))
const rdwList: RdwRow[] = await readFile(RDW, 'utf8').then(JSON.parse).catch(() => [])
const rdwById = new Map(rdwList.map((r) => [r.id, r]))

const seen = new Set<string>()
const targets = official.filter((v) => {
  if (!v.sourceUrl) return false
  if (filter && !filter.has(v.brand)) return false
  if (seen.has(v.brand)) return false
  seen.add(v.brand)
  return true
})

console.log(`A testar ${targets.length} marcas (1 veículo por marca, só leitura, collectImages=false, sandbox=true)...\n`)

for (const v of targets) {
  const start = Date.now()
  try {
    const scraped = await scrapeModelDetails(`${v.brand} ${v.model}`, v.sourceUrl!, {
      extractor: 'text',
      collectImages: false,
      refresh: true,
      cacheTtlMs: 0,
      maxTextChars: 0,
      timeoutMs: 30_000,
    })
    const ms = Date.now() - start
    const sd = scraped.dimensions
    const rdw = rdwById.get(v.id)?.dimensionsMm
    const est = scraped.estimated ?? []
    console.log(
      JSON.stringify({
        brand: v.brand,
        id: v.id,
        ok: true,
        ms,
        hasImages: Boolean(scraped.imageUrls?.length),
        scrapedDims: sd,
        estimated: est,
        rdwDims: rdw ?? null,
        diffVsRdw: rdw
          ? {
              L: sd.lengthMm - rdw.lengthMm,
              W: sd.widthMm - rdw.widthMm,
              H: sd.heightMm - rdw.heightMm,
              WB: rdw.wheelbaseMm != null ? sd.wheelbaseMm - rdw.wheelbaseMm : null,
            }
          : null,
        priceEur: scraped.priceEur,
        powerHp: scraped.powerHp,
        weightKg: scraped.weightKg,
      }),
    )
  } catch (error) {
    console.log(
      JSON.stringify({
        brand: v.brand,
        id: v.id,
        ok: false,
        ms: Date.now() - start,
        error: error instanceof Error ? error.message : String(error),
      }),
    )
  }
}
