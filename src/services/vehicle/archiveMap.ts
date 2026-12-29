/**
 * Mapa do arquivo local por marca → secção → tipo de página → veículo.
 *
 * Não abre sites: cruza os URLs já arquivados (`.cache/vehicle-text/`) com o
 * catálogo de links e a árvore local. Serve para ver, por marca, que secções
 * do site têm texto guardado, que tipos de página existem em cada secção e
 * que veículos têm texto suficiente para análise e parsers próprios da marca.
 *
 * Módulo puro (só imports com extensão e sem dependências de Node) para poder
 * ser testado diretamente e reutilizado no servidor.
 */

import { modelKeyFromUrl, pageRoleFromLink, type PageRole, type SiteTreeFile } from './siteTree.ts'
import { isSupportPageUrl } from './supportPages.ts'

export type ArchivePageType = PageRole | 'support'

export interface ArchivePageRef {
  url: string
  file?: string
  chars?: number
}

export interface ArchiveCatalogEntry {
  brand: string
  startUrl?: string
  links?: ReadonlyArray<{ url: string; text?: string; ariaLabel?: string }>
}

export interface ArchiveSourceEntry {
  brand: string
  url: string
}

export interface ArchivePageRow {
  url: string
  type: ArchivePageType
  chars: number
  file?: string
  inTree: boolean
  inCatalog: boolean
}

export interface ArchiveVehicleMap {
  key: string
  name: string
  inTree: boolean
  types: ArchivePageType[]
  pages: ArchivePageRow[]
}

export interface ArchiveSectionMap {
  section: string
  pages: number
  chars: number
  inTree: number
  inCatalog: number
  orphans: number
  types: Array<{ type: ArchivePageType; pages: number; chars: number }>
  /** Chaves dos modelos da árvore cuja visão geral cai nesta secção. */
  treeModels: string[]
  vehicles: ArchiveVehicleMap[]
  orphanPages: ArchivePageRow[]
}

export interface ArchiveBrandMap {
  brand: string
  hosts: string[]
  pages: number
  chars: number
  inTree: number
  inCatalog: number
  orphans: number
  treeModels: number
  treeModelsInModelSection: number
  vehicles: number
  sections: ArchiveSectionMap[]
}

export interface ArchiveMapSummary {
  brands: number
  pages: number
  chars: number
  inTree: number
  inCatalog: number
  orphans: number
  unmatched: number
  sections: number
  treeModels: number
  vehicles: number
}

export interface ArchiveUnmatchedPage {
  url: string
  host: string
  chars: number
  file?: string
}

export interface ArchiveMapFile {
  schemaVersion: 1
  generatedAt: string
  summary: ArchiveMapSummary
  brands: ArchiveBrandMap[]
  unmatched: ArchiveUnmatchedPage[]
}

export interface ArchiveBrandResolver {
  brandForUrl(url: string): string | null
  hostsForBrand(brand: string): string[]
}

export interface BuildArchiveMapInput {
  archives: ReadonlyArray<ArchivePageRef>
  catalog: ReadonlyArray<ArchiveCatalogEntry>
  tree: SiteTreeFile
  sources?: ReadonlyArray<ArchiveSourceEntry>
  generatedAt?: string
}

const JUNK_HOST =
  /(?:^|\.)(?:google\.com|youtube\.com|linkedin\.com|facebook\.com|instagram\.com|onetrust\.com|youronlinechoices\.com|freshdesk\.com|contentsquare\.com|jaguarracing\.com)$/i

const LOCALE_SEGMENT = /^(?:[a-z]{2}(?:[-_][a-z]{2})?|index(?:\.html?)?)$/i
const ROOT_SEGMENT = /^(?:home|inicio|start)$/i

/** Secções do site onde ficam páginas de modelos (nomes variam por marca). */
const MODEL_SECTION =
  /^(?:modelos?|models?|all-models|carros?|veiculos?|vehicles?|gama|range|showroom|automoveis|novos|novos-veiculos|veiculos-novos|novos-carros|carros-novos|veiculos-eletricos|veiculos-hibridos|new-cars)$/i

const VEHICLE_SECTION_EXCLUSION = /(?:^|-)(?:usados?|seminovos?|stock|pre-?owned|aluguer|renting|empresa|profission|comerciais)(?:-|$)/i

