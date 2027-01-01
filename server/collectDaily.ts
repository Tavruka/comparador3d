/**
 * Recolha diária automática: catálogo → fichas → análise de texto.
 *
 *   npm run recolher
 *   npm run recolher -- --dry-run            # só mostra o plano, não altera nada
 *   npm run recolher -- --brands=BMW --limit=2
 *   npm run recolher -- --all-models         # todos os modelos da árvore (LIMIT=0)
 *   npm run recolher -- --refresh-data       # volta a abrir todas as fichas
 *
 * Garantias: trava de instância única em `.cache/locks/collect.lock`, log em
 * `.cache/logs/collect-AAAA-MM-DD.log` e resumo JSON em
 * `.cache/logs/collect-AAAA-MM-DD.json` + `collect-latest.json`.
 */
import { spawn } from 'node:child_process'
import { appendFileSync, existsSync, mkdirSync } from 'node:fs'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { CRAWL_REPORT_PREFIX, type CrawlReport } from './crawlRun'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const CACHE = join(ROOT, '.cache')
const LOG_DIR = join(CACHE, 'logs')
const LOCK_FILE = join(CACHE, 'locks', 'collect.lock')
const VEHICLES = join(ROOT, 'data', 'sources', 'veiculos.json')
interface Options {
  help: boolean
  dryRun: boolean
  catalog: boolean
  refreshCatalog: boolean
  data: boolean
  refreshData: boolean
  analyze: boolean
  brands?: string[]
  limit: number
  allModels: boolean
  concurrency: number
  delayMs: number
  settleMs: number
  retries: number
  backoffMs: number
  cacheTtlDays: number
  collectImages: boolean
}

const HELP = `Uso: npm run recolher -- [opções]

Passos (todos por omissão):
  --no-catalog           não atualiza o catálogo de links
  --no-refresh-catalog   usa a cache do catálogo (por omissão força refresh)
  --no-data              não visita fichas de modelos
  --refresh-data         ignora a cache das fichas (volta a abrir todas)
  --no-analyze           não analisa o texto arquivado

Alcance / ritmo:
  --brands=BMW,Kia       só estas marcas (nomes de manufacturerSources.ts)
  --limit=N              modelos por marca no passo dados (5); 0 = todos
  --all-models           visita todos os modelos da árvore (equivale a --limit=0)
  --concurrency=N        marcas em paralelo no passo dados (2)
  --delay-ms=N           pausa base entre páginas da mesma marca (3500, com jitter)
  --settle-ms=N          espera após carregar cada página (2000)
  --retries=N            repetições após bloqueio anti-bot (2)
  --backoff-ms=N         base do recuo exponencial entre repetições (8000)
  --cache-ttl-days=N     validade da cache das fichas (7)
  --collect-images       recolhe URLs de imagens nas fichas (desligado por omissão)
  --no-collect-images    não recolhe URLs de imagens nas fichas (omissão)

Outros:
  --dry-run              mostra o plano e sai sem alterar ficheiros
  --help`

function parseArgs(argv: string[]): Options {
  const opts: Options = {
    help: false,
    dryRun: false,
    catalog: true,
    refreshCatalog: true,
    data: true,
    refreshData: false,
    analyze: true,
    limit: 5,
    allModels: false,
    concurrency: 2,
    delayMs: 3500,
    settleMs: 2000,
    retries: 2,
    backoffMs: 8000,
    cacheTtlDays: 7,
    collectImages: false,
  }
  for (const arg of argv) {
    if (arg === '--help' || arg === '-h') opts.help = true
    else if (arg === '--dry-run') opts.dryRun = true
    else if (arg === '--no-catalog') opts.catalog = false
    else if (arg === '--refresh-catalog') opts.refreshCatalog = true
    else if (arg === '--no-refresh-catalog') opts.refreshCatalog = false
    else if (arg === '--no-data') opts.data = false
    else if (arg === '--refresh-data') opts.refreshData = true
    else if (arg === '--no-analyze') opts.analyze = false
    else if (arg === '--collect-images') opts.collectImages = true
    else if (arg === '--no-collect-images') opts.collectImages = false
    else if (arg.startsWith('--brands=')) {
      opts.brands = arg.slice('--brands='.length).split(',').map((b) => b.trim()).filter(Boolean)
    } else if (arg === '--all-models') {
      opts.allModels = true
      opts.limit = 0
    } else if (arg.startsWith('--limit=')) {
      opts.limit = numberArg(arg, 0)
      if (opts.limit === 0) opts.allModels = true
    } else if (arg.startsWith('--concurrency=')) opts.concurrency = numberArg(arg, 1)
    else if (arg.startsWith('--delay-ms=')) opts.delayMs = numberArg(arg, 0)
    else if (arg.startsWith('--settle-ms=')) opts.settleMs = numberArg(arg, 0)
    else if (arg.startsWith('--retries=')) opts.retries = numberArg(arg, 0)
    else if (arg.startsWith('--backoff-ms=')) opts.backoffMs = numberArg(arg, 0)
    else if (arg.startsWith('--cache-ttl-days=')) opts.cacheTtlDays = numberArg(arg, 0)
    else throw new Error(`Opção desconhecida: ${arg} (usa --help)`)
  }
  return opts
}

