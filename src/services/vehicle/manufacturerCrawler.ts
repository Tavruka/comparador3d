/**
 * Crawler de catálogos oficiais de fabricantes (Node-only).
 *
 * Estratégia:
 *  1. abrir a página principal indicada;
 *  2. recolher links com URL absoluto, texto, id e aria-label, sem repetições;
 *  3. seguir uma única entrada "todos os modelos"/"gama", se existir;
 *  4. pontuar os links pelos tokens da pesquisa e entrar nos detalhes dos
 *     melhores candidatos, extraindo o máximo de informação de cada um;
 *  5. guardar cada ficha em cache persistente para não repetir browser/LLM.
 */

import { openCrawlerBrowser, type CrawlerPage } from './crawlerBrowser'
import {
  catalogBasePath,
  dedupeLinks,
  diffCatalogLinks,
  dropListingPages,
  isAllModelsEntry,
  isListingUrl,
  isModelDetailLink,
  isSpecificationsEntry,
  isVersionUrl,
  normalizeLinkUrl,
  rankModelLinks,
  type DiscoveredLink,
} from './linkDiscovery'
import {
  detectVersionsFromHints,
  detectVersionsFromText,
  inferSpecificationsUrl,
  pageRoleFromLink,
  pickSpecificationsLink,
  type HtmlVersionHint,
  type SiteTreePage,
  type SiteTreeVersion,
} from './siteTree'
import { imageCandidates } from './imageCandidates'
import { readPageImages } from './readPageImages'
import { extractJsonWithLlm, type LlmOptions } from './llmClient'
import { mergeVehicleData } from './mergeVehicleData'
import { isSameManufacturerSite } from './manufacturerSources'
import { foldText, hasMeasuredDimensions, inferFuelType, normalizeVehicleData } from './normalizer'
import { cacheGet, cacheSet, cacheSetText } from './persistentCache'
import {
  DEFAULT_BACKOFF_BASE_MS,
  DEFAULT_BACKOFF_MAX_MS,
  DEFAULT_JITTER_RATIO,
  DEFAULT_PAGE_DELAY_MS,
  DEFAULT_RETRIES,
  DEFAULT_SETTLE_MS,
  backoffDelay,
  classifyNavigation,
  jitteredDelay,
  resolvePacing,
  sleep,
  type PacingOptions,
} from './crawlPacing'
import {
  extractedVehicleSchema,
  parseSourceUrl,
  specsInstruction,
  trimPageContent,
  vehicleFromText,
} from './stagehandScraper'
import { VehicleServiceError, type VehicleData } from './types'

const DEFAULT_TIMEOUT_MS = 90_000
const DEFAULT_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000

export interface CrawlVehicleOptions extends PacingOptions {
  /** Número máximo de fichas de detalhe visitadas. Por omissão: 3. */
  maxModels?: number
  extractor?: 'auto' | 'text' | 'llm'
  llm?: LlmOptions
  timeoutMs?: number
  headless?: boolean
  /** Reduz cada página ao conteúdo principal. Por omissão: true. */
  trimPage?: boolean
  /** Tempo de vida da cache em disco, em ms. Por omissão: 7 dias. */
  cacheTtlMs?: number
  /**
   * Máximo de caracteres de texto guardados por página em
   * `.cache/vehicle-text/`; 0 desativa o arquivo. Por omissão: 500000.
   */
  maxTextChars?: number
  /** Recolher os URLs das imagens de cada página. Por omissão: true. */
  collectImages?: boolean
  /**
   * Ignora a cache na leitura e volta a abrir as páginas (o resultado fresco
   * substitui a entrada em cache). Útil na recolha diária/forçada.
   */
  refresh?: boolean
  /** Reabre entradas em cache sem medidas reais (incompletas/junk). */
  refreshIncomplete?: boolean
  /** Sessão de browser já aberta (ex.: uma por marca no lote de fichas). */
  session?: CrawlerSession
  /**
   * Cria a sessão de browser só quando for preciso abrir uma página (cache
   * miss). O lote usa isto para partilhar um único browser por marca.
   */
  createSession?: () => Promise<CrawlerSession>
  signal?: AbortSignal
  onProgress?: (message: string) => void
}

interface CachedVehicle {
  vehicle: VehicleData
  complete: boolean
  /** Texto usado na extração (formato antigo, dentro do JSON). */
  rawText?: string
  /** Ficheiro com o texto completo da página, para análise local. */
  rawTextFile?: string
  /** URLs absolutos das imagens da página (para reconstrução multiview). */
  imageUrls?: string[]
  /** Página que forneceu as medidas (ficha técnica, quando foi lida). */
  sourceUrl?: string
  /** Visão geral do modelo, pai da ficha técnica. */
  parentUrl?: string
  specificationsUrl?: string
  specsVisited?: boolean
  versions?: SiteTreeVersion[]
  pages?: SiteTreePage[]
}

/** Resultado público do crawler, incluindo as imagens descobertas na página. */
export type CrawledVehicleData = VehicleData & {
  imageUrls?: string[]
  sourceUrl?: string
  parentUrl?: string
  specificationsUrl?: string
  versions?: SiteTreeVersion[]
}

const DEFAULT_MAX_TEXT_CHARS = 500_000

interface NetworkSnapshot {
  /** Corpos JSON apanhados durante a navegação (APIs escondidas). */
  jsonTexts: string[]
  /** PDFs pedidos pela página. */
  pdfUrls: string[]
}

