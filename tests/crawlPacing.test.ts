import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  DEFAULT_BACKOFF_BASE_MS,
  DEFAULT_BACKOFF_MAX_MS,
  DEFAULT_JITTER_RATIO,
  DEFAULT_PAGE_DELAY_MS,
  DEFAULT_RETRIES,
  DEFAULT_SETTLE_MS,
  backoffDelay,
  classifyNavigation,
  detectBlock,
  jitteredDelay,
  resolvePacing,
  sleep,
} from '../src/services/vehicle/crawlPacing.ts'

test('jitteredDelay: variação em torno da base com limites claros', () => {
  const low = jitteredDelay(1000, { jitterRatio: 0.35, random: () => 0 })
  const mid = jitteredDelay(1000, { jitterRatio: 0.35, random: () => 0.5 })
  const high = jitteredDelay(1000, { jitterRatio: 0.35, random: () => 1 })
  assert.equal(low, 650)
  assert.equal(mid, 1000)
  assert.equal(high, 1350)
  assert.equal(jitteredDelay(0), 0)
  assert.equal(jitteredDelay(-50), 0)
  // jitter fica limitado a 0,9 (máximo 0,1× a 1,9× a base)
  assert.equal(jitteredDelay(1000, { jitterRatio: 5, random: () => 0 }), 100)
  assert.equal(jitteredDelay(1000, { jitterRatio: 5, random: () => 1 }), 1900)
})

test('backoffDelay: recuo exponencial, jitter e teto máximo', () => {
  assert.equal(backoffDelay(1, 1000, 10_000, () => 0.5), 1000)
  assert.equal(backoffDelay(2, 1000, 10_000, () => 0.5), 2000)
  assert.equal(backoffDelay(3, 1000, 10_000, () => 0.5), 4000)
  assert.equal(backoffDelay(4, 1000, 10_000, () => 0.5), 8000)
  assert.equal(backoffDelay(5, 1000, 10_000, () => 0.5), 10_000)
  assert.equal(backoffDelay(1, 1000, 10_000, () => 0), 850)
  assert.equal(backoffDelay(1, 1000, 10_000, () => 1), 1150)
  assert.equal(backoffDelay(1, 0), 0)
})

test('resolvePacing: omissões generosas e valores inválidos ignorados', () => {
  assert.deepEqual(resolvePacing(), {
    delayMs: DEFAULT_PAGE_DELAY_MS,
    settleMs: DEFAULT_SETTLE_MS,
    retries: DEFAULT_RETRIES,
    backoffBaseMs: DEFAULT_BACKOFF_BASE_MS,
    backoffMaxMs: DEFAULT_BACKOFF_MAX_MS,
    jitterRatio: DEFAULT_JITTER_RATIO,
  })
  const custom = resolvePacing({
    delayMs: 1000,
    settleMs: 500,
    retries: 1.9,
    backoffBaseMs: Number.NaN,
    jitterRatio: 2,
  })
  assert.equal(custom.delayMs, 1000)
  assert.equal(custom.settleMs, 500)
  assert.equal(custom.retries, 1)
  assert.equal(custom.backoffBaseMs, DEFAULT_BACKOFF_BASE_MS)
  assert.equal(custom.jitterRatio, 0.9)
})

test('detectBlock: estados HTTP de bloqueio e repetição', () => {
  const forbidden = detectBlock({ status: 403 })
  assert.equal(forbidden.blocked, true)
  assert.equal(forbidden.retryable, true)
  assert.match(forbidden.reason ?? '', /403/)

  const akamai = detectBlock({ status: 403, headers: { Server: 'AkamaiGHost' } })
  assert.match(akamai.reason ?? '', /Akamai/)

  const tooMany = detectBlock({ status: 429 })
  assert.equal(tooMany.blocked, true)
  assert.equal(tooMany.retryable, true)

  const auth = detectBlock({ status: 401 })
  assert.equal(auth.blocked, true)
  assert.equal(auth.retryable, false)

  const unavailable = detectBlock({ status: 503 })
  assert.equal(unavailable.blocked, true)
  assert.equal(unavailable.retryable, true)
})

