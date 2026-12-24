/**
 * Extrator de fichas técnicas: browser local + LLM opcional.
 *
 * Este módulo é só para Node (não entra no bundle do browser). O Stagehand abre
 * um browser LOCAL (Chromium/Playwright, sem BROWSERBASE_API_KEY) e navega até à
 * página oficial do fabricante/importador indicada em `sourceUrl`. O texto da
 * página é depois lido de duas formas:
 *
 *  - 'text': sem LLM, com o `parseSpecs` do projeto (dimensões, potência, peso,
 *    preço) e as inferências do normalizador;
 *  - 'llm': o texto é enviado ao modelo configurado em `llm` (OpenCode Zen por
 *    omissão; também serve Ollama ou qualquer endpoint compatível com OpenAI);
 *  - 'auto' (omissão): tenta o texto e só chama o modelo se faltarem medidas.
 *
 * O Stagehand v4.5 não aceita `baseURL` no modelo, por isso o LLM é chamado
 * diretamente pelo `llmClient`, e não pelo `stagehand.extract`.
 */

import { localBrowser, Stagehand, type Page } from '@browserbasehq/stagehand'
import { z } from 'zod'
import { parseSpecs } from '../../lib/parseSpecs'
import { extractJsonWithLlm, type LlmOptions } from './llmClient'
import { foldText, inferFuelType, normalizeVehicleData } from './normalizer'
import { cacheGet, cacheSet } from './persistentCache'
import { VehicleServiceError, type FuelType, type VehicleData } from './types'

export type ExtractionMode = 'auto' | 'text' | 'llm'

export interface ScrapeVehicleOptions {
  /**
   * Página oficial do fabricante ou importador português com a ficha do modelo.
   * É obrigatória: cada marca tem o seu próprio site e estrutura.
   */
  sourceUrl?: string
  /**
   * 'text' não usa LLM, 'llm' usa o modelo de `llm` e 'auto' tenta o texto e só
   * recorre ao modelo se faltarem medidas. Por omissão: 'auto'.
   */
  extractor?: ExtractionMode
  /** Browser sem janela (por omissão true). */
  headless?: boolean
  /** Tempo máximo por operação, em milissegundos. */
  timeoutMs?: number
  /** Tempo de vida da cache em memória, em ms; 0 desativa. Por omissão: 10 minutos. */
  cacheTtlMs?: number
  /** Tempo de vida da cache em disco, em ms; 0 desativa. Por omissão: 7 dias. */
  persistentTtlMs?: number
  /**
   * Reduz a página ao conteúdo principal antes de ler. Útil para modelos com
   * contexto pequeno. Por omissão: false.
   */
  trimPage?: boolean
  /** Configuração do LLM (OpenCode Zen por omissão). */
  llm?: LlmOptions
  /** Progresso para a UI/CLI. */
  onProgress?: (message: string) => void
}

const DEFAULT_TIMEOUT_MS = 90_000
const DEFAULT_CACHE_TTL_MS = 10 * 60 * 1000
const DEFAULT_PERSISTENT_TTL_MS = 7 * 24 * 60 * 60 * 1000

/** Extrações recentes: evita repetir browser + chamadas ao modelo. */
const scrapeCache = new Map<string, { at: number; vehicle: VehicleData }>()

/** Limpa a cache de extrações. */
export function clearScrapeCache(): void {
  scrapeCache.clear()
}

function cloneVehicle(vehicle: VehicleData): VehicleData {
  return { ...vehicle, dimensions: { ...vehicle.dimensions } }
}

/** Schema espelhado no contrato `VehicleData` (campos em falta ficam null). */
export const extractedVehicleSchema = z.object({
  brand: z.string().min(1).describe('Marca do fabricante, ex: BYD'),
  model: z.string().min(1).describe('Modelo e versão, ex: Seal Excellence AWD'),
  year: z.number().int().min(1950).max(2100).nullable().describe('Ano modelo'),
  priceEur: z
    .number()
    .int()
    .positive()
    .nullable()
    .describe('Preço de referência em Portugal, IVA incluído, em euros'),
  powerHp: z
    .number()
    .positive()
    .nullable()
    .describe('Potência em cv (horsepower métrico); kW x 1.35962'),
  fuelType: z.enum(['EV', 'PHEV', 'HEV', 'Petrol', 'Diesel']).nullable(),
  bodyStyle: z.enum(['Sedan', 'SUV', 'Hatchback', 'Estate', 'Coupe']).nullable(),
  weightKg: z.number().positive().nullable().describe('Peso em ordem de marcha, kg'),
  dimensions: z.object({
    lengthMm: z.number().int().positive().describe('Comprimento total em mm'),
    widthMm: z.number().int().positive().nullable().describe('Largura SEM espelhos, em mm'),
    heightMm: z.number().int().positive().nullable().describe('Altura total em mm'),
    wheelbaseMm: z.number().int().positive().nullable().describe('Distância entre eixos em mm'),
  }),
})