/** Observa respostas JSON e PDFs enquanto a página navega. */
async function captureNetwork(
  page: CrawlerPage,
  maxJson = 12,
): Promise<{ snapshot: () => NetworkSnapshot; stop: () => Promise<void> }> {
  const jsonTexts: string[] = []
  const pdfUrls = new Set<string>()
  let active = true

  const subscription = await page.onResponse((response) => {
    if (!active || jsonTexts.length >= maxJson) return
    void (async () => {
      try {
        const headers = response.headers()
        const contentType =
          Object.entries(headers).find(([key]) => key.toLowerCase() === 'content-type')?.[1] ?? ''
        const url = response.url()

        if (/\.pdf($|\?)/i.test(url) || /application\/pdf/i.test(contentType)) {
          pdfUrls.add(url)
          return
        }
        if (!/application\/(?:[\w.+-]+\+)?json|text\/json/i.test(contentType)) return

        const text = await response.text()
        if (text.length > 0 && text.length <= 200_000) jsonTexts.push(text)
      } catch {
        // Corpo já indisponível após a navegação: ignora.
      }
    })()
  })

  return {
    snapshot: () => ({ jsonTexts: [...jsonTexts], pdfUrls: [...pdfUrls] }),
    stop: async () => {
      active = false
      await subscription.unsubscribe()
    },
  }
}

/** Tenta ler o texto de um PDF (dependência opcional `pdf-parse`). */
async function readPdfText(url: string, timeoutMs: number): Promise<string | null> {
  try {
    const moduleName = 'pdf-parse'
    const { default: pdf } = (await import(moduleName)) as {
      default: (input: Uint8Array) => Promise<{ text?: string }>
    }
    const response = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) })
    if (!response.ok) return null
    const data = await pdf(new Uint8Array(await response.arrayBuffer()))
    return data.text?.trim() || null
  } catch {
    // Sem a dependência ou PDF sem camada de texto: ignora-se.
    return null
  }
}

const INTERESTING_PDF = /(brochur|catalog|preco|price|dados|ficha|technical|spec|gama|range|equipament)/i

/** Junta à página o que estava escondido em JSON e PDFs. */
async function hiddenContext(network: NetworkSnapshot, timeoutMs: number): Promise<string> {
  const parts: string[] = []

  if (network.jsonTexts.length) {
    parts.push(`[RESPOSTAS JSON DA PÁGINA]\n${network.jsonTexts.join('\n').slice(0, 150_000)}`)
  }

  const pdfUrl = network.pdfUrls.find((url) => INTERESTING_PDF.test(url))
  if (pdfUrl) {
    const text = await readPdfText(pdfUrl, timeoutMs)
    if (text) parts.push(`[PDF ${pdfUrl}]\n${text.slice(0, 150_000)}`)
  }

  return parts.join('\n\n')
}

interface ReadOptions {
  extractor: 'auto' | 'text' | 'llm'
  llm: LlmOptions
  timeoutMs: number
  trimPage: boolean
  /** Máximo de caracteres arquivados por página; 0 desativa. Por omissão: 500000. */
  maxTextChars?: number
  /** Recolher URLs de imagens da página. Por omissão: true. */
  collectImages?: boolean
  onProgress?: (message: string) => void
}

const MAX_IMAGES = 200

/** Galeria da página, incluindo imagens lazy-load e pistas da vista no alt/URL. */
async function collectImageUrls(page: CrawlerPage): Promise<string[]> {
  const images = await readPageImages(page)
  return imageCandidates(images, await page.url()).map((image) => image.url).slice(0, MAX_IMAGES)
}

/** Recolhe os anchors da página como links absolutos e únicos. */
async function collectLinks(page: CrawlerPage): Promise<DiscoveredLink[]> {
  const pageUrl = await page.url()
  const raw = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLAnchorElement>('a[href]')].map((anchor) => ({
      url: anchor.href, // sempre absoluto, nunca o caminho relativo
      text: (anchor.textContent ?? '').replace(/\s+/g, ' ').trim(),
      id: anchor.id || undefined,
      ariaLabel: anchor.getAttribute('aria-label') ?? undefined,
    })),
  )
  return dedupeLinks(raw, pageUrl)
}

/** Selectores, separadores e links de versão visíveis na ficha técnica. */
async function collectVersionHints(page: CrawlerPage): Promise<HtmlVersionHint[]> {
  return page.evaluate(() => {
    const hints: Array<{ name: string; url?: string; value?: string }> = []
    for (const select of document.querySelectorAll('select')) {
      for (const option of select.options) {
        const name = (option.textContent ?? '').replace(/\s+/g, ' ').trim()
        if (!name) continue
        const value = option.value || undefined
        const url = value && /^https?:/i.test(value) ? value : undefined
        hints.push({ name, value, url })
      }
    }
    for (const node of document.querySelectorAll('[role="tab"], [role="option"], [data-model], [data-version]')) {
      const name = (node.textContent ?? '').replace(/\s+/g, ' ').trim()
      if (!name) continue
      const href = (node as HTMLAnchorElement).href
      hints.push({ name, url: href || undefined })
    }
    for (const anchor of document.querySelectorAll<HTMLAnchorElement>('a[href]')) {
      const href = anchor.href
      const name = (anchor.textContent ?? '').replace(/\s+/g, ' ').trim()
      if (/\.bmw($|\?)/i.test(href) || /(?:edrive|xdrive|sdrive)\s*\d/i.test(name)) {
        hints.push({ name: name || href, url: href })
      }
    }
    return hints
  })
}

