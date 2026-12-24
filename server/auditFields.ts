import { readFileSync, existsSync } from 'node:fs'
import { parseSpecs } from '../src/lib/parseSpecs.ts'

const analysis = JSON.parse(readFileSync('.cache/text-analysis.json', 'utf8'))
const fieldCounts: Record<string, number> = {}
const equipSamples: string[] = []
let parsedOk = 0
for (const entry of analysis) {
  if (!existsSync(entry.file)) continue
  const text = readFileSync(entry.file, 'utf8')
  const { specs } = parseSpecs(text)
  parsedOk++
  for (const [k, v] of Object.entries(specs)) {
    if (v === undefined || v === null) continue
    if (Array.isArray(v) && !v.length) continue
    fieldCounts[k] = (fieldCounts[k] ?? 0) + 1
    if (k === 'equipamento' && equipSamples.length < 15 && Array.isArray(v)) {
      for (const item of v.slice(0, 5)) if (equipSamples.length < 15) equipSamples.push(item)
    }
  }
}
console.log('=== TEXTO ARQUIVADO (parseSpecs atualizado):', parsedOk, 'páginas ===')
for (const [k, n] of Object.entries(fieldCounts).sort((a, b) => b[1] - a[1])) {
  console.log(k.padEnd(24), String(n).padStart(4), '(' + ((n / parsedOk) * 100).toFixed(1) + '%)')
}
console.log('Amostras de equipamento:', equipSamples)

const rdw = JSON.parse(readFileSync('data/sources/rdw.json', 'utf8'))
console.log('\n=== BASE ABERTA (rdw.json):', rdw.length, 'carros ===')
const rdwStats: Record<string, number> = {
  lengthMm: rdw.filter((x: any) => x.dimensionsMm?.lengthMm).length,
  widthMm: rdw.filter((x: any) => x.dimensionsMm?.widthMm).length,
  heightMm: rdw.filter((x: any) => x.dimensionsMm?.heightMm).length,
  wheelbaseMm: rdw.filter((x: any) => x.dimensionsMm?.wheelbaseMm).length,
  emptyKg: rdw.filter((x: any) => x.massKg?.emptyKg).length,
  runningOrderKg: rdw.filter((x: any) => x.massKg?.runningOrderKg).length,
  maxPermissibleKg: rdw.filter((x: any) => x.massKg?.maxPermissibleKg).length,
  doors: rdw.filter((x: any) => x.doors).length,
  seats: rdw.filter((x: any) => x.seats).length,
  topSpeedKmh: rdw.filter((x: any) => x.topSpeedKmh).length,
  typeApproval: rdw.filter((x: any) => x.typeApproval).length,
  bodyTypeEu: rdw.filter((x: any) => x.bodyTypeEu).length,
  netPowerKw: rdw.filter((x: any) => x.fuel?.some((f: any) => f.netPowerKw)).length,
  wltpRangeKm: rdw.filter((x: any) => x.fuel?.some((f: any) => f.wltpRangeKm)).length,
  wltpConsumptionWhKm: rdw.filter((x: any) => x.fuel?.some((f: any) => f.wltpConsumptionWhKm)).length,
}
for (const [k, n] of Object.entries(rdwStats)) console.log(k.padEnd(24), String(n).padStart(4) + '/' + rdw.length)

const off = JSON.parse(readFileSync('data/sources/official.json', 'utf8'))
console.log('\n=== BASE RECOLHIDA (official.json):', off.length, 'carros ===')
for (const k of ['year', 'priceEur', 'powerHp', 'fuelType', 'bodyStyle', 'weightKg', 'sourceUrl']) {
  const n = off.filter((x: any) => x[k] !== null && x[k] !== undefined).length
  console.log(k.padEnd(24), String(n).padStart(4) + '/' + off.length)
}
