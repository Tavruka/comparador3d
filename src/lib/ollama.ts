/** Extração opcional com um modelo local do Ollama. Nada sai do computador. */
import { LIMITS, normalizeText, parseNumber, type ParsedSpecs } from './parseSpecs'
import type { Segmento } from '../data/cars'

const BASE = 'http://localhost:11434'

export interface OllamaExtraction {
  marca?: string
  modelo?: string
  ano?: number
  segmento?: Segmento
  motorizacao?: string
  specs: ParsedSpecs
  /** Campos numéricos devolvidos pelo modelo que não aparecem no texto colado. */
  unverified: string[]
}

export async function listModels(): Promise<string[]> {
  const res = await fetch(`${BASE}/api/tags`, { signal: AbortSignal.timeout(4000) })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const data = (await res.json()) as { models?: { name: string }[] }
  return (data.models ?? []).map((m) => m.name)
}

const NUMERIC = Object.keys(LIMITS) as (keyof typeof LIMITS)[]
const TEXT = ['marca', 'modelo', 'motorizacao'] as const

const SCHEMA = {
  type: 'object',
  properties: {
    ...Object.fromEntries(TEXT.map((k) => [k, { type: ['string', 'null'] }])),
    ano: { type: ['integer', 'null'] },
    segmento: { enum: ['SUV', 'Sedan', 'Citadino', null] },
    consumo_unidade: { enum: ['l/100 km', 'kWh/100 km', null] },
    ...Object.fromEntries(NUMERIC.map((k) => [k, { type: ['number', 'null'] }])),
  },
}

/** Um modelo de linguagem pode inventar: confirma que o número está mesmo no texto. */
function appearsInText(value: number, key: string, text: string) {
  const found = [...normalizeText(text).matchAll(/\d{1,3}(?:[ .,']\d{3})+(?:[.,]\d{1,2})?(?!\d)|\d+(?:[.,]\d+)?/g)].map(
    (m) => parseNumber(m[0]),
  )
  // Aceita conversões de unidade: m ou cm para mm; kW ou hp para cv.
  const factors = key === 'potencia_cv' ? [1, 1.35962, 1.01387] : [1, 10, 1000]
  return found.some((n) => factors.some((f) => Math.abs(n * f - value) <= (f === 1 ? 0.001 : 1)))
}

export async function extractWithOllama(model: string, text: string, signal: AbortSignal): Promise<OllamaExtraction> {
  const res = await fetch(`${BASE}/api/generate`, {
    method: 'POST',
    signal,
    body: JSON.stringify({
      model,
      stream: false,
      format: SCHEMA,
      options: { temperature: 0 },
      prompt: `Extrai as especificações do automóvel do texto abaixo e responde em JSON.
Dimensões em milímetros, potência em cv, preço em euros, bagageira em litros, peso em kg.
"largura" é sem espelhos. Usa null quando o texto não indica o valor. Não estimes nada.

TEXTO:
"""
${text.slice(0, 8000)}
"""`,
    }),
  })
  if (!res.ok) throw new Error(`O Ollama respondeu ${res.status}`)
  const body = (await res.json()) as { response: string }
  const raw = JSON.parse(body.response) as Record<string, unknown>

  const specs: ParsedSpecs = {}
  const unverified: string[] = []
  for (const key of NUMERIC) {
    const value = raw[key]
    if (typeof value !== 'number' || value < LIMITS[key][0] || value > LIMITS[key][1]) continue
    specs[key] = value
    if (!appearsInText(value, key, text)) unverified.push(key)
  }
  if (raw.consumo_unidade === 'l/100 km' || raw.consumo_unidade === 'kWh/100 km') {
    specs.consumo_unidade = raw.consumo_unidade
  }

  const string = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined)
  return {
    marca: string(raw.marca),
    modelo: string(raw.modelo),
    motorizacao: string(raw.motorizacao),
    ano: typeof raw.ano === 'number' && raw.ano > 1900 && raw.ano < 2100 ? raw.ano : undefined,
    segmento: ['SUV', 'Sedan', 'Citadino'].includes(raw.segmento as string) ? (raw.segmento as Segmento) : undefined,
    specs,
    unverified,
  }
}