function pagesFromLinks(links: DiscoveredLink[], parent: string): SiteTreePage[] {
  return links
    .filter((link) => {
      const role = pageRoleFromLink(link)
      return role !== 'overview' || isVersionUrl(link.url) || isSpecificationsEntry(link)
    })
    .map((link) => ({
      role: pageRoleFromLink(link),
      url: link.url,
      text: link.text,
      parent,
    }))
}

function findSpecificationsLink(links: DiscoveredLink[], currentUrl: string): DiscoveredLink | undefined {
  return pickSpecificationsLink(links, currentUrl) as DiscoveredLink | undefined
}

/** Lê a página atual com o modo de extração pedido. */
async function readVehicle(
  page: CrawlerPage,
  term: string,
  options: ReadOptions,
  hiddenText = '',
): Promise<CachedVehicle> {
  // Lê o texto completo e as imagens ANTES de reduzir a página: o trim
  // remove img/picture e o arquivo deve ficar com o máximo possível.
  const fullText = await page.evaluate(() => document.body.innerText)
  const imageUrls = options.collectImages === false ? undefined : await collectImageUrls(page)
  if (options.trimPage) await trimPageContent(page)
  const pageText = options.trimPage ? await page.evaluate(() => document.body.innerText) : fullText

  const text = [pageText, hiddenText].filter(Boolean).join('\n\n')
  const archive = [fullText, hiddenText].filter(Boolean).join('\n\n')
  const textCap = options.maxTextChars ?? DEFAULT_MAX_TEXT_CHARS
  const rawTextFile =
    textCap > 0 && archive
      ? await cacheSetText(await page.url(), archive.slice(0, textCap))
      : undefined

  const title = await page.title().catch(() => '')
  const textResult = text ? vehicleFromText(term, text, title) : null

  const wantLlm =
    options.extractor === 'llm' || (options.extractor === 'auto' && !textResult?.complete)

  if (wantLlm && text) {
    try {
      options.onProgress?.('A extrair os detalhes com o modelo…')
      const details = await extractJsonWithLlm(text, specsInstruction(term), extractedVehicleSchema, {
        timeoutMs: options.timeoutMs,
        ...options.llm,
      })

      const issues: string[] = []
      const fuelEstimated = details.fuelType == null
      const vehicle = normalizeVehicleData(
        {
          ...details,
          year: details.year ?? undefined,
          fuelType: details.fuelType ?? inferFuelType(`${details.model} ${term}`),
          ...(fuelEstimated ? { estimated: ['fuelType'] } : {}),
          bodyStyle: details.bodyStyle ?? undefined,
          priceEur: details.priceEur,
          source: 'stagehand',
        },
        issues,
      )
      if (issues.length) options.onProgress?.(`Campos estimados: ${issues.join(' ')}`)

      const complete = Boolean(
        details.dimensions.lengthMm &&
          details.dimensions.widthMm &&
          details.dimensions.heightMm &&
          details.dimensions.wheelbaseMm,
      )
      return { vehicle, complete, rawTextFile, imageUrls }
    } catch (error) {
      if (options.extractor !== 'auto' || !textResult) throw error
      options.onProgress?.(`Modelo indisponível (${(error as Error).message}); extração por texto.`)
    }
  }

  if (!textResult) {
    throw new VehicleServiceError('Não foi possível ler o texto da página.', {
      provider: 'manufacturer',
    })
  }

  options.onProgress?.('A usar a extração por texto (sem LLM).')
  return { vehicle: textResult.vehicle, complete: textResult.complete, rawTextFile, imageUrls }
}

export interface CatalogLink {
  url: string
  text: string
  id?: string
  ariaLabel?: string
}

export interface CatalogOptions extends PacingOptions {
  /** Máximo de páginas de listagem seguidas. Por omissão: 10. */
  maxListingPages?: number
  /**
   * Pausa base entre navegações, em ms, com jitter para não sobrecarregar o
   * site. Por omissão: 3500.
   */
  delayMs?: number
  /** Espera depois de cada navegação até o JS assentar, em ms. Por omissão: 2000. */
  settleMs?: number
  /** Repetições após bloqueio anti-bot (403/429/503/desafio). Por omissão: 2. */
  retries?: number
  timeoutMs?: number
  headless?: boolean
  /** Tempo de vida do catálogo em cache, em ms. Por omissão: 7 dias. */
  cacheTtlMs?: number
  /** Ignora a cache e volta a percorrer o site. */
  refresh?: boolean
  signal?: AbortSignal
  onProgress?: (message: string) => void
}

/** Mudanças detetadas entre duas recolhas do mesmo catálogo. */
export interface CatalogDiff {
  added: string[]
  removed: string[]
  entryChanged: boolean
  previousEntryUrl?: string
  entryUrl?: string
}

interface CatalogLinkRecord extends CatalogLink {
  firstSeenAt: number
  lastSeenAt: number
}

/** Mapa persistente do site: links vistos, quando, e histórico de mudanças. */
export interface CatalogSiteMap {
  host: string
  startUrl: string
  entryUrl?: string
  basePath?: string
  lastRunAt: number
  links: CatalogLinkRecord[]
  history: Array<{ at: number; added: number; removed: number; total: number; entryUrl?: string }>
}

export interface CatalogResult {
  startUrl: string
  links: CatalogLink[]
  fromCache: boolean
  errors: string[]
  /** null quando veio da cache (não houve nova observação). */
  diff: CatalogDiff | null
}

