/**
 * Cruza a recolha oficial guardada, as fichas brutas e o catálogo público.
 * Os resultados são filas de revisão, não alterações ao catálogo.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { foldBrand, vehicleHasRealMeasures, type InventoryVehicle } from '../src/services/vehicle/crawlerInventory'
import { isOfficialManufacturerUrl } from '../src/services/vehicle/manufacturerSources'
import { isSupportPageUrl } from '../src/services/vehicle/supportPages'
import { writeCrawlJson } from './crawlRun'

interface OfficialModel {
  name: string
  url: string
  versions: { name: string; url: string | null; parent: string }[]
}

interface CatalogCar {
  id: string
  brand: string
  model: string
  version?: string
  sourceUrl?: string
}

interface ConfirmedModel {
  brand: string
  name: string
  url: string
  variant?: boolean
}

async function readJson<T>(file: string): Promise<T> {
  return JSON.parse(await readFile(file, 'utf8')) as T
}

function nameKey(name: string): string {
  return name.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ').trim()
}

function brandModelKey(brand: string, name: string): string {
  const key = nameKey(name)
  const make = nameKey(brand)
  return key.startsWith(`${make} `) ? key.slice(make.length + 1) : key
}

function countBy<T extends string>(keys: readonly T[], statuses: readonly T[]): Record<T, number> {
  const result = Object.fromEntries(keys.map((key) => [key, 0])) as Record<T, number>
  for (const status of statuses) result[status]++
  return result
}

const coverageStatuses = ['nome_publicado', 'em_curadoria', 'familia_com_correspondencia', 'lacuna_confirmada', 'candidato_a_verificar', 'link_a_classificar'] as const
const rawStatuses = ['com_medidas', 'sem_medidas', 'pagina_a_excluir', 'sem_origem_oficial_pt'] as const
const labels = {
  nome_publicado: 'Nome publicado',
  em_curadoria: 'Em curadoria',
  familia_com_correspondencia: 'Família semelhante',
  lacuna_confirmada: 'Modelo visto no site e ausente do catálogo',
  candidato_a_verificar: 'Candidato a verificar',
  link_a_classificar: 'Link oficial a classificar',
}
const officialFile = '.cache/checklist-fabricantes.json'
const publicFile = 'public/data/veiculos-abertos.json'
const confirmedFile = 'data/curation/manufacturer-confirmations.json'
const base = '.cache/auditoria-cobertura'
const [official, published, staged, raw, confirmed] = await Promise.all([
  readJson<{ generatedAt: string; brands: { brand: string; sourceUrl: string; models: OfficialModel[] }[] }>(officialFile),
  readJson<CatalogCar[]>(publicFile),
  readJson<{ additions?: CatalogCar[]; exclusions: { id: string }[] }>('data/curation/catalog-overrides.json'),
  readJson<InventoryVehicle[]>('data/sources/veiculos.json'),
  readJson<ConfirmedModel[]>(confirmedFile),
])
const publishedIds = new Set(published.map((car) => car.id))
const excludedIds = new Set(staged.exclusions.map(({ id }) => id))
const namesFor = (car: CatalogCar) => {
  const model = brandModelKey(car.brand, car.model)
  const version = brandModelKey(car.brand, car.version ?? '')
  if (!model || !version || model === version || model.endsWith(` ${version}`)) return model ? [model] : []
  return [model, version.startsWith(`${model} `) ? version : `${model} ${version}`]
}

/** Diretórios de modelos dão prioridade de revisão; o caminho sozinho não prova o nome. */
function hasModelPath(url: string): boolean {
  const parts = new URL(url).pathname.toLowerCase().split('/').filter(Boolean)
  const index = parts.findIndex((part) =>
    /^(?:all-models|modelos|models?|gama|showroom|carros|veiculos(?:-eletricos|-hibridos|-passageiros)?|novos-veiculos|neufahrzeuge|new-cars|cars)$/.test(part),
  )
  return index >= 0 && index < parts.length - 1 &&
    !parts.slice(index + 1).some((part) => /^(?:categoria|categories|configur|oferta|campanh|tecnolog|simul|acessor|apoio)/.test(part)) &&
    !/^(?:todos-os-modelos|all-models|overview|index)(?:\.html)?$/.test(parts.at(-1) ?? '')
}

