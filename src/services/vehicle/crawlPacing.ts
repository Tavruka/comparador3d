/**
 * Ritmo educado e deteção de bloqueios anti-bot para o crawler (Node-only).
 *
 * Funções puras (sem browser nem rede) para poderem ser testadas diretamente
 * no Node. O objetivo é espaçar os pedidos com jitter e recuar (backoff)
 * quando o site responde com 403/429/503 ou uma página de desafio (Akamai,
 * Cloudflare, captcha…), em vez de insistir agressivamente.
 */

export const DEFAULT_PAGE_DELAY_MS = 3_500
export const DEFAULT_SETTLE_MS = 2_000
export const DEFAULT_BRAND_DELAY_MS = 8_000
export const DEFAULT_RETRIES = 2
export const DEFAULT_BACKOFF_BASE_MS = 8_000
export const DEFAULT_BACKOFF_MAX_MS = 60_000
export const DEFAULT_JITTER_RATIO = 0.35

export interface PacingOptions {
  /** Pausa base entre navegações da mesma sessão (ms), com jitter. */
  delayMs?: number
  /** Espera depois de cada página carregar, para o JS assentar (ms). */
  settleMs?: number
  /** Repetições depois de um bloqueio anti-bot (0 = sem repetição). */
  retries?: number
  /** Base do recuo exponencial entre tentativas (ms). */
  backoffBaseMs?: number
  /** Teto do recuo exponencial (ms). */
  backoffMaxMs?: number
  /** Variação da pausa base (0–0,9). Por omissão: 0,35 (≈ ±35 %). */
  jitterRatio?: number
}

export interface ResolvedPacing {
  delayMs: number
  settleMs: number
  retries: number
  backoffBaseMs: number
  backoffMaxMs: number
  jitterRatio: number
}

/** Aplica os valores por omissão às opções de ritmo. */
export function resolvePacing(options: PacingOptions = {}): ResolvedPacing {
  const numberOr = (value: number | undefined, fallback: number, min: number): number =>
    value != null && Number.isFinite(value) ? Math.max(min, value) : fallback
  return {
    delayMs: numberOr(options.delayMs, DEFAULT_PAGE_DELAY_MS, 0),
    settleMs: numberOr(options.settleMs, DEFAULT_SETTLE_MS, 0),
    retries: Math.floor(numberOr(options.retries, DEFAULT_RETRIES, 0)),
    backoffBaseMs: numberOr(options.backoffBaseMs, DEFAULT_BACKOFF_BASE_MS, 0),
    backoffMaxMs: numberOr(options.backoffMaxMs, DEFAULT_BACKOFF_MAX_MS, 0),
    jitterRatio: Math.min(0.9, Math.max(0, options.jitterRatio ?? DEFAULT_JITTER_RATIO)),
  }
}

export interface JitterOptions {
  /** Variação em torno da base (0–0.9). Por omissão: 0.35 (≈ ±35 %). */
  jitterRatio?: number
  /** Injetável nos testes; por omissão: Math.random. */
  random?: () => number
}

/**
 * Pausa base com variação aleatória em torno do valor.
 * Ex.: 3500 ms com jitter 0.35 → 2275–4725 ms.
 */
export function jitteredDelay(baseMs: number, options: JitterOptions = {}): number {
  if (!Number.isFinite(baseMs) || baseMs <= 0) return 0
  const ratio = Math.min(0.9, Math.max(0, options.jitterRatio ?? DEFAULT_JITTER_RATIO))
  const random = options.random ?? Math.random
  const sample = Math.min(1, Math.max(0, random()))
  const factor = 1 - ratio + sample * ratio * 2
  return Math.max(0, Math.round(baseMs * factor))
}

/**
 * Recuo exponencial com jitter para a tentativa `attempt` (1 = primeira
 * repetição). Ex.: base 8 s → 8 s, 16 s, 32 s… limitado a `maxMs`.
 */
export function backoffDelay(
  attempt: number,
  baseMs: number = DEFAULT_BACKOFF_BASE_MS,
  maxMs: number = DEFAULT_BACKOFF_MAX_MS,
  random: () => number = Math.random,
): number {
  if (!Number.isFinite(baseMs) || baseMs <= 0) return 0
  const exponent = Math.max(0, Math.floor(attempt) - 1)
  const raw = Math.min(maxMs, baseMs * 2 ** exponent)
  const sample = Math.min(1, Math.max(0, random()))
  return Math.round(raw * (0.85 + sample * 0.3))
}

function abortError(): Error {
  const error = new Error('Operação cancelada.')
  error.name = 'AbortError'
  return error
}