function pageNumber(url: string): number | null {
  const match = /[?&]page=(\d+)/i.exec(url)
  return match ? Number(match[1]) : null
}

/** Próxima página da listagem: "seguinte"/"next" ou o menor `page=N` maior que a atual. */
function findNextListingLink(
  pageLinks: DiscoveredLink[],
  currentUrl: string,
  visited: Set<string>,
): DiscoveredLink | undefined {
  const current = pageNumber(currentUrl) ?? 1
  const candidates = pageLinks.filter((link) => {
    if (visited.has(link.url)) return false
    const number = pageNumber(link.url)
    return number == null || number > current
  })

  return (
    candidates.find((link) => /\b(seguinte|next|proxima|proximo)\b/.test(foldText(link.text))) ??
    candidates.find((link) => pageNumber(link.url) != null)
  )
}

export interface CrawlerSessionOptions extends PacingOptions {
  headless?: boolean
  signal?: AbortSignal
  onProgress?: (message: string) => void
}

export interface CrawlerNavigationOptions {
  timeoutMs?: number
  signal?: AbortSignal
  onProgress?: (message: string) => void
}

/**
 * Sessão de browser de uma marca: um único Chromium/Stagehand para todas as
 * páginas (catálogo e fichas), com pausa entre navegações e repetição com
 * recuo quando o site bloqueia (Akamai, Cloudflare, captcha, 403/429/503).
 */
export interface CrawlerSession {
  readonly page: CrawlerPage
  navigate(url: string, options?: CrawlerNavigationOptions): Promise<void>
  close(): Promise<void>
}

export class CrawlerStartupError extends VehicleServiceError {
  constructor(cause: unknown) {
    const detail = cause instanceof Error ? cause.message : String(cause)
    super(`Não foi possível iniciar o Chromium (${process.env.CRAWLER_BROWSER ?? 'stagehand'}): ${detail}`, {
      provider: 'manufacturer', cause,
    })
    this.name = 'CrawlerStartupError'
  }
}

export async function openCrawlerSession(options: CrawlerSessionOptions = {}): Promise<CrawlerSession> {
  const { headless = true, signal, onProgress, ...pacingOptions } = options
  const pacing = resolvePacing(pacingOptions)

  let browser: Awaited<ReturnType<typeof openCrawlerBrowser>>
  try {
    browser = await openCrawlerBrowser(headless)
  } catch (error) {
    throw new CrawlerStartupError(error)
  }
  const { page, close } = browser
  let navigations = 0

  const navigate = async (url: string, navOptions: CrawlerNavigationOptions = {}): Promise<void> => {
    const activeSignal = navOptions.signal ?? signal
    const navOnProgress = navOptions.onProgress ?? onProgress
    const timeoutMs = navOptions.timeoutMs ?? DEFAULT_TIMEOUT_MS
    const maxAttempts = pacing.retries + 1
    let lastReason = ''
    let lastKind: 'blocked' | 'http' | 'navigation' = 'navigation'
    let attemptsUsed = 0

    const wait = async (ms: number): Promise<void> => {
      try {
        await sleep(ms, activeSignal)
      } catch (error) {
        if (activeSignal?.aborted) {
          throw new VehicleServiceError('Navegação cancelada.', { provider: 'manufacturer' })
        }
        throw error
      }
    }

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      attemptsUsed = attempt
      if (activeSignal?.aborted) {
        throw new VehicleServiceError('Navegação cancelada.', { provider: 'manufacturer' })
      }

      // Pausa entre páginas; numa repetição já se esperou o recuo (backoff).
      if (navigations > 0 && attempt === 1 && pacing.delayMs > 0) {
        await wait(jitteredDelay(pacing.delayMs, { jitterRatio: pacing.jitterRatio }))
      }
      navigations++

      let status: number | null = null
      let headers: Record<string, string> = {}
      let navigationError: unknown = null
      try {
        const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: timeoutMs })
        if (response) {
          status = response.status()
          headers = response.headers()
        }
      } catch (error) {
        navigationError = error
      }
      if (activeSignal?.aborted) {
        throw new VehicleServiceError('Navegação cancelada.', { provider: 'manufacturer' })
      }

      let text = ''
      if (!navigationError) {
        try {
          text = await page.evaluate(() => document.body?.innerText ?? '')
        } catch {
          // Página sem body legível: o estado HTTP decide.
        }
      }

      const verdict = classifyNavigation({ status, text, headers, error: navigationError })
      if (verdict.ok) {
        if (pacing.settleMs > 0) await wait(pacing.settleMs)
        return
      }

      lastKind = verdict.kind === 'ok' ? 'navigation' : verdict.kind
      lastReason =
        verdict.reason ?? (verdict.kind === 'http' ? `HTTP ${status ?? '?'}` : 'erro de navegação')
      if (!verdict.retryable || attempt >= maxAttempts) break

      const waitMs = backoffDelay(attempt, pacing.backoffBaseMs, pacing.backoffMaxMs)
      const label = verdict.kind === 'blocked' ? 'Bloqueio anti-bot' : 'Falha ao abrir'
      navOnProgress?.(
        `${label} em ${url} (${lastReason}); tentativa ${attempt + 1}/${maxAttempts} dentro de ${(waitMs / 1000).toFixed(1)} s…`,
      )
      await wait(waitMs)
    }

    if (activeSignal?.aborted) {
      throw new VehicleServiceError('Navegação cancelada.', { provider: 'manufacturer' })
    }

    if (lastKind === 'blocked') {
      throw new VehicleServiceError(
        `Bloqueado por anti-bot em ${url} (${lastReason}); ${attemptsUsed} tentativa(s) sem sucesso.`,
        { provider: 'manufacturer' },
      )
    }

    throw new VehicleServiceError(
      `Falha ao abrir ${url} (${lastReason}); ${attemptsUsed} tentativa(s) sem sucesso.`,
      { provider: 'manufacturer' },
    )
  }

  return { page, navigate, close }
}

