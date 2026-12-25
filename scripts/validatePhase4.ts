/**
 * Validação automática da fase 4 (Chrome headless + DevTools Protocol).
 * - valores de teste do painel e inversão A/B;
 * - razão entre comprimentos projetados na lateral ortográfica (medida em píxeis);
 * - teclado, foco visível, troca A/B por teclado e fecho do painel com Esc;
 * - pares especiais: dois elétricos, dois gasolina, dados incompletos, nomes longos, sem modelo;
 * - ausência de imagens de carros e de deslocamento horizontal.
 * Uso: npx tsx scripts/validatePhase4.ts
 */
import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { inflateSync } from 'node:zlib'

const CHROME = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const PORT = 9334
const BASE = 'http://127.0.0.1:5201'
const outDir = join(process.cwd(), 'capturas', 'fase4')
mkdirSync(outDir, { recursive: true })
const profile = mkdtempSync(join(tmpdir(), 'axis-validate-'))

const CUSTOM_CARS = [
  { id: 'custom-sandero', marca: 'Dacia', modelo: 'Sandero Stepway', segmento: 'SUV', bodyStyle: 'SUV', preco_eur: 16400, potencia_cv: 110, motorizacao: 'Gasolina', dimensoes_mm: { comprimento: 4102, largura: 1848, altura: 1535, distancia_eixos: 2604 }, modelPath: '', importado: true },
  { id: 'custom-cla', marca: 'Mercedes-Benz', modelo: 'CLA 250+ EQ', segmento: 'Sedan', bodyStyle: 'Sedan', preco_eur: 55300, potencia_cv: 272, motorizacao: 'Elétrico', dimensoes_mm: { comprimento: 4723, largura: 1855, altura: 1468, distancia_eixos: 2790 }, modelPath: '', importado: true },
  { id: 'custom-gas-a', marca: 'Motor', modelo: 'Gasolina A', segmento: 'Citadino', bodyStyle: 'Hatchback', ano: 2024, preco_eur: 18500, motorizacao: 'Gasolina 1.0', potencia_cv: 100, peso_kg: 1100, consumo_wltp: { valor: 5.2, unidade: 'l/100 km' }, autonomia_ou_consumo: { tipo: 'consumo', valor: 5.2, unidade: 'l/100 km' }, dimensoes_mm: { comprimento: 4100, largura: 1750, altura: 1500, distancia_eixos: 2550, bagageira_litros: 320 }, modelPath: '', importado: true },
  { id: 'custom-gas-b', marca: 'Motor', modelo: 'Gasolina B', segmento: 'Sedan', bodyStyle: 'Sedan', ano: 2024, preco_eur: 23000, motorizacao: 'Gasolina 1.4', potencia_cv: 130, peso_kg: 1250, consumo_wltp: { valor: 6.4, unidade: 'l/100 km' }, autonomia_ou_consumo: { tipo: 'consumo', valor: 6.4, unidade: 'l/100 km' }, dimensoes_mm: { comprimento: 4350, largura: 1800, altura: 1470, distancia_eixos: 2650, bagageira_litros: 410 }, modelPath: '', importado: true },
  { id: 'custom-incompleto-a', marca: 'Marca Parcial', modelo: 'Modelo A', segmento: 'Citadino', bodyStyle: 'Hatchback', dimensoes_mm: { comprimento: 4000, largura: 1700, altura: 1500 }, modelPath: '', importado: true },
  { id: 'custom-incompleto-b', marca: 'Marca Parcial', modelo: 'Modelo B', segmento: 'Citadino', bodyStyle: 'Hatchback', preco_eur: 20000, potencia_cv: 120, dimensoes_mm: { comprimento: 4150, largura: 1720, altura: 1520, distancia_eixos: 2500 }, modelPath: '', importado: true },
  { id: 'custom-longo', marca: 'Automóveis e Veículos de Grande Dimensão', modelo: 'Série Especial de Edição Limitada com Nome Muito Comprido', segmento: 'Sedan', bodyStyle: 'Sedan', preco_eur: 45900, motorizacao: 'Híbrido plug-in', potencia_cv: 250, dimensoes_mm: { comprimento: 4900, largura: 1900, altura: 1450, distancia_eixos: 2900, bagageira_litros: 500 }, modelPath: '', importado: true },
  { id: 'custom-sem-modelo', marca: '', modelo: '', segmento: 'Sedan', bodyStyle: 'Sedan', preco_eur: 30000, potencia_cv: 180, dimensoes_mm: { comprimento: 4500, largura: 1800, altura: 1500, distancia_eixos: 2700 }, modelPath: '', importado: true },
  { id: 'custom-medida-a', marca: 'Medida', modelo: '4102 mm', segmento: 'Citadino', bodyStyle: 'Hatchback', dimensoes_mm: { comprimento: 4102, largura: 1750, altura: 1500 }, modelPath: '', importado: true },
  { id: 'custom-medida-b', marca: 'Medida', modelo: '4723 mm', segmento: 'Sedan', bodyStyle: 'Sedan', dimensoes_mm: { comprimento: 4723, largura: 1820, altura: 1460 }, modelPath: '', importado: true },
]

