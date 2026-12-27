/**
 * Árvore local do site do fabricante: marca → modelo → páginas → versões.
 *
 * Agrupa os links do catálogo para que páginas auxiliares (dados técnicos,
 * ofertas, design, desempenho, comparar) fiquem como filhos do modelo, e não
 * como modelos novos. Sem browser: pode ser testado no Node e corrido sobre
 * `.cache/catalog-all.json` e textos já arquivados.
 *
 * Os URLs oficiais ficam só neste ficheiro local; o catálogo público não os
 * recebe.
 */

import {
  NAME_AUXILIARY,
  isSpecificationsEntry,
  isVersionUrl,
  modelNameFromLink,
  normalizeLinkUrl,
} from './linkDiscovery.ts'
import { isPlausibleVersionName, versionNamesFromArchive } from './versionSpecs.ts'

export type PageRole =
  | 'overview'
  | 'specifications'
  | 'versions'
  | 'offers'
  | 'design'
  | 'performance'
  | 'compare'
  | 'other'

export interface SiteTreeVersion {
  name: string
  url: string | null
  parent: string
  /** true quando o URL foi inferido pelo padrão BMW e ainda não foi aberto. */
  inferred?: boolean
}

export interface SiteTreePage {
  role: PageRole
  url: string
  text: string
  parent: string
  inferred?: boolean
}

export interface SiteTreeModel {
  key: string
  name: string
  parent: string
  overviewUrl: string | null
  specificationsUrl: string | null
  pages: SiteTreePage[]
  versions: SiteTreeVersion[]
}

export interface SiteTreeBrand {
  brand: string
  startUrl: string | null
  parent: null
  models: SiteTreeModel[]
  /** Páginas da marca que não pertencem a um modelo (comparador, campanhas). */
  other: SiteTreePage[]
}

export interface SiteTreeFile {
  schemaVersion: 1
  generatedAt: string
  brands: SiteTreeBrand[]
}

export interface SiteTreeCatalogEntry {
  brand: string
  startUrl?: string
  links?: ReadonlyArray<{ url: string; text?: string; ariaLabel?: string }>
}

export interface ArchivedPageText {
  url: string
  text: string
}

const VERSION_TOKEN = /\b((?:eDrive|xDrive|sDrive|M)\s*\d{2}[a-z]?|\d{2}\s*xDrive)\b/i
const BMW_VERSION_PATH = /\.html\/([^/]+)\.bmw$/i

