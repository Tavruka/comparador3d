/**
 * Camada 2 do consultor: fallback de IA enxuto.
 *
 * O prompt leva só os dois carros completos e uma lista minificada dos
 * restantes (`id|marca modelo|autonomia|cv`), para gastar poucos tokens.
 * O modelo responde em português e pode terminar com uma tag leve:
 *   [ACTION:GARAGE_VIEW] [ACTION:HOLOGRAM] [ACTION:SIDE_VIEW]
 *   [ACTION:TOP_VIEW] [LOAD_B:id-do-carro]
 */

import type { Car } from '../data/cars'
import { rangeKm, type UIAction } from './chatRouter.ts'

export interface AiConsultantResult {
  text: string
  action?: UIAction
  /** Carro a carregar no palco B. */
  loadCarId?: string
}

const ACTION_TAGS: Record<string, UIAction> = {
  GARAGE_VIEW: 'GARAGE_TOP_VIEW',
  GARAGE_TOP_VIEW: 'GARAGE_TOP_VIEW',
  HOLOGRAM: 'HOLOGRAM',
  SIDE_VIEW: 'SIDE_VIEW',
  TOP_VIEW: 'TOP_VIEW',
  REAR_VIEW: 'REAR_VIEW',
}

/** Nunca envia campos de preço no payload, mesmo em fichas antigas guardadas localmente. */
const withoutPriceFields = (value: unknown) =>
  JSON.stringify(value, (key, item) => (/price|pre[cç]o/i.test(key) ? undefined : item))

/** Prompt curto e determinístico para o consultor. */
export function buildConsultantPrompt(
  query: string,
  carA: Car,
  carB: Car,
  allCars: Car[],
): string {
  const mini = allCars
    .filter((car) => car.id !== carA.id && car.id !== carB.id)
    .slice(0, 60)
    .map(
      (car) =>
        `${car.id}|${car.marca} ${car.modelo}|${rangeKm(car) ?? '-'}|${car.potencia_cv ?? '-'}`,
    )
    .join('\n')

  return `És um consultor automóvel para o mercado português. Responde em português, no máximo 3 frases objetivas.
CARRO A: ${withoutPriceFields(carA)}
CARRO B: ${withoutPriceFields(carB)}
OUTROS CARROS (id|nome|autonomia km|potência cv):
${mini || '(nenhum)'}
PERGUNTA: ${query}
Não tens preços nem valores de aquisição dos veículos: nunca inventes nem apresentes preços; se perguntarem por preço, diz que essa informação não está disponível e sugere comparar dimensões, autonomia, potência ou bagageira.
Se fizer sentido visual, termina com uma única tag: [ACTION:GARAGE_VIEW], [ACTION:HOLOGRAM], [ACTION:SIDE_VIEW], [ACTION:TOP_VIEW] ou [LOAD_B:id].`
}

/** Separa a resposta da(s) tag(s) e devolve a ação correspondente. */
export function parseConsultantReply(reply: string): AiConsultantResult {
  let action: UIAction | undefined
  let loadCarId: string | undefined

  const text = reply
    .replace(/\[ACTION:([A-Z_]+)\]/g, (_match, tag: string) => {
      if (Object.hasOwn(ACTION_TAGS, tag)) {
        action = ACTION_TAGS[tag]
      }
      return ''
    })
    .replace(/\[LOAD_B:([^\]]+)\]/g, (_match, id: string) => {
      const candidate = id.trim()
      if (candidate) loadCarId = candidate
      return ''
    })
    .replace(/[ \t]{2,}/g, ' ')
    .trim()

  return { text, action, loadCarId }
}

export interface ConsultantAiOptions {
  /** Endpoint do backend que fala com o modelo. Por omissão: /api/chat */
  endpoint?: string
  model?: string
  signal?: AbortSignal
}

/**
 * Pede a resposta ao backend (`/api/chat`).
 * A chave do modelo fica no servidor (ex.: GROQ_API_KEY), nunca no browser.
 */
export async function askConsultant(
  query: string,
  carA: Car,
  carB: Car,
  allCars: Car[],
  options: ConsultantAiOptions = {},
): Promise<AiConsultantResult> {
  const endpoint = options.endpoint ?? '/api/chat'
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      prompt: buildConsultantPrompt(query, carA, carB, allCars),
      model: options.model,
    }),
    signal: options.signal,
  })

  if (!response.ok) {
    const detail = await response.text().catch(() => '')
    throw new Error(detail.slice(0, 200) || `O servidor respondeu ${response.status}.`)
  }

  const data = (await response.json()) as { text?: string; reply?: string }
  return parseConsultantReply(data.text ?? data.reply ?? '')
}
