/**
 * Guarda a lista de modelos novos do Standvirtual só como checklist local.
 *
 *   npm run dados:checklist
 *
 * Não cura fichas e não escreve no catálogo público. A curadoria continua
 * a ser feita nos sites oficiais.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import {
  STANDVIRTUAL_SITEMAP,
  buildOfficialHaystacks,
  compareMarketChecklist,
  parseStandvirtualSitemap,
  type MarketChecklistFile,
} from '../src/services/vehicle/marketChecklist.ts'
import type { SiteTreeFile } from '../src/services/vehicle/siteTree.ts'

const TREE = '.cache/site-tree.json'
const CATALOG = '.cache/catalog-all.json'
const VEHICLES = 'data/sources/veiculos.json'
const BRANDS = 'data/sources/marcas.json'
const OUT_LIST = '.cache/standvirtual-novos.json'
const OUT_REPORT = '.cache/standvirtual-vs-arvore.json'
const OUT_MD = '.cache/standvirtual-vs-arvore.md'

async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    return JSON.parse(await readFile(file, 'utf8')) as T
  } catch {
    return fallback
  }
}

const response = await fetch(STANDVIRTUAL_SITEMAP, {
  headers: { 'user-agent': 'comparador-3d-local-checklist/1.0' },
})
if (!response.ok) {
  throw new Error(`Sitemap Standvirtual falhou: ${response.status}`)
}
const sitemap = await response.text()
const models = parseStandvirtualSitemap(sitemap)
if (models.length < 100) {
  throw new Error(`Sitemap Standvirtual devolveu só ${models.length} modelos.`)
}

const checklist: MarketChecklistFile = {
  schemaVersion: 1,
  role: 'checklist_local',
  source: 'standvirtual-catalogo-novos',
  note: 'Lista local de modelos à venda como novos. Não é fonte de curadoria nem de publicação. Os sites oficiais mandam.',
  fetchedAt: new Date().toISOString(),
  sitemap: STANDVIRTUAL_SITEMAP,
  models,
}

const tree = await readJson<SiteTreeFile>(TREE, { schemaVersion: 1, generatedAt: '', brands: [] })
const catalog = await readJson<Array<{ brand: string; links?: Array<{ url?: string; text?: string }> }>>(CATALOG, [])
const vehicles = await readJson<Array<{ brand?: string; model?: string; sourceUrl?: string }>>(VEHICLES, [])
const brandsFile = await readJson<{ brands?: Array<{ brand: string }> }>(BRANDS, { brands: [] })
const projectBrands = (brandsFile.brands ?? []).map((brand) => brand.brand)
const haystacks = buildOfficialHaystacks({ tree, catalog, vehicles, projectBrands })
const report = compareMarketChecklist({ models, haystacks, projectBrands })

await mkdir('.cache', { recursive: true })
await writeFile(OUT_LIST, JSON.stringify(checklist, null, 2) + '\n', 'utf8')
await writeFile(OUT_REPORT, JSON.stringify(report, null, 2) + '\n', 'utf8')

const missing = report.rows.filter((row) => row.status !== 'na_recolha_oficial')
const lines = [
  '# Checklist Standvirtual vs recolha oficial',
  '',
  'Uso interno. Os sites oficiais mandam. Esta lista só diz o que pode faltar.',
  '',
  `- Modelos no checklist: ${report.summary.models}`,
  `- Já vistos na recolha oficial: ${report.summary.naRecolhaOficial}`,
  `- Em falta na recolha da marca: ${report.summary.emFalta}`,
  `- Marca ainda sem recolha: ${report.summary.marcaSemRecolha}`,
  `- Marca fora do projeto: ${report.summary.marcaForaDoProjeto}`,
  '',
  '## O que não está na recolha oficial',
  '',
]
for (const row of missing) {
  lines.push(`- ${row.brand} ${row.slug} · ${row.status}`)
}
await writeFile(OUT_MD, lines.join('\n') + '\n', 'utf8')

const s = report.summary
console.log(
  `${OUT_LIST}: ${s.models} modelos · ${s.naRecolhaOficial} já na recolha oficial · ` +
    `${s.emFalta} em falta · ${s.marcaSemRecolha} de marca sem recolha · ` +
    `${s.marcaForaDoProjeto} de marca fora do projeto`,
)