function fold(value: unknown): string {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/&/g, ' e ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

function pathSegments(url: string): string[] {
  try {
    return new URL(url).pathname.split('/').filter(Boolean)
  } catch {
    return []
  }
}

function fileStem(segment: string): string {
  return decodeURIComponent(segment).replace(/\.(html?|php|aspx?)$/i, '')
}

function lastContentSegment(url: string): { stem: string; versionStem: string | null } {
  const segments = pathSegments(url)
  const last = segments[segments.length - 1] ?? ''
  if (/\.bmw$/i.test(last) && segments.length >= 2) {
    return { stem: fileStem(segments[segments.length - 2] ?? ''), versionStem: last.replace(/\.bmw$/i, '') }
  }
  return { stem: fileStem(last), versionStem: null }
}

/** Papel da página a partir do URL e, em segundo lugar, do texto do link. */
export function pageRoleFromLink(link: { url: string; text?: string; ariaLabel?: string }): PageRole {
  const { stem } = lastContentSegment(link.url)
  const foldedStem = fold(stem).replace(/-/g, ' ')
  const text = fold(`${link.text ?? ''} ${link.ariaLabel ?? ''}`)
  const haystack = `${foldedStem} ${text} ${fold(link.url)}`

  if (isSpecificationsEntry({ url: link.url, text: link.text ?? '', ariaLabel: link.ariaLabel })) {
    return 'specifications'
  }
  if (/model-hub\./i.test(link.url) || /^model-hub\./i.test(stem)) {
    return 'versions'
  }
  if (/\b(compare-models|comparar(?: modelos)?|comparador)\b/.test(haystack) || /compare-models/i.test(link.url)) {
    return 'compare'
  }
  if (/\b(ofertas?|offers?)\b/.test(haystack) || /\/(ofertas?|offers?)(\.|\/|$)/i.test(link.url)) {
    return 'offers'
  }
  if (/\bdesign\b/.test(foldedStem) || text === 'design') return 'design'
  if (/\b(desempenho|performance)\b/.test(haystack)) return 'performance'
  if (
    /\b(modelos e precos|opcoes precos|versoes)\b/.test(haystack) ||
    /\/(modelos|opcoes-precos|modelos-precos)(\.|\/|$)/i.test(link.url)
  ) {
    return 'versions'
  }
  if (/\b(visao geral|overview)\b/.test(haystack) || /visao-geral|overview/i.test(link.url)) {
    return 'overview'
  }
  if (NAME_AUXILIARY.test(stem) && !/^(visao-geral|overview)$/i.test(stem)) return 'other'
  return 'overview'
}

function stripModelNoise(stem: string, brand: string): string {
  return stem
    .replace(new RegExp(`^${brand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[-_ ]+`, 'i'), '')
    .replace(/-(visao-geral|overview|dados-tecnicos)$/i, '')
    .replace(/[-_]+/g, ' ')
    .trim()
}

/**
 * Chave estável do modelo. Páginas auxiliares herdam o segmento pai;
 * berlinas e carrinhas BMW no mesmo diretório distinguem-se pelo ficheiro.
 */
export function modelKeyFromUrl(url: string, brand = ''): string | null {
  const segments = pathSegments(url)
  if (!segments.length) return null

  let index = segments.length - 1
  if (/\.bmw$/i.test(segments[index] ?? '') && index > 0) index -= 1

  let stem = fileStem(segments[index] ?? '')
  if (
    NAME_AUXILIARY.test(stem) ||
    /^(dados-tecnicos|ofertas?|offers?|design|desempenho)$/i.test(stem) ||
    /^model-hub\./i.test(stem)
  ) {
    index -= 1
    stem = fileStem(segments[index] ?? '')
  }

  if (!stem || /^(all-models|modelos|models|gama|range|home|pt|pt-pt|pt_pt)$/i.test(stem)) return null
  if (/compare-models/i.test(stem)) return null

  const fromFile = stripModelNoise(stem, brand)
  if (fromFile && !NAME_AUXILIARY.test(fromFile.replace(/\s+/g, '-'))) {
    const fileKey = fold(fromFile).replace(/\s+/g, '-')
    const parent = fileStem(segments[index - 1] ?? '')
    const parentKey = fold(stripModelNoise(parent, brand)).replace(/\s+/g, '-')
    const seriesBucket =
      /^(all-models|bmw-i|x-series|m-series|serie-bmw-z|[0-9]-series|serie-[0-9]|suv|berlina|sedan|coupe|gran-coupe|convertible|touring|5-series-touring|bmw-serie-5-visao-geral|bmw-serie-3-berlina|bmw-3-series-touring|2-series-active-tourer|2-serie-coupe|bmw-1-series|gama|home|pt|pt-pt|pt_pt|modelos|models)$/i
    if (parentKey && parentKey !== fileKey && !fileKey.includes(parentKey) && !seriesBucket.test(parent)) {
      return `${parentKey}-${fileKey}`
    }
    return fileKey
  }

  const parent = fileStem(segments[index - 1] ?? '')
  if (!parent) return null
  return fold(stripModelNoise(parent, brand)).replace(/\s+/g, '-') || null
}

function displayName(brand: string, key: string, pages: SiteTreePage[]): string {
  const preferred =
    pages.find((page) => page.role === 'overview') ??
    pages.find((page) => page.role === 'versions') ??
    pages.find((page) => page.role === 'specifications') ??
    pages[0]
  if (preferred) {
    try {
      const named = modelNameFromLink(brand, { url: preferred.url, text: preferred.text })
      if (named) return named
    } catch {
      // URL inválido: usa a chave.
    }
  }
  return key.replace(/-/g, ' ')
}

function parentPath(url: string): string {
  try {
    const parsed = new URL(url)
    const segments = parsed.pathname.split('/').filter(Boolean)
    if (/\.bmw$/i.test(segments[segments.length - 1] ?? '')) segments.pop()
    const stem = fileStem(segments[segments.length - 1] ?? '')
    if (NAME_AUXILIARY.test(stem) || /dados-tecnicos/i.test(stem) || /^model-hub\./i.test(stem)) segments.pop()
    parsed.pathname = `/${segments.join('/')}`
    parsed.hash = ''
    parsed.search = ''
    return parsed.toString().replace(/\/$/, '')
  } catch {
    return url
  }
}

/** Irmão BMW da visão geral: `bmw-ix2-dados-tecnicos.html` no mesmo diretório. */
/**
 * Escolhe a ficha técnica do modelo atual. O menu MINI lista "Dados Técnicos"
 * de vários modelos; o primeiro link da página pode ser o do Aceman.
 */
export function pickSpecificationsLink(
  links: ReadonlyArray<{ url: string; text: string; ariaLabel?: string }>,
  currentUrl: string,
): { url: string; text: string; ariaLabel?: string } | undefined {
  const candidates = links.filter((candidate) => isSpecificationsEntry(candidate) && candidate.url !== currentUrl)
  const currentKey = modelKeyFromUrl(currentUrl)
  if (currentKey) {
    const sameModel = candidates.find((candidate) => modelKeyFromUrl(candidate.url) === currentKey)
    if (sameModel) return sameModel
  }
  return undefined
}

export function inferSpecificationsUrl(overviewUrl: string): string | null {
  try {
    const parsed = new URL(overviewUrl)
    if (!/bmw\./i.test(parsed.hostname) || !/\/all-models\//i.test(parsed.pathname)) return null
    const segments = parsed.pathname.split('/').filter(Boolean)
    const last = segments.pop()
    if (!last) return null
    const stem = fileStem(last)
    if (/dados-tecnicos/i.test(stem)) return overviewUrl
    const modelStem = stem.replace(/-visao-geral$/i, '').replace(/-overview$/i, '')
    if (!modelStem) return null
    parsed.pathname = `/${[...segments, `${modelStem}-dados-tecnicos.html`].join('/')}`
    parsed.hash = ''
    parsed.search = ''
    return parsed.toString()
  } catch {
    return null
  }
}

function bmwVersionUrl(specificationsUrl: string, versionName: string): string | null {
  try {
    const parsed = new URL(specificationsUrl)
    if (!/bmw\./i.test(parsed.hostname)) return null
    const segments = parsed.pathname.split('/').filter(Boolean)
    if (/\.bmw$/i.test(segments[segments.length - 1] ?? '')) segments.pop()
    const specsStem = fileStem(segments[segments.length - 1] ?? '')
    const modelStem = specsStem.replace(/-dados-tecnicos$/i, '')
    const slug = fold(versionName).replace(/\s+/g, '')
    if (!modelStem || !slug) return null
    parsed.pathname = `/${[...segments, `${modelStem}-${slug}.bmw`].join('/')}`
    parsed.hash = ''
    return parsed.toString()
  } catch {
    return null
  }
}

function versionNameFromBmwPath(url: string): string | null {
  const match = BMW_VERSION_PATH.exec(url)
  if (!match) return null
  const slug = decodeURIComponent(match[1]).replace(/-/g, ' ').trim()
  const token = VERSION_TOKEN.exec(slug)
  if (token) return token[1].replace(/\s+/g, '')
  const parts = slug.split(/\s+/).filter(Boolean)
  const candidate = parts.slice(-2).join(' ')
  return isPlausibleVersionName(candidate) ? candidate : null
}

function uniqueVersions(versions: SiteTreeVersion[]): SiteTreeVersion[] {
  const seen = new Map<string, SiteTreeVersion>()
  for (const version of versions) {
    const key = fold(version.name).replace(/\s+/g, '')
    if (!key) continue
    const previous = seen.get(key)
    if (!previous) {
      seen.set(key, version)
      continue
    }
    if (!previous.url && version.url) seen.set(key, { ...previous, ...version, inferred: version.inferred && previous.inferred })
  }
  const collapsed: SiteTreeVersion[] = []
  for (const version of seen.values()) {
    const key = fold(version.name).replace(/\s+/g, '')
    const index = collapsed.findIndex((item) => {
      const other = fold(item.name).replace(/\s+/g, '')
      return other.includes(key) || key.includes(other)
    })
    if (index < 0) {
      collapsed.push(version)
      continue
    }
    const current = collapsed[index]
    const currentKey = fold(current.name).replace(/\s+/g, '')
    const keep = key.length >= currentKey.length ? version : current
    const other = keep === version ? current : version
    collapsed[index] = {
      ...keep,
      url: keep.url ?? other.url,
      inferred: Boolean(keep.url ?? other.url) ? Boolean((keep.url ? keep.inferred : other.inferred) && (other.url ? other.inferred : keep.inferred)) : keep.inferred,
    }
  }
  return collapsed
}

/** Versões mencionadas no texto arquivado ou visível da página. */
export function detectVersionsFromText(
  text: string,
  options: { brand?: string; model?: string; specificationsUrl?: string | null; pageUrl?: string } = {},
): SiteTreeVersion[] {
  const parent = options.specificationsUrl ?? options.pageUrl ?? ''
  const found: SiteTreeVersion[] = []
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)

  const selectorIndex = lines.findIndex((line) => /selecionar modelo/i.test(line))
  if (selectorIndex >= 0 && lines[selectorIndex + 1]) {
    const selected = lines[selectorIndex + 1].replace(/\s+/g, ' ').trim()
    if (selected && !/^selecionar /i.test(selected) && selected.length < 80) {
      const token = VERSION_TOKEN.exec(selected)
      found.push({
        name: token ? token[1].replace(/\s+/g, '') : selected.replace(new RegExp(`^${options.brand ?? ''}\\s+`, 'i'), '').trim() || selected,
        url: options.pageUrl && isVersionUrl(options.pageUrl) ? options.pageUrl : null,
        parent,
      })
    }
  }

  const modelHint = fold(options.model ?? '')
  for (const match of text.matchAll(/\b((?:BMW|MINI)\s+)?([A-Za-z0-9]+)\s+((?:eDrive|xDrive|sDrive)\s*\d{2}[a-z]?(?:\s+Berlina|\s+Touring)?)/gi)) {
    const family = match[2]
    const rawVersion = match[3].replace(/\s+/g, ' ').trim()
    const token = VERSION_TOKEN.exec(rawVersion)
    const version = token ? token[1].replace(/\s+/g, '') : rawVersion
    if (modelHint && !fold(family).includes(modelHint.replace(/-/g, '')) && !modelHint.includes(fold(family))) {
      continue
    }
    found.push({ name: version, url: null, parent })
  }

  if (options.pageUrl && isVersionUrl(options.pageUrl)) {
    const fromPath = versionNameFromBmwPath(options.pageUrl)
    if (fromPath) {
      found.push({ name: fromPath, url: options.pageUrl, parent })
    }
  }

  for (const name of versionNamesFromArchive(text, options.brand)) {
    found.push({ name, url: null, parent })
  }

  const specificationsUrl = options.specificationsUrl ?? null
  return uniqueVersions(
    found
      .filter((version) => isPlausibleVersionName(version.name))
      .map((version) => {
        if (version.url || !specificationsUrl) return version
        const inferred = bmwVersionUrl(specificationsUrl, version.name)
        return inferred ? { ...version, url: inferred, inferred: true } : version
      }),
  )
}

export interface HtmlVersionHint {
  name: string
  url?: string
  value?: string
}

/** Versões a partir de `<select>`, separadores e links já extraídos do HTML. */
export function detectVersionsFromHints(
  hints: readonly HtmlVersionHint[],
  parentUrl: string,
): SiteTreeVersion[] {
  const versions: SiteTreeVersion[] = []
  for (const hint of hints) {
    const name = hint.name.replace(/\s+/g, ' ').trim()
    if (!name || name.length > 80) continue
    if (/^(selecionar modelo|selecionar transmissao|modelo|model)$/i.test(fold(name))) continue
    const looksLikeVersion =
      VERSION_TOKEN.test(name) ||
      Boolean(hint.url && isVersionUrl(hint.url)) ||
      Boolean(hint.value && /\.bmw$/i.test(hint.value))
    if (!looksLikeVersion) continue
    const url = hint.url ? normalizeLinkUrl(hint.url, parentUrl) : null
    versions.push({ name, url, parent: parentUrl })
  }
  return uniqueVersions(versions)
}

function preferUrl(current: string | null, candidate: string, role: PageRole): string {
  if (!current) return candidate
  if (role === 'overview' && /\/(modelos|opcoes-precos|modelos-precos)(\.|\/|$)/i.test(current)) {
    return candidate
  }
  if (role === 'overview' && /visao-geral|overview/i.test(candidate) && !/visao-geral|overview/i.test(current)) {
    return candidate
  }
  return current
}

function isBrandLevelRole(role: PageRole, url: string): boolean {
  if (role === 'compare') return true
  return /\/(compare-models|blackyard)(\.|\/|$|\?)/i.test(url)
}

/** Agrupa os links planos do catálogo numa árvore marca → modelo → páginas. */
export function groupCatalogIntoTree(
  catalog: readonly SiteTreeCatalogEntry[],
  options: { generatedAt?: string; archives?: readonly ArchivedPageText[] } = {},
): SiteTreeFile {
  const brands: SiteTreeBrand[] = []

  for (const entry of catalog) {
    const brand = entry.brand.trim() || 'Marca desconhecida'
    const startUrl = entry.startUrl ?? null
    const models = new Map<string, SiteTreeModel>()
    const other: SiteTreePage[] = []
    const seenPages = new Set<string>()

    const ensureModel = (key: string): SiteTreeModel => {
      let model = models.get(key)
      if (!model) {
        model = {
          key,
          name: key.replace(/-/g, ' '),
          parent: brand,
          overviewUrl: null,
          specificationsUrl: null,
          pages: [],
          versions: [],
        }
        models.set(key, model)
      }
      return model
    }

    for (const raw of entry.links ?? []) {
      const url = raw.url?.trim()
      if (!url || seenPages.has(url)) continue
      seenPages.add(url)
      const text = (raw.text ?? '').replace(/\s+/g, ' ').trim()
      const role = pageRoleFromLink({ url, text, ariaLabel: raw.ariaLabel })
      const key = modelKeyFromUrl(url, brand)

      if (!key || isBrandLevelRole(role, url)) {
        other.push({
          role: role === 'overview' ? 'other' : role,
          url,
          text,
          parent: brand,
        })
        continue
      }

      const model = ensureModel(key)
      const parent = parentPath(url)
      model.pages.push({ role, url, text, parent })
      if (role === 'overview' || role === 'versions') {
        model.overviewUrl = preferUrl(model.overviewUrl, url, role === 'overview' ? 'overview' : 'versions')
        if (role === 'versions' && !model.pages.some((page) => page.role === 'overview')) {
          model.overviewUrl = model.overviewUrl ?? url
        }
      }
      if (role === 'specifications') {
        model.specificationsUrl = url.replace(/\/[^/]+\.bmw$/i, '')
      }
      if (isVersionUrl(url)) {
        const versionName = versionNameFromBmwPath(url)
        if (versionName) {
          model.versions.push({
            name: versionName,
            url,
            parent: model.specificationsUrl ?? url,
          })
        }
      }
    }

    for (const model of models.values()) {
      if (!model.overviewUrl) {
        model.overviewUrl =
          model.pages.find((page) => page.role === 'overview')?.url ??
          model.pages.find((page) => page.role === 'versions')?.url ??
          model.pages.find((page) => page.role === 'specifications')?.url ??
          null
      }
      if (!model.overviewUrl && model.pages[0]) {
        try {
          const parsed = new URL(model.pages[0].url)
          const segments = parsed.pathname.split('/').filter(Boolean)
          const last = fileStem(segments[segments.length - 1] ?? '')
          if (NAME_AUXILIARY.test(last) || /^(dados-tecnicos|ofertas?|offers?|design|desempenho)$/i.test(last)) {
            segments.pop()
            parsed.pathname = `/${segments.join('/')}.html`
            parsed.hash = ''
            parsed.search = ''
            model.overviewUrl = parsed.toString()
            model.pages.unshift({
              role: 'overview',
              url: model.overviewUrl,
              text: model.key,
              parent: brand,
              inferred: true,
            })
          }
        } catch {
          model.overviewUrl = model.pages[0].url
        }
      }
      if (!model.specificationsUrl && model.overviewUrl) {
        const inferred = inferSpecificationsUrl(model.overviewUrl)
        if (inferred) {
          model.specificationsUrl = inferred
          if (!model.pages.some((page) => page.url === inferred)) {
            model.pages.push({
              role: 'specifications',
              url: inferred,
              text: 'Dados técnicos',
              parent: model.overviewUrl,
              inferred: true,
            })
          }
        }
      }
      model.name = displayName(brand, model.key, model.pages)
      model.versions = uniqueVersions(model.versions)
      const overviewParent = model.overviewUrl ?? brand
      for (const page of model.pages) {
        page.parent = page.role === 'overview' || page.url === model.overviewUrl ? brand : overviewParent
      }
      for (const version of model.versions) {
        version.parent = model.specificationsUrl ?? overviewParent
      }
    }

    brands.push({
      brand,
      startUrl,
      parent: null,
      models: [...models.values()].sort((a, b) => a.name.localeCompare(b.name, 'pt', { sensitivity: 'base' })),
      other,
    })
  }

  const tree: SiteTreeFile = {
    schemaVersion: 1,
    generatedAt: options.generatedAt ?? new Date().toISOString(),
    brands,
  }

  if (options.archives?.length) attachArchiveVersions(tree, options.archives)
  return tree
}

function urlsMatch(a: string, b: string): boolean {
  const left = a.replace(/\/$/, '').toLowerCase()
  const right = b.replace(/\/$/, '').toLowerCase()
  return left === right || left.startsWith(`${right}/`) || right.startsWith(`${left}/`)
}

/** Acrescenta versões lidas nos textos já arquivados (sem abrir o browser). */
export function attachArchiveVersions(tree: SiteTreeFile, archives: readonly ArchivedPageText[]): void {
  for (const archive of archives) {
    for (const brand of tree.brands) {
      for (const model of brand.models) {
        const belongs = model.pages.some((page) => urlsMatch(archive.url, page.url)) ||
          (model.overviewUrl != null && urlsMatch(archive.url, model.overviewUrl)) ||
          (model.specificationsUrl != null && urlsMatch(archive.url, model.specificationsUrl))
        if (!belongs) continue
        const detected = detectVersionsFromText(archive.text, {
          brand: brand.brand,
          model: model.key,
          specificationsUrl: model.specificationsUrl,
          pageUrl: archive.url,
        })
        model.versions = uniqueVersions([...model.versions, ...detected])
        for (const version of model.versions) {
          version.parent = model.specificationsUrl ?? model.overviewUrl ?? brand.brand
        }
      }
    }
  }
}

export function findModel(
  tree: SiteTreeFile,
  brand: string,
  predicate: (model: SiteTreeModel) => boolean,
): SiteTreeModel | undefined {
  return tree.brands.find((entry) => entry.brand === brand)?.models.find(predicate)
}

/** URLs a visitar numa passagem de dados: visão geral de cada modelo. */
export function modelVisitTargets(tree: SiteTreeFile, brand: string): Array<{ url: string; text: string; model: string }> {
  const entry = tree.brands.find((item) => item.brand === brand)
  if (!entry) return []
  return entry.models
    .map((model) => {
      const url = model.overviewUrl ?? model.specificationsUrl
      if (!url) return null
      return { url, text: model.name, model: model.name }
    })
    .filter((item): item is { url: string; text: string; model: string } => Boolean(item))
}

export function mergeModelVisit(
  tree: SiteTreeFile,
  brand: string,
  visit: {
    overviewUrl: string
    specificationsUrl?: string | null
    versions?: readonly SiteTreeVersion[]
    pages?: readonly SiteTreePage[]
  },
): void {
  const entry = tree.brands.find((item) => item.brand === brand)
  if (!entry) return
  const key = modelKeyFromUrl(visit.overviewUrl, brand)
  const model =
    entry.models.find((item) => item.overviewUrl === visit.overviewUrl || item.key === key) ??
    entry.models.find((item) => item.pages.some((page) => page.url === visit.overviewUrl))
  if (!model) return

  if (visit.specificationsUrl) {
    model.specificationsUrl = visit.specificationsUrl.replace(/\/[^/]+\.bmw$/i, '')
    if (!model.pages.some((page) => page.role === 'specifications' && urlsMatch(page.url, visit.specificationsUrl!))) {
      model.pages.push({
        role: 'specifications',
        url: model.specificationsUrl,
        text: 'Dados técnicos',
        parent: model.overviewUrl ?? visit.overviewUrl,
      })
    } else {
      for (const page of model.pages) {
        if (page.role === 'specifications') page.inferred = false
      }
    }
  }

  for (const page of visit.pages ?? []) {
    if (!model.pages.some((existing) => existing.url === page.url)) model.pages.push(page)
  }
  if (visit.versions?.length) {
    model.versions = uniqueVersions([...model.versions, ...visit.versions])
  }
}

