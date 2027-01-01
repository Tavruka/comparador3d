/**
 * Recolha e pontuação de links de catálogos de fabricantes.
 *
 * Usa URLs absolutos (nunca caminhos relativos), textos, ids e aria-labels
 * para identificar cada link da forma mais única possível, e descarta
 * páginas de apoio (financiamento, configurador, notícias, usados…).
 *
 * Sem dependências em runtime: pode ser testado diretamente no Node.
 */

export interface DiscoveredLink {
  /** URL absoluto, já normalizado. */
  url: string
  text: string
  id?: string
  ariaLabel?: string
}

function fold(value: unknown): string {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

const REJECT_URL =
  /\/(financiamento|finance|leasing|contacto|contact|login|conta|account|legal|cookies|cookie|privacidade|privacy|noticias|news|blog|usados|seminovos|stand|concession|promocoes|campanhas?|test-?drive|marcar|agendar|conceito|concept|prototipo|youtube|linkedin)(\/|$)/i

const REJECT_TEXT =
  /\b(financiamento|leasing|configurador|contacto|login|privacidade|cookies|noticias|usado|seminovo|test ?drive|marcar|agendar|concessionario|stand|conceito|concept|prototipo)\b/

/** Páginas de entrada para a gama toda. */
const ALL_MODELS = /\b(todos os modelos|all models|modelos|models|gama|range|veiculos|vehicles)\b/

/** Entradas que parecem de modelos mas são stock, serviços, loja ou usados. */
const ENTRY_REJECT_URL =
  /\/(stock|pre-?owned|usados|seminovos|spoticar|servicos?|service|business|frotas?|fleet|ofertas?|offers?|promocoes|campanhas?|comparar|compare|webstore|loja|shop|mopar|reserve|pbv|eletrificacao|electrification|e-mobilidade|e-mobility|fim-de-vida|commercial|comerciais|profissional|configurador|manutencao|pos-venda|descontinuad|discontinued)(\/|-|\.|$)/i

/** Segmento de raiz das listagens de modelos. */
const LISTING_SEGMENT = /^(modelos|models|gama|range|all-models|veiculos|vehicles)(\.html?|\.php|\.aspx?)?$/i

/** Páginas com a ficha técnica completa de um modelo. */
const SPECIFICATIONS =
  /\b(dados tecnicos|technical data|especificacoes(?: tecnicas)?|specifications|ficha tecnica|technical specifications|caracteristicas(?: tecnicas)?|dimensoes|medidas|dimensiones|features and specs)\b/

/** Caminho da ficha técnica, mesmo quando o texto do link é genérico. */
const SPECIFICATIONS_URL =
  /(?:dados-tecnicos|technical-data|technical-specifications|ficha-tecnica|especificacoes(?:-tecnicas)?|caracteristicas-tecnicas)(?:\.html?)?(?:\/|$)/i

/** Hash de secção da página (não identifica uma versão). */
const SECTION_HASH =
  /^(top|specs?|dados-tecnicos|technical-data|overview|visao-geral|design|financiamento(?:-e-leasing)?|consultoria(?:-e-servicos)?|footer|content|main|cookie)/i

/**
 * Resolve um href para URL absoluto, sem parâmetros de tracking.
 * Hashes de secção são removidos; hashes de versão e caminhos BMW
 * (`….html/bmw-ix2-edrive20.bmw`) mantêm-se.
 */
export function normalizeLinkUrl(raw: string, base: string): string | null {
  try {
    const url = new URL(raw, base)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
    const hash = url.hash.replace(/^#/, '')
    if (!hash || SECTION_HASH.test(hash) || hash.length < 2) url.hash = ''
    for (const key of [...url.searchParams.keys()]) {
      if (/^(utm_|fbclid$|gclid$|mc_|ref$)/i.test(key)) url.searchParams.delete(key)
    }
    return url.toString().replace(/\/$/, '')
  } catch {
    return null
  }
}

/** Remove links repetidos (pelo URL absoluto normalizado). */
export function dedupeLinks(links: DiscoveredLink[], base: string): DiscoveredLink[] {
  const seen = new Map<string, DiscoveredLink>()

  for (const link of links) {
    const url = normalizeLinkUrl(link.url, base)
    if (!url || seen.has(url)) continue
    seen.set(url, {
      url,
      text: link.text.replace(/\s+/g, ' ').trim(),
      id: link.id?.trim() || undefined,
      ariaLabel: link.ariaLabel?.trim() || undefined,
    })
  }

  return [...seen.values()]
}

function pathStemsForListing(url: string): string[] {
  try {
    return new URL(url)
      .pathname.split('/')
      .filter(Boolean)
      .map((segment) => segment.replace(/\.(html?|php|aspx?)$/i, ''))
  } catch {
    return []
  }
}

/**
 * Listagem da marca: o último segmento é `gama`, `modelos` ou `all-models`.
 * Um URL como `/gama/mini-aceman.html` contém `gama`, mas é a página de um modelo.
 * `.../mini-aceman/modelos.html` também não é a listagem da marca.
 */
export function isListingUrl(url: string): boolean {
  const stems = pathStemsForListing(url)
  const last = stems[stems.length - 1] ?? ''
  if (!LISTING_SEGMENT.test(last)) return false
  const parent = stems[stems.length - 2] ?? ''
  if (!parent) return true
  return /^(home|pt|pt-pt|pt_pt|portugal|en|es|fr|de|index)$/i.test(parent)
}

/** Link de entrada para a listagem de todos os modelos, se existir. */
export function isAllModelsEntry(link: DiscoveredLink): boolean {
  const text = fold(`${link.text} ${link.ariaLabel ?? ''}`)
  if (REJECT_TEXT.test(text) || ENTRY_REJECT_URL.test(link.url)) return false
  if (isListingUrl(link.url)) return true
  return /\b(todos os modelos|all models|explorar modelos)\b/.test(text)
}

/** Link para a subpágina de dados técnicos de um modelo. */
export function isSpecificationsEntry(link: DiscoveredLink): boolean {
  const text = fold(`${link.text} ${link.ariaLabel ?? ''}`)
  if (REJECT_TEXT.test(text)) return false
  return SPECIFICATIONS.test(text) || SPECIFICATIONS_URL.test(link.url)
}

/** URL de versão BMW (`….html/bmw-ix2-edrive20.bmw`) ou hash de versão. */
export function isVersionUrl(url: string): boolean {
  try {
    const parsed = new URL(url)
    if (/\.html\/[^/]+\.bmw$/i.test(parsed.pathname)) return true
    const hash = parsed.hash.replace(/^#/, '')
    return Boolean(hash) && !SECTION_HASH.test(hash) && /[a-z]*\d/i.test(hash)
  } catch {
    return /\.html\/[^/]+\.bmw$/i.test(url)
  }
}

/**
 * Raiz do catálogo a partir da entrada de gama: corta no primeiro segmento de
 * listagem, para uma subpágina ("/models/overview", "/modelos/g6") não
 * esconder os restantes modelos.
 * Ex: ".../pt/all-models.html" -> "/pt/all-models"; ".../models/overview" -> "/models".
 */
export function catalogBasePath(entryUrl: string): string {
  try {
    const segments = new URL(entryUrl).pathname.split('/').filter(Boolean)
    const index = segments.findIndex((segment) => LISTING_SEGMENT.test(segment))

    if (index >= 0) {
      return `/${segments
        .slice(0, index + 1)
        .map((segment) => segment.replace(/\.(html?|php|aspx?)$/i, ''))
        .join('/')}`
    }

    const last = segments.pop() ?? ''
    const stem = last.replace(/\.[a-z0-9]+$/i, '')
    return `/${[...segments, stem].filter(Boolean).join('/')}`
  } catch {
    return '/'
  }
}

/**
 * Link válido para uma página de modelo (não listagem nem página de apoio).
 * Com `basePath`, só aceita URLs dentro do catálogo e com pelo menos dois
 * segmentos abaixo do prefixo.
 */
export function isModelDetailLink(link: DiscoveredLink, basePath?: string): boolean {
  const text = fold(`${link.text} ${link.ariaLabel ?? ''}`)
  if (REJECT_TEXT.test(text) || REJECT_URL.test(fold(link.url))) return false

  try {
    const segments = new URL(link.url).pathname.split('/').filter(Boolean)
    if (segments.length < 2) return false
    if (ALL_MODELS.test(text) && segments.length <= 2) return false

    if (basePath) {
      const base = basePath.split('/').filter(Boolean)
      const inCatalog = base.every((segment, index) => segments[index] === segment)
      if (!inCatalog) return false
      // Pelo menos um segmento abaixo da listagem (ex: /modelos/golf).
      if (segments.length < base.length + 1) return false
    }

    return true
  } catch {
    return false
  }
}

const NAME_GENERIC =
  /^(saiba mais|saber mais|descubra(?: mais)?|conhecer|descobrir|ver mais|ver modelo|mais informacoes|modelo|modelos|modelos e precos|configurar|configurador|explorar|detalhes|learn more|dados tecnicos|ofertas?|offers?|produto|visao geral|precos?|comprar|promocoes|campanhas?|stock|usados|servicos|gama|index|design|desempenho|performance|comparar(?: modelos)?|comparador(?: de viaturas)?|versoes(?: versao e preco)?|experiencia digital|heranca|historia)$/i
const NAME_CTA = /^(descobrir|conhecer|explorar|explore|ver|configurar|comprar|reservar)\s+(o\s+|a\s+|os\s+|as\s+)?/i
const NAME_SLUG_NOISE = /\s+(visao geral|overview|configurador|modelos?|gama|range)$/i
/** Segmentos que são páginas do modelo, não o modelo em si. */
export const NAME_AUXILIARY =
  /^(dados-tecnicos|visao-geral|produto|configurar|configurador|ofertas?|offers?|modelos-precos|modelos|opcoes-precos|precos?|especificacoes|technical-data|specs?|overview|descobrir|descubrir|discover|explore|detalhes|details|index|design|desempenho|performance|compare-models|comparar|historia|heranca|experiencia-digital)$/i

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** Minúsculas e sem acentos, só para comparar com as listas de palavras. */
function foldName(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/&/g, ' e ')
    .replace(/[()]/g, ' ')
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .trim()
}

/** Um rótulo genérico pode guiar a navegação, mas não confirma um nome. */
export function modelNameFromLabel(brand: string, label: string): string {
  const brandWords = new RegExp(`\\b${escapeRegExp(brand)}\\b`, 'gi')
  const text = label
    .replace(/\s+/g, ' ')
    .trim()
    .replace(NAME_CTA, '')
    .replace(brandWords, '')
    .replace(/^\s*(novo|nova)\s+/i, '')
    .replace(/\s+/g, ' ')
    .trim()
  return text && !NAME_GENERIC.test(foldName(text)) ? text : ''
}

/**
 * Nome de trabalho para a descoberta: usa o rótulo ou tenta o slug quando o
 * link é genérico. O resultado de um slug não comprova o nome comercial.
 */
export function modelNameFromLink(brand: string, link: { url: string; text: string }): string {
  const name = modelNameFromLabel(brand, link.text)
  if (name) return name

  const segments = new URL(link.url).pathname.split('/').filter(Boolean)
  const cleanSegment = (segment: string) =>
    decodeURIComponent(segment)
      .replace(/\.(html?|php|aspx?)$/i, '')
      .replace(/-\d+$/, '')

  let last = segments.pop() ?? ''
  if (NAME_AUXILIARY.test(cleanSegment(last))) last = segments.pop() ?? last

  const slugName = cleanSegment(last)
    .replace(new RegExp(`^${escapeRegExp(brand)}[-_ ]+`, 'i'), '')
    .replace(/[-_]+/g, ' ')
    .replace(NAME_SLUG_NOISE, '')
    .trim()

  if (!slugName || foldName(slugName) === foldName(brand)) return ''
  return NAME_GENERIC.test(foldName(slugName)) ? '' : slugName
}

/** Compara dois catálogos pelo URL absoluto. */
export function diffCatalogLinks(
  previous: DiscoveredLink[],
  current: DiscoveredLink[],
): { added: DiscoveredLink[]; removed: DiscoveredLink[] } {
  const before = new Set(previous.map((link) => link.url))
  const after = new Set(current.map((link) => link.url))

  return {
    added: current.filter((link) => !before.has(link.url)),
    removed: previous.filter((link) => !after.has(link.url)),
  }
}

function pathStems(url: string): string[] {
  try {
    return new URL(url)
      .pathname.split('/')
      .filter(Boolean)
      .map((segment) => segment.replace(/\.(html?|php|aspx?)$/i, ''))
  } catch {
    return []
  }
}

function isAuxiliaryStem(stem: string): boolean {
  return NAME_AUXILIARY.test(stem) || /^(dados-tecnicos|ofertas?|offers?|design|desempenho|model-hub(?:\..+)?)$/i.test(stem)
}

/**
 * Remove páginas de listagem intermédias (série BMW, etc.).
 * Mantém o hub do modelo (`john-cooper-works.html`, `mini-aceman.html`)
 * quando os filhos são só páginas auxiliares desse modelo.
 */
export function dropListingPages(links: DiscoveredLink[]): DiscoveredLink[] {
  const paths = links.map((link) => pathStems(link.url))

  return links.filter((_, index) => {
    const segments = paths[index]
    const hasForeignDescendant = paths.some((other, otherIndex) => {
      if (otherIndex === index || other.length <= segments.length) return false
      if (!segments.every((segment, position) => other[position] === segment)) return false
      const extra = other[segments.length] ?? ''
      return Boolean(extra) && !isAuxiliaryStem(extra)
    })
    return !hasForeignDescendant
  })
}

/**
 * Pontua um link para uma pesquisa. -1 = descartado.
 * Quanto mais tokens da pesquisa aparecerem no texto/URL, melhor; links mais
 * fundos (páginas de detalhe) valem mais do que a listagem.
 */
export function scoreModelLink(link: DiscoveredLink, query: string): number {
  const tokens = fold(query).split(/[^a-z0-9]+/).filter(Boolean)
  const text = fold(`${link.text} ${link.ariaLabel ?? ''} ${link.id ?? ''}`)
  const url = fold(link.url)
  const haystack = `${text} ${url}`

  if (REJECT_TEXT.test(haystack) || REJECT_URL.test(url)) return -1

  let score = 0
  for (const token of tokens) {
    if (text.includes(token)) score += 12
    else if (url.includes(token)) score += 8
  }

  // Páginas de detalhe têm mais segmentos no caminho.
  try {
    const depth = new URL(link.url).pathname.split('/').filter(Boolean).length
    score += Math.min(depth, 4)
  } catch {
    return -1
  }

  return score
}

/** Ordena os links candidatos, do melhor para o pior, sem os genéricos. */
export function rankModelLinks(links: DiscoveredLink[], query: string): DiscoveredLink[] {
  return links
    .map((link) => ({ link, score: scoreModelLink(link, query) }))
    .filter(({ score }) => score >= 10)
    .sort((a, b) => b.score - a.score || a.link.url.localeCompare(b.link.url))
    .map(({ link }) => link)
}
