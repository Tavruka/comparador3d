/**
 * Checklist local de modelos à venda como novos.
 *
 * Serve só para ver se o crawler dos sites oficiais deixou algum modelo de fora.
 * Não cura fichas, não preenche medidas e não entra no catálogo público.
 */

import type { SiteTreeFile } from './siteTree.ts'

export const STANDVIRTUAL_SITEMAP =
  'https://www.standvirtual.com/sitemap-nc-model-page-000.xml'

export const MAKE_TO_BRAND: Record<string, string> = {
  abarth: 'Abarth',
  'alfa-romeo': 'Alfa Romeo',
  audi: 'Audi',
  bmw: 'BMW',
  byd: 'BYD',
  citroen: 'Citroën',
  cupra: 'CUPRA',
  dacia: 'Dacia',
  ds: 'DS Automobiles',
  fiat: 'Fiat',
  forthing: 'Forthing',
  honda: 'Honda',
  hyundai: 'Hyundai',
  jaecoo: 'Jaecoo',
  jeep: 'Jeep',
  kgm: 'KGM',
  kia: 'Kia',
  'land-rover': 'Land Rover',
  leapmotor: 'Leapmotor',
  lexus: 'Lexus',
  mazda: 'Mazda',
  mg: 'MG',
  mini: 'MINI',
  mitsubishi: 'Mitsubishi',
  nissan: 'Nissan',
  omoda: 'Omoda',
  opel: 'Opel',
  peugeot: 'Peugeot',
  polestar: 'Polestar',
  porsche: 'Porsche',
  renault: 'Renault',
  seat: 'SEAT',
  skoda: 'Škoda',
  smart: 'Smart',
  tesla: 'Tesla',
  toyota: 'Toyota',
  volvo: 'Volvo',
  vw: 'Volkswagen',
  xpeng: 'XPENG',
}