function numberArg(arg: string, min: number): number {
  const value = Number(arg.slice(arg.indexOf('=') + 1))
  if (!Number.isFinite(value) || value < min) throw new Error(`Valor inválido em ${arg}`)
  return value
}

// ---------------------------------------------------------------- log / ficheiros

const startedAt = new Date()
const dateTag = startedAt.toISOString().slice(0, 10)
const logFile = join(LOG_DIR, `collect-${dateTag}.log`)

function stamp(): string {
  return new Date().toLocaleTimeString('pt-PT', { hour12: false })
}

function log(message: string): void {
  const line = `[${stamp()}] ${message}`
  console.log(line)
  try {
    mkdirSync(LOG_DIR, { recursive: true })
    appendFileSync(logFile, `[${startedAt.toISOString().slice(0, 10)} ${stamp()}] ${message}\n`, 'utf8')
  } catch {
    // Sem log em disco não perde a execução.
  }
}

async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    return JSON.parse(await readFile(file, 'utf8')) as T
  } catch {
    return fallback
  }
}

function childEnv(extra: Record<string, string | undefined> = {}): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env, ...extra }
  // A Stagehand desliga o sandbox do Chrome quando CI está definida.
  delete env.CI
  for (const [key, value] of Object.entries(extra)) if (value === undefined) delete env[key]
  return env
}

// ---------------------------------------------------------------- trava de instância

function isAlive(pid: number): boolean {
  try {
    process.kill(pid, 0)
    return true
  } catch (error) {
    // EPERM = existe mas é de outro utilizador; ESRCH = não existe.
    return (error as NodeJS.ErrnoException).code === 'EPERM'
  }
}

async function acquireLock(): Promise<() => Promise<void>> {
  await mkdir(dirname(LOCK_FILE), { recursive: true })
  const existing = await readJson<{ pid?: number; at?: number } | null>(LOCK_FILE, null)
  const maxAge = 12 * 60 * 60 * 1000
  if (
    existing?.pid &&
    existing.pid !== process.pid &&
    isAlive(existing.pid) &&
    Date.now() - (existing.at ?? 0) < maxAge
  ) {
    throw new Error(
      `Outra recolha já está em curso (PID ${existing.pid}, desde ${new Date(existing.at ?? 0).toLocaleString('pt-PT')}).`,
    )
  }
  await writeFile(
    LOCK_FILE,
    JSON.stringify({ pid: process.pid, at: Date.now(), argv: process.argv.slice(2) }, null, 2),
    'utf8',
  )
  return async () => {
    const current = await readJson<{ pid?: number } | null>(LOCK_FILE, null)
    if (current?.pid === process.pid) await rm(LOCK_FILE, { force: true })
  }
}

// ---------------------------------------------------------------- execução de passos

interface RunResult {
  code: number | null
  signal: NodeJS.Signals | null
  ms: number
  timedOut: boolean
  error?: string
  report?: CrawlReport
}

