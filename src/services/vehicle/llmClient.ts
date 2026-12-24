/**
 * Cliente LLM mínimo para endpoints compatíveis com OpenAI.
 *
 * Por omissão usa o OpenCode Zen (https://opencode.ai/zen/v1) com a chave em
 * OPENCODE_API_KEY. Também serve Ollama local ou qualquer proxy:
 *
 *   OPENCODE_BASE_URL=http://localhost:11434/v1
 *   OPENCODE_MODEL=llama3.1
 *
 * Só deve correr no servidor: a chave nunca pode ir para o browser.
 */

import { z } from 'zod'
import { VehicleServiceError } from './types'

export const DEFAULT_LLM_BASE_URL = 'https://opencode.ai/zen/v1'
export const DEFAULT_LLM_MODEL = 'subq-savant-1.4-free'

export interface LlmOptions {
  /** Base URL compatível com OpenAI (sem barra final). */
  baseUrl?: string
  /** Chave; por omissão lê OPENCODE_API_KEY. Ollama local não precisa. */
  apiKey?: string
  /** Modelo; por omissão lê OPENCODE_MODEL ou usa subq-savant-1.4-free. */
  model?: string
  timeoutMs?: number
  /** Máximo de caracteres do texto enviado. Por omissão: 120000. */
  maxContextChars?: number
  signal?: AbortSignal
}

function readEnv(name: string): string | undefined {
  // Evita depender de @types/node neste projeto de frontend.
  const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env
  return env?.[name]
}

function isLocal(baseUrl: string): boolean {
  return /localhost|127\.0\.0\.1|\[::1\]/i.test(baseUrl)
}

interface ChatResponse {
  choices?: Array<{ message?: { content?: string | null } }>
  error?: { message?: string }
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

interface ResolvedLlmConfig {
  baseUrl: string
  apiKey?: string
  model: string
}

/** Opções explícitas > variáveis de ambiente > OpenCode Zen. */
export function resolveLlmConfig(options: LlmOptions = {}): ResolvedLlmConfig {
  return {
    baseUrl: (options.baseUrl ?? readEnv('OPENCODE_BASE_URL') ?? DEFAULT_LLM_BASE_URL).replace(/\/+$/, ''),
    apiKey: options.apiKey ?? readEnv('OPENCODE_API_KEY'),
    model: options.model ?? readEnv('OPENCODE_MODEL') ?? DEFAULT_LLM_MODEL,
  }
}

/** Extrai JSON do texto do modelo (aceita blocos markdown). */
function parseJsonContent(content: string): unknown {
  try {
    return JSON.parse(content)
  } catch {
    const start = content.indexOf('{')
    const end = content.lastIndexOf('}')
    if (start < 0 || end <= start) {
      throw new VehicleServiceError('O modelo não devolveu JSON.', { provider: 'llm' })
    }
    try {
      return JSON.parse(content.slice(start, end + 1))
    } catch {
      throw new VehicleServiceError('O modelo devolveu um JSON inválido.', { provider: 'llm' })
    }
  }
}

/**
 * Completion de texto simples (sem schema), para o consultor automóvel.
 * Usa a mesma configuração do `extractJsonWithLlm`; para Groq basta passar
 * `{ baseUrl: 'https://api.groq.com/openai/v1', model: 'openai/gpt-oss-20b', apiKey }`.
 */
export async function chatWithLlm(
  messages: ChatMessage[],
  options: LlmOptions & { maxTokens?: number } = {},
): Promise<string> {
  const { baseUrl, apiKey, model } = resolveLlmConfig(options)
  const timeoutMs = options.timeoutMs ?? 60_000

  if (!apiKey && !isLocal(baseUrl)) {
    throw new VehicleServiceError(
      'Falta a chave do modelo. Define OPENCODE_API_KEY ou passa llm.apiKey.',
      { provider: 'llm' },
    )
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), Math.max(1, timeoutMs))
  const abort = () => controller.abort()
  if (options.signal?.aborted) controller.abort()
  else options.signal?.addEventListener('abort', abort, { once: true })

  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.2,
        max_tokens: options.maxTokens ?? 300,
      }),
      signal: controller.signal,
    })

    const raw = await response.text()
    if (!response.ok) {
      throw new VehicleServiceError(
        `O modelo respondeu com o estado ${response.status}: ${raw.slice(0, 300)}`,
        { provider: 'llm' },
      )
    }

    const data = JSON.parse(raw) as ChatResponse
    const content = data.choices?.[0]?.message?.content
    if (!content) {
      throw new VehicleServiceError(
        data.error?.message ?? 'O modelo devolveu uma resposta vazia.',
        { provider: 'llm' },
      )
    }
    return content
  } catch (error) {
    if (error instanceof VehicleServiceError) throw error
    const aborted = (error as { name?: string } | null)?.name === 'AbortError'
    throw new VehicleServiceError(
      aborted ? `O modelo não respondeu em ${timeoutMs} ms.` : 'Falha ao contactar o modelo.',
      { provider: 'llm', cause: error },
    )
  } finally {
    clearTimeout(timer)
    options.signal?.removeEventListener('abort', abort)
  }
}