const SLUG_ALIASES: Record<string, string[]> = {
  'mini/mini-3p': ['cooper 3 portas', '3 portas', 'mini 3p'],
  'mini/mini-5p': ['cooper 5 portas', '5 portas', 'mini 5p'],
  'mini/cabrio': ['cooper cabrio', 'cabrio'],
  'bmw/serie-1': ['serie 1', '1 series', 'series 1'],
  'bmw/serie-2-active-tourer': ['serie 2 active tourer', '2 series active tourer'],
  'bmw/serie-2-gran-coupe': ['serie 2 gran coupe', '2 series gran coupe'],
  'bmw/serie-2-coupe': ['serie 2 coupe', '2 series coupe'],
  'bmw/serie-3': ['serie 3 berlina', 'serie 3', '3 series'],
  'bmw/serie-3-touring': ['serie 3 touring', '3 series touring'],
  'bmw/serie-4-coupe': ['serie 4 coupe', '4 series coupe'],
  'bmw/serie-4-gran-coupe': ['serie 4 gran coupe', '4 series gran coupe'],
  'bmw/serie-4-cabrio': ['serie 4 cabrio', '4 series convertible', '4 series cabrio'],
  'bmw/serie-5': ['serie 5 berlina', 'serie 5', '5 series'],
  'bmw/serie-5-touring': ['serie 5 touring', '5 series touring'],
  'bmw/i3': ['i3 berlina', 'i3'],
  'bmw/i4': ['i4 gran coupe', 'i4'],
  'bmw/i7': ['i7 berlina', 'i7'],
  'vw/id-4': ['id 4', 'id4'],
  'vw/id-5': ['id 5', 'id5'],
  'vw/id-7-tourer': ['id7 tourer', 'id 7 tourer'],
  'vw/t-cross': ['t cross', 'tcross'],
  'vw/passat-variant': ['passat variant', 'passat'],
  'audi/a1-sportback': ['a1 sportback', 'a1'],
  'audi/a1_allstreet': ['a1 allstreet'],
  'audi/q4-e-tron': ['q4 e tron', 'q4 etron', 'q4 suv e tron', 'q4etron'],
  'audi/q4-sportback-e-tron': ['q4 sportback e tron'],
  'audi/e-tron-gt': ['e tron gt', 'etron gt'],
  'audi/s-e-tron-gt': ['s e tron gt'],
  'audi/rs-e-tron-gt': ['rs e tron gt'],
  'renault/4-e-tech': ['r4 e tech', '4 e tech', 'renault 4'],
  'renault/5-e-tech': ['r5 e tech', '5 e tech', 'renault 5'],
  'renault/twingo-e-tech': ['twingo e tech', 'twingo'],
  'renault/megane-e-tech': ['megane e tech'],
  'renault/scenic-e-tech': ['scenic e tech'],
  'renault/kangoo-e-tech': ['kangoo e tech', 'grand kangoo e tech'],
  'polestar/polestar-2': ['polestar 2', '2'],
  'polestar/polestar-3': ['polestar 3', '3'],
  'polestar/polestar-4': ['polestar 4', '4 coupe', '4'],
  'polestar/polestar-4-suv': ['4 suv', 'polestar 4 suv'],
  'polestar/polestar-5': ['polestar 5', '5'],
  'smart/smart-1': ['hashtag one', 'smart 1', 'smart #1'],
  'smart/smart-2': ['hashtag two', 'smart 2', 'smart #2'],
  'smart/smart-3': ['hashtag three', 'smart 3', 'smart #3'],
  'smart/smart-5': ['hashtag five', 'smart 5', 'smart #5'],
  'ds/number-4': ['dsn4', 'ds n4', 'n4', 'number 4'],
  'ds/number-7': ['dsn7', 'ds n7', 'n7', 'number 7'],
  'ds/number-8': ['dsn8', 'ds n8', 'n8', 'number 8'],
  'mazda/cx30': ['cx 30', 'cx30', 'mazda cx 30'],
  'mazda/2': ['mazda 2', 'mazda2'],
  'mazda/3': ['mazda 3', 'mazda3'],
  'mazda/3-sedan': ['mazda 3 sedan', 'mazda3 sedan'],
  'fiat/500e': ['500 eletrico', '500e', '500 electrico'],
  'fiat/600e': ['600 eletrico', '600e'],
  'seat/leon-st': ['leon sportstourer', 'leon st'],
  'cupra/cupra-leon': ['cupra leon', 'leon'],
  'cupra/cupra-leon-st': ['leon sportstourer', 'cupra leon st'],
  'kia/k4-sportswagon': ['k4 sw', 'k4 sportswagon'],
  'kia/ev4': ['ev4 hatchback', 'ev4'],
  'land-rover/evoque': ['range rover evoque', 'evoque'],
  'land-rover/velar': ['range rover velar', 'velar'],
  'porsche/911-coupe': ['911 coupe', '911'],
  'porsche/911-cabriolet': ['911 cabriolet', '911'],
  'porsche/911-targa': ['911 targa', '911'],
  'porsche/718-cayman': ['718 cayman', '718'],
  'mg/mgs5-ev': ['mgs5', 'mgs5 ev'],
  'mg/mgs6-ev': ['mgs6', 'mgs6 ev'],
  'toyota/bz4x': ['bz4x'],
  'toyota/bz4x-touring': ['bz4x touring'],
  'citroen/e-c3': ['e c3', 'ec3', 'c3 eletrico'],
  'citroen/e-c3-aircross': ['e c3 aircross', 'c3 aircross eletrico'],
  'citroen/e-c4': ['e c4', 'c4 eletrico'],
  'citroen/e-c4-x': ['e c4 x', 'c4 x eletrico'],
  'citroen/e-c5-aircross': ['e c5 aircross', 'c5 aircross eletrico'],
  'citroen/e-berlingo': ['e berlingo', 'berlingo eletrico'],
  'peugeot/e-208': ['e 208', '208 eletrico', '208 electrico'],
  'peugeot/e-2008': ['e 2008', '2008 eletrico'],
  'peugeot/e-308': ['e 308', '308 eletrico'],
  'peugeot/e-308-sw': ['e 308 sw', '308 sw eletrico'],
  'peugeot/e-408': ['e 408', '408 eletrico'],
  'peugeot/e-3008': ['e 3008', '3008 eletrico'],
  'peugeot/e-5008': ['e 5008', '5008 eletrico'],
  'opel/corsa-e': ['corsa e', 'corsa eletrico'],
  'opel/zafira-e': ['zafira e', 'zafira eletrico'],
  'hyundai/kauai': ['kauai', 'kona'],
  'alfa-romeo/junior': ['junior'],
}