/**
 * Constrói (e guarda em cache) o catálogo de links de modelos de um fabricante.
 *
 * Começa na página principal, segue a entrada de gama e percorre as páginas de
 * listagem com pausa entre pedidos. Não abre as páginas de detalhe de cada
 * modelo. Devolve os links absolutos, únicos e já filtrados.
 */
export async function discoverCatalogLinks(
  startUrl: string,
  options: CatalogOptions = {},
): Promise<CatalogResult> {
  const start = parseSourceUrl(startUrl)

  const {
    maxListingPages = 10,
    delayMs = DEFAULT_PAGE_DELAY_MS,
    settleMs = DEFAULT_SETTLE_MS,
    retries = DEFAULT_RETRIES,
    backoffBaseMs = DEFAULT_BACKOFF_BASE_MS,
    backoffMaxMs = DEFAULT_BACKOFF_MAX_MS,
    jitterRatio = DEFAULT_JITTER_RATIO,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    headless = true,
    cacheTtlMs = DEFAULT_CACHE_TTL_MS,
    refresh = false,
    signal,
    onProgress,
  } = options

  const cacheKey = `catalog|${start}|p${maxListingPages}`
  if (!refresh && cacheTtlMs > 0) {
    const cached = (await cacheGet<CatalogLink[]>(cacheKey, cacheTtlMs))
      ?.filter((link) => isSameManufacturerSite(link.url, start))
    if (cached?.length) {
      onProgress?.(`Catálogo em cache: ${cached.length} links.`)
      return { startUrl: start, links: cached, fromCache: true, errors: [], diff: null }
    }
  }

  const errors: string[] = []
  let session: CrawlerSession | undefined

  try {
    session = await openCrawlerSession({
      headless,
      delayMs,
      settleMs,
      retries,
      backoffBaseMs,
      backoffMaxMs,
      jitterRatio,
      signal,
      onProgress,
    })
    const page = session.page
    const navigate = async (url: string): Promise<void> => {
      await session!.navigate(url, { timeoutMs })
      if (!isSameManufacturerSite(await page.url(), start)) {
        throw new VehicleServiceError('A página da gama redirecionou para fora do site da marca.', { provider: 'manufacturer' })
      }
    }
    const officialLinks = async () => (await collectLinks(page)).filter((link) => isSameManufacturerSite(link.url, start))

    onProgress?.(`A abrir a página principal ${start}…`)
    await navigate(start)
    const allLinks: DiscoveredLink[] = []
    let pageLinks = await officialLinks()
    allLinks.push(...pageLinks)

    if (signal?.aborted) throw new VehicleServiceError('Catálogo cancelado.', { provider: 'manufacturer' })

    const startNormalized = normalizeLinkUrl(start, start)
    const entries = pageLinks.filter(
      (link) =>
        isAllModelsEntry(link) &&
        link.url !== startNormalized, // ignora entradas que são a própria página (#models)
    )
    const entry = entries.find((link) => isListingUrl(link.url)) ?? entries[0]
    const basePath = entry ? catalogBasePath(entry.url) : undefined
    const visited = new Set([start])
    let currentUrl = start

    if (entry && entry.url !== start) {
      onProgress?.(`A abrir a entrada de gama: ${entry.url}`)
      await navigate(entry.url)
      visited.add(entry.url)
      currentUrl = entry.url
      pageLinks = await officialLinks()
      allLinks.push(...pageLinks)
    }

    for (let pageIndex = 2; pageIndex <= maxListingPages; pageIndex++) {
      if (signal?.aborted) break
      const next = findNextListingLink(pageLinks, currentUrl, visited)
      if (!next) break

      onProgress?.(`A abrir a listagem ${next.url}…`)
      await navigate(next.url)
      visited.add(next.url)
      currentUrl = next.url
      pageLinks = await officialLinks()
      allLinks.push(...pageLinks)
    }

    const discovered = dedupeLinks(allLinks, start)
    let links = dropListingPages(discovered.filter((link) => isModelDetailLink(link, basePath)))
    if (!links.length && basePath) {
      // Alguns sites têm os modelos fora do caminho da listagem (ex: /polo/...).
      onProgress?.('Nenhum modelo sob a entrada de gama; a tentar sem prefixo…')
      links = dropListingPages(discovered.filter((link) => isModelDetailLink(link)))
    }

    if (!links.length) {
      return { startUrl: start, links, fromCache: false, errors, diff: null }
    }

    let diff: CatalogDiff | null = null
    if (cacheTtlMs > 0) {
      // Mapa do site: o que já vimos, quando, e o histórico de mudanças.
      const mapKey = `sitemap|${new URL(start).host}`
      const previous = await cacheGet<CatalogSiteMap>(mapKey, 365 * 24 * 60 * 60 * 1000)
      const previousLinks: DiscoveredLink[] = (previous?.links ?? []).map(
        ({ url, text, id, ariaLabel }) => ({ url, text, id, ariaLabel }),
      )
      const { added, removed } = diffCatalogLinks(previousLinks, links)
      const entryUrl = entry?.url

      diff = {
        added: added.map((link) => link.url),
        removed: removed.map((link) => link.url),
        entryChanged: Boolean(previous?.entryUrl && entryUrl && previous.entryUrl !== entryUrl),
        previousEntryUrl: previous?.entryUrl,
        entryUrl,
      }

      const now = Date.now()
      const previousRecords = new Map((previous?.links ?? []).map((record) => [record.url, record]))
      const map: CatalogSiteMap = {
        host: new URL(start).host,
        startUrl: start,
        entryUrl,
        basePath,
        lastRunAt: now,
        links: links.map((link) => ({
          ...link,
          firstSeenAt: previousRecords.get(link.url)?.firstSeenAt ?? now,
          lastSeenAt: now,
        })),
        history: [
          ...(previous?.history ?? []),
          { at: now, added: added.length, removed: removed.length, total: links.length, entryUrl },
        ].slice(-50),
      }

      await cacheSet(mapKey, map)
      await cacheSet(cacheKey, links)
    }

    onProgress?.(
      `Catálogo recolhido: ${links.length} links válidos` +
        (diff ? ` (+${diff.added.length}/-${diff.removed.length}).` : '.'),
    )
    return { startUrl: start, links, fromCache: false, errors, diff }
  } catch (error) {
    if (error instanceof VehicleServiceError) throw error
    const detail = error instanceof Error ? error.message : String(error)
    throw new VehicleServiceError(`Falha ao percorrer o catálogo do fabricante: ${detail}`, {
      provider: 'manufacturer',
      cause: error,
    })
  } finally {
    await session?.close().catch(() => undefined)
  }
}