test('detectBlock: páginas de desafio curtas (Akamai, Cloudflare, captcha)', () => {
  const akamaiPage = detectBlock({
    status: 200,
    text: '<html><body>Access Denied You don\'t have permission. Reference #18.abc</body></html>',
  })
  assert.equal(akamaiPage.blocked, true)
  assert.equal(akamaiPage.retryable, true)

  const cloudflare = detectBlock({ status: 200, text: 'Just a moment... Checking your browser' })
  assert.equal(cloudflare.blocked, true)
  assert.match(cloudflare.reason ?? '', /Cloudflare/i)

  const captcha = detectBlock({ status: 200, text: 'Please complete the captcha to continue' })
  assert.equal(captcha.blocked, true)
})

test('detectBlock: páginas normais longas com "captcha" em scripts não são bloqueios', () => {
  const longPage = 'Conteúdo da ficha técnica do modelo. '.repeat(400) + ' captcha '
  assert.deepEqual(detectBlock({ status: 200, text: longPage }), { blocked: false, retryable: false })
  assert.deepEqual(detectBlock({ status: 200, text: 'BMW iX3 2026' }), { blocked: false, retryable: false })
})

test('classifyNavigation: bloqueios anti-bot mantêm prioridade', () => {
  assert.deepEqual(classifyNavigation({ status: 200, text: 'BMW iX3' }), {
    ok: true,
    kind: 'ok',
    retryable: false,
  })

  const forbidden = classifyNavigation({ status: 403 })
  assert.equal(forbidden.ok, false)
  assert.equal(forbidden.kind, 'blocked')
  assert.equal(forbidden.retryable, true)
  assert.match(forbidden.reason ?? '', /403/)

  const auth = classifyNavigation({ status: 401 })
  assert.equal(auth.kind, 'blocked')
  assert.equal(auth.retryable, false)

  // Um bloqueio conhecido não é reclassificado como erro HTTP genérico.
  const unavailable = classifyNavigation({ status: 503, error: new Error('net::ERR_FAILED') })
  assert.equal(unavailable.kind, 'blocked')
  assert.equal(unavailable.retryable, true)
})

test('classifyNavigation: erros HTTP 4xx não repetem, 5xx e 408 repetem', () => {
  const missing = classifyNavigation({ status: 404 })
  assert.equal(missing.ok, false)
  assert.equal(missing.kind, 'http')
  assert.equal(missing.retryable, false)
  assert.equal(missing.reason, 'HTTP 404 (página não encontrada)')

  const bad = classifyNavigation({ status: 400 })
  assert.equal(bad.retryable, false)

  const timeout = classifyNavigation({ status: 408 })
  assert.equal(timeout.retryable, true)

  const serverError = classifyNavigation({ status: 500 })
  assert.equal(serverError.kind, 'http')
  assert.equal(serverError.retryable, true)
  assert.equal(serverError.reason, 'HTTP 500 (erro interno do servidor)')

  const gateway = classifyNavigation({ status: 502 })
  assert.equal(gateway.retryable, true)
})

test('classifyNavigation: erro/timeout de navegação é falha repetível', () => {
  const timeout = classifyNavigation({ error: new Error('page.goto: Timeout 90000ms exceeded.') })
  assert.equal(timeout.ok, false)
  assert.equal(timeout.kind, 'navigation')
  assert.equal(timeout.retryable, true)
  assert.match(timeout.reason ?? '', /tempo esgotado/i)

  const reset = classifyNavigation({ error: new Error('net::ERR_CONNECTION_RESET') })
  assert.equal(reset.kind, 'navigation')
  assert.equal(reset.retryable, true)
  assert.match(reset.reason ?? '', /ERR_CONNECTION_RESET/)
})

test('sleep: espera cancelável por AbortSignal', async () => {
  await sleep(0)
  await assert.rejects(
    () => sleep(5000, AbortSignal.abort()),
    (error: Error) => error.name === 'AbortError',
  )
})