export type ExtractedVehicle = z.infer<typeof extractedVehicleSchema>

const MULTI_WORD_BRANDS = [
  'alfa romeo',
  'aston martin',
  'land rover',
  'mercedes-benz',
  'range rover',
  'rolls-royce',
]

/** Separa "BMW i4 eDrive40" em marca e modelo. */
export function splitBrandModel(query: string): { brand: string; model: string } {
  const text = query.replace(/\s+/g, ' ').trim()
  const folded = foldText(text)
  const brand = [...MULTI_WORD_BRANDS]
    .sort((a, b) => b.length - a.length)
    .find((candidate) => folded === candidate || folded.startsWith(`${candidate} `))

  if (brand) {
    return { brand: text.slice(0, brand.length), model: text.slice(brand.length).trim() || text }
  }

  const [first, ...rest] = text.split(' ')
  return { brand: first, model: rest.join(' ') || first }
}

/** Combustível a partir da pesquisa, do título e do início do texto da página. */
function fuelFromContext(query: string, title: string, text: string): FuelType {
  const direct = inferFuelType(`${query} ${title}`)
  return direct !== 'Petrol' ? direct : inferFuelType(text.slice(0, 4000))
}

/**
 * Extrai o veículo do texto da página, sem LLM, reutilizando o `parseSpecs`.
 * `complete` indica se as três medidas críticas para a cena foram encontradas.
 */
export function vehicleFromText(
  query: string,
  text: string,
  title: string,
): { vehicle: VehicleData; complete: boolean; issues: string[] } {
  const { specs, warnings } = parseSpecs(text)
  const { brand, model } = splitBrandModel(query)
  const issues = [...warnings]

  const vehicle = normalizeVehicleData(
    {
      brand,
      model,
      year: Number(/(20\d{2})/.exec(title)?.[1]) || undefined,
      priceEur: specs.preco_eur ?? null,
      powerHp: specs.potencia_cv ?? null,
      fuelType: fuelFromContext(query, title, text),
      weightKg: specs.peso_kg ?? null,
      dimensions: {
        lengthMm: specs.comprimento,
        widthMm: specs.largura,
        heightMm: specs.altura,
        wheelbaseMm: specs.distancia_eixos,
      },
      source: 'stagehand',
    },
    issues,
  )

  const complete = specs.comprimento != null && specs.largura != null && specs.altura != null
  return { vehicle, complete, issues }
}

/** Valida o URL da página oficial indicada pelo utilizador. */
export function parseSourceUrl(raw: string | undefined): string {
  const value = raw?.trim()
  if (!value) {
    throw new VehicleServiceError(
      'Indica o URL da página oficial do fabricante/importador (sourceUrl).',
      { provider: 'stagehand' },
    )
  }

  let url: URL
  try {
    url = new URL(value)
  } catch {
    throw new VehicleServiceError(`URL inválido: ${value}`, { provider: 'stagehand' })
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new VehicleServiceError('O URL tem de ser http(s).', { provider: 'stagehand' })
  }
  return url.toString()
}

/**
 * Remove navegação, rodapés e elementos interativos, deixando só o conteúdo
 * principal. Reduz o snapshot enviado ao modelo.
 */
export async function trimPageContent(page: Page): Promise<void> {
  await page.evaluate(() => {
    const main: Element =
      document.querySelector('main') ??
      document.querySelector('[role="main"]') ??
      document.body

    for (const child of [...document.body.children]) {
      if (child !== main && !child.contains(main)) child.remove()
    }

    const junk =
      'header, footer, nav, aside, script, style, svg, img, picture, iframe, video, audio,' +
      'a, button, form, input, select, textarea, [role="button"], [role="dialog"], [aria-hidden="true"]'
    for (const element of main.querySelectorAll(junk)) element.remove()
  })
}

export function specsInstruction(query: string): string {
  return `Estás numa página oficial de um fabricante ou importador automóvel em Portugal, com a ficha do modelo "${query}". Extrai os dados do modelo.
Regras obrigatórias:
- Devolve TODAS as dimensões em milímetros INTEIROS. Se a página usar metros, multiplica por 1000; se usar centímetros, multiplica por 10.
- widthMm é a largura SEM espelhos retrovisores (usa a largura do corpo do veículo).
- powerHp é a potência em cavalos (cv). Se a página indicar kW, converte com kW x 1.35962 e arredonda.
- priceEur é o preço de referência em Portugal em euros, IVA incluído. Se não houver preço claro, devolve null.
- fuelType: apenas EV, PHEV, HEV, Petrol ou Diesel.
- bodyStyle: apenas Sedan, SUV, Hatchback, Estate ou Coupe.
- weightKg em quilogramas.
- Não inventes valores: se um campo não estiver na página, devolve null (exceto lengthMm, que é obrigatório).`
}

/**
 * Abre a página oficial e extrai a ficha do veículo.
 * Lança `VehicleServiceError` se faltar o URL, se a página falhar ou se não
 * houver texto utilizável.
 */