function run(
  command: string,
  args: string[],
  options: { cwd?: string; env?: Record<string, string | undefined>; timeoutMs?: number } = {},
): Promise<RunResult> {
  return new Promise((resolvePromise) => {
    const begin = Date.now()
    const child = spawn(command, args, {
      cwd: options.cwd ?? ROOT,
      env: childEnv(options.env),
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    let timedOut = false
    const timer = options.timeoutMs
      ? setTimeout(() => {
          timedOut = true
          log(`  ! tempo limite (${Math.round((options.timeoutMs ?? 0) / 60000)} min) atingido; a terminar`)
          child.kill('SIGTERM')
          setTimeout(() => child.kill('SIGKILL'), 5000).unref()
        }, options.timeoutMs)
      : null
    if (timer) timer.unref()

    let report: CrawlReport | undefined
    const logLine = (stream: 'stdout' | 'stderr', line: string): void => {
      if (!line.trim()) return
      if (stream === 'stdout' && line.startsWith(CRAWL_REPORT_PREFIX)) {
        try {
          report = JSON.parse(line.slice(CRAWL_REPORT_PREFIX.length)) as CrawlReport
          return
        } catch {
          // Mantém a linha no log se o processo tiver emitido um resumo inválido.
        }
      }
      log(`  ${stream === 'stderr' ? '! ' : ''}${line}`)
    }

    const buffers: Record<'stdout' | 'stderr', string> = { stdout: '', stderr: '' }
    const flush = (stream: 'stdout' | 'stderr', chunk: Buffer): void => {
      buffers[stream] += chunk.toString('utf8')
      const lines = buffers[stream].split(/\r?\n/)
      buffers[stream] = lines.pop() ?? ''
      for (const line of lines) logLine(stream, line)
    }
    child.stdout.on('data', (chunk: Buffer) => flush('stdout', chunk))
    child.stderr.on('data', (chunk: Buffer) => flush('stderr', chunk))
    const finish = (result: Omit<RunResult, 'ms' | 'timedOut'>): void => {
      if (timer) clearTimeout(timer)
      for (const stream of ['stdout', 'stderr'] as const) {
        const rest = buffers[stream].trim()
        logLine(stream, rest)
      }
      resolvePromise({ ...result, ms: Date.now() - begin, timedOut, report })
    }
    child.on('error', (error) => finish({ code: null, signal: null, error: error.message }))
    child.on('close', (code, signal) => finish({ code, signal }))
  })
}

async function nodeScript(script: string, env: Record<string, string | undefined> = {}): Promise<CrawlReport> {
  const result = await run(process.execPath, ['--import', 'tsx', script], { env: { ...env, CRAWL_REPORT: '1' } })
  if (result.report && !result.timedOut && result.code != null) {
    const success = result.report.status === 'ok' || result.report.status === 'ignorado'
    if (success === (result.code === 0)) return result.report
  }
  return {
    status: 'falhou',
    detail: `Processo sem resumo válido (código ${result.code ?? result.signal ?? result.error ?? '?'}).`,
  }
}

// ---------------------------------------------------------------- estado / passos

interface VehicleSummary {
  id: string
  imageUrls?: string[]
  images?: { side?: string }
  modelUrl?: string
}

interface StepSummary extends CrawlReport {
  name: string
  ms: number
}

async function loadVehicles(): Promise<VehicleSummary[]> {
  return readJson<VehicleSummary[]>(VEHICLES, [])
}

async function stats(): Promise<Record<string, unknown>> {
  const vehicles = await loadVehicles()
  const catalog = await readJson<Array<{ brand: string; links?: unknown[]; error?: string | null }>>(
    join(CACHE, 'catalog-all.json'),
    [],
  )
  const analysis = await readJson<unknown[]>(join(CACHE, 'text-analysis.json'), [])
  return {
    veiculos: vehicles.length,
    veiculosComImagens: vehicles.filter((v) => (v.imageUrls?.length ?? 0) > 0).length,
    imageUrls: vehicles.reduce((total, v) => total + (v.imageUrls?.length ?? 0), 0),
    veiculosComModelo: vehicles.filter((v) => Boolean(v.modelUrl)).length,
    catalogoMarcas: catalog.length,
    catalogoLinks: catalog.reduce((total, entry) => total + (entry.links?.length ?? 0), 0),
    catalogoMarcasSemLinks: catalog.filter((entry) => !entry.links?.length).map((entry) => entry.brand),
    analisesTexto: analysis.length,
  }
}

function envForCatalog(opts: Options): Record<string, string | undefined> {
  return {
    DELAY_MS: String(opts.delayMs),
    SETTLE_MS: String(opts.settleMs),
    RETRIES: String(opts.retries),
    BACKOFF_MS: String(opts.backoffMs),
    REFRESH: opts.refreshCatalog ? '1' : '0',
    ...(opts.brands?.length ? { BRANDS: opts.brands.join(',') } : {}),
  }
}

function envForData(opts: Options): Record<string, string | undefined> {
  return {
    INPUT: undefined,
    LIMIT: String(opts.allModels ? 0 : opts.limit),
    ...(opts.allModels ? { ALL_MODELS: '1' } : {}),
    CONCURRENCY: String(opts.concurrency),
    DELAY_MS: String(opts.delayMs),
    SETTLE_MS: String(opts.settleMs),
    RETRIES: String(opts.retries),
    BACKOFF_MS: String(opts.backoffMs),
    CACHE_TTL_DAYS: String(opts.cacheTtlDays),
    REFRESH: opts.refreshData ? '1' : '0',
    COLLECT_IMAGES: opts.collectImages ? '1' : '0',
    ...(opts.brands?.length ? { BRANDS: opts.brands.join(',') } : {}),
  }
}

function planLines(opts: Options, catalogBrands: number): string[] {
  const lines: string[] = []
  const brandScope = opts.brands?.length ? opts.brands.join(', ') : `${catalogBrands ? `${catalogBrands} marcas` : 'todas as marcas'}`
  const pacing = `DELAY_MS=${opts.delayMs} SETTLE_MS=${opts.settleMs} RETRIES=${opts.retries} BACKOFF_MS=${opts.backoffMs}`
  if (opts.catalog) lines.push(`catálogo: ${brandScope}${opts.refreshCatalog ? ' (refresh)' : ' (cache)'} · ${pacing}`)
  if (opts.data) lines.push(`dados: LIMIT=${opts.allModels ? 0 : opts.limit}${opts.allModels ? ' (todos os modelos da árvore)' : ''} CONCURRENCY=${opts.concurrency} · ${pacing}${opts.refreshData ? ' REFRESH=1' : ''} CACHE_TTL_DAYS=${opts.cacheTtlDays}`)
  if (opts.analyze) lines.push('análise: texto arquivado → .cache/text-analysis.json')
  return lines
}

async function main(): Promise<number> {
  let opts: Options
  try {
    opts = parseArgs(process.argv.slice(2))
  } catch (error) {
    console.error((error as Error).message)
    return 2
  }
  if (opts.help) {
    console.log(HELP)
    return 0
  }

  const catalogBrands = (await readJson<unknown[]>(join(CACHE, 'catalog-all.json'), [])).length
  if (opts.dryRun) {
    console.log('Plano da recolha (dry-run, nada será alterado):')
    for (const line of planLines(opts, catalogBrands)) console.log(`  - ${line}`)
    return 0
  }

  let release: (() => Promise<void>) | null = null
  try {
    release = await acquireLock()
  } catch (error) {
    console.error((error as Error).message)
    return 1
  }

  const before = await stats()
  log(`Recolha iniciada: ${planLines(opts, catalogBrands).join(' ; ')}`)
  const steps: StepSummary[] = []

  const step = async (name: string, runStep: () => Promise<CrawlReport>): Promise<StepSummary> => {
    const began = Date.now()
    let report: CrawlReport
    try {
      report = await runStep()
    } catch (error) {
      report = { status: 'falhou', detail: (error as Error).message }
    }
    const entry = { name, ms: Date.now() - began, ...report }
    steps.push(entry)
    log(`${name}: ${entry.status} — ${entry.detail} (${(entry.ms / 1000).toFixed(1)} s)`)
    return entry
  }

  try {
    const catalog = opts.catalog
      ? await step('catalogo', () => nodeScript('server/buildCatalog.example.ts', envForCatalog(opts)))
      : undefined

    if (opts.data) {
      await step('dados', async () => catalog?.status === 'falhou'
        ? { status: 'ignorado', detail: 'A descoberta do catálogo falhou. Usa --no-catalog para trabalhar com os links guardados.' }
        : nodeScript('server/buildVehicleData.ts', envForData(opts)))
    }

    if (opts.analyze) {
      await step('analise', () => nodeScript('server/analyzeTextArchive.ts'))
    }

  } finally {
    const after = await stats()
    const finishedAt = new Date()
    const failed = steps.filter((entry) => entry.status === 'falhou')
    const summary = {
      startedAt: startedAt.toISOString(),
      finishedAt: finishedAt.toISOString(),
      durationMs: finishedAt.getTime() - startedAt.getTime(),
      argv: process.argv.slice(2),
      options: opts,
      before,
      after,
      steps,
      result: failed.length ? 'falhou'
        : steps.some((entry) => entry.status === 'parcial') ? 'parcial'
          : steps.some((entry) => entry.status === 'ok') ? 'ok' : 'ignorado',
    }
    try {
      await mkdir(LOG_DIR, { recursive: true })
      await writeFile(join(LOG_DIR, `collect-${dateTag}.json`), JSON.stringify(summary, null, 2), 'utf8')
      await writeFile(join(LOG_DIR, 'collect-latest.json'), JSON.stringify(summary, null, 2), 'utf8')
    } catch (error) {
      log(`Não foi possível gravar o resumo: ${(error as Error).message}`)
    }
    log(
      `Recolha terminada: ${summary.result} (${(summary.durationMs / 1000).toFixed(1)} s; ` +
        `veículos ${String(before.veiculos)}→${String(after.veiculos)}, ` +
        `imagens ${String(before.imageUrls)}→${String(after.imageUrls)}, ` +
        `passos falhados ${failed.length}).`,
    )
    await release?.()
  }

  return steps.some((entry) => entry.status === 'falhou' || entry.status === 'parcial') ? 1 : 0
}

if (!existsSync(join(ROOT, 'package.json'))) {
  console.error('Executa a partir da raiz do projeto (package.json não encontrado).')
  process.exit(1)
}

process.exitCode = await main()