export type ChecklistStatus =
  | 'na_recolha_oficial'
  | 'em_falta'
  | 'marca_sem_recolha'
  | 'marca_fora_do_projeto'

export interface MarketChecklistModel {
  make: string
  brand: string
  slug: string
  url: string
}

export interface MarketChecklistFile {
  schemaVersion: 1
  role: 'checklist_local'
  source: 'standvirtual-catalogo-novos'
  note: string
  fetchedAt: string
  sitemap: string
  models: MarketChecklistModel[]
}

export interface OfficialHaystack {
  brand: string
  catalogLinks: number
  texts: string[]
}

export interface ChecklistMatchRow extends MarketChecklistModel {
  status: ChecklistStatus
  evidence: string | null
}

export interface MarketChecklistReport {
  schemaVersion: 1
  generatedAt: string
  summary: {
    models: number
    naRecolhaOficial: number
    emFalta: number
    marcaSemRecolha: number
    marcaForaDoProjeto: number
  }
  rows: ChecklistMatchRow[]
}

export function foldChecklist(value: unknown): string {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
}

export function checklistTokens(value: string): string[] {
  let decoded = String(value ?? '')
  try {
    decoded = decodeURIComponent(decoded)
  } catch {
    // URL incompleto: segue com o texto original.
  }
  return foldChecklist(decoded)
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
}

export function compactChecklist(value: string): string {
  return checklistTokens(value).join('')
}

