/**
 * Recolha diária automática: catálogo → fichas → análise de texto → catálogo
 * dividido → imagens (ranking de vistas e, opcionalmente, extração/ajuste).
 *
 *   npm run recolher                         # recolha incremental normal
 *   npm run recolher -- --dry-run            # só mostra o plano, não altera nada
 *   npm run recolher -- --brands=BMW --limit=2 --no-images
 *   npm run recolher -- --refresh-data       # volta a abrir todas as fichas
 *   npm run recolher -- --images-limit=5 --extract
 *   npm run recolher -- --extract --fit      # extrai e ajusta no Blender (se existir)
 *
 * Garantias: trava de instância única em `.cache/locks/collect.lock`, log em
 * `.cache/logs/collect-AAAA-MM-DD.log` e resumo JSON em
 * `.cache/logs/collect-AAAA-MM-DD.json` + `collect-latest.json`.
 *
 * O passo das imagens usa o Python do `.venv` do mesh-fitter e, por omissão,
 * tenta CUDA (com fallback para CPU); `--cpu` força o CPU.
 */
import { spawn } from 'node:child_process'
import { appendFileSync, existsSync, mkdirSync } from 'node:fs'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const CACHE = join(ROOT, '.cache')
const LOG_DIR = join(CACHE, 'logs')
const LOCK_FILE = join(CACHE, 'locks', 'collect.lock')
const VEHICLES = join(ROOT, 'public', 'data', 'veiculos.json')
const MESH_DIR = join(ROOT, 'scripts', 'mesh-fitter')
const WORK_DIR = join(MESH_DIR, 'work')
const IS_WIN = process.platform === 'win32'

interface Options {
  help: boolean
  dryRun: boolean
  catalog: boolean
  refreshCatalog: boolean
  data: boolean
  refreshData: boolean
  analyze: boolean
  split: boolean
  images: boolean
  imagesLimit: number
  imagesForce: boolean
  imagesTimeoutMin: number
  diagnose: boolean
  extract: boolean
  fit: boolean
  cpu: boolean
  python: string
  brands?: string[]
  limit: number
  concurrency: number
  delayMs: number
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
  --no-split             não regenera public/data/catalogo
  --no-images            não classifica imagens candidatas
  --images-limit=N       máximo de veículos a classificar por execução (3)
  --images-force         volta a classificar mesmo com candidatas.json existente
  --images-timeout-min=N tempo máximo por veículo no rank_views (20)
  --diagnose             corre o diagnóstico ao vivo antes do ranking
  --extract              extrai a silhueta da melhor lateral (sem Blender)
  --fit                  extrai e corre o Blender (run.py) na melhor lateral
  --cpu                  força o CPU no rembg (por omissão usa CUDA se disponível)
  --gpu                  compatibilidade: usa CUDA se disponível (já é a omissão)
  --python=CAMINHO       interpretador do mesh-fitter

Alcance / ritmo:
  --brands=BMW,Kia       só estas marcas (nomes de manufacturerSources.ts)
  --limit=N              modelos por marca no passo dados (5)
  --concurrency=N        marcas em paralelo no passo dados (2)
  --delay-ms=N           pausa entre páginas da mesma marca (1200)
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
    split: true,
    images: true,
    imagesLimit: 3,
    imagesForce: false,
    imagesTimeoutMin: 20,
    diagnose: false,
    extract: false,
    fit: false,
    cpu: false,
    python:
      process.env.MESH_PYTHON ??
      join(MESH_DIR, '.venv', IS_WIN ? 'Scripts/python.exe' : 'bin/python'),
    limit: 5,
    concurrency: 2,
    delayMs: 1200,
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
    else if (arg === '--no-split') opts.split = false
    else if (arg === '--no-images') opts.images = false
    else if (arg === '--images-force') opts.imagesForce = true
    else if (arg === '--diagnose') opts.diagnose = true
    else if (arg === '--extract') opts.extract = true
    else if (arg === '--fit') opts.fit = true
    else if (arg === '--cpu') opts.cpu = true
    else if (arg === '--gpu') opts.cpu = false
    else if (arg === '--collect-images') opts.collectImages = true
    else if (arg === '--no-collect-images') opts.collectImages = false
    else if (arg.startsWith('--brands=')) {
      opts.brands = arg.slice('--brands='.length).split(',').map((b) => b.trim()).filter(Boolean)
    } else if (arg.startsWith('--limit=')) opts.limit = numberArg(arg, 1)
    else if (arg.startsWith('--concurrency=')) opts.concurrency = numberArg(arg, 1)
    else if (arg.startsWith('--delay-ms=')) opts.delayMs = numberArg(arg, 0)
    else if (arg.startsWith('--cache-ttl-days=')) opts.cacheTtlDays = numberArg(arg, 0)
    else if (arg.startsWith('--images-limit=')) opts.imagesLimit = numberArg(arg, 1)
    else if (arg.startsWith('--images-timeout-min=')) opts.imagesTimeoutMin = numberArg(arg, 1)
    else if (arg.startsWith('--python=')) opts.python = arg.slice('--python='.length)
    else throw new Error(`Opção desconhecida: ${arg} (usa --help)`)
  }
  if (opts.fit) opts.extract = true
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

    const buffers: Record<'stdout' | 'stderr', string> = { stdout: '', stderr: '' }
    const flush = (stream: 'stdout' | 'stderr', chunk: Buffer): void => {
      buffers[stream] += chunk.toString('utf8')
      const lines = buffers[stream].split(/\r?\n/)
      buffers[stream] = lines.pop() ?? ''
      for (const line of lines) {
        if (!line.trim()) continue
        if (stream === 'stderr') log(`  ! ${line}`)
        else log(`  ${line}`)
      }
    }
    child.stdout.on('data', (chunk: Buffer) => flush('stdout', chunk))
    child.stderr.on('data', (chunk: Buffer) => flush('stderr', chunk))
    const finish = (result: Omit<RunResult, 'ms' | 'timedOut'>): void => {
      if (timer) clearTimeout(timer)
      for (const stream of ['stdout', 'stderr'] as const) {
        const rest = buffers[stream].trim()
        if (rest) log(`  ${stream === 'stderr' ? '! ' : ''}${rest}`)
      }
      resolvePromise({ ...result, ms: Date.now() - begin, timedOut })
    }
    child.on('error', (error) => finish({ code: null, signal: null, error: error.message }))
    child.on('close', (code, signal) => finish({ code, signal }))
  })
}