interface VisitOptions extends ReadOptions {
  cacheTtlMs: number
  /** Ignora a cache na leitura (mesmo dentro do TTL). */
  refresh?: boolean
  /** Reabre entradas em cache sem medidas reais (incompletas/junk). */
  refreshIncomplete?: boolean
}

const DEFAULT_SCRAPE_OPTIONS = {
  extractor: 'auto' as const,
  llm: {} as LlmOptions,
  timeoutMs: DEFAULT_TIMEOUT_MS,
  trimPage: true,
  cacheTtlMs: DEFAULT_CACHE_TTL_MS,
  maxTextChars: DEFAULT_MAX_TEXT_CHARS,
  // Desligado por direitos de autor: a app não usa nem mostra imagens de fabricantes.
  collectImages: false,
  refresh: false,
  refreshIncomplete: false,
}

/** Opções por omissão + as passadas, já no formato interno de visita. */
function visitOptionsFor(options: CrawlVehicleOptions): VisitOptions {
  const {
    extractor = DEFAULT_SCRAPE_OPTIONS.extractor,
    llm = DEFAULT_SCRAPE_OPTIONS.llm,
    timeoutMs = DEFAULT_SCRAPE_OPTIONS.timeoutMs,
    trimPage = DEFAULT_SCRAPE_OPTIONS.trimPage,
    cacheTtlMs = DEFAULT_SCRAPE_OPTIONS.cacheTtlMs,
    maxTextChars = DEFAULT_SCRAPE_OPTIONS.maxTextChars,
    collectImages = DEFAULT_SCRAPE_OPTIONS.collectImages,
    refresh = DEFAULT_SCRAPE_OPTIONS.refresh,
    refreshIncomplete = DEFAULT_SCRAPE_OPTIONS.refreshIncomplete,
    onProgress,
  } = options
  return {
    extractor,
    llm,
    timeoutMs,
    trimPage,
    cacheTtlMs,
    maxTextChars,
    collectImages,
    refresh,
    refreshIncomplete,
    onProgress,
  }
}

function modelCacheKey(url: string, options: VisitOptions): string {
  return `crawl|${url}|${options.extractor}|${options.llm.model ?? ''}|${options.trimPage ? 'trim' : 'full'}|fuel-v2`
}

/**
 * Ficha já guardada em cache e ainda utilizável (tem texto e imagens quando
 * pedidos). Devolve `undefined` se não existir, tiver expirado ou estiver
 * incompleta; com `refresh: true` ignora sempre a cache.
 */
async function readCachedVehicle(url: string, options: VisitOptions): Promise<CrawledVehicleData | undefined> {
  if (options.refresh || options.cacheTtlMs <= 0) return undefined
  const cached = await cacheGet<CachedVehicle>(modelCacheKey(url, options), options.cacheTtlMs)
  if (!cached) return undefined
  const wantsText = (options.maxTextChars ?? DEFAULT_MAX_TEXT_CHARS) > 0
  const hasText = !wantsText || Boolean(cached.rawTextFile || cached.rawText)
  const hasImages = options.collectImages === false || Boolean(cached.imageUrls?.length)
  if (!hasText || !hasImages) return undefined
  if (options.refreshIncomplete && !hasMeasuredDimensions(cached.vehicle)) return undefined
  if (!cached.specsVisited) return undefined
  options.onProgress?.(`A usar cache para ${url}`)
  return {
    ...cached.vehicle,
    imageUrls: cached.imageUrls,
    sourceUrl: cached.sourceUrl,
    parentUrl: cached.parentUrl,
    specificationsUrl: cached.specificationsUrl,
    versions: cached.versions,
  }
}

/**
 * Visita a visão geral e entra sempre na ficha técnica, mesmo quando a
 * visão geral já tem comprimento/largura/altura. As versões do selector
 * ficam registadas; o URL da ficha lida é o `sourceUrl`.
 */
