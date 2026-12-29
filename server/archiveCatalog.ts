/**
 * Arquivo completo por marca: visita cada URL do catálogo (e links encontrados
 * nas páginas) por navegação direta e guarda o texto em `.cache/vehicle-text/`.
 *
 * Não extrai fichas nem publica dados. Serve para garantir onde estão os dados.
 *
 *   npm run dados:arquivar
 *
 * Opcional:
 *   BRANDS="BMW,Kia" CONCURRENCY=6 REFRESH=1 MAX_PAGES_PER_BRAND=600 npm run dados:arquivar
 */
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { openCrawlerSession } from '../src/services/vehicle/manufacturerCrawler'
import { cacheSetText } from '../src/services/vehicle/persistentCache'
import {
  DEFAULT_BACKOFF_BASE_MS,
  DEFAULT_BRAND_DELAY_MS,
  DEFAULT_PAGE_DELAY_MS,
  DEFAULT_RETRIES,
  DEFAULT_SETTLE_MS,
  jitteredDelay,
  sleep,
} from '../src/services/vehicle/crawlPacing'

type CatalogFile = {
  brand: string
  startUrl: string
  links: Array<{ url: string; text?: string }>
  error?: string | null
}

type ArchiveResult = {
  brand: string
  startUrl: string
  visited: number
  saved: number
  skipped: number
  failed: number
  discovered: number
  urls: string[]
  errors: Array<{ url: string; error: string }>
}

const CATALOG_DIR = '.cache/catalog'
const CATALOG_ALL = '.cache/catalog-all.json'
const OUT_DIR = '.cache/archive-pass'

const envNumber = (name: string, fallback: number): number => {
  const raw = process.env[name]
  if (raw == null || raw.trim() === '') return fallback
  const value = Number(raw)
  return Number.isFinite(value) && value >= 0 ? value : fallback
}

function slug(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'marca'
}

function normalizeUrl(raw: string, base?: string): string | null {
  try {
    const url = new URL(raw, base)
    if (!/^https?:$/.test(url.protocol)) return null
    url.hash = ''
    // remove tracking comum
    for (const key of [...url.searchParams.keys()]) {
      if (/^utm_|^gclid$|^fbclid$|^mc_cid$|^mc_eid$/i.test(key)) url.searchParams.delete(key)
    }
    const out = url.toString()
    return out.endsWith('/') && url.pathname !== '/' ? out.slice(0, -1) : out
  } catch {
    return null
  }
}

function hostOf(url: string): string | null {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./, '')
  } catch {
    return null
  }
}

function sameBrandHost(urlHost: string, brandHosts: Set<string>): boolean {
  if (brandHosts.has(urlHost)) return true
  for (const host of brandHosts) {
    if (urlHost === host || urlHost.endsWith(`.${host}`) || host.endsWith(`.${urlHost}`)) return true
  }
  // fallback: same registrable-ish suffix token overlap (kept conservative)
  return false
}

function isSkippableUrl(url: string): boolean {
  return /\.(?:pdf|jpg|jpeg|png|gif|webp|svg|ico|css|js|mjs|map|zip|rar|7z|mp4|mp3|mov|avi|woff2?|ttf|eot)(?:$|\?)/i.test(url)
}

async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    return JSON.parse(await readFile(file, 'utf8')) as T
  } catch {
    return fallback
  }
}

async function loadCatalogs(): Promise<CatalogFile[]> {
  const byBrand = new Map<string, CatalogFile>()
  try {
    const names = (await readdir(CATALOG_DIR)).filter((n) => n.endsWith('.json')).sort()
    for (const name of names) {
      const entry = await readJson<CatalogFile | null>(path.join(CATALOG_DIR, name), null)
      if (entry?.brand) byBrand.set(entry.brand, entry)
    }
  } catch {
    // sem pasta por marca
  }
  if (byBrand.size === 0) {
    const all = await readJson<CatalogFile[]>(CATALOG_ALL, [])
    for (const entry of all) if (entry?.brand) byBrand.set(entry.brand, entry)
  }
  return [...byBrand.values()]
}