function nodeScript(script: string, args: string[] = [], env: Record<string, string | undefined> = {}, timeoutMs?: number): Promise<RunResult> {
  return run(process.execPath, ['--import', 'tsx', script, ...args], { env, timeoutMs })
}

// ---------------------------------------------------------------- estado / passos

interface VehicleSummary {
  id: string
  imageUrls?: string[]
  images?: { side?: string }
  modelUrl?: string
}

interface StepSummary {
  name: string
  status: 'ok' | 'falhou' | 'ignorado'
  ms: number
  detail: string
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
  const workDirs = existsSync(WORK_DIR) ? await import('node:fs/promises').then((fs) => fs.readdir(WORK_DIR)) : []
  return {
    veiculos: vehicles.length,
    veiculosComImagens: vehicles.filter((v) => (v.imageUrls?.length ?? 0) > 0).length,
    imageUrls: vehicles.reduce((total, v) => total + (v.imageUrls?.length ?? 0), 0),
    veiculosComModelo: vehicles.filter((v) => Boolean(v.modelUrl)).length,
    catalogoMarcas: catalog.length,
    catalogoLinks: catalog.reduce((total, entry) => total + (entry.links?.length ?? 0), 0),
    catalogoMarcasSemLinks: catalog.filter((entry) => !entry.links?.length).map((entry) => entry.brand),
    analisesTexto: analysis.length,
    trabalhosImagens: workDirs.length,
  }
}

async function imageQueue(opts: Options): Promise<Array<{ id: string; imageUrls: number }>> {
  const vehicles = await loadVehicles()
  const queue: Array<{ id: string; imageUrls: number }> = []
  for (const vehicle of vehicles) {
    const count = vehicle.imageUrls?.length ?? 0
    if (!count) continue
    const done = existsSync(join(WORK_DIR, vehicle.id, 'candidatas.json'))
    if (done && !opts.imagesForce) continue
    queue.push({ id: vehicle.id, imageUrls: count })
  }
  return queue.slice(0, opts.imagesLimit)
}