export async function scrapeVehicleDetails(
  query: string,
  options: ScrapeVehicleOptions = {},
): Promise<VehicleData> {
  const term = query.trim()
  if (!term) {
    throw new VehicleServiceError('Indica a marca e o modelo a pesquisar.', {
      provider: 'stagehand',
    })
  }
  const sourceUrl = parseSourceUrl(options.sourceUrl)

  const {
    headless = true,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    cacheTtlMs = DEFAULT_CACHE_TTL_MS,
    persistentTtlMs = DEFAULT_PERSISTENT_TTL_MS,
    trimPage = false,
    extractor = 'auto',
    llm = {},
    onProgress,
  } = options

  const cacheKey = [
    term.toLowerCase(),
    sourceUrl,
    trimPage ? 'trim' : 'full',
    extractor,
    llm.model ?? '',
  ].join('|')

  if (cacheTtlMs > 0) {
    const cached = scrapeCache.get(cacheKey)
    if (cached && Date.now() - cached.at < cacheTtlMs) {
      onProgress?.('A usar uma extração recente em cache…')
      return cloneVehicle(cached.vehicle)
    }
    if (cached) scrapeCache.delete(cacheKey)
  }

  // Cache em disco: uma ficha já extraída não volta a abrir o browser.
  const persistentKey = `scrape|${cacheKey}`
  if (persistentTtlMs > 0) {
    const cached = await cacheGet<VehicleData>(persistentKey, persistentTtlMs)
    if (cached) {
      onProgress?.('A usar uma ficha guardada em cache de disco…')
      return cloneVehicle(cached)
    }
  }

  let browser: Awaited<ReturnType<typeof localBrowser.launch>> | undefined
  let stagehand: Stagehand | undefined

  try {
    onProgress?.('A abrir o browser local…')
    // Browser local (equivalente a env: "LOCAL"): sem BROWSERBASE_API_KEY.
    browser = await localBrowser.launch({ headless, chromiumSandbox: true })
    // Sem modelo: o Stagehand serve só de browser; o LLM é chamado à parte.
    stagehand = await Stagehand.create({ browser })

    const page = (await browser.context.activePage()) ?? (await browser.context.newPage())

    onProgress?.(`A abrir a página oficial ${sourceUrl}…`)
    await page.goto(sourceUrl, { waitUntil: 'domcontentloaded', timeout: timeoutMs })

    if (trimPage) {
      onProgress?.('A reduzir a página ao conteúdo principal…')
      await trimPageContent(page)
    }

    // O browser fornece o contexto; o parseSpecs lê-o sem gastar tokens.
    const pageText = await page.evaluate(() => document.body.innerText)
    const pageTitle = await page.title().catch(() => '')
    const textResult = pageText ? vehicleFromText(term, pageText, pageTitle) : null

    const wantLlm = extractor === 'llm' || (extractor === 'auto' && !textResult?.complete)
    const issues: string[] = textResult?.issues ?? []
    let vehicle: VehicleData | null = null

    if (wantLlm && pageText) {
      try {
        onProgress?.('A extrair os dados com o modelo…')
        const details = await extractJsonWithLlm(
          pageText,
          specsInstruction(term),
          extractedVehicleSchema,
          { timeoutMs, ...llm },
        )
        vehicle = normalizeVehicleData(
          {
            ...details,
            year: details.year ?? undefined,
            fuelType: details.fuelType ?? inferFuelType(`${details.model} ${term}`),
            bodyStyle: details.bodyStyle ?? undefined,
            priceEur: details.priceEur,
            source: 'stagehand',
          },
          issues,
        )
      } catch (error) {
        // Em 'auto' o texto ainda pode salvar o resultado.
        if (extractor === 'auto' && textResult) {
          onProgress?.(`Modelo indisponível (${(error as Error).message}); extração por texto.`)
        } else {
          throw error
        }
      }
    }

    if (!vehicle) {
      if (!textResult) {
        throw new VehicleServiceError('Não foi possível ler o texto da página.', {
          provider: 'stagehand',
        })
      }
      onProgress?.('A usar a extração por texto (sem LLM).')
      vehicle = textResult.vehicle
    }

    if (issues.length) onProgress?.(`Campos estimados: ${issues.join(' ')}`)
    if (cacheTtlMs > 0) scrapeCache.set(cacheKey, { at: Date.now(), vehicle: cloneVehicle(vehicle) })
    if (persistentTtlMs > 0) await cacheSet(persistentKey, cloneVehicle(vehicle))
    return vehicle
  } catch (error) {
    if (error instanceof VehicleServiceError) throw error
    throw new VehicleServiceError('Falha ao extrair a ficha do veículo.', {
      provider: 'stagehand',
      cause: error,
    })
  } finally {
    await stagehand?.close().catch(() => undefined)
    await browser?.close().catch(() => undefined)
  }
}