export function parseStandvirtualSitemap(raw: string): MarketChecklistModel[] {
  const urls = [...raw.matchAll(/https:\/\/www\.standvirtual\.com\/carros\/novos\/[^\s<"]+/g)].map((match) => match[0])
  const models: MarketChecklistModel[] = []
  const seen = new Set<string>()
  for (const url of urls) {
    const match = url.match(/\/carros\/novos\/([^/]+)-store\/([^/?#]+)$/)
    if (!match) continue
    const make = match[1]
    const slug = match[2]
    const key = `${make}/${slug}`
    if (seen.has(key)) continue
    seen.add(key)
    models.push({
      make,
      brand: MAKE_TO_BRAND[make] ?? make,
      slug,
      url,
    })
  }
  return models
}

export function needlesForModel(model: MarketChecklistModel): string[] {
  const aliases = SLUG_ALIASES[`${model.make}/${model.slug}`] ?? []
  const slugText = model.slug.replace(/_/g, '-')
  return [...new Set([slugText, slugText.replace(/-/g, ' '), ...aliases])]
}

function needleScore(hay: string, needle: string): number {
  const needleTokens = checklistTokens(needle)
  if (!needleTokens.length) return 0
  const hayTokens = checklistTokens(hay)
  if (!hayTokens.length) return 0
  const compactNeedle = needleTokens.join('')
  const compactHay = hayTokens.join('')
  if (hayTokens.join(' ') === needleTokens.join(' ') || compactHay === compactNeedle) return 100
  if (needleTokens.length === 1 && needleTokens[0].length <= 2) {
    return hayTokens.length <= 4 && hayTokens.includes(needleTokens[0]) ? 40 : 0
  }
  const hayJoined = ` ${hayTokens.join(' ')} `
  if (hayJoined.includes(` ${needleTokens.join(' ')} `)) {
    return 70 - Math.max(0, hayTokens.length - needleTokens.length)
  }
  if (compactNeedle.length >= 3 && hayTokens.includes(compactNeedle)) return 60
  return 0
}

export function findOfficialEvidence(model: MarketChecklistModel, haystack: OfficialHaystack | undefined): string | null {
  if (!haystack) return null
  const needles = needlesForModel(model)
  let best: { text: string; score: number } | null = null
  for (const text of haystack.texts) {
    if (!text) continue
    const score = Math.max(0, ...needles.map((needle) => needleScore(text, needle)))
    if (score <= 0) continue
    if (!best || score > best.score) best = { text, score }
  }
  return best?.text ?? null
}

export function brandKey(brand: string): string {
  return compactChecklist(brand)
}

export function buildOfficialHaystacks(input: {
  tree: SiteTreeFile
  catalog: Array<{ brand: string; links?: Array<{ url?: string; text?: string; ariaLabel?: string }> }>
  vehicles: Array<{ brand?: string; model?: string; sourceUrl?: string }>
  projectBrands: string[]
}): Map<string, OfficialHaystack> {
  const map = new Map<string, OfficialHaystack>()
  const ensure = (brand: string): OfficialHaystack => {
    const key = brandKey(brand)
    const current = map.get(key)
    if (current) return current
    const created = { brand, catalogLinks: 0, texts: [] }
    map.set(key, created)
    return created
  }

  for (const brand of input.projectBrands) ensure(brand)

  for (const brand of input.tree.brands) {
    const row = ensure(brand.brand)
    for (const model of brand.models) {
      row.texts.push(model.key, model.name, model.overviewUrl ?? '', model.specificationsUrl ?? '')
      for (const page of model.pages) row.texts.push(page.url, page.text)
    }
  }

  for (const entry of input.catalog) {
    const row = ensure(entry.brand)
    const links = entry.links ?? []
    row.catalogLinks = links.length
    for (const link of links) {
      row.texts.push(link.url ?? '', link.text ?? '', link.ariaLabel ?? '')
    }
  }

  for (const vehicle of input.vehicles) {
    if (!vehicle.brand) continue
    const row = ensure(vehicle.brand)
    row.texts.push(vehicle.model ?? '', vehicle.sourceUrl ?? '')
  }

  return map
}

export function compareMarketChecklist(input: {
  models: MarketChecklistModel[]
  haystacks: Map<string, OfficialHaystack>
  projectBrands: string[]
}): MarketChecklistReport {
  const project = new Set(input.projectBrands.map(brandKey))
  const rows: ChecklistMatchRow[] = input.models.map((model) => {
    const key = brandKey(model.brand)
    if (!project.has(key)) {
      return { ...model, status: 'marca_fora_do_projeto', evidence: null }
    }
    const haystack = input.haystacks.get(key)
    const evidence = findOfficialEvidence(model, haystack)
    if (evidence) return { ...model, status: 'na_recolha_oficial', evidence }
    const collected = (haystack?.catalogLinks ?? 0) > 0 || (haystack?.texts.length ?? 0) > 0
    return {
      ...model,
      status: collected ? 'em_falta' : 'marca_sem_recolha',
      evidence: null,
    }
  })

  return {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    summary: {
      models: rows.length,
      naRecolhaOficial: rows.filter((row) => row.status === 'na_recolha_oficial').length,
      emFalta: rows.filter((row) => row.status === 'em_falta').length,
      marcaSemRecolha: rows.filter((row) => row.status === 'marca_sem_recolha').length,
      marcaForaDoProjeto: rows.filter((row) => row.status === 'marca_fora_do_projeto').length,
    },
    rows,
  }
}