async function runImages(opts: Options): Promise<StepSummary> {
  const started = Date.now()
  const queue = await imageQueue(opts)
  if (!queue.length) {
    log('Imagens: nenhum veículo novo com imageUrls para classificar.')
    return { name: 'imagens', status: 'ok', ms: Date.now() - started, detail: 'fila vazia' }
  }
  const timeoutMs = opts.imagesTimeoutMin * 60_000
  let failures = 0
  const details: string[] = []
  for (const item of queue) {
    log(`Imagens: ${item.id} (${item.imageUrls} URLs)`)
    const baseEnv = { PYTHONIOENCODING: 'utf-8', PYTHONUTF8: '1' }

    if (opts.diagnose) {
      const diag = await nodeScript('server/diagnoseLive.ts', [item.id], {}, 5 * 60_000)
      if (diag.code !== 0) {
        failures++
        details.push(`${item.id}: diagnóstico falhou`)
        log(`  ! diagnóstico falhou (código ${diag.code ?? diag.error ?? '?'})`)
        continue
      }
    }

    const pyArgs = ['rank_views.py', item.id, ...(opts.cpu ? ['--cpu'] : [])]
    const ranked = await run(opts.python, pyArgs, { cwd: MESH_DIR, env: baseEnv, timeoutMs })
    if (ranked.code !== 0) {
      failures++
      details.push(`${item.id}: ranking falhou`)
      log(`  ! rank_views falhou (código ${ranked.code ?? ranked.error ?? '?'})`)
      continue
    }

    const results = await readJson<Array<{ n: number; view: string; url: string; error: number | null }>>(
      join(WORK_DIR, item.id, 'candidatas.json'),
      [],
    )
    const count = (view: string): number => results.filter((entry) => entry.view === view).length
    const sides = results.filter((entry) => entry.view === 'lateral')
    let detail = `${item.id}: ${sides.length} lateral(is), ${count('frente/trás')} frente/trás, ${count('-')} rejeitadas`
    log(`  ${detail}`)
    for (const side of sides.slice(0, 3)) {
      log(`    #${String(side.n).padStart(3, '0')} desvio ${(side.error ?? 0) >= 0 ? '+' : ''}${((side.error ?? 0) * 100).toFixed(1)}%`)
    }

    if (opts.extract && sides.length) {
      const best = sides[0]
      const target = opts.fit ? 'run.py' : 'extract_silhouettes.py'
      const args = opts.fit
        ? ['run.py', item.id, '--side', best.url, ...(opts.cpu ? ['--cpu'] : [])]
        : ['extract_silhouettes.py', item.id, '--side', best.url, ...(opts.cpu ? ['--cpu'] : [])]
      log(`  ${target}: ${item.id} (${best.error == null ? '?' : (best.error * 100).toFixed(1) + '%'})`)
      const extracted = await run(opts.python, args, { cwd: MESH_DIR, env: baseEnv, timeoutMs: 20 * 60_000 })
      if (extracted.code === 0) {
        detail += opts.fit ? '; ajuste ok' : '; silhueta extraída'
      } else {
        failures++
        detail += `; ${target} falhou`
        log(`  ! ${target} falhou (código ${extracted.code ?? extracted.error ?? '?'})`)
      }
    }
    details.push(detail)
  }
  return {
    name: 'imagens',
    status: failures ? 'falhou' : 'ok',
    ms: Date.now() - started,
    detail: details.join(' | '),
  }
}

function envForCatalog(opts: Options): Record<string, string | undefined> {
  return {
    SETTLE_MS: '1500',
    ...(opts.refreshCatalog ? { REFRESH: '1' } : {}),
    ...(opts.brands?.length ? { BRANDS: opts.brands.join(',') } : {}),
  }
}

function envForData(opts: Options): Record<string, string | undefined> {
  return {
    INPUT: '.cache/catalog-all.json',
    LIMIT: String(opts.limit),
    CONCURRENCY: String(opts.concurrency),
    DELAY_MS: String(opts.delayMs),
    CACHE_TTL_DAYS: String(opts.cacheTtlDays),
    ...(opts.refreshData ? { REFRESH: '1' } : {}),
    ...(opts.collectImages ? {} : { COLLECT_IMAGES: '0' }),
    ...(opts.brands?.length ? { BRANDS: opts.brands.join(',') } : {}),
  }
}