/** Sufixos de páginas auxiliares do veículo (para agrupar pelo URL). */
const AUX_SUFFIX =
  /(?:^|-)(?:vista-geral|visao-geral|overview|especificacoes(?:-e-comparacao|-tecnicas)?|specifications(?:-dimensions|-and-compare)?|specs-and-compare|dados-tecnicos|ficha-tecnica|caracteristicas(?:-tecnicas)?|dimensions|dimensoes|design|desempenho|performance|versoes|precos|ofertas?|compare)$/i

const GENERIC_MODEL_NAME =
  /^(?:descubra|descobrir|descobrir o .+|saiba mais|saber mais|conhecer|explorar|explore|discover|eletrico|hibrido|hybrid|modelos?|model)$/i

function fold(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

function foldToken(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[^a-z0-9]/gi, '')
    .toLowerCase()
}

function normalizeHost(value: string): string {
  return value.toLowerCase().replace(/^www\./, '')
}

function hostOf(url: string): string | null {
  try {
    return normalizeHost(new URL(url).hostname)
  } catch {
    return null
  }
}

/** URL comparável: sem hash, sem barra final, host em minúsculas. */
export function normalizeArchiveUrl(url: string): string {
  try {
    const parsed = new URL(url)
    parsed.hash = ''
    return parsed.toString().replace(/\/$/, '')
  } catch {
    return url.split('#')[0].replace(/\/$/, '')
  }
}

/** Secção de topo do site (primeiro segmento de caminho com significado). */
export function archiveSectionFromUrl(url: string): string {
  let segments: string[]
  try {
    segments = new URL(url).pathname.split('/').filter(Boolean).map((segment) => decodeURIComponent(segment))
  } catch {
    return 'raiz'
  }
  let index = 0
  while (index < segments.length - 1 && (LOCALE_SEGMENT.test(segments[index]) || ROOT_SEGMENT.test(segments[index]))) {
    index += 1
  }
  const first = segments[index]
  if (!first) return 'raiz'
  const clean = fold(first.replace(/\.(html?|php|aspx?)$/i, '')).replace(/\s+/g, '-')
  return clean || 'raiz'
}

export function isModelSection(section: string): boolean {
  if (!section || section === 'raiz') return false
  if (VEHICLE_SECTION_EXCLUSION.test(section)) return false
  return MODEL_SECTION.test(section)
}

/** Tipo de página a partir do URL e, quando existe, do texto do link. */
export function archivePageType(
  url: string,
  link?: { text?: string; ariaLabel?: string },
): ArchivePageType {
  const role = pageRoleFromLink({ url, text: link?.text ?? '', ariaLabel: link?.ariaLabel })
  if (role !== 'offers' && role !== 'compare' && isSupportPageUrl(url)) return 'support'
  return role
}

/** Resolve o URL arquivado para a marca dona do site (host ou token do host). */
export function createArchiveBrandResolver(input: {
  catalog: ReadonlyArray<ArchiveCatalogEntry>
  sources?: ReadonlyArray<ArchiveSourceEntry>
}): ArchiveBrandResolver {
  const counts = new Map<string, Map<string, number>>()
  const add = (brand: string, url: string | undefined): void => {
    if (!brand || !url) return
    const host = hostOf(url)
    if (!host || JUNK_HOST.test(host)) return
    const byHost = counts.get(brand) ?? new Map<string, number>()
    byHost.set(host, (byHost.get(host) ?? 0) + 1)
    counts.set(brand, byHost)
  }

  for (const entry of input.catalog) {
    add(entry.brand, entry.startUrl)
    for (const link of entry.links ?? []) add(entry.brand, link.url)
  }
  for (const source of input.sources ?? []) add(source.brand, source.url)

  // Cada host pertence à marca que mais links tem nele (tokens de rodapé
  // partilhados ficam com quem mais o usa, ou sem marca se for ruído).
  const hostBrand = new Map<string, string>()
  const brandHosts = new Map<string, string[]>()
  for (const [brand, byHost] of counts) {
    for (const [host, count] of byHost) {
      const current = hostBrand.get(host)
      if (!current) {
        hostBrand.set(host, brand)
        continue
      }
      const currentCount = counts.get(current)?.get(host) ?? 0
      if (count > currentCount || (count === currentCount && brand.localeCompare(current) < 0)) {
        hostBrand.set(host, brand)
      }
    }
  }
  for (const [host, brand] of hostBrand) {
    const list = brandHosts.get(brand) ?? []
    list.push(host)
    brandHosts.set(brand, list)
  }

  const mappedHosts = [...hostBrand.entries()]
    .sort((a, b) => b[0].length - a[0].length)
    .map(([host, brand]) => ({ host, brand }))
  const tokens = [...counts.keys()]
    .map((brand) => ({ brand, token: foldToken(brand) }))
    .filter((entry) => entry.token.length >= 3)
    .sort((a, b) => b.token.length - a.token.length)

  const brandForUrl = (url: string): string | null => {
    const host = hostOf(url)
    if (!host || JUNK_HOST.test(host)) return null
    const exact = hostBrand.get(host)
    if (exact) return exact
    for (const entry of mappedHosts) {
      if (host.endsWith(`.${entry.host}`)) return entry.brand
    }
    const folded = foldToken(host)
    for (const entry of tokens) {
      if (folded.includes(entry.token)) return entry.brand
    }
    return null
  }

  return {
    brandForUrl,
    hostsForBrand: (brand) => [...(brandHosts.get(brand) ?? [])].sort(),
  }
}

