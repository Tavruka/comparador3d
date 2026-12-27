/**
 * Descoberta de links através dos sitemaps do site (Node-only, sem browser).
 *
 * Muitos fabricantes bloqueiam a página inicial ou escondem a navegação atrás
 * de JS, mas continuam a publicar sitemaps acessíveis:
 *   robots.txt -> Sitemap: ... -> sitemapindex -> urlset com as páginas.
 * Os URLs são filtrados pelos mesmos critérios do catálogo e ficam em cache.
 */

import { dedupeLinks, isModelDetailLink, isSpecificationsEntry, type DiscoveredLink } from './linkDiscovery'
import { pageRoleFromLink } from './siteTree'
import { cacheGet, cacheSet } from './persistentCache'
import { VehicleServiceError } from './types'

const DEFAULT_TIMEOUT_MS = 20_000
const DEFAULT_MAX_SITEMAPS = 8
const DEFAULT_DELAY_MS = 300
const DEFAULT_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000
const MAX_PAGE_URLS = 5000

export interface SitemapOptions {
  timeoutMs?: number
  /** Máximo de ficheiros de sitemap descarregados. Por omissão: 8. */
  maxSitemaps?: number
  /** Pausa entre descarregamentos, em ms. Por omissão: 300. */
  delayMs?: number
  /** Tempo de vida da cache, em ms. Por omissão: 7 dias. */
  cacheTtlMs?: number
  refresh?: boolean
  signal?: AbortSignal
  fetchImpl?: typeof fetch
  onProgress?: (message: string) => void
}

/** Lê os <loc> de um sitemap e indica se é um índice. */
export function readSitemapLocations(xml: string): { urls: string[]; isIndex: boolean } {
  const isIndex = /<sitemapindex[\s>]/i.test(xml)
  const urls = [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].map((match) =>
    match[1].replace(/&amp;/g, '&'),
  )
  return { urls, isIndex }
}

async function fetchText(
  url: string,
  timeoutMs: number,
  fetchImpl: typeof fetch,
  signal?: AbortSignal,
): Promise<string> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), Math.max(1, timeoutMs))
  const abort = () => controller.abort()
  if (signal?.aborted) controller.abort()
  else signal?.addEventListener('abort', abort, { once: true })

  try {
    const response = await fetchImpl(url, {
      headers: {
        Accept: 'text/plain, application/xml, text/xml',
        'User-Agent': 'Mozilla/5.0 (compatible; comparador-3d/1.0)',
      },
      signal: controller.signal,
    })
    if (!response.ok) {
      throw new VehicleServiceError(`Resposta ${response.status} de ${url}.`, { provider: 'sitemap' })
    }
    return await response.text()
  } catch (error) {
    if (error instanceof VehicleServiceError) throw error
    const aborted = (error as { name?: string } | null)?.name === 'AbortError'
    throw new VehicleServiceError(
      aborted ? `${url} não respondeu em ${timeoutMs} ms.` : `Falha ao pedir ${url}.`,
      { provider: 'sitemap', cause: error },
    )
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', abort)
  }
}

/** Sitemaps declarados no robots.txt (ou os caminhos habituais). */
async function sitemapEntries(
  origin: string,
  timeoutMs: number,
  fetchImpl: typeof fetch,
  signal?: AbortSignal,
  onProgress?: (message: string) => void,
): Promise<string[]> {
  try {
    const robots = await fetchText(`${origin}/robots.txt`, timeoutMs, fetchImpl, signal)
    const declared = [...robots.matchAll(/^\s*sitemap:\s*(\S+)/gim)].map((match) => match[1])
    if (declared.length) return declared
  } catch (error) {
    onProgress?.(`robots.txt indisponível (${(error as Error).message}); a tentar /sitemap.xml.`)
  }
  return [`${origin}/sitemap.xml`, `${origin}/sitemap_index.xml`]
}

/** Só os sitemaps do idioma/mercado português, se houver essa distinção. */
function preferPortugueseSitemaps(urls: string[]): string[] {
  const portuguese = urls.filter((url) => /pt|portugal/i.test(url))
  return portuguese.length ? portuguese : urls
}

/**
 * Explora os sitemaps de `startUrl` e devolve os links de modelos encontrados.
 * Nunca lança por um sitemap individual falhar; devolve [] se não houver nada.
 */
export async function discoverSitemapLinks(
  startUrl: string,
  options: SitemapOptions = {},
): Promise<DiscoveredLink[]> {
  let start: URL
  try {
    start = new URL(startUrl)
  } catch {
    throw new VehicleServiceError(`URL inválido: ${startUrl}`, { provider: 'sitemap' })
  }
  if (start.protocol !== 'http:' && start.protocol !== 'https:') {
    throw new VehicleServiceError('O URL tem de ser http(s).', { provider: 'sitemap' })
  }

  const {
    timeoutMs = DEFAULT_TIMEOUT_MS,
    maxSitemaps = DEFAULT_MAX_SITEMAPS,
    delayMs = DEFAULT_DELAY_MS,
    cacheTtlMs = DEFAULT_CACHE_TTL_MS,
    refresh = false,
    signal,
    fetchImpl = fetch,
    onProgress,
  } = options

  const origin = start.origin
  const cacheKey = `sitemap-links|${origin}|m${maxSitemaps}|tree1`
  if (!refresh && cacheTtlMs > 0) {
    const cached = await cacheGet<DiscoveredLink[]>(cacheKey, cacheTtlMs)
    if (cached) {
      onProgress?.(`Sitemaps em cache: ${cached.length} links.`)
      return cached
    }
  }

  const queue = await sitemapEntries(origin, timeoutMs, fetchImpl, signal, onProgress)
  const visited = new Set<string>()
  const pageUrls: string[] = []
  let downloaded = 0

  while (queue.length && downloaded < maxSitemaps) {
    if (signal?.aborted) break
    const url = queue.shift() as string
    if (visited.has(url)) continue
    visited.add(url)

    if (downloaded > 0 && delayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, delayMs))
    }
    downloaded++
    onProgress?.(`Sitemap ${downloaded}/${maxSitemaps}: ${url}`)

    try {
      const xml = await fetchText(url, timeoutMs, fetchImpl, signal)
      const { urls, isIndex } = readSitemapLocations(xml)

      if (isIndex) {
        queue.push(...preferPortugueseSitemaps(urls.filter((child) => !visited.has(child))))
      } else {
        pageUrls.push(...urls.filter((page) => page.startsWith(origin)))
        if (pageUrls.length >= MAX_PAGE_URLS) break
      }
    } catch (error) {
      onProgress?.(`Sitemap ignorado: ${(error as Error).message}`)
    }
  }

  const links = dedupeLinks(
    pageUrls.slice(0, MAX_PAGE_URLS).map((url) => ({ url, text: '' })),
    origin,
  ).filter((link) => {
    if (isModelDetailLink(link) || isSpecificationsEntry(link)) return true
    const role = pageRoleFromLink(link)
    return role === 'offers' || role === 'design' || role === 'performance' || role === 'versions'
  })

  if (cacheTtlMs > 0) await cacheSet(cacheKey, links)
  onProgress?.(`Sitemaps: ${links.length} links de modelos.`)
  return links
}