/** Espera assíncrona cancelável por `AbortSignal`. */
export function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  if (!Number.isFinite(ms) || ms <= 0) return Promise.resolve()
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(abortError())
      return
    }

    const onAbort = (): void => {
      clearTimeout(timer)
      reject(abortError())
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

export interface BlockSignals {
  status?: number | null
  text?: string
  headers?: Record<string, string>
}

export interface BlockVerdict {
  blocked: boolean
  retryable: boolean
  reason?: string
}

const BLOCK_STATUS = new Map<number, string>([
  [401, 'HTTP 401 (autenticação necessária)'],
  [403, 'HTTP 403 (acesso negado)'],
  [407, 'HTTP 407 (proxy)'],
  [429, 'HTTP 429 (demasiados pedidos)'],
  [451, 'HTTP 451 (indisponível por motivos legais)'],
  [503, 'HTTP 503 (serviço indisponível)'],
])

/** Só vale a pena repetir depois de esperar; erros de autenticação/legais não. */
const RETRYABLE_STATUS = new Set([403, 429, 503])

const BLOCK_TEXT: Array<[RegExp, string]> = [
  [/access denied/i, 'Access Denied'],
  [/reference\s*#\s*[\d.]+/i, 'Akamai Reference #'],
  [/just a moment/i, 'desafio Cloudflare'],
  [/verify (?:you are|that you are) (?:a )?human/i, 'verificação humana'],
  [/unusual traffic/i, 'tráfego invulgar'],
  [/request unsuccessful/i, 'pedido recusado'],
  [/attention required!?/i, 'bloqueio Cloudflare'],
  [/enable javascript and cookies to continue/i, 'desafio JavaScript'],
  [/\bcaptcha\b/i, 'captcha'],
  [/are you a robot/i, 'verificação anti-robô'],
  [/bot (?:detection|protection)/i, 'proteção anti-bot'],
  [/the requested url was rejected/i, 'URL rejeitado'],
]

/** Páginas de bloqueio são curtas; páginas normais podem ter "captcha" em scripts. */
const SHORT_PAGE_CHARS = 4_000

/**
 * Classifica uma resposta como bloqueio anti-bot e diz se faz sentido repetir.
 * Também deteta páginas curtas de desafio quando o estado HTTP é 200.
 */
export function detectBlock(signals: BlockSignals): BlockVerdict {
  const status = signals.status ?? null
  const headers = signals.headers ?? {}
  const server =
    Object.entries(headers).find(([key]) => key.toLowerCase() === 'server')?.[1] ?? ''

  if (status != null && BLOCK_STATUS.has(status)) {
    const akamai = /akamai/i.test(server) ? ' (Akamai)' : ''
    return {
      blocked: true,
      retryable: RETRYABLE_STATUS.has(status),
      reason: `${BLOCK_STATUS.get(status)}${akamai}`,
    }
  }

  const text = (signals.text ?? '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (text.length > 0 && text.length <= SHORT_PAGE_CHARS) {
    for (const [pattern, label] of BLOCK_TEXT) {
      if (pattern.test(text)) return { blocked: true, retryable: true, reason: label }
    }
  }

  return { blocked: false, retryable: false }
}

export interface NavigationSignals {
  status?: number | null
  text?: string
  headers?: Record<string, string>
  /** Erro devolvido pela navegação (timeout, queda de rede, browser fechado…). */
  error?: unknown
}

export type NavigationKind = 'ok' | 'blocked' | 'http' | 'navigation'

export interface NavigationVerdict {
  ok: boolean
  kind: NavigationKind
  retryable: boolean
  reason?: string
}

const HTTP_STATUS_TEXT: Record<number, string> = {
  400: 'pedido inválido',
  401: 'autenticação necessária',
  403: 'acesso negado',
  404: 'página não encontrada',
  407: 'proxy',
  408: 'tempo esgotado',
  410: 'página removida',
  429: 'demasiados pedidos',
  451: 'indisponível por motivos legais',
  500: 'erro interno do servidor',
  502: 'gateway inválido',
  503: 'serviço indisponível',
  504: 'tempo esgotado no gateway',
}

function navigationErrorReason(error: unknown): string {
  const message =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : String((error as { message?: unknown } | null)?.message ?? error ?? '')
  const clean = message.replace(/\s+/g, ' ').trim()
  if (!clean) return 'erro de navegação'
  if (/timeout|timed out|tempo esgotado/i.test(clean)) return `tempo esgotado (${clean})`
  return clean
}

/**
 * Classifica o resultado de uma navegação:
 *  1. bloqueios anti-bot (403/429/503/401/451, Akamai, Cloudflare, captcha…);
 *  2. erros de navegação/timeout (repetíveis com recuo);
 *  3. estados HTTP de erro (4xx não se repete; 5xx e 408 repetem-se);
 *  4. tudo o resto é página boa.
 */
export function classifyNavigation(signals: NavigationSignals): NavigationVerdict {
  const block = detectBlock({
    status: signals.status,
    text: signals.text,
    headers: signals.headers,
  })
  if (block.blocked) {
    return { ok: false, kind: 'blocked', retryable: block.retryable, reason: block.reason }
  }

  if (signals.error != null) {
    return { ok: false, kind: 'navigation', retryable: true, reason: navigationErrorReason(signals.error) }
  }

  const status = signals.status ?? null
  if (status != null && status >= 400) {
    const detail = HTTP_STATUS_TEXT[status] ?? (status >= 500 ? 'erro do servidor' : 'erro do cliente')
    return {
      ok: false,
      kind: 'http',
      retryable: status >= 500 || status === 408,
      reason: `HTTP ${status} (${detail})`,
    }
  }

  return { ok: true, kind: 'ok', retryable: false }
}
