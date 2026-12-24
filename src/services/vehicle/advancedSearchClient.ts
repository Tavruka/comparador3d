/**
 * Cliente do endpoint de pesquisa avançada (Stagehand no backend).
 * Browser-safe: pode ser ligado diretamente ao botão da UI.
 */

import { normalizeVehicleData } from './normalizer'
import { VehicleServiceError, type VehicleData } from './types'

export interface AdvancedSearchOptions {
  /** URL do endpoint. Por omissão: /api/vehicles/scrape */
  endpoint?: string
  /** Página oficial do fabricante/importador com a ficha do modelo. */
  sourceUrl?: string
  /** Estratégia de extração no servidor. Por omissão: 'auto'. */
  extractor?: 'auto' | 'text' | 'llm'
  /** Reduz a página ao conteúdo principal antes de extrair. */
  trimPage?: boolean
  /** Cancela o pedido (ex.: botão "parar" ou desmontagem do componente). */
  signal?: AbortSignal
}

interface ScrapeResponse {
  vehicle?: Partial<VehicleData>
  error?: string
}

/**
 * Pede ao backend a extração completa de um veículo e devolve os dados já
 * normalizados. Lança `VehicleServiceError` com a mensagem do servidor.
 */
export async function scrapeVehicleViaApi(
  query: string,
  options: AdvancedSearchOptions = {},
): Promise<VehicleData> {
  const term = query.trim()
  if (!term) throw new VehicleServiceError('Indica a marca e o modelo a pesquisar.')

  const endpoint = options.endpoint ?? '/api/vehicles/scrape'
  const params = new URLSearchParams({ q: term })
  if (options.sourceUrl) params.set('url', options.sourceUrl)
  if (options.extractor) params.set('extractor', options.extractor)
  if (options.trimPage) params.set('trim', '1')
  const url = `${endpoint}${endpoint.includes('?') ? '&' : '?'}${params.toString()}`

  let response: Response
  try {
    response = await fetch(url, { signal: options.signal, headers: { Accept: 'application/json' } })
  } catch (error) {
    const aborted = (error as { name?: string } | null)?.name === 'AbortError'
    throw new VehicleServiceError(
      aborted ? 'Pesquisa cancelada.' : 'Não foi possível contactar o servidor de pesquisa.',
      { provider: 'stagehand', cause: error },
    )
  }

  const body = (await response.json().catch(() => null)) as ScrapeResponse | null
  if (!response.ok) {
    throw new VehicleServiceError(body?.error ?? `O servidor respondeu com o estado ${response.status}.`, {
      provider: 'stagehand',
    })
  }
  if (!body?.vehicle) {
    throw new VehicleServiceError('Resposta inválida do servidor de pesquisa.', { provider: 'stagehand' })
  }

  return normalizeVehicleData(body.vehicle)
}
