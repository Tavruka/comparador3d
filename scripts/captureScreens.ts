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
const base = process.argv[3] ?? 'http://127.0.0.1:5201/?view=compare&a=cat-toyota-yaris&b=cat-bmw-i5'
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
    } else if (process.env.DIAG && (msg.method === 'Runtime.exceptionThrown' || msg.method === 'Runtime.consoleAPICalled')) {
      console.log('EVT', msg.method, JSON.stringify(msg.params).slice(0, 700))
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

  const capture = async (name: string, width: number, height: number, opts: { panel?: boolean; fullPage?: boolean; scrollAfter?: boolean; setup?: string; after?: string; url?: string } = {}) => {
    await cmd('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 500 })
    const target = opts.url ?? base
    await cmd('Page.navigate', { url: `${target}${target.includes('?') ? '&' : '?'}_=${Date.now()}` })
    for (let i = 0; i < 60; i++) {
      await sleep(250)
      if (await evaluate('Boolean(document.querySelector("canvas"))')) break
    }
    await sleep(2600)
    if (opts.setup) { await evaluate(opts.setup); await sleep(1700) }
    if (opts.after) { await evaluate(opts.after); await sleep(600) }
    if (process.env.DIAG) {
      console.log(name, 'LABELS', await evaluate(`JSON.stringify([...document.querySelectorAll('[data-cota]')].map(e=>{const r=e.getBoundingClientRect();return [e.dataset.cota+e.dataset.slot, Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom), e.style.visibility]}))`))
      console.log(name, await evaluate(`(() => { const c = document.querySelector('canvas'); const r = c?.getBoundingClientRect(); const p = c?.parentElement?.parentElement?.getBoundingClientRect(); return JSON.stringify({ canvas: r && [r.x, r.y, r.width, r.height], parent: p && [p.x, p.y, p.width, p.height], scroll: [scrollY, document.documentElement.scrollHeight], vw: innerWidth, vh: innerHeight, canvasAttr: c && [c.width, c.height], pres: [...document.querySelectorAll('button[aria-pressed="true"]')].map(b => b.getAttribute('title')) }); })()`))
      console.log(name, 'DOM', await evaluate(`(() => { const main=document.querySelector('main'); const root=main?.querySelector(':scope > div'); const left=root?.children[0]; const f=document.querySelector('footer'); const a=document.querySelector('aside[aria-label="Especificações"]'); const w=(el)=>el?Math.round(el.getBoundingClientRect().width):null; return JSON.stringify({ root:w(root), rootClass:root?.className?.slice(0,80), left:w(left), leftClass:left?.className?.slice(0,60), leftChildren:[...(left?.children??[])].map((el)=>[el.tagName,w(el)]), footer:w(f), aside:w(a), scrollW:document.documentElement.scrollWidth, mainHTML:main?.innerHTML.slice(0,90) }); })()`))
    }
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

  const phase = process.argv[2] ?? 'fase1'
  const click = (title: string) => `[...document.querySelectorAll('button')].find((b) => b.getAttribute('title') === '${title}')?.click()`
  const ensurePanel = (open: boolean) =>
    `(() => { const isOpen = Boolean(document.querySelector('aside[aria-label="Especificações"]')); if (isOpen !== ${open}) ${click('Especificações e comparação')} })()`

  const scrollPanelTo = (selector: string) =>
    `(() => { const panel = document.querySelector('aside[aria-label="Especificações"] .overflow-y-auto'); const target = document.querySelector('${selector}'); if (panel && target) panel.scrollTop = Math.max(0, target.offsetTop - panel.offsetTop - 16); })()`
  const clickText = (text: string) => `[...document.querySelectorAll('button, summary')].find((b) => b.textContent?.trim().startsWith('${text}'))?.click()`
  const CUSTOM_CARS = [
    { id: 'custom-gas-a', marca: 'Motor', modelo: 'Gasolina A', segmento: 'Citadino', bodyStyle: 'Hatchback', ano: 2024, preco_eur: 18500, motorizacao: 'Gasolina 1.0', potencia_cv: 100, peso_kg: 1100, consumo_wltp: { valor: 5.2, unidade: 'l/100 km' }, autonomia_ou_consumo: { tipo: 'consumo', valor: 5.2, unidade: 'l/100 km' }, dimensoes_mm: { comprimento: 4100, largura: 1750, altura: 1500, distancia_eixos: 2550, bagageira_litros: 320 }, modelPath: '', importado: true },
    { id: 'custom-gas-b', marca: 'Motor', modelo: 'Gasolina B', segmento: 'Sedan', bodyStyle: 'Sedan', ano: 2024, preco_eur: 23000, motorizacao: 'Gasolina 1.4', potencia_cv: 130, peso_kg: 1250, consumo_wltp: { valor: 6.4, unidade: 'l/100 km' }, autonomia_ou_consumo: { tipo: 'consumo', valor: 6.4, unidade: 'l/100 km' }, dimensoes_mm: { comprimento: 4350, largura: 1800, altura: 1470, distancia_eixos: 2650, bagageira_litros: 410 }, modelPath: '', importado: true },
    { id: 'custom-incompleto-a', marca: 'Marca Parcial', modelo: 'Modelo A', segmento: 'Citadino', bodyStyle: 'Hatchback', dimensoes_mm: { comprimento: 4000, largura: 1700, altura: 1500 }, modelPath: '', importado: true },
    { id: 'custom-incompleto-b', marca: 'Marca Parcial', modelo: 'Modelo B', segmento: 'Citadino', bodyStyle: 'Hatchback', preco_eur: 20000, potencia_cv: 120, dimensoes_mm: { comprimento: 4150, largura: 1720, altura: 1520, distancia_eixos: 2500 }, modelPath: '', importado: true },
    { id: 'custom-longo', marca: 'Automóveis e Veículos de Grande Dimensão', modelo: 'Série Especial de Edição Limitada com Nome Muito Comprido', segmento: 'Sedan', bodyStyle: 'Sedan', preco_eur: 45900, motorizacao: 'Híbrido plug-in', potencia_cv: 250, dimensoes_mm: { comprimento: 4900, largura: 1900, altura: 1450, distancia_eixos: 2900, bagageira_litros: 500 }, modelPath: '', importado: true },
    { id: 'custom-sem-modelo', marca: '', modelo: '', segmento: 'Sedan', bodyStyle: 'Sedan', preco_eur: 30000, potencia_cv: 180, dimensoes_mm: { comprimento: 4500, largura: 1800, altura: 1500, distancia_eixos: 2700 }, modelPath: '', importado: true },
    { id: 'custom-medida-a', marca: 'Medida', modelo: '4102 mm', segmento: 'Citadino', bodyStyle: 'Hatchback', dimensoes_mm: { comprimento: 4102, largura: 1750, altura: 1500 }, modelPath: '', importado: true },
    { id: 'custom-medida-b', marca: 'Medida', modelo: '4723 mm', segmento: 'Sedan', bodyStyle: 'Sedan', dimensoes_mm: { comprimento: 4723, largura: 1820, altura: 1460 }, modelPath: '', importado: true },
  ]

  if (phase === 'fase4') {
    await cmd('Page.addScriptToEvaluateOnNewDocument', {
      source: `try { localStorage.setItem('comparador3d.carros.v1', ${JSON.stringify(JSON.stringify(CUSTOM_CARS))}) } catch (e) {}`,
    })
    const url = (a: string, b: string) => `http://127.0.0.1:5201/?view=compare&a=${a}&b=${b}`
    const sanderoCla = url('preset-dacia-sandero-stepway-2025', 'demo-mercedes-cla-250-eq')
    const views = {
      lateral: `${click('Lado a lado')}; ${click('Vista Lateral')}`,
      sobreposicao: `${click('Sobreposição holográfica')}; ${click('Vista 3D')}`,
      '3d-livre': `${click('Lado a lado')}; ${click('Vista 3D')}`,
    }

    for (const [width, height] of [[1920, 1080], [1366, 768], [390, 844]] as const) {
      for (const [viewName, viewSetup] of Object.entries(views)) {
        for (const open of [true, false]) {
          const state = open ? 'aberto' : 'fechado'
          await capture(`${width}-${viewName}-${state}`, width, height, {
            setup: `${viewSetup}; ${ensurePanel(open)}`,
          })
        }
      }
    }

    // À largura de telemóvel o painel fica abaixo da cena: captura extra com o Resumo visível.
    await capture('390-lateral-aberto-painel', 390, 844, {
      url: sanderoCla,
      setup: `${click('Lado a lado')}; ${click('Vista Lateral')}; ${ensurePanel(true)}`,
      after: `document.querySelector('aside[aria-label="Especificações"]')?.scrollIntoView({ block: 'start' })`,
    })

    // Casos de validação (painel no Resumo).
    await capture('1920-validacao-sandero-cla', 1920, 1080, { url: sanderoCla, setup: `${views.lateral}; ${ensurePanel(true)}` })
    await capture('1920-validacao-comprimentos-fechado', 1920, 1080, { url: url('custom-medida-a', 'custom-medida-b'), setup: `${views.lateral}; ${ensurePanel(false)}` })
    await capture('1920-dois-eletricos', 1920, 1080, { url: url('cat-bmw-i5', 'cat-bmw-ix3'), setup: `${views.lateral}; ${ensurePanel(true)}`, after: scrollPanelTo('[aria-label="Custo por 100 km"]') })
    await capture('1920-dois-gasolina', 1920, 1080, { url: url('custom-gas-a', 'custom-gas-b'), setup: `${views.lateral}; ${ensurePanel(true)}`, after: scrollPanelTo('[aria-label="Custo por 100 km"]') })
    await capture('1920-dados-incompletos', 1920, 1080, { url: url('custom-incompleto-a', 'custom-incompleto-b'), setup: `${views.lateral}; ${ensurePanel(true)}` })
    await capture('1920-nomes-longos-sem-modelo', 1920, 1080, { url: url('custom-longo', 'custom-sem-modelo'), setup: `${views.lateral}; ${ensurePanel(true)}` })
  } else if (phase === 'fase3') {
    const yarisI5 = 'http://127.0.0.1:5201/?view=compare&a=cat-toyota-yaris&b=cat-bmw-i5'
    const evPair = 'http://127.0.0.1:5201/?view=compare&a=cat-bmw-i5&b=cat-bmw-ix3'
    const pricePair = 'http://127.0.0.1:5201/?view=compare&a=preset-tesla-model-3-2024&b=preset-bmw-i4-2024'
    const baseSetup = `${click('Lado a lado')}; ${click('Vista Lateral')}; ${ensurePanel(true)}`

    await capture('1920-resumo-yaris-i5', 1920, 1080, { url: yarisI5, setup: baseSetup })
    await capture('1920-resumo-trocado', 1920, 1080, { url: yarisI5, setup: `${click('Trocar A e B')}; ${baseSetup}` })
    await capture('1920-resumo-fontes', 1920, 1080, { url: yarisI5, setup: baseSetup, after: `${clickText('Ver fontes')}; ${scrollPanelTo('[aria-label="Secção do elétrico"]')}` })
    await capture('1920-resumo-eletricos', 1920, 1080, { url: evPair, setup: baseSetup, after: scrollPanelTo('[aria-label="Custo por 100 km"]') })
    await capture('1920-resumo-preco', 1920, 1080, { url: pricePair, setup: baseSetup })
    await capture('1920-medidas-cena', 1920, 1080, { url: yarisI5, setup: `${ensurePanel(false)}; ${click('Lado a lado')}; ${click('Vista Lateral')}`, after: clickText('Ver medidas') })
    await capture('1366-resumo', 1366, 768, { url: yarisI5, setup: baseSetup })
    await capture('390-resumo', 390, 844, { url: yarisI5, setup: baseSetup, after: `document.querySelector('aside[aria-label="Especificações"]')?.scrollIntoView({ block: 'start' })` })
  } else if (phase === 'fase2') {
    // Cada captura define o estado por cliques, para não depender das preferências guardadas.
    await capture('1920-default-lateral-aberto', 1920, 1080, { setup: `${click('Lado a lado')}; ${click('Vista Lateral')}; ${ensurePanel(true)}` })
    await capture('1920-lateral-fechado', 1920, 1080, { setup: `${click('Lado a lado')}; ${click('Vista Lateral')}; ${ensurePanel(false)}` })
    await capture('1920-overlay-3d', 1920, 1080, { setup: `${ensurePanel(false)}; ${click('Sobreposição holográfica')}; ${click('Vista 3D')}` })
    await capture('1920-3d-livre', 1920, 1080, { setup: `${ensurePanel(false)}; ${click('Lado a lado')}; ${click('Vista 3D')}` })
    await capture('1920-frente', 1920, 1080, { setup: `${ensurePanel(false)}; ${click('Lado a lado')}; ${click('Vista Frente')}` })
    await capture('1920-topo', 1920, 1080, { setup: `${ensurePanel(false)}; ${click('Lado a lado')}; ${click('Vista Topo')}` })
    await capture('1366-default-lateral-aberto', 1366, 768, { setup: `${click('Lado a lado')}; ${click('Vista Lateral')}; ${ensurePanel(true)}` })
    await capture('1366-overlay-3d', 1366, 768, { setup: `${ensurePanel(false)}; ${click('Sobreposição holográfica')}; ${click('Vista 3D')}` })
    await capture('390-lateral-fechado', 390, 844, { setup: `${click('Lado a lado')}; ${click('Vista Lateral')}; ${ensurePanel(false)}` })
    await capture('390-lateral-aberto', 390, 844, { setup: `${click('Lado a lado')}; ${click('Vista Lateral')}; ${ensurePanel(true)}` })
    await capture('390-overlay-3d', 390, 844, { setup: `${ensurePanel(false)}; ${click('Sobreposição holográfica')}; ${click('Vista 3D')}` })
  } else {
    // Fase 1: painel fechado/aberto nos três tamanhos.
    await capture('1920-fechado', 1920, 1080)
    await capture('1920-aberto', 1920, 1080, { panel: true })
    await capture('1366-fechado', 1366, 768)
    await capture('1366-aberto', 1366, 768, { panel: true })
    await capture('390-fechado', 390, 844)
    await capture('390-aberto', 390, 844, { panel: true })
    await capture('390-aberto-painel', 390, 844, { panel: true, scrollAfter: true })
  }

  ws.close()
}

main()
  .catch((err) => { console.error(err); process.exitCode = 1 })
  .finally(() => { chrome.kill(); try { rmSync(profile, { recursive: true, force: true }) } catch { /* ok */ } })
