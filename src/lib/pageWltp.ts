/**
 * Lê intervalos WLTP no texto arquivado da página do fabricante.
 * Um intervalo verdadeiro (mín ≠ máx) nunca deve ser reduzido a um escalar.
 * Limites iguais (ex.: 14,39-14,39) contam como valor único.
 */

export interface WltpInterval {
  min: number
  max: number
}

const DASH = String.raw`[-–−]`
const NUM = String.raw`(\d+(?:[.,]\d+)?)`

function parseNum(raw: string): number {
  return Number(raw.replace(',', '.'))
}

function uniqueIntervals(items: WltpInterval[]): WltpInterval[] {
  const seen = new Set<string>()
  const out: WltpInterval[] = []
  for (const item of items) {
    const key = `${item.min}|${item.max}`
    if (seen.has(key)) continue
    seen.add(key)
    out.push(item)
  }
  return out
}

export function isTrueInterval(interval: WltpInterval | null | undefined): boolean {
  return !!interval && Number.isFinite(interval.min) && Number.isFinite(interval.max) && interval.min !== interval.max
}

function collectIntervals(text: string, re: RegExp): WltpInterval[] {
  const out: WltpInterval[] = []
  for (const match of text.matchAll(re)) {
    const min = parseNum(match[1])
    const max = parseNum(match[2])
    if (!Number.isFinite(min) || !Number.isFinite(max)) continue
    out.push({ min, max })
  }
  return uniqueIntervals(out)
}

function wltpRangeWindows(text: string): string[] {
  const windows: string[] = []
  const re = /(?:autonomia(?:\s+el[eé]ctrica)?|electric range)[^\n]{0,40}(?:wltp)?[^\n]{0,40}(?:\n+[^\n]{0,40}){0,3}/gi
  for (const match of text.matchAll(re)) {
    const chunk = match[0]
    if (/recuperad|adicionad|10\s*min/i.test(chunk)) continue
    windows.push(chunk)
  }
  return windows
}

/** Intervalos de autonomia WLTP em km (ex.: 477–516, 518-626). */
export function findWltpRangeIntervals(text: string): WltpInterval[] {
  const labelled = wltpRangeWindows(text).flatMap((chunk) =>
    collectIntervals(chunk, new RegExp(String.raw`${NUM}\s*${DASH}\s*${NUM}`, 'gi')),
  )
  const bareKm = collectIntervals(text, new RegExp(String.raw`${NUM}\s*${DASH}\s*${NUM}\s*km\b`, 'gi'))
  return uniqueIntervals([...labelled, ...bareKm]).filter(
    (item) => item.min >= 50 && item.max <= 1500 && Math.max(item.min, item.max) >= Math.min(item.min, item.max),
  )
}

function wltpConsumptionWindows(text: string): string[] {
  const windows: string[] = []
  const re = /(?:consumo|consumption)[^\n]{0,80}(?:\n+[^\n]{0,40}){0,3}/gi
  for (const match of text.matchAll(re)) windows.push(match[0])
  return windows
}

/** Intervalos de consumo WLTP (ex.: 15,6–14,3 kWh/100 km, 6.1–5.9 l/100 km). */
export function findWltpConsumptionIntervals(text: string): WltpInterval[] {
  const labelled = wltpConsumptionWindows(text).flatMap((chunk) =>
    collectIntervals(chunk, new RegExp(String.raw`${NUM}\s*${DASH}\s*${NUM}`, 'gi')),
  )
  const withUnit = collectIntervals(
    text,
    new RegExp(String.raw`${NUM}\s*${DASH}\s*${NUM}\s*(?:kwh|l)\s*/\s*100`, 'gi'),
  )
  return uniqueIntervals([...labelled, ...withUnit]).filter((item) => {
    const hi = Math.max(item.min, item.max)
    const lo = Math.min(item.min, item.max)
    return lo >= 0.5 && hi <= 100
  })
}

export function pageHasWltpRangeInterval(text: string): boolean {
  return findWltpRangeIntervals(text).some(isTrueInterval)
}

export function pageHasWltpConsumptionInterval(text: string): boolean {
  return findWltpConsumptionIntervals(text).some(isTrueInterval)
}

/** A nota local já declara um intervalo WLTP (curadoria). */
export function versionNoteDeclaresWltpInterval(note: unknown): boolean {
  if (typeof note !== 'string' || !note.trim()) return false
  if (!/wltp/i.test(note)) return false
  // Só intervalos de autonomia/consumo (km ou kWh/l por 100 km), não outros números.
  return /(\d+(?:[.,]\d+)?)\s*[–-]\s*(\d+(?:[.,]\d+)?)\s*(?:km\b|kwh\s*\/\s*100(?:\s*km)?|l\s*\/\s*100(?:\s*km)?)/i.test(note)
    || /(?:autonomia|consumo)\s+(?:combinad[ao]|wltp)?[^\n]{0,40}?(\d+(?:[.,]\d+)?)\s*[–-]\s*(\d+(?:[.,]\d+)?)/i.test(note)
}

/**
 * O texto arquivado só é fiável se mencionar o modelo/versão local.
 * Evita ficheiros MINI mal associados (Cooper a apontar para o Aceman).
 */
export function archiveTextMatchesVehicle(text: string, brand: unknown, model: unknown, version?: unknown): boolean {
  const hay = text.toLocaleLowerCase('pt-PT')
  const modelTokens = String(model ?? '')
    .toLocaleLowerCase('pt-PT')
    .replace(/[^a-z0-9+]+/gi, ' ')
    .trim()
    .split(' ')
    .filter((p) => p.length >= 2)
  if (!modelTokens.length) return false
  const modelOk = modelTokens.every((part) => hay.includes(part))
  if (!modelOk) return false
  const versionTokens = String(version ?? '')
    .toLocaleLowerCase('pt-PT')
    .replace(/[^a-z0-9+]+/gi, ' ')
    .trim()
    .split(' ')
    .filter((p) => p.length >= 2)
  if (versionTokens.length && !versionTokens.some((part) => hay.includes(part))) return false
  const brandToken = String(brand ?? '')
    .toLocaleLowerCase('pt-PT')
    .replace(/[^a-z0-9+]+/gi, ' ')
    .trim()
  if (brandToken.length >= 2 && !hay.includes(brandToken.split(' ')[0] ?? brandToken)) return false
  return true
}