async function collectLinksFromPage(page: any, baseUrl: string): Promise<string[]> {
  try {
    const hrefs = (await page.evaluate(() => {
      const out: string[] = []
      for (const el of Array.from(document.querySelectorAll('a[href]'))) {
        const href = (el as HTMLAnchorElement).getAttribute('href') || (el as HTMLAnchorElement).href || ''
        if (href) out.push(href)
      }
      return out
    })) as string[]
    const out: string[] = []
    for (const href of hrefs) {
      const normalized = normalizeUrl(href, baseUrl)
      if (normalized) out.push(normalized)
    }
    return out
  } catch {
    return []
  }
}

const brandsFilter = process.env.BRANDS?.split(',').map((b) => b.trim()).filter(Boolean)
const hostsFilter = process.env.HOSTS?.split(',').map((h) => h.trim().toLowerCase()).filter(Boolean)
const refresh = process.env.REFRESH === '1'
const concurrency = Math.max(1, Math.floor(envNumber('CONCURRENCY', 6)))
const maxPagesPerBrand = Math.max(1, Math.floor(envNumber('MAX_PAGES_PER_BRAND', 600)))
const brandDelayMs = envNumber('BRAND_DELAY_MS', DEFAULT_BRAND_DELAY_MS)
const delayMs = envNumber('DELAY_MS', DEFAULT_PAGE_DELAY_MS)
const settleMs = envNumber('SETTLE_MS', DEFAULT_SETTLE_MS)
const retries = Math.floor(envNumber('RETRIES', DEFAULT_RETRIES))
const backoffBaseMs = envNumber('BACKOFF_MS', DEFAULT_BACKOFF_BASE_MS)
const timeoutMs = envNumber('TIMEOUT_MS', 20_000)

const catalogs = (await loadCatalogs()).filter((entry) => {
  if (brandsFilter?.length && !brandsFilter.includes(entry.brand)) return false
  if (hostsFilter?.length) {
    const host = hostOf(entry.startUrl) ?? ''
    if (!hostsFilter.some((h) => host.includes(h))) return false
  }
  return true
})

await mkdir(OUT_DIR, { recursive: true })

console.log(`Arquivo: ${catalogs.length} marcas, concorrência ${concurrency}, max ${maxPagesPerBrand} páginas/marca, refresh=${refresh}`)

const results = new Array<ArchiveResult>(catalogs.length)
let next = 0
let completed = 0