const brands = official.brands.map(({ brand, sourceUrl, models: links }) => {
  const sameBrand = (row: { brand: string }) => foldBrand(row.brand) === foldBrand(brand)
  const publicCars = published.filter(sameBrand)
  const curation = (staged.additions ?? []).filter((row) =>
    sameBrand(row) && !publishedIds.has(row.id) && row.sourceUrl && isOfficialManufacturerUrl(brand, row.sourceUrl),
  )

  const byName = new Map<string, { name: string; urls: Set<string>; version: boolean; checked: boolean }>()
  const observe = (name: string, url: string, version: boolean, checked = false) => {
    const key = brandModelKey(brand, name)
    if (!key || key === nameKey(brand) || !isOfficialManufacturerUrl(brand, url)) return
    if (!checked && isSupportPageUrl(url)) return
    const existing = byName.get(key)
    if (existing) {
      existing.urls.add(url)
      if (!checked) existing.version &&= version
      return existing
    }
    const observation = { name, urls: new Set([url]), version, checked }
    byName.set(key, observation)
    return observation
  }
  for (const model of links) {
    observe(model.name, model.url, false)
    for (const version of model.versions) observe(version.name, version.url ?? version.parent, true)
  }
  for (const row of confirmed.filter(sameBrand)) {
    const observed = observe(row.name, row.url, row.variant === true, true)
    if (!observed) continue
    observed.checked = true
    observed.name = row.name
    observed.version = row.variant === true
    observed.urls = new Set([row.url, ...observed.urls])
  }

  const observations = [...byName.entries()].map(([key, observed]) => {
    const exact = publicCars.filter((car) => namesFor(car).includes(key))
    const ready = curation.filter((car) => namesFor(car).includes(key))
    const related = publicCars.filter((car) => namesFor(car).some((name) =>
      key.startsWith(`${name} `) || name.startsWith(`${key} `),
    ))
    const stagedFamily = observed.version ? [] : curation.filter((car) =>
      namesFor(car).some((name) => name.startsWith(`${key} `)),
    )
    const prepared = ready.length ? ready : stagedFamily
    const status: typeof coverageStatuses[number] = exact.length ? 'nome_publicado'
      : prepared.length ? 'em_curadoria'
        : observed.checked && (observed.version || !related.length) ? 'lacuna_confirmada'
          : related.length ? 'familia_com_correspondencia'
            : observed.version || [...observed.urls].some(hasModelPath) ? 'candidato_a_verificar' : 'link_a_classificar'
    return {
      name: observed.name,
      version: observed.version,
      confirmed: observed.checked,
      urls: [...observed.urls],
      status,
      matches: (exact.length ? exact : prepared.length ? prepared : related).map((car) => ({ id: car.id, name: car.model })),
    }
  })

  const rawRows = raw.filter(sameBrand).map((row) => {
    const status: typeof rawStatuses[number] = excludedIds.has(row.id) || row.junkCandidate || (row.sourceUrl && isSupportPageUrl(row.sourceUrl))
      ? 'pagina_a_excluir'
      : !row.sourceUrl || !isOfficialManufacturerUrl(brand, row.sourceUrl)
        ? 'sem_origem_oficial_pt'
        : vehicleHasRealMeasures(row) ? 'com_medidas' : 'sem_medidas'
    return { id: row.id, name: row.model, sourceUrl: row.sourceUrl, status, published: publishedIds.has(row.id) }
  })

  return {
    brand, sourceUrl, published: publicCars.length, observations, rawRows,
    coverage: countBy(coverageStatuses, observations.map((row) => row.status)),
    raw: countBy(rawStatuses, rawRows.map((row) => row.status)),
  }
})