async function visitModel(
  session: CrawlerSession,
  url: string,
  term: string,
  options: VisitOptions,
): Promise<CachedVehicle> {
  const key = modelCacheKey(url, options)
  const cached = options.refresh || options.cacheTtlMs <= 0 ? null : await cacheGet<CachedVehicle>(key, options.cacheTtlMs)
  if (cached) {
    const wantsText = (options.maxTextChars ?? DEFAULT_MAX_TEXT_CHARS) > 0
    const hasText = !wantsText || cached.rawTextFile || cached.rawText
    const wantsImages = options.collectImages !== false
    const hasImages = !wantsImages || Boolean(cached.imageUrls?.length)
    const usable = !options.refreshIncomplete || hasMeasuredDimensions(cached.vehicle)
    if (hasText && hasImages && usable && cached.specsVisited) {
      options.onProgress?.(`A usar cache para ${url}`)
      return cached
    }
    // Entrada antiga sem texto/imagens, sem visita à ficha técnica, ou incompleta: volta a abrir.
  }

  const page = session.page
  options.onProgress?.(`A entrar nos detalhes de ${url}…`)
  const capture = await captureNetwork(page)
  let result: CachedVehicle
  let detailLinks: DiscoveredLink[]
  let overviewText = ''
  let actualOverviewUrl = url
  try {
    await session.navigate(url, { timeoutMs: options.timeoutMs, onProgress: options.onProgress })
    actualOverviewUrl = await page.url()
    if (!isSameManufacturerSite(actualOverviewUrl, url)) {
      throw new VehicleServiceError('A página do modelo redirecionou para fora do site da marca.', { provider: 'manufacturer' })
    }
    const hidden = await hiddenContext(capture.snapshot(), options.timeoutMs)

    // Recolher antes de reduzir a página (o trim remove os links).
    detailLinks = (await collectLinks(page)).filter((link) => isSameManufacturerSite(link.url, url))
    overviewText = await page.evaluate(() => document.body?.innerText ?? '').catch(() => '')
    result = await readVehicle(page, term, options, hidden)
    result.parentUrl = url
    result.sourceUrl = actualOverviewUrl
    result.pages = pagesFromLinks(detailLinks, url)
  } finally {
    await capture.stop()
  }

  const overviewUrl = normalizeLinkUrl(actualOverviewUrl, url) ?? actualOverviewUrl
  const onSpecifications = isSpecificationsEntry({ url: overviewUrl, text: '' })
  const specsEntry = findSpecificationsLink(detailLinks, overviewUrl)
  const inferredSpecs = !specsEntry && !onSpecifications ? inferSpecificationsUrl(overviewUrl) : null
  const specsUrl = specsEntry?.url ?? inferredSpecs
  let versions: SiteTreeVersion[] = detectVersionsFromText(overviewText, {
    pageUrl: actualOverviewUrl,
    specificationsUrl: specsUrl,
  })

  // A ficha técnica é visitada mesmo quando a visão geral já tem medidas.
  if (specsUrl && specsUrl !== overviewUrl) {
    options.onProgress?.(`A abrir a ficha técnica: ${specsUrl}`)
    const specsCapture = await captureNetwork(page)
    try {
      await session.navigate(specsUrl, { timeoutMs: options.timeoutMs, onProgress: options.onProgress })
      const actualSpecsUrl = await page.url()
      if (!isSameManufacturerSite(actualSpecsUrl, url)) {
        throw new VehicleServiceError('Os dados técnicos redirecionaram para fora do site da marca.', { provider: 'manufacturer' })
      }
      const hidden = await hiddenContext(specsCapture.snapshot(), options.timeoutMs)
      const specsLinks = await collectLinks(page)
      const hints = await collectVersionHints(page)
      const specsText = await page.evaluate(() => document.body?.innerText ?? '').catch(() => '')
      const detailed = await readVehicle(page, term, options, hidden)
      versions = [
        ...versions,
        ...detectVersionsFromHints(hints, actualSpecsUrl),
        ...detectVersionsFromText(specsText, {
          pageUrl: actualSpecsUrl,
          specificationsUrl: specsUrl,
        }),
      ]
      result.pages = [...(result.pages ?? []), ...pagesFromLinks(specsLinks, url)]
      result = {
        ...detailed,
        vehicle: mergeVehicleData(result.vehicle, detailed.vehicle),
        complete: result.complete || detailed.complete,
        rawTextFile: detailed.rawTextFile ?? result.rawTextFile,
        rawText: detailed.rawText ?? result.rawText,
        imageUrls: [...new Set([...(result.imageUrls ?? []), ...(detailed.imageUrls ?? [])])],
        sourceUrl: actualSpecsUrl,
        parentUrl: url,
        specificationsUrl: specsUrl,
        specsVisited: true,
        pages: result.pages,
      }
    } catch (error) {
      // A visão geral já foi lida: não se perde por a ficha técnica estar bloqueada.
      options.onProgress?.(
        `Não foi possível abrir a ficha técnica (${(error as Error).message}); mantenho a visão geral.`,
      )
      result.specificationsUrl = specsUrl
      result.specsVisited = false
    } finally {
      await specsCapture.stop()
    }
  } else if (onSpecifications) {
    const hints = await collectVersionHints(page).catch(() => [])
    versions = [
      ...versions,
      ...detectVersionsFromHints(hints, actualOverviewUrl),
      ...detectVersionsFromText(overviewText, { pageUrl: actualOverviewUrl, specificationsUrl: actualOverviewUrl }),
    ]
    result.specificationsUrl = actualOverviewUrl
    result.specsVisited = true
  } else {
    result.specsVisited = Boolean(!specsUrl)
    result.specificationsUrl = specsUrl ?? undefined
  }

  const seenVersions = new Map<string, SiteTreeVersion>()
  for (const version of versions) {
    const versionKey = version.name.replace(/\s+/g, ' ').trim().toLowerCase()
    if (!versionKey) continue
    const previous = seenVersions.get(versionKey)
    if (!previous || (!previous.url && version.url)) seenVersions.set(versionKey, version)
  }
  result.versions = [...seenVersions.values()]

  if (options.cacheTtlMs > 0) await cacheSet(key, result)
  return result
}