/** Chave do veículo a partir do URL de uma página de secção de modelos. */
export function vehicleKeyFromArchiveUrl(url: string, brand: string): string | null {
  try {
    const parsed = new URL(url)
    const segments = parsed.pathname.split('/').filter(Boolean)
    if (!segments.length) return null
    const last = decodeURIComponent(segments[segments.length - 1]).replace(/\.(html?|php|aspx?)$/i, '')
    const stripped = last.replace(AUX_SUFFIX, '')
    if (stripped !== last) {
      if (stripped) segments[segments.length - 1] = stripped
      else if (segments.length > 1) segments.pop()
      else return null
      parsed.pathname = `/${segments.join('/')}`
    }
    return modelKeyFromUrl(parsed.toString(), brand)
  } catch {
    return null
  }
}

interface TreeModelRef {
  key: string
  name: string
  overviewSection: string | null
  urls: string[]
}

/** URL da lista que é igual ou prefixo do URL arquivado (o mais específico). */
function findLongestUrlPrefix(normalized: string, urls: Iterable<string>): string | null {
  let best: string | null = null
  for (const url of urls) {
    if (!url) continue
    const matches = normalized === url || normalized.startsWith(`${url}/`)
    if (matches && (!best || url.length > best.length)) best = url
  }
  return best
}

function vehicleDisplayName(key: string, treeName: string | undefined): string {
  if (treeName && !GENERIC_MODEL_NAME.test(treeName.trim())) return treeName
  return key.replace(/-/g, ' ')
}