const summary = {
  brands: brands.length,
  brandsWithObservations: brands.filter((brand) => brand.observations.length > 0).length,
  brandsWithConfirmations: brands.filter((brand) => brand.observations.some(({ confirmed }) => confirmed)).length,
  confirmed: brands.flatMap((brand) => brand.observations).filter(({ confirmed }) => confirmed).length,
  published: published.length,
  brandsWithPublished: brands.filter((brand) => brand.published > 0).length,
  brandsWithoutPublished: brands.filter((brand) => brand.published === 0).map(({ brand }) => brand),
  raw: countBy(rawStatuses, brands.flatMap((brand) => brand.rawRows.map((row) => row.status))),
  rawOutsideRegistry: raw.filter((row) => !brands.some((brand) => foldBrand(brand.brand) === foldBrand(row.brand))).length,
  coverage: countBy(coverageStatuses, brands.flatMap((brand) => brand.observations.map((row) => row.status))),
}

await mkdir('.cache', { recursive: true })
await writeCrawlJson(`${base}.json`, { inputs: { officialFile, publicFile, confirmedFile }, summary, brands })
const lines = [
  '# Auditoria da cobertura do catálogo', '',
  `**${summary.brandsWithPublished}/${summary.brands} marcas** têm pelo menos uma ficha publicada.`, '',
  `Marcas sem ficha publicada · ${summary.brandsWithoutPublished.join(', ') || 'Nenhuma'}.`, '',
  'Os nomes e as versões vêm da recolha oficial guardada. Um candidato sem coincidência de nome pode ser um alias, uma página histórica ou uma ficha em falta. A presença atual na gama deve ser confirmada na página oficial.', '',
  'A correspondência por família é textual e serve só para rever a variante. As fichas brutas são classificadas em separado.', '',
  '| Marca | Publicados | Nome publicado | Em curadoria | Família semelhante | Lacunas confirmadas | Candidatos | Links a classificar | Fichas com medidas | Fichas incompletas | Apoio/descartadas | Sem fonte PT |',
  '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
]
for (const brand of brands) {
  lines.push(`| ${brand.brand} | ${brand.published} | ${Object.values(brand.coverage).join(' | ')} | ${Object.values(brand.raw).join(' | ')} |`)
}
lines.push('', '## Lacunas confirmadas nos sites oficiais', '')
for (const brand of brands) {
  for (const item of brand.observations.filter((row) => row.status === 'lacuna_confirmada')) {
    lines.push(`- **${brand.brand}** · [${item.name}](<${item.urls[0]}>)`)
  }
}
lines.push('', '## Candidatos e variantes a rever', '')
for (const brand of brands) {
  lines.push(`### ${brand.brand}`, '')
  if (!brand.observations.length) lines.push('Sem nomes na recolha guardada. É preciso consultar a gama oficial.', '')
  for (const item of brand.observations.filter((row) => row.status !== 'nome_publicado' && row.status !== 'link_a_classificar')) {
    const matches = item.matches.length ? ` (${item.matches.map(({ name }) => name).join(', ')})` : ''
    lines.push(`- [${item.name.replace(/[\[\]]/g, '')}](<${item.urls[0]}>) · ${labels[item.status]}${matches}`)
  }
  lines.push('')
}
lines.push('## Links oficiais ainda a classificar', '')
for (const brand of brands) {
  for (const item of brand.observations.filter((row) => row.status === 'link_a_classificar')) {
    lines.push(`- **${brand.brand}** · [${item.name.replace(/[\[\]]/g, '')}](<${item.urls[0]}>)`)
  }
}
await writeFile(`${base}.md`, lines.join('\n'), 'utf8')
console.log(`${base}.{json,md}: ${summary.brandsWithObservations}/${summary.brands} marcas com observações oficiais.`)