function planLines(opts: Options, queue: Array<{ id: string; imageUrls: number }>, catalogBrands: number): string[] {
  const lines: string[] = []
  const brandScope = opts.brands?.length ? opts.brands.join(', ') : `${catalogBrands ? `${catalogBrands} marcas` : 'todas as marcas'}`
  if (opts.catalog) lines.push(`catálogo: ${brandScope}${opts.refreshCatalog ? ' (refresh)' : ' (cache)'}`)
  if (opts.data) lines.push(`dados: LIMIT=${opts.limit} CONCURRENCY=${opts.concurrency} DELAY_MS=${opts.delayMs}${opts.refreshData ? ' REFRESH=1' : ''} CACHE_TTL_DAYS=${opts.cacheTtlDays}`)
  if (opts.analyze) lines.push('análise: texto arquivado → .cache/text-analysis.json')
  if (opts.split) lines.push('catálogo dividido: public/data/catalogo')
  if (opts.images) {
    lines.push(
      `imagens: ${queue.length ? queue.map((q) => `${q.id} (${q.imageUrls})`).join(', ') : 'nada a fazer'}` +
        `${opts.diagnose ? ' + diagnose' : ''}${opts.extract ? (opts.fit ? ' + extração + Blender' : ' + extração') : ''}` +
        `${opts.cpu ? ' [CPU forçado]' : ' [CUDA se disponível]'}`,
    )
  }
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
    const queue = opts.images ? await imageQueue(opts) : []
    console.log('Plano da recolha (dry-run, nada será alterado):')
    for (const line of planLines(opts, queue, catalogBrands)) console.log(`  - ${line}`)
    console.log(`Config: python=${opts.python}`)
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
  log(`Recolha iniciada: ${planLines(opts, opts.images ? await imageQueue(opts) : [], catalogBrands).join(' ; ')}`)
  const steps: StepSummary[] = []

  const step = async (name: string, runStep: () => Promise<{ status: StepSummary['status']; detail: string; ms?: number }>): Promise<void> => {
    const began = Date.now()
    try {
      const result = await runStep()
      const entry: StepSummary = { name, status: result.status, ms: result.ms ?? Date.now() - began, detail: result.detail }
      steps.push(entry)
      log(`${name}: ${entry.status} — ${entry.detail} (${(entry.ms / 1000).toFixed(1)} s)`)
    } catch (error) {
      const entry: StepSummary = { name, status: 'falhou', ms: Date.now() - began, detail: (error as Error).message }
      steps.push(entry)
      log(`${name}: falhou — ${entry.detail}`)
    }
  }

  try {
    if (opts.catalog) {
      await step('catalogo', async () => {
        const result = await nodeScript('server/buildCatalog.example.ts', [], envForCatalog(opts))
        return {
          status: result.code === 0 ? 'ok' : 'falhou',
          detail: result.code === 0 ? 'links atualizados' : `código ${result.code ?? result.error ?? '?'}${result.timedOut ? ' (timeout)' : ''}`,
        }
      })
    }

    if (opts.data) {
      await step('dados', async () => {
        const result = await nodeScript('server/buildVehicleData.ts', [], envForData(opts))
        return {
          status: result.code === 0 ? 'ok' : 'falhou',
          detail: result.code === 0 ? 'fichas atualizadas' : `código ${result.code ?? result.error ?? '?'}${result.timedOut ? ' (timeout)' : ''}`,
        }
      })
    }

    if (opts.analyze) {
      await step('analise', async () => {
        const result = await nodeScript('server/analyzeTextArchive.ts', [])
        return {
          status: result.code === 0 ? 'ok' : 'falhou',
          detail: result.code === 0 ? 'texto analisado' : `código ${result.code ?? result.error ?? '?'}`,
        }
      })
    }

    if (opts.split) {
      await step('dividir', async () => {
        const result = await nodeScript('server/splitCatalog.ts', [])
        return {
          status: result.code === 0 ? 'ok' : 'falhou',
          detail: result.code === 0 ? 'catálogo dividido' : `código ${result.code ?? result.error ?? '?'}`,
        }
      })
    }

    if (opts.images) {
      await step('imagens', async () => {
        const summary = await runImages(opts)
        return { status: summary.status, detail: summary.detail, ms: summary.ms }
      })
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
      result: failed.length ? 'falhou' : 'ok',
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

  return steps.some((entry) => entry.status === 'falhou') ? 1 : 0
}

if (!existsSync(join(ROOT, 'package.json'))) {
  console.error('Executa a partir da raiz do projeto (package.json não encontrado).')
  process.exit(1)
}

process.exitCode = await main()
