/**
 * Execução do catálogo de links para várias marcas (Node-only).
 * Uma marca de cada vez, com pausa entre elas, aproveitando a cache em disco.
 */

import {
  CrawlerStartupError,
  discoverCatalogLinks,
  type CatalogDiff,
  type CatalogLink,
  type CatalogOptions,
} from './manufacturerCrawler'
import { DEFAULT_BRAND_DELAY_MS, jitteredDelay, sleep } from './crawlPacing'
import {
  MANUFACTURER_SOURCES,
  type ManufacturerGroup,
} from './manufacturerSources'
import { groupCatalogIntoTree, type SiteTreeBrand } from './siteTree'

export interface BrandCatalogResult {
  brand: string
  group: ManufacturerGroup
  startUrl: string
  links: CatalogLink[]
  fromCache: boolean
  error: string | null
  /** Novos/removidos desde a recolha anterior (null se veio da cache). */
  diff: CatalogDiff | null
  /** Modelos agrupados a partir dos links desta marca. */
  tree?: SiteTreeBrand
}

export interface BatchCatalogOptions extends Omit<CatalogOptions, 'onProgress'> {
  /** Só estes grupos da lista. */
  groups?: ManufacturerGroup[]
  /** Só estas marcas (nome exato). */
  brands?: string[]
  /** Só estes domínios (substring do hostname, ex: "bmw.pt"). */
  hosts?: string[]
  /** Pausa entre marcas, em ms (com jitter). Por omissão: 8000. */
  brandDelayMs?: number
  /** Marcas em paralelo (cada uma com o seu browser). Por omissão: 1. */
  concurrency?: number
  onProgress?: (message: string) => void
  /** Chamado logo que cada marca termina. */
  onBrand?: (result: BrandCatalogResult) => void | Promise<void>
}

/**
 * Percorre os sites de `MANUFACTURER_SOURCES` (ou de um subconjunto) e recolhe
 * o catálogo de links de cada um. Uma falha numa marca não interrompe as outras.
 *
 * `concurrency` controla quantas marcas correm em paralelo (cada uma com o seu
 * browser). Para escrita segura, grave o resultado por marca em `onBrand`.
 */
export async function discoverAllCatalogLinks(
  options: BatchCatalogOptions = {},
): Promise<BrandCatalogResult[]> {
  const {
    groups,
    brands,
    hosts,
    brandDelayMs = DEFAULT_BRAND_DELAY_MS,
    concurrency = 1,
    onProgress,
    onBrand,
    ...catalogOptions
  } = options

  const sources = MANUFACTURER_SOURCES.filter((source) => {
    if (groups && !groups.includes(source.group)) return false
    if (brands && !brands.includes(source.brand)) return false
    if (hosts && !hosts.some((host) => new URL(source.url).hostname.includes(host))) return false
    return true
  })

  const total = sources.length
  const workers = Math.max(1, Math.min(Math.floor(concurrency), total || 1))
  const results = new Array<BrandCatalogResult>(total)
  let next = 0
  let completed = 0
  let startupFailure: CrawlerStartupError | undefined

  const runOne = async (index: number): Promise<void> => {
    if (catalogOptions.signal?.aborted) return
    const source = sources[index]
    onProgress?.(`[${index + 1}/${total}] ${source.brand}: ${source.url}`)

    let result: BrandCatalogResult
    try {
      const catalog = await discoverCatalogLinks(source.url, { ...catalogOptions, onProgress })
      const grouped = groupCatalogIntoTree([
        { brand: source.brand, startUrl: source.url, links: catalog.links },
      ]).brands[0]
      result = {
        brand: source.brand,
        group: source.group,
        startUrl: source.url,
        links: catalog.links,
        fromCache: catalog.fromCache,
        error: null,
        diff: catalog.diff,
        tree: grouped,
      }
    } catch (error) {
      if (error instanceof CrawlerStartupError) startupFailure ??= error
      result = {
        brand: source.brand,
        group: source.group,
        startUrl: source.url,
        links: [],
        fromCache: false,
        error: error instanceof Error ? error.message : String(error),
        diff: null,
        tree: groupCatalogIntoTree([{ brand: source.brand, startUrl: source.url, links: [] }]).brands[0],
      }
    }

    results[index] = result
    completed += 1
    try {
      await onBrand?.(result)
    } catch (error) {
      onProgress?.(`${source.brand}: falha ao guardar resultado (${error instanceof Error ? error.message : String(error)})`)
    }
    onProgress?.(`${source.brand}: ${result.links.length} links${result.error ? ` (erro: ${result.error})` : ''} (${completed}/${total})`)
  }

  await Promise.all(
    Array.from({ length: workers }, async () => {
      while (next < total && !startupFailure && !catalogOptions.signal?.aborted) {
        const index = next++
        await runOne(index)
        if (next < total && !startupFailure && brandDelayMs > 0 && !catalogOptions.signal?.aborted) {
          const waitMs = jitteredDelay(brandDelayMs, { jitterRatio: catalogOptions.jitterRatio })
          await sleep(waitMs, catalogOptions.signal).catch(() => undefined)
        }
      }
    }),
  )

  if (startupFailure) throw startupFailure
  return results.filter(Boolean)
}
