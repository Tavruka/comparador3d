/**
 * Inventário de links e versões observados nos sites das marcas.
 * Usa a recolha oficial guardada por npm run catalogo e o arquivo local.
 */
import { mkdir } from 'node:fs/promises'
import { isModelDetailLink, modelNameFromLabel } from '../src/services/vehicle/linkDiscovery'
import { isOfficialManufacturerUrl, MANUFACTURER_SOURCES } from '../src/services/vehicle/manufacturerSources'
import { isSupportPageUrl } from '../src/services/vehicle/supportPages'
import { buildKnownSiteTree, readKnownCatalog } from './brandStructure'
import { writeCrawlJson } from './crawlRun'

const OUT = '.cache/checklist-fabricantes.json'
const catalog = (await readKnownCatalog()).map((entry) => ({
  ...entry,
  links: entry.links?.filter(({ url, text }) =>
    !isSupportPageUrl(url) && isModelDetailLink({ url, text: text ?? '' }),
  ),
}))
const tree = await buildKnownSiteTree(catalog)
const brands = MANUFACTURER_SOURCES.map((source) => {
  const branch = tree.brands.find((entry) => entry.brand === source.brand)
  const models = (branch?.models ?? []).flatMap((model) => {
    const page = model.pages.find((entry) =>
      (entry.role === 'overview' || entry.role === 'specifications' || entry.role === 'versions') &&
      !entry.inferred && isOfficialManufacturerUrl(source.brand, entry.url) &&
      modelNameFromLabel(source.brand, entry.text),
    )
    if (!page) return []
    return [{
      name: modelNameFromLabel(source.brand, page.text),
      url: page.url,
      versions: model.versions.filter((version) =>
        !version.inferred && isOfficialManufacturerUrl(source.brand, version.parent) &&
        (!version.url || isOfficialManufacturerUrl(source.brand, version.url)),
      ),
    }]
  })
  return { brand: source.brand, sourceUrl: source.url, models }
})

await mkdir('.cache', { recursive: true })
await writeCrawlJson(OUT, {
  schemaVersion: 1,
  generatedAt: tree.generatedAt,
  note: 'Links observados na recolha oficial guardada. Confirma o nome e a versão na página antes de os publicar.',
  brands,
})
const covered = brands.filter((brand) => brand.models.length)
const total = covered.reduce((sum, brand) => sum + brand.models.length, 0)
console.log(`${OUT}: ${total} entradas com nome nos links oficiais em ${covered.length}/${brands.length} marcas.`)
if (!total) process.exitCode = 1
