/**
 * Exemplo: constrói o catálogo de links de todas as marcas.
 *
 *   npx tsx server/buildCatalog.example.ts
 *
 * Resultado: .cache/catalog-all.json (além da cache por marca) e a árvore
 * local `.cache/site-tree.json` (marca → modelo → páginas).
 * Com BRANDS/HOSTS, o resultado parcial é integrado no catálogo completo
 * (e guardado à parte em .cache/catalog-refresh.json).
 * Uma página de listagem por marca para ser rápido e educado com os sites;
 * aumenta `maxListingPages` para gamas com muitas páginas. O ritmo por omissão
 * é deliberadamente lento (DELAY_MS=3500, SETTLE_MS=2000, BRAND_DELAY_MS=8000)
 * e cada marca usa um só browser; RETRIES/BACKOFF_MS controlam o recuo perante
 * bloqueios anti-bot (Akamai, Cloudflare, 403/429/503).
 *
 * Opcional:
 *   BRANDS="BMW,Tesla" REFRESH=1 npx tsx server/buildCatalog.example.ts
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { discoverAllCatalogLinks } from '../src/services/vehicle/catalogBatch'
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

const brands = process.env.BRANDS?.split(',')
  .map((brand) => brand.trim())
  .filter(Boolean)
const hosts = process.env.HOSTS?.split(',')
  .map((host) => host.trim())
  .filter(Boolean)
const refresh = process.env.REFRESH === '1'

const results = await discoverAllCatalogLinks({
  maxListingPages: 1,
  timeoutMs: 20_000,
  delayMs: envNumber('DELAY_MS', DEFAULT_PAGE_DELAY_MS),
  settleMs: envNumber('SETTLE_MS', DEFAULT_SETTLE_MS),
  retries: envNumber('RETRIES', DEFAULT_RETRIES),
  backoffBaseMs: envNumber('BACKOFF_MS', DEFAULT_BACKOFF_BASE_MS),
  brandDelayMs: envNumber('BRAND_DELAY_MS', DEFAULT_BRAND_DELAY_MS),
  brands,
  hosts,
  refresh,
  onProgress: (message) => console.log(message),
  onBrand: (result) => {
    if (!result.diff) return
    const entry = result.diff.entryChanged ? ' (entrada de gama mudou)' : ''
    console.log(`  ${result.brand}: +${result.diff.added.length} / -${result.diff.removed.length}${entry}`)
  },
})

await mkdir('.cache', { recursive: true })
const output = '.cache/catalog-all.json'
const partial = Boolean(brands?.length || hosts?.length)
if (partial) {
  // Recolha parcial: guarda o resultado em catalog-refresh.json e integra-o
  // no catálogo completo sem perder as outras marcas.
  const catalogResults = results.map(({ tree: _tree, ...entry }) => entry)
  await writeFile('.cache/catalog-refresh.json', JSON.stringify(catalogResults, null, 2), 'utf8')
  const previous = await readFile(output, 'utf8')
    .then((raw) => JSON.parse(raw) as typeof catalogResults)
    .catch(() => [])
  const merged = new Map(previous.map((entry) => [entry.brand, entry]))
  for (const result of catalogResults) merged.set(result.brand, result)
  const order = previous.map((entry) => entry.brand)
  for (const result of catalogResults) if (!order.includes(result.brand)) order.push(result.brand)
  await writeFile(
    output,
    JSON.stringify(
      order.map((brand) => merged.get(brand)),
      null,
      2,
    ),
    'utf8',
  )
  console.log(`\nParcial: ${results.length} marcas; ${output} atualizado.`)
} else {
  await writeFile(
    output,
    JSON.stringify(
      results.map(({ tree: _tree, ...entry }) => entry),
      null,
      2,
    ),
    'utf8',
  )
}

await writeBrandStructure()

const withLinks = results.filter((result) => result.links.length > 0)
const failed = results.filter((result) => result.error)
console.log(`\n${withLinks.length}/${results.length} marcas com links; ${failed.length} falharam.`)