/**
 * Pede ao modelo para extrair dados de `text` segundo `schema`.
 * Tenta `response_format: json_schema` e, se o endpoint recusar, repete com
 * o schema descrito no prompt.
 */
export async function extractJsonWithLlm<T extends z.ZodType>(
  text: string,
  instruction: string,
  schema: T,
  options: LlmOptions = {},
): Promise<z.output<T>> {
  const { baseUrl, apiKey, model } = resolveLlmConfig(options)
  const timeoutMs = options.timeoutMs ?? 90_000
  const maxChars = options.maxContextChars ?? 120_000

  if (!apiKey && !isLocal(baseUrl)) {
    throw new VehicleServiceError(
      `Falta a chave do modelo. Define OPENCODE_API_KEY ou passa llm.apiKey nas opções.`,
      { provider: 'llm' },
    )
  }

  const jsonSchema = z.toJSONSchema(schema) as Record<string, unknown>
  const context = text.length > maxChars ? `${text.slice(0, maxChars)}\n[...texto truncado]` : text
  const userContent = `${instruction}\n\nTEXTO DA PÁGINA:\n${context}`

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), Math.max(1, timeoutMs))
  const abort = () => controller.abort()
  if (options.signal?.aborted) controller.abort()
  else options.signal?.addEventListener('abort', abort, { once: true })

  try {
    const request = async (withSchema: boolean): Promise<unknown> => {
      const body = {
        model,
        temperature: 0,
        messages: [
          {
            role: 'system',
            content: withSchema
              ? 'És um extrator de dados. Respondes apenas com JSON válido.'
              : `És um extrator de dados. Respondes apenas com JSON válido que cumpra este schema JSON:\n${JSON.stringify(jsonSchema)}`,
          },
          { role: 'user', content: userContent },
        ],
        ...(withSchema
          ? {
              response_format: {
                type: 'json_schema',
                json_schema: { name: 'vehicle_data', schema: jsonSchema, strict: true },
              },
            }
          : {}),
      }

      const response = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      })

      const raw = await response.text()
      if (!response.ok) {
        const detail = raw.slice(0, 300)
        throw new VehicleServiceError(
          `O modelo respondeu com o estado ${response.status}: ${detail}`,
          { provider: 'llm' },
        )
      }

      const data = JSON.parse(raw) as ChatResponse
      const content = data.choices?.[0]?.message?.content
      if (!content) {
        throw new VehicleServiceError(
          data.error?.message ?? 'O modelo devolveu uma resposta vazia.',
          { provider: 'llm' },
        )
      }
      return parseJsonContent(content)
    }

    let parsed: unknown
    try {
      parsed = await request(true)
    } catch (error) {
      // Endpoints sem suporte a json_schema: repete com o schema no prompt.
      if (error instanceof VehicleServiceError && /\b(4\d\d|json_schema|response_format)\b/i.test(error.message)) {
        parsed = await request(false)
      } else {
        throw error
      }
    }

    const result = schema.safeParse(parsed)
    if (!result.success) {
      throw new VehicleServiceError(`Resposta fora do schema: ${result.error.message}`, {
        provider: 'llm',
      })
    }
    return result.data
  } catch (error) {
    if (error instanceof VehicleServiceError) throw error
    const aborted = (error as { name?: string } | null)?.name === 'AbortError'
    throw new VehicleServiceError(
      aborted ? `O modelo não respondeu em ${timeoutMs} ms.` : 'Falha ao contactar o modelo.',
      { provider: 'llm', cause: error },
    )
  } finally {
    clearTimeout(timer)
    options.signal?.removeEventListener('abort', abort)
  }
}