/** Constrói o mapa do arquivo (marca → secção → tipo → veículo). */
export function buildArchiveMap(input: BuildArchiveMapInput): ArchiveMapFile {
  const resolver = createArchiveBrandResolver({ catalog: input.catalog, sources: input.sources })

  interface CatalogRef {
    url: string
    text: string
    ariaLabel?: string
  }
  const catalogByBrand = new Map<string, Map<string, CatalogRef>>()
  const addCatalogRef = (brand: string, url: string | undefined, text = '', ariaLabel?: string): void => {
    if (!brand || !url) return
    let byUrl = catalogByBrand.get(brand)
    if (!byUrl) {
      byUrl = new Map()
      catalogByBrand.set(brand, byUrl)
    }
    const normalized = normalizeArchiveUrl(url)
    if (!byUrl.has(normalized)) byUrl.set(normalized, { url: normalized, text, ariaLabel })
  }
  for (const entry of input.catalog) {
    for (const link of entry.links ?? []) addCatalogRef(entry.brand, link.url, link.text ?? '', link.ariaLabel)
  }

  const treeByBrand = new Map<
    string,
    { models: TreeModelRef[]; pages: Map<string, TreeModelRef>; byKey: Map<string, TreeModelRef> }
  >()
  for (const brandEntry of input.tree.brands) {
    const brand = brandEntry.brand
    const models: TreeModelRef[] = []
    const pages = new Map<string, TreeModelRef>()
    const byKey = new Map<string, TreeModelRef>()
    for (const model of brandEntry.models) {
      const firstUrl = model.overviewUrl ?? model.pages[0]?.url ?? model.specificationsUrl ?? ''
      const ref: TreeModelRef = {
        key: model.key,
        name: model.name,
        overviewSection: firstUrl ? archiveSectionFromUrl(firstUrl) : null,
        urls: [],
      }
      for (const url of [model.overviewUrl, model.specificationsUrl, ...model.pages.map((page) => page.url)]) {
        if (!url) continue
        const normalized = normalizeArchiveUrl(url)
        if (pages.has(normalized) || ref.urls.includes(normalized)) continue
        ref.urls.push(normalized)
        pages.set(normalized, ref)
      }
      models.push(ref)
      byKey.set(ref.key, ref)
    }
    treeByBrand.set(brand, { models, pages, byKey })
  }

  interface SectionDraft {
    section: string
    pages: number
    chars: number
    inTree: number
    inCatalog: number
    orphans: number
    types: Map<ArchivePageType, { pages: number; chars: number }>
    vehicles: Map<string, ArchiveVehicleMap>
    orphanPages: ArchivePageRow[]
  }
  interface BrandDraft {
    brand: string
    hosts: string[]
    pages: number
    chars: number
    inTree: number
    inCatalog: number
    orphans: number
    treeModels: number
    treeModelsInModelSection: number
    vehicles: Set<string>
    sections: Map<string, SectionDraft>
  }

  const brands = new Map<string, BrandDraft>()
  const unmatched: ArchiveUnmatchedPage[] = []

  const getBrandDraft = (brand: string): BrandDraft => {
    let draft = brands.get(brand)
    if (!draft) {
      const tree = treeByBrand.get(brand)
      const models = tree?.models ?? []
      draft = {
        brand,
        hosts: resolver.hostsForBrand(brand),
        pages: 0,
        chars: 0,
        inTree: 0,
        inCatalog: 0,
        orphans: 0,
        treeModels: models.length,
        treeModelsInModelSection: models.filter(
          (model) => model.overviewSection != null && isModelSection(model.overviewSection),
        ).length,
        vehicles: new Set(),
        sections: new Map(),
      }
      brands.set(brand, draft)
    }
    return draft
  }

  // Garante que todas as marcas da árvore aparecem, mesmo sem texto arquivado.
  for (const brandEntry of input.tree.brands) getBrandDraft(brandEntry.brand)

  for (const archive of input.archives) {
    const url = archive.url
    const brand = resolver.brandForUrl(url)
    if (!brand) {
      unmatched.push({ url, host: hostOf(url) ?? '', chars: archive.chars ?? 0, file: archive.file })
      continue
    }

    const brandDraft = getBrandDraft(brand)
    const normalized = normalizeArchiveUrl(url)
    const sectionName = archiveSectionFromUrl(url)
    let sectionDraft = brandDraft.sections.get(sectionName)
    if (!sectionDraft) {
      sectionDraft = {
        section: sectionName,
        pages: 0,
        chars: 0,
        inTree: 0,
        inCatalog: 0,
        orphans: 0,
        types: new Map(),
        vehicles: new Map(),
        orphanPages: [],
      }
      brandDraft.sections.set(sectionName, sectionDraft)
    }

    const catalogRefs = catalogByBrand.get(brand)
    const catalogUrl = catalogRefs ? findLongestUrlPrefix(normalized, catalogRefs.keys()) : null
    const link = catalogUrl ? catalogRefs?.get(catalogUrl) : undefined
    const type = archivePageType(url, link)
    const chars = archive.chars ?? 0

    const tree = treeByBrand.get(brand)
    const treeUrl = tree ? findLongestUrlPrefix(normalized, tree.pages.keys()) : null
    const treeModel = treeUrl ? tree?.pages.get(treeUrl) : undefined
    const catalogMatch = catalogUrl !== null
    const hasModelSectionModels = brandDraft.treeModelsInModelSection > 0

    let vehicleKey: string | null = null
    let inTree = false
    if (treeModel) {
      inTree = true
      const accepted =
        !hasModelSectionModels ||
        (treeModel.overviewSection != null && isModelSection(treeModel.overviewSection)) ||
        isModelSection(sectionName)
      if (accepted && type !== 'support') vehicleKey = treeModel.key
    }
    if (!vehicleKey && !inTree && isModelSection(sectionName) && type !== 'support') {
      vehicleKey = vehicleKeyFromArchiveUrl(url, brand)
    }

    const row: ArchivePageRow = {
      url,
      type,
      chars,
      ...(archive.file ? { file: archive.file } : {}),
      inTree,
      inCatalog: catalogMatch,
    }

    brandDraft.pages += 1
    brandDraft.chars += chars
    if (inTree) brandDraft.inTree += 1
    if (row.inCatalog) brandDraft.inCatalog += 1
    const orphan = !inTree && !row.inCatalog
    if (orphan) {
      brandDraft.orphans += 1
      sectionDraft.orphanPages.push(row)
    }

    sectionDraft.pages += 1
    sectionDraft.chars += chars
    if (inTree) sectionDraft.inTree += 1
    if (row.inCatalog) sectionDraft.inCatalog += 1
    if (orphan) sectionDraft.orphans += 1
    const typeStats = sectionDraft.types.get(type) ?? { pages: 0, chars: 0 }
    typeStats.pages += 1
    typeStats.chars += chars
    sectionDraft.types.set(type, typeStats)

    if (vehicleKey) {
      brandDraft.vehicles.add(vehicleKey)
      let vehicle = sectionDraft.vehicles.get(vehicleKey)
      if (!vehicle) {
        const known = tree?.byKey.get(vehicleKey)
        vehicle = {
          key: vehicleKey,
          name: vehicleDisplayName(vehicleKey, known?.name),
          inTree: Boolean(known && inTree),
          types: [],
          pages: [],
        }
        sectionDraft.vehicles.set(vehicleKey, vehicle)
      }
      if (inTree) vehicle.inTree = true
      vehicle.pages.push(row)
      if (!vehicle.types.includes(type)) vehicle.types.push(type)
    }
  }

  const typeOrder: ArchivePageType[] = [
    'overview',
    'specifications',
    'versions',
    'offers',
    'design',
    'performance',
    'compare',
    'other',
    'support',
  ]
  const brandMaps: ArchiveBrandMap[] = [...brands.values()]
    .sort((a, b) => b.pages - a.pages || a.brand.localeCompare(b.brand, 'pt', { sensitivity: 'base' }))
    .map((draft) => {
      const sections = [...draft.sections.values()]
        .sort((a, b) => b.pages - a.pages || a.section.localeCompare(b.section, 'pt', { sensitivity: 'base' }))
        .map((section): ArchiveSectionMap => {
          const treeModels = (treeByBrand.get(draft.brand)?.models ?? [])
            .filter((model) => model.overviewSection === section.section)
            .map((model) => model.key)
            .sort((a, b) => a.localeCompare(b))
          return {
            section: section.section,
            pages: section.pages,
            chars: section.chars,
            inTree: section.inTree,
            inCatalog: section.inCatalog,
            orphans: section.orphans,
            types: [...section.types.entries()]
              .sort((a, b) => typeOrder.indexOf(a[0]) - typeOrder.indexOf(b[0]))
              .map(([type, stats]) => ({ type, pages: stats.pages, chars: stats.chars })),
            treeModels,
            vehicles: [...section.vehicles.values()].sort((a, b) => a.key.localeCompare(b.key)),
            orphanPages: section.orphanPages.sort((a, b) => a.url.localeCompare(b.url)),
          }
        })
      return {
        brand: draft.brand,
        hosts: draft.hosts,
        pages: draft.pages,
        chars: draft.chars,
        inTree: draft.inTree,
        inCatalog: draft.inCatalog,
        orphans: draft.orphans,
        treeModels: draft.treeModels,
        treeModelsInModelSection: draft.treeModelsInModelSection,
        vehicles: draft.vehicles.size,
        sections,
      }
    })

  const allSections = brandMaps.reduce((total, brand) => total + brand.sections.length, 0)
  const treeModels = brandMaps.reduce((total, brand) => total + brand.treeModels, 0)
  const vehicles = brandMaps.reduce((total, brand) => total + brand.vehicles, 0)

  return {
    schemaVersion: 1,
    generatedAt: input.generatedAt ?? new Date().toISOString(),
    summary: {
      brands: brandMaps.length,
      pages: brandMaps.reduce((total, brand) => total + brand.pages, 0),
      chars: brandMaps.reduce((total, brand) => total + brand.chars, 0),
      inTree: brandMaps.reduce((total, brand) => total + brand.inTree, 0),
      inCatalog: brandMaps.reduce((total, brand) => total + brand.inCatalog, 0),
      orphans: brandMaps.reduce((total, brand) => total + brand.orphans, 0),
      unmatched: unmatched.length,
      sections: allSections,
      treeModels,
      vehicles,
    },
    brands: brandMaps,
    unmatched: unmatched.sort((a, b) => a.url.localeCompare(b.url)),
  }
}
