/**
 * Diagnostica a recolha ao vivo de UM veículo, passo a passo.
 *
 *   npm run diagnosticar -- bmw-ix3
 *   npm run diagnosticar -- bmw-ix3 https://pagina-oficial/...
 *
 * Nunca escreve em public/data/veiculos.json nem na cache do crawler.
 * O relatório fica em .cache/diagnose/<id>.json.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { lookup } from 'node:dns/promises'
import { localBrowser, Stagehand } from '@browserbasehq/stagehand'
import { imageCandidates, type ImageCandidate } from '../src/services/vehicle/imageCandidates'
import { readPageImages } from '../src/services/vehicle/readPageImages'
import { isAllowedSource } from './allowedSources'

const [id, urlArgument] = process.argv.slice(2)
if (!id || !/^[a-z0-9-]+$/.test(id)) {
  console.error('Uso: npm run diagnosticar -- <id> [url]')
  process.exit(1)
}
const vehicles: { id: string; sourceUrl?: string }[] = JSON.parse(await readFile('public/data/veiculos.json', 'utf8'))
const target = urlArgument ?? vehicles.find((v) => v.id === id)?.sourceUrl
if (!target || !isAllowedSource(target)) {
  console.error(`Sem URL oficial permitido para "${id}".`)
  process.exit(1)
}

const steps: { step: string; ok: boolean; detail: string }[] = []

/** Mensagem com a cadeia de causas, onde costuma estar o erro verdadeiro. */
function explain(error: unknown): string {
  const parts: string[] = []
  for (let e = error as (Error & { code?: string }) | undefined; e && parts.length < 5; e = e.cause as typeof e) {
    parts.push([e.code, e.message].filter(Boolean).join(' '))
  }
  return parts.join(' <- ') || String(error)
}

async function attempt<T>(step: string, work: () => Promise<T>, describe: (value: T) => string): Promise<T | undefined> {
  try {
    const value = await work()
    steps.push({ step, ok: true, detail: describe(value) })
    console.log(`OK    ${step}: ${describe(value)}`)
    return value
  } catch (error) {
    steps.push({ step, ok: false, detail: explain(error) })
    console.log(`FALHA ${step}: ${explain(error)}`)
    return undefined
  }
}

const set = ['CI', 'HTTP_PROXY', 'HTTPS_PROXY', 'NO_PROXY', 'CHROME_PATH', 'NODE_OPTIONS'].filter(
  (name) => process.env[name] ?? process.env[name.toLowerCase()],
)
await attempt('ambiente', async () => null, () => `${process.platform}, Node ${process.version}, definidas: ${set.join(', ') || 'nenhuma'}`)

const host = new URL(target).hostname
await attempt('dns', () => lookup(host), (r) => `${host} -> ${r.address}`)
const request = async (url: string) => (await fetch(url, { signal: AbortSignal.timeout(20_000) })).status
await attempt('fetch de controlo', () => request('https://example.com'), (s) => `HTTP ${s}`)
await attempt('fetch da página', () => request(target), (s) => `HTTP ${s}`)

let candidates: ImageCandidate[] = []

// O Stagehand junta --no-sandbox sozinho quando CI existe ou em Linux como root.
const sandboxWouldBeOff = Boolean(process.env.CI) || (process.platform === 'linux' && process.getuid?.() === 0)

if (sandboxWouldBeOff) {
  await attempt('arranque do Chrome', async () => {
    throw new Error('Não arrancado: neste ambiente o Stagehand desligaria o sandbox (CI definida ou root).')
  }, () => '')
} else {
  const browser = await attempt(
    'arranque do Chrome',
    () => localBrowser.launch({ headless: true, chromiumSandbox: true }),
    () => 'com sandbox',
  )
  if (browser) {
    let stagehand: Stagehand | undefined
    try {
      const page = await attempt(
        'ligação Stagehand',
        async () => {
          stagehand = await Stagehand.create({ browser })
          return (await browser.context.activePage()) ?? (await browser.context.newPage())
        },
        () => 'ligado',
      )
      if (page) {
        const open = async (url: string) => {
          await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60_000 })
          await page.waitForTimeout(1500)
          return { url: await page.url(), title: await page.title() }
        }
        const show = (r: { url: string; title: string }) => `"${r.title}" em ${r.url}`
        await attempt('navegação de controlo', () => open('https://example.com'), show)
        const loaded = await attempt('navegação à página', () => open(target), show)
        if (loaded && isAllowedSource(loaded.url)) {
          candidates =
            (await attempt(
              'imagens',
              async () => imageCandidates(await readPageImages(page), loaded.url),
              (c) => `${c.length} candidatas, ${c.filter((i) => i.hint === 'side').length} com pista de lateral`,
            )) ?? []
        }
      }
    } finally {
      await stagehand?.close().catch(() => undefined)
      await browser.close().catch(() => undefined)
    }
  }
}

await mkdir('.cache/diagnose', { recursive: true })
const out = `.cache/diagnose/${id}.json`
await writeFile(out, JSON.stringify({ id, url: target, at: new Date().toISOString(), steps, candidates }, null, 2))
for (const image of candidates.filter((c) => c.hint !== 'unknown').slice(0, 12)) {
  console.log(`  [${image.hint}] ${image.url}  ${image.alt}`)
}
console.log(`Relatório: ${out}`)
process.exitCode = steps.every((s) => s.ok) ? 0 : 1
