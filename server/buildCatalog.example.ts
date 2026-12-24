/**
 * Exemplo: constrói o catálogo de links de todas as marcas.
 *
 *   npx tsx server/buildCatalog.example.ts
 *
 * Resultado: .cache/catalog-all.json (além da cache por marca).
 * Com BRANDS/HOSTS, o resultado parcial é integrado no catálogo completo
 * (e guardado à parte em .cache/catalog-refresh.json).
 * Uma página de listagem por marca para ser rápido e educado com os sites;
 * aumenta `maxListingPages` para gamas com muitas páginas.
 *
 * Opcional:
 *   BRANDS="BMW,Tesla" REFRESH=1 npx tsx server/buildCatalog.example.ts
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { discoverAllCatalogLinks } from '../src/services/vehicle/catalogBatch'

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
  delayMs: 500,
  settleMs: Number(process.env.SETTLE_MS ?? 1500),
  brandDelayMs: 500,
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
  await writeFile('.cache/catalog-refresh.json', JSON.stringify(results, null, 2), 'utf8')
  const previous = await readFile(output, 'utf8')
    .then((raw) => JSON.parse(raw) as typeof results)
    .catch(() => [])
  const merged = new Map(previous.map((entry) => [entry.brand, entry]))
  for (const result of results) merged.set(result.brand, result)
  const order = previous.map((entry) => entry.brand)
  for (const result of results) if (!order.includes(result.brand)) order.push(result.brand)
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
  await writeFile(output, JSON.stringify(results, null, 2), 'utf8')
}

const withLinks = results.filter((result) => result.links.length > 0)
const failed = results.filter((result) => result.error)
console.log(`\n${withLinks.length}/${results.length} marcas com links; ${failed.length} falharam.`)