const chrome = spawn(CHROME, [
  '--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--disable-extensions',
  '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist',
  '--window-size=1280,800', 'about:blank',
], { stdio: 'ignore' })

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

// --- PNG (8 bits, RGB/RGBA, sem entrelaçamento) -------------------------------
interface Img { width: number; height: number; bpp: number; data: Buffer }
function decodePng(buf: Buffer): Img {
  let pos = 8
  let width = 0, height = 0, colorType = 0, bitDepth = 0
  const idats: Buffer[] = []
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos)
    const type = buf.toString('ascii', pos + 4, pos + 8)
    const data = buf.subarray(pos + 8, pos + 8 + len)
    pos += 12 + len
    if (type === 'IHDR') {
      width = data.readUInt32BE(0); height = data.readUInt32BE(4); bitDepth = data[8]; colorType = data[9]
      if (data[12] !== 0) throw new Error('PNG entrelaçado não suportado')
    } else if (type === 'IDAT') idats.push(data)
    else if (type === 'IEND') break
  }
  if (bitDepth !== 8 || (colorType !== 6 && colorType !== 2)) throw new Error(`PNG não suportado: ${bitDepth} bits, tipo ${colorType}`)
  const bpp = colorType === 6 ? 4 : 3
  const raw = inflateSync(Buffer.concat(idats))
  const stride = width * bpp
  const out = Buffer.alloc(height * stride)
  let prev = Buffer.alloc(stride)
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)]
    const line = raw.subarray(y * (stride + 1) + 1, y * (stride + 1) + 1 + stride)
    const cur = out.subarray(y * stride, (y + 1) * stride)
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? cur[x - bpp] : 0
      const b = prev[x]
      const c = x >= bpp ? prev[x - bpp] : 0
      let val = line[x]
      if (filter === 1) val += a
      else if (filter === 2) val += b
      else if (filter === 3) val += Math.floor((a + b) / 2)
      else if (filter === 4) {
        const p = a + b - c
        const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c)
        val += pa <= pb && pa <= pc ? a : pb <= pc ? b : c
      }
      cur[x] = val & 255
    }
    prev = cur
  }
  return { width, height, bpp, data: out }
}

