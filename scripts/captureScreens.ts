/**
 * Capturas de ecrã em tamanhos exatos com Chrome sem janela (DevTools Protocol).
 * Uso: npx tsx scripts/captureScreens.ts [fase] [urlBase]
 */
import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const PORT = 9333
const base = process.argv[3] ?? 'http://127.0.0.1:5200/?view=compare&a=cat-toyota-yaris&b=cat-bmw-i5'
const outDir = join(process.cwd(), 'capturas', process.argv[2] ?? 'fase1')
const profile = mkdtempSync(join(tmpdir(), 'axis-capture-'))
mkdirSync(outDir, { recursive: true })

const chrome = spawn(CHROME, [
  '--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--disable-extensions',
  '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist',
  '--window-size=1280,800', 'about:blank',
], { stdio: 'ignore' })

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

async function main() {
  let version: { webSocketDebuggerUrl: string } | undefined
  for (let i = 0; i < 40 && !version; i++) {
    await sleep(250)
    try { version = await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json() as typeof version } catch { /* espera */ }
  }
  if (!version) throw new Error('Chrome não arrancou')

  const ws = new WebSocket(version.webSocketDebuggerUrl)
  await new Promise<void>((resolve, reject) => { ws.onopen = () => resolve(); ws.onerror = () => reject(new Error('WS falhou')) })
  let seq = 0
  const pending = new Map<number, { resolve: (v: any) => void; reject: (e: Error) => void }>()
  ws.onmessage = (event) => {
    const msg = JSON.parse(String(event.data))
    if (msg.id && pending.has(msg.id)) {
      const p = pending.get(msg.id)!
      pending.delete(msg.id)
      if (msg.error) p.reject(new Error(JSON.stringify(msg.error)))
      else p.resolve(msg.result)
    }
  }
  const send = (method: string, params: Record<string, unknown> = {}, sessionId?: string) =>
    new Promise<any>((resolve, reject) => {
      const id = ++seq
      pending.set(id, { resolve, reject })
      ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }))
    })

  const { targetId } = await send('Target.createTarget', { url: 'about:blank' })
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true })
  const cmd = (method: string, params: Record<string, unknown> = {}) => send(method, params, sessionId)
  await cmd('Page.enable')
  await cmd('Runtime.enable')

  const evaluate = async (expression: string) => {
    const res = await cmd('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
    return res?.result?.value
  }

  const capture = async (name: string, width: number, height: number, opts: { panel?: boolean; fullPage?: boolean; scrollAfter?: boolean; setup?: string } = {}) => {
    await cmd('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 500 })
    await cmd('Page.navigate', { url: `${base}${base.includes('?') ? '&' : '?'}_=${Date.now()}` })
    for (let i = 0; i < 60; i++) {
      await sleep(250)
      if (await evaluate('Boolean(document.querySelector("canvas"))')) break
    }
    await sleep(2600)
    if (opts.setup) { await evaluate(opts.setup); await sleep(700) }
    if (opts.panel) {
      await evaluate(`[...document.querySelectorAll('button')].find((b) => b.getAttribute('title') === 'Especificações e comparação')?.click()`)
      await sleep(1400)
    }
    if (opts.scrollAfter) { await evaluate('window.scrollTo(0, document.body.scrollHeight)'); await sleep(700) }
    let clip: { x: number; y: number; width: number; height: number; scale: number } | undefined
    if (opts.fullPage) {
      const metrics = await cmd('Page.getLayoutMetrics')
      const h = Math.max(height, Math.ceil(metrics.cssContentSize?.height ?? height))
      await cmd('Emulation.setDeviceMetricsOverride', { width, height: h, deviceScaleFactor: 1, mobile: width < 500 })
      await sleep(900)
      clip = { x: 0, y: 0, width, height: h, scale: 1 }
    }
    const shot = await cmd('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: Boolean(opts.fullPage), ...(clip ? { clip } : {}) })
    writeFileSync(join(outDir, `${name}.png`), Buffer.from(shot.data, 'base64'))
    console.log(`OK ${name}.png (${width}x${clip?.height ?? height})`)
  }

  // Fase 1: painel fechado/aberto nos três tamanhos.
  await capture('1920-fechado', 1920, 1080)
  await capture('1920-aberto', 1920, 1080, { panel: true })
  await capture('1366-fechado', 1366, 768)
  await capture('1366-aberto', 1366, 768, { panel: true })
  await capture('390-fechado', 390, 844)
  await capture('390-aberto', 390, 844, { panel: true })
  await capture('390-aberto-painel', 390, 844, { panel: true, scrollAfter: true })

  ws.close()
}

main()
  .catch((err) => { console.error(err); process.exitCode = 1 })
  .finally(() => { chrome.kill(); try { rmSync(profile, { recursive: true, force: true }) } catch { /* ok */ } })