/**
 * Percorre o catálogo oficial a partir de `startUrl` e devolve a melhor ficha
 * para `query`. Lança `VehicleServiceError` se não houver links ou fichas.
 */
export async function crawlVehicleDetails(
  query: string,
  startUrl: string,
  options: CrawlVehicleOptions = {},
): Promise<VehicleData> {
  const term = query.trim()
  if (!term) {
    throw new VehicleServiceError('Indica a marca e o modelo a pesquisar.', {
      provider: 'manufacturer',
    })
  }
  const start = parseSourceUrl(startUrl)

  const {
    maxModels = 3,
    headless = true,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    delayMs = DEFAULT_PAGE_DELAY_MS,
    settleMs = DEFAULT_SETTLE_MS,
    retries = DEFAULT_RETRIES,
    backoffBaseMs = DEFAULT_BACKOFF_BASE_MS,
    backoffMaxMs = DEFAULT_BACKOFF_MAX_MS,
    jitterRatio = DEFAULT_JITTER_RATIO,
    signal,
    onProgress,
  } = options
  const visitOptions = visitOptionsFor(options)

  const session = await openCrawlerSession({
    headless,
    delayMs,
    settleMs,
    retries,
    backoffBaseMs,
    backoffMaxMs,
    jitterRatio,
    signal,
    onProgress,
  })

  try {
    const page = session.page

    onProgress?.(`A abrir a página principal ${start}…`)
    await session.navigate(start, { timeoutMs })

    let links = await collectLinks(page)

    // Entra uma única vez na listagem de todos os modelos, se existir.
    const entries = links.filter(isAllModelsEntry)
    const entry = entries.find((link) => isListingUrl(link.url)) ?? entries[0]
    if (entry && entry.url !== start) {
      onProgress?.(`A abrir a entrada de gama: ${entry.url}`)
      await session.navigate(entry.url, { timeoutMs })
      links = [...links, ...(await collectLinks(page))]
    }

    const ranked = rankModelLinks(dedupeLinks(links, start), term).slice(
      0,
      Math.max(1, maxModels),
    )
    if (!ranked.length) {
      throw new VehicleServiceError(
        `Não encontrei links de modelos para "${term}" em ${start}.`,
        { provider: 'manufacturer' },
      )
    }

    onProgress?.(`Candidatos: ${ranked.map((link) => link.url).join(' | ')}`)

    let best: CachedVehicle | null = null

    for (const link of ranked) {
      const result = await visitModel(session, link.url, term, visitOptions)
      if (!best || (result.complete && !best.complete)) best = result
      if (best.complete) break
    }

    if (!best) {
      throw new VehicleServiceError(`Não foi possível extrair a ficha de "${term}".`, {
        provider: 'manufacturer',
      })
    }
    return best.vehicle
  } finally {
    await session.close().catch(() => undefined)
  }
}

/**
 * Extrai a ficha de um único modelo (link do catálogo), seguindo a subpágina
 * de dados técnicos quando a visão geral não tem medidas.
 * Reutiliza a cache em disco, por isso repetir é barato.
 */
export async function scrapeModelDetails(
  query: string,
  modelUrl: string,
  options: CrawlVehicleOptions = {},
): Promise<CrawledVehicleData> {
  const term = query.trim()
  if (!term) {
    throw new VehicleServiceError('Indica a marca e o modelo a pesquisar.', {
      provider: 'manufacturer',
    })
  }
  const url = parseSourceUrl(modelUrl)

  const { headless = true } = options
  const visitOptions = visitOptionsFor(options)

  // Uma ficha arquivada pode ser reutilizada sem arrancar o Chrome.
  // Pedir imagens força a recolha normal se a cache ainda não as tiver.
  const cached = await readCachedVehicle(url, visitOptions)
  if (cached) return cached

  // Uma sessão partilhada (uma por marca) não é fechada aqui; sem sessão,
  // abre-se um browser só para esta página e fecha-se no fim.
  let ownedSession: CrawlerSession | undefined
  let session = options.session
  if (!session && options.createSession) session = await options.createSession()
  if (!session) {
    ownedSession = await openCrawlerSession({
      headless,
      delayMs: options.delayMs,
      settleMs: options.settleMs,
      retries: options.retries,
      backoffBaseMs: options.backoffBaseMs,
      backoffMaxMs: options.backoffMaxMs,
      jitterRatio: options.jitterRatio,
      signal: options.signal,
      onProgress: options.onProgress,
    })
    session = ownedSession
  }

  try {
    const result = await visitModel(session, url, term, visitOptions)
    return {
      ...result.vehicle,
      imageUrls: result.imageUrls,
      sourceUrl: result.sourceUrl,
      parentUrl: result.parentUrl,
      specificationsUrl: result.specificationsUrl,
      versions: result.versions,
    }
  } finally {
    await ownedSession?.close().catch(() => undefined)
  }
}