// --- Resultados ---------------------------------------------------------------
const results: { ok: boolean; name: string; detail?: string }[] = []
function check(name: string, ok: boolean, detail?: string) {
  results.push({ ok, name, detail })
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`)
}
const norm = (s: string) => s.replace(/[\u00a0\u202f]/g, ' ').replace(/\s+/g, ' ').trim()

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
  await cmd('Page.addScriptToEvaluateOnNewDocument', {
    source: `try { localStorage.setItem('comparador3d.carros.v1', ${JSON.stringify(JSON.stringify(CUSTOM_CARS))}) } catch (e) {}`,
  })

  const evaluate = async (expression: string) => {
    const res = await cmd('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
    if (res?.exceptionDetails) throw new Error(`Erro na página: ${JSON.stringify(res.exceptionDetails).slice(0, 300)}`)
    return res?.result?.value
  }
  const url = (a: string, b: string) => `${BASE}/?view=compare&a=${a}&b=${b}`
  const clickTitle = (title: string) => evaluate(`[...document.querySelectorAll('button')].find((b) => b.getAttribute('title') === ${JSON.stringify(title)})?.click()`)
  const ensurePanel = (open: boolean) =>
    evaluate(`(() => { const isOpen = Boolean(document.querySelector('aside[aria-label="Especificações"]')); if (isOpen !== ${open}) [...document.querySelectorAll('button')].find((b) => b.getAttribute('title') === 'Especificações e comparação')?.click() })()`)

  const goto = async (target: string, width = 1920, height = 1080) => {
    await cmd('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 500 })
    await cmd('Page.navigate', { url: `${target}${target.includes('?') ? '&' : '?'}_=${Date.now()}` })
    for (let i = 0; i < 60; i++) {
      await sleep(250)
      if (await evaluate('Boolean(document.querySelector("canvas"))')) break
    }
    await sleep(2400)
  }
  const ui = async (mode: 'side' | 'overlay', view: 'lateral' | '3d', panel: boolean) => {
    await clickTitle(mode === 'overlay' ? 'Sobreposição holográfica' : 'Lado a lado')
    await sleep(200)
    await clickTitle(view === 'lateral' ? 'Vista Lateral' : 'Vista 3D')
    await sleep(400)
    await ensurePanel(panel)
    await sleep(900)
  }
  const asideText = async () => norm(await evaluate(`document.querySelector('aside[aria-label="Especificações"]')?.innerText ?? ''`))

  const press = async (key: string, code: string, vk: number) => {
    // Enter precisa de keyDown com texto para o Chrome acionar o botão focado.
    const down = key === 'Enter'
      ? { type: 'keyDown', key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, text: '\r', unmodifiedText: '\r' }
      : { type: 'rawKeyDown', key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk }
    await cmd('Input.dispatchKeyEvent', down)
    await cmd('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk })
    await sleep(150)
  }
  const focusInfo = () => evaluate(`(() => {
    const el = document.activeElement
    if (!el || el === document.body) return { body: true }
    const cs = getComputedStyle(el)
    return {
      tag: el.tagName,
      title: el.getAttribute('title') || '',
      label: (el.getAttribute('title') || el.getAttribute('aria-label') || el.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 70),
      focusVisible: el.matches(':focus-visible'),
      outlineStyle: cs.outlineStyle,
      outlineWidth: cs.outlineWidth,
      shadow: cs.boxShadow,
    }
  })()`)

  // 1. Valores de teste: Sandero Stepway (4102 mm, 16 400 €, 110 cv) vs CLA 250+ EQ (4723 mm, 55 300 €, 272 cv).
  await goto(url('custom-sandero', 'custom-cla'))
  await ui('side', 'lateral', true)
  const text1 = await asideText()
  check('preço: conclusão principal +38 900 €', /Mercedes-Benz CLA 250\+ EQ custa mais 38 900 € do que Dacia Sandero Stepway\./.test(text1))
  check('comprimento: +621 mm (+62,1 cm)', /\+621 mm \(\+62,1 cm\)/.test(text1) && /4 102 mm/.test(text1) && /4 723 mm/.test(text1))
  check('preço: linha +38 900 €', /\+38 900 €/.test(text1))
  check('potência: +162 cv', /\+162 cv/.test(text1))
  check('sem barras: secção do elétrico com "Não aplicável" no Sandero', /Secção do elétrico/i.test(text1) && /Não aplicável/.test(text1), `secção=${/Secção do elétrico/i.test(text1)}, na=${/Não aplicável/.test(text1)}`)

  // Indicadores da cena (painel fechado) com os mesmos cálculos.
  await ui('side', 'lateral', false)
  const kpi1 = norm(await evaluate(`document.querySelector('[aria-label="Resumo comparativo B face a A"]')?.innerText ?? ''`))
  check('cena: KpiStrip com +162 cv, +38 900 € e +62,1 cm', /\+162 ?cv/.test(kpi1) && /\+38 900 €/.test(kpi1) && /\+62,1 ?cm/.test(kpi1), kpi1.slice(0, 160))

  // 2. Inverter A/B (botão) e verificar sinais, nomes e conclusão.
  await ui('side', 'lateral', true)
  await clickTitle('Trocar A e B')
  await sleep(900)
  const text2 = await asideText()
  check('inversão: conclusão "custa menos 38 900 €"', /Dacia Sandero Stepway custa menos 38 900 € do que Mercedes-Benz CLA 250\+ EQ\./.test(text2))
  check('inversão: -621 mm (-62,1 cm)', /-621 mm \(-62,1 cm\)/.test(text2))
  check('inversão: -38 900 € e -162 cv', /-38 900 €/.test(text2) && /-162 cv/.test(text2))

  // Identificação A/B independente da cor: letras no cabeçalho e na tabela.
  const ab = await evaluate(`(() => {
    const sections = [...document.querySelectorAll('header section[aria-label^="Veículo"]')].map((s) => ({
      label: s.getAttribute('aria-label'),
      badge: s.querySelector('span[aria-hidden="true"]')?.textContent?.trim(),
      text: s.innerText.replace(/\\s+/g, ' ').trim().slice(0, 90),
    }))
    const cols = [...document.querySelectorAll('aside table thead th')].slice(0, 4).map((th) => th.innerText.replace(/\\s+/g, ' ').trim())
    return { sections, cols }
  })()`)
  check('A/B: letras explícitas no cabeçalho após troca', ab.sections.length === 2 && ab.sections[0].badge === 'A' && ab.sections[1].badge === 'B' && /CLA/.test(ab.sections[0].text) && /Sandero/.test(ab.sections[1].text), JSON.stringify(ab.sections.map((s: any) => [s.badge, s.text.slice(0, 30)])))
  check('A/B: letras explícitas no cabeçalho da tabela', ab.cols.some((c: string) => /A/.test(c)) && ab.cols.some((c: string) => /B/.test(c)), ab.cols.join(' | ').slice(0, 140))

  // Sem imagens de carros na página.
  const media = await evaluate(`(() => ({
    imgs: [...document.images].length,
    bgUrls: [...document.querySelectorAll('*')].filter((el) => getComputedStyle(el).backgroundImage.includes('url(')).length,
    svgImages: [...document.querySelectorAll('image')].length,
  }))()`)
  check('sem imagens de carros (img, image SVG, fundos com URL)', media.imgs === 0 && media.svgImages === 0 && media.bgUrls === 0, JSON.stringify(media))

  // 3. Teclado e foco visível: Tab até à troca A/B, Enter troca, continua até às abas, Enter muda de aba, Esc fecha.
  await goto(url('preset-dacia-sandero-stepway-2025', 'demo-mercedes-cla-250-eq'))
  await sleep(500)
  let swapFocus: any = null
  let tabsToSwap = 0
  const visited: any[] = []
  for (let i = 1; i <= 45; i++) {
    await press('Tab', 'Tab', 9)
    const info = await focusInfo()
    if (info.body) continue
    visited.push(info)
    if (info.title === 'Trocar A e B') { swapFocus = info; tabsToSwap = i; break }
  }
  check('teclado: troca A/B alcançável por Tab', Boolean(swapFocus), swapFocus ? `${tabsToSwap} Tabs, foco="${swapFocus.label}"` : 'não encontrada')
  check('foco visível na troca A/B', Boolean(swapFocus?.focusVisible) && swapFocus?.outlineStyle !== 'none' && parseFloat(swapFocus?.outlineWidth || '0') >= 1, swapFocus ? `${swapFocus.outlineStyle} ${swapFocus.outlineWidth}` : 'sem foco')
  if (swapFocus) {
    await press('Enter', 'Enter', 13)
    await sleep(700)
    const headerA = norm(await evaluate(`document.querySelector('header section[aria-label="Veículo A"]')?.innerText ?? ''`))
    check('teclado: Enter na troca A/B troca os carros', /CLA/.test(headerA), headerA.slice(0, 70))
    let tabFocus: any = null
    for (let i = 1; i <= 70; i++) {
      await press('Tab', 'Tab', 9)
      const info = await focusInfo()
      if (info.body) continue
      visited.push(info)
      if (info.label === 'Dimensões') { tabFocus = info; break }
    }
    check('foco visível numa aba do painel', Boolean(tabFocus?.focusVisible) && tabFocus?.outlineStyle !== 'none' && parseFloat(tabFocus?.outlineWidth || '0') >= 1, tabFocus ? `${tabFocus.label}: ${tabFocus.outlineStyle} ${tabFocus.outlineWidth}` : 'aba não alcançada')
    if (tabFocus) {
      await press('Enter', 'Enter', 13)
      await sleep(400)
      const pressed = await evaluate(`[...document.querySelectorAll('aside nav button')].filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.textContent.trim())`)
      check('teclado: Enter muda para a aba Dimensões', Array.isArray(pressed) && pressed.length === 1 && pressed[0] === 'Dimensões', JSON.stringify(pressed))
    }
    await press('Escape', 'Escape', 27)
    await sleep(500)
    const asideGone = await evaluate(`!document.querySelector('aside[aria-label="Especificações"]')`)
    check('teclado: Esc fecha o painel', Boolean(asideGone))
    const badFocus = visited.filter((v) => !v.focusVisible || v.outlineStyle === 'none' || parseFloat(v.outlineWidth || '0') < 1)
    check('foco visível em todos os elementos visitados por Tab', badFocus.length === 0, `${visited.length} paragens; sem anel: ${badFocus.length}${badFocus.length ? ' (' + badFocus.slice(0, 3).map((v) => v.label).join(', ') + ')' : ''}`)
  }

  // 3b. O canvas reenquadra ao fechar e ao abrir o painel, sem ficar com a largura antiga.
  await goto(url('preset-dacia-sandero-stepway-2025', 'demo-mercedes-cla-250-eq'))
  await ui('side', 'lateral', true)
  const sceneSize = () => evaluate(`(() => {
    const c = document.querySelector('canvas')
    return {
      canvas: c.getBoundingClientRect().width,
      attr: c.width / (window.devicePixelRatio || 1),
      container: c.parentElement.getBoundingClientRect().width,
      aside: Boolean(document.querySelector('aside[aria-label="Especificações"]')),
    }
  })()`)
  const reframeNotes: string[] = []
  let reframeOk = true
  for (let i = 0; i < 8; i++) {
    await ensurePanel(i % 2 === 1)
    await sleep(500)
    const s = await sceneSize()
    const expected = s.aside ? 1360 : 1920
    const fits = Math.abs(s.canvas - s.container) <= 1 && Math.abs(s.attr - s.container) <= 1.5 && Math.abs(s.container - expected) <= 2
    if (!fits) reframeOk = false
    reframeNotes.push(`${s.aside ? 'aberto' : 'fechado'}=${Math.round(s.canvas)}/${Math.round(s.container)}`)
  }
  check('canvas reenquadra ao abrir e fechar o painel (8 ciclos)', reframeOk, reframeNotes.join(' '))

  // 4. Razão entre comprimentos projetados na lateral ortográfica (4102 vs 4723 mm), em píxeis.
  await goto(url('custom-medida-a', 'custom-medida-b'))
  await ui('side', 'lateral', false)
  await sleep(1200)
  const rect = await evaluate(`(() => { const c = document.querySelector('canvas'); const r = c.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height } })()`)
  const shot = await cmd('Page.captureScreenshot', { format: 'png', fromSurface: true })
  const png = Buffer.from(shot.data, 'base64')
  writeFileSync(join(outDir, 'medicao-comprimentos.png'), png)
  const img = decodePng(png)
  const x0 = Math.max(0, Math.ceil(rect.x)), x1 = Math.min(img.width, Math.floor(rect.x + rect.w))
  const y0 = Math.max(0, Math.ceil(rect.y)), y1 = Math.min(img.height, Math.floor(rect.y + rect.h))
  const countCols = (kind: 'blue' | 'amber') => {
    const counts: number[] = []
    for (let x = x0; x < x1; x++) {
      let n = 0
      for (let y = y0; y < y1; y++) {
        const i = (y * img.width + x) * img.bpp
        const r = img.data[i], g = img.data[i + 1], b = img.data[i + 2]
        const hit = kind === 'blue' ? b - r > 30 && b > 70 && b >= g - 6 : r - b > 30 && r > 70 && r >= g - 6
        if (hit) n++
      }
      counts.push(n)
    }
    return counts
  }
  const extentOf = (counts: number[], threshold = 4) => {
    let first = -1, last = -1
    counts.forEach((n, i) => { if (n >= threshold) { if (first < 0) first = i; last = i } })
    return { first: x0 + first, last: x0 + last, length: first < 0 ? 0 : last - first + 1 }
  }
  const blue = extentOf(countCols('blue'))
  const amber = extentOf(countCols('amber'))
  const expected = 4723 / 4102
  const ratio = amber.length / blue.length
  const err = Math.abs(ratio - expected) / expected
  check(
    'lateral ortográfica: razão dos comprimentos projetados = 1,1514 ±1%',
    blue.length > 50 && amber.length > 50 && err <= 0.01,
    `A=${blue.length}px (${blue.first}–${blue.last}), B=${amber.length}px (${amber.first}–${amber.last}), razão=${ratio.toFixed(4)}, esperado=${expected.toFixed(4)}, erro=${(err * 100).toFixed(2)}%`,
  )
  check(
    'lateral ortográfica: frentes alinhadas (extremidade direita)',
    Math.abs(blue.last - amber.last) <= 3,
    `frente A=${blue.last}px, frente B=${amber.last}px, diferença=${Math.abs(blue.last - amber.last)}px`,
  )

  // 5. Pares especiais.
  await goto(url('cat-bmw-i5', 'cat-bmw-ix3'))
  await ui('side', 'lateral', true)
  const evText = await asideText()
  check('dois elétricos: valores, secção do elétrico e custo por 100 km', /519 km/.test(evText) && /745 km/.test(evText) && /Secção do elétrico/i.test(evText) && /Eletricidade/.test(evText) && /Custo por 100 km/i.test(evText) && /BMW ix3 tem mais 129 cv de potência do que BMW i5\./.test(evText), `519=${/519 km/.test(evText)} 745=${/745 km/.test(evText)} sec=${/Secção do elétrico/i.test(evText)} elec=${/Eletricidade/.test(evText)} custo=${/Custo por 100 km/i.test(evText)} concl=${/BMW ix3 tem mais 129 cv de potência do que BMW i5\./.test(evText)}`)
  check('dois elétricos: vantagens só onde há direção (sem "melhor" em comprimento)', !/Comprimento 5 060 mm 4 780 mm[^]*?melhor/.test(evText))

  await goto(url('custom-gas-a', 'custom-gas-b'))
  await ui('side', 'lateral', true)
  const gasText = await asideText()
  check('dois gasolina: sem secção do elétrico', !/Secção do elétrico/i.test(gasText))
  check('dois gasolina: custo por 100 km com tarifa explícita', /Custo por 100 km/i.test(gasText) && /Gasolina/.test(gasText) && /9,10 €/.test(gasText) && /11,20 €/.test(gasText) && /\+2,10 €\/100 km/.test(gasText))
  check('dois gasolina: conclusão de preço', /Motor Gasolina B custa mais 4 500 € do que Motor Gasolina A\./.test(gasText))

  await goto(url('custom-incompleto-a', 'custom-incompleto-b'))
  await ui('side', 'lateral', true)
  const incText = await asideText()
  check('dados incompletos: conclusão alternativa (comprimento)', /Marca Parcial Modelo B é 15 cm mais comprido do que Marca Parcial Modelo A \(\+150 mm\)\./.test(incText))
  check('dados incompletos: "Sem dados" e custo explicado', /Sem dados/.test(incText) && /Sem consumos WLTP nos dois carros\./.test(incText), `semDados=${/Sem dados/.test(incText)} motivo=${/Sem consumos WLTP nos dois carros\./.test(incText)}`)
  check('dados incompletos: sem secção do elétrico', !/Secção do elétrico/i.test(incText))

  await goto(url('custom-longo', 'custom-sem-modelo'))
  await ui('side', 'lateral', true)
  const longText = await asideText()
  check('nomes longos e sem modelo: nome de recurso e conclusão', /Modelo sem nome custa menos 15 900 € do que Automóveis e Veículos de Grande Dimensão/.test(longText))
  const overflowDesktop = await evaluate(`document.documentElement.scrollWidth <= window.innerWidth + 1`)
  check('nomes longos: sem deslocamento horizontal a 1920', Boolean(overflowDesktop))

  await goto(url('custom-longo', 'custom-sem-modelo'), 390, 844)
  await ensurePanel(true)
  await sleep(600)
  const overflowMobile = await evaluate(`document.documentElement.scrollWidth <= window.innerWidth + 1`)
  check('nomes longos: sem deslocamento horizontal a 390', Boolean(overflowMobile), `scrollWidth=${await evaluate('document.documentElement.scrollWidth')}, innerWidth=390`)

  await goto(url('cat-toyota-yaris', 'cat-bmw-i5'), 390, 844)
  await ui('side', 'lateral', true)
  const overflowDefault = await evaluate(`document.documentElement.scrollWidth <= window.innerWidth + 1`)
  check('ecrã 390: sem deslocamento horizontal com painel aberto', Boolean(overflowDefault))

  ws.close()
}

main()
  .catch((err) => { console.error(err); process.exitCode = 1 })
  .finally(() => {
    chrome.kill()
    try { rmSync(profile, { recursive: true, force: true }) } catch { /* ok */ }
    const failures = results.filter((r) => !r.ok)
    console.log(`\nRESUMO: ${results.length} verificações, ${failures.length} falhas`)
    if (failures.length) process.exitCode = 1
  })