async function archiveBrand(index: number): Promise<void> {
  const entry = catalogs[index]
  const brand = entry.brand
  const startUrl = entry.startUrl
  const queue: string[] = []
  const seen = new Set<string>()
  const errors: Array<{ url: string; error: string }> = []
  let saved = 0
  let skipped = 0
  let failed = 0
  let discovered = 0

  const brandHosts = new Set<string>()
  const startHost = hostOf(startUrl)
  if (startHost) brandHosts.add(startHost)
  for (const link of entry.links ?? []) {
    const h = hostOf(link.url)
    if (h) brandHosts.add(h)
  }

  const enqueue = (raw: string | undefined | null, base?: string) => {
    const normalized = raw ? normalizeUrl(raw, base) : null
    if (!normalized || seen.has(normalized) || isSkippableUrl(normalized)) return
    const host = hostOf(normalized)
    if (!host || !sameBrandHost(host, brandHosts)) return
    if (seen.size + queue.length >= maxPagesPerBrand) return
    seen.add(normalized)
    queue.push(normalized)
  }

  enqueue(startUrl)
  for (const link of entry.links ?? []) enqueue(link.url, startUrl)

  console.log(`[${index + 1}/${catalogs.length}] ${brand}: ${queue.length} URLs iniciais`)

  const session = await openCrawlerSession({
    headless: true,
    delayMs,
    settleMs,
    retries,
    backoffBaseMs,
    onProgress: (msg) => console.log(`  ${brand}: ${msg}`),
  })

  try {
    while (queue.length > 0) {
      const url = queue.shift()!
      try {
        await session.navigate(url, { timeoutMs, onProgress: (msg) => console.log(`  ${brand}: ${msg}`) })
        const actualUrl = normalizeUrl(await session.page.url()) ?? url
        const text = await session.page.evaluate(() => {
          const title = document.title || ''
          const body = (document.body?.innerText || '').trim()
          return (title ? `${title}\n\n` : '') + body
        })
        if (text && text.trim().length > 40) {
          await cacheSetText(actualUrl, text)
          if (actualUrl !== url) await cacheSetText(url, text)
          saved += 1
        } else {
          skipped += 1
        }

        // Descobrir mais links na própria página (mesmo domínio da marca)
        const hrefs = await collectLinksFromPage(session.page, actualUrl)
        let added = 0
        for (const href of hrefs) {
          const before = queue.length
          // não marcar como seen aqui; enqueue trata
          const normalized = normalizeUrl(href)
          if (!normalized) continue
          if (seen.has(normalized) || isSkippableUrl(normalized)) continue
          const h = hostOf(normalized)
          if (!h || !sameBrandHost(h, brandHosts)) continue
          if (seen.size + queue.length >= maxPagesPerBrand) continue
          seen.add(normalized)
          queue.push(normalized)
          if (queue.length > before) added += 1
        }
        discovered += added
      } catch (error) {
        failed += 1
        errors.push({ url, error: error instanceof Error ? error.message : String(error) })
        console.log(`  ${brand}: erro ${url} :: ${error instanceof Error ? error.message : String(error)}`)
      }

      if ((saved + skipped + failed) % 25 === 0) {
        console.log(`  ${brand}: ${saved} guardadas, ${skipped} vazias, ${failed} falhas, fila ${queue.length}`)
      }
    }
  } finally {
    await session.close().catch(() => undefined)
  }

  const result: ArchiveResult = {
    brand,
    startUrl,
    visited: saved + skipped + failed,
    saved,
    skipped,
    failed,
    discovered,
    urls: [...seen],
    errors: errors.slice(0, 200),
  }
  results[index] = result
  await writeFile(path.join(OUT_DIR, `${slug(brand)}.json`), JSON.stringify(result, null, 2) + '\n', 'utf8')
  completed += 1
  console.log(`[ok] ${brand}: ${saved} guardadas, ${skipped} vazias, ${failed} falhas, ${discovered} links descobertos (${completed}/${catalogs.length})`)
}

await Promise.all(
  Array.from({ length: Math.max(1, Math.min(concurrency, catalogs.length || 1)) }, async () => {
    while (next < catalogs.length) {
      const index = next++
      try {
        await archiveBrand(index)
      } catch (error) {
        const brand = catalogs[index]?.brand ?? `#${index}`
        console.log(`[erro] ${brand}: ${error instanceof Error ? error.message : String(error)}`)
        results[index] = {
          brand,
          startUrl: catalogs[index]?.startUrl ?? '',
          visited: 0,
          saved: 0,
          skipped: 0,
          failed: 1,
          discovered: 0,
          urls: [],
          errors: [{ url: catalogs[index]?.startUrl ?? '', error: error instanceof Error ? error.message : String(error) }],
        }
      }
      if (next < catalogs.length && brandDelayMs > 0) {
        await sleep(jitteredDelay(brandDelayMs), undefined).catch(() => undefined)
      }
    }
  }),
)

const summary = {
  brands: results.filter(Boolean).length,
  visited: results.reduce((s, r) => s + (r?.visited ?? 0), 0),
  saved: results.reduce((s, r) => s + (r?.saved ?? 0), 0),
  skipped: results.reduce((s, r) => s + (r?.skipped ?? 0), 0),
  failed: results.reduce((s, r) => s + (r?.failed ?? 0), 0),
  discovered: results.reduce((s, r) => s + (r?.discovered ?? 0), 0),
}
await writeFile(path.join(OUT_DIR, '_summary.json'), JSON.stringify({ at: new Date().toISOString(), summary, results }, null, 2) + '\n', 'utf8')
console.log(`\nConcluído: ${summary.saved} páginas guardadas, ${summary.failed} falhas, ${summary.discovered} links novos descobertos.`)
console.log(`Resumo: ${path.join(OUT_DIR, '_summary.json')}`)
