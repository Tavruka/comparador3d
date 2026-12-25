/**
 * Constrói a base de dados estruturada de homologação europeia (CC0) em
 * `data/sources/rdw.json`, separada dos dados recolhidos dos fabricantes.
 *
 * Nota de conformidade: este ficheiro é interno/local. Na interface pública,
 * NÃO mencionar o nome da entidade de origem (regra da nota CC0 respetiva).
 *
 * Uso:
 *   npx tsx server/buildRdwDb.ts --one-per-brand
 *   npx tsx server/buildRdwDb.ts --brands=BMW,CUPRA
 *   npx tsx server/buildRdwDb.ts                   # todos os carros de data/sources/veiculos.json
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'

const INPUT = process.env.INPUT ?? 'data/sources/veiculos.json'
const OUT = process.env.OUT ?? 'data/sources/rdw.json'
const API_BASE = 'https://opendata.rdw.nl/resource'

const QUERIES: Record<string, string> = {
  'bmw-ix3': "merk='BMW' AND handelsbenaming like '%IX3%'",
  'bmw-ix2': "merk='BMW' AND handelsbenaming like '%IX2%'",
  'bmw-ix1': "merk='BMW' AND handelsbenaming like '%IX1%'",
  'polestar-3': "merk='POLESTAR' AND handelsbenaming like '%POLESTAR 3%'",
  'bmw-i7': "merk='BMW' AND (handelsbenaming = 'I7' OR handelsbenaming like 'I7 %' OR handelsbenaming like 'BMW I7%')",
  'bmw-i5': "merk='BMW' AND (handelsbenaming = 'I5' OR handelsbenaming like 'I5 %' OR handelsbenaming like 'BMW I5%')",
  'toyota-yaris': "merk='TOYOTA' AND (handelsbenaming = 'YARIS' OR handelsbenaming = 'TOYOTA YARIS' OR handelsbenaming like 'YARIS %') AND handelsbenaming not like '%CROSS%' AND handelsbenaming not like '%VERSO%'",
  'toyota-c-hr': "merk='TOYOTA' AND handelsbenaming like '%C-HR%'",
  'cupra-raval': "merk='CUPRA' AND handelsbenaming like '%RAVAL%'",
  'cupra-born': "merk='CUPRA' AND handelsbenaming like '%BORN%'",
  'cupra-formentor': "merk='CUPRA' AND handelsbenaming like '%FORMENTOR%'",
  'lexus-es': "merk='LEXUS' AND (handelsbenaming = 'ES' OR handelsbenaming like 'ES %' OR handelsbenaming like 'ES3%' OR handelsbenaming like 'LEXUS ES%')",
  'mini-aceman': "merk='MINI' AND handelsbenaming like '%ACEMAN%'",
  'xpeng-g6': "merk='XPENG' AND handelsbenaming like '%G6%'",
  'xpeng-g9': "merk='XPENG' AND handelsbenaming like '%G9%'",
  'xpeng-p7': "merk='XPENG' AND handelsbenaming like '%P7%'",
}

interface InputVehicle {
  id: string
  brand: string
  model: string
}

interface RdwVehicleRecord {
  id: string
  brand: string
  model: string
  source: 'open_homologation_cc0'
  matchedName: string
  typeApproval: string | null
  variant: string | null
  bodyTypeEu: string | null
  firstRegDate: string | null
  dimensionsMm: {
    lengthMm: number
    widthMm: number
    heightMm: number
    wheelbaseMm: number | null
  }
  precisionMm: 10
  massKg: {
    emptyKg: number | null
    runningOrderKg: number | null
    maxPermissibleKg: number | null
  }
  doors: number | null
  seats: number | null
  topSpeedKmh: number | null
  fuel: Array<{
    type: string
    netPowerKw: number | null
    wltpRangeKm: number | null
    wltpConsumptionWhKm: number | null
  }>
  fetchedAt: string
}

const args = process.argv.slice(2)
const onePerBrand = args.includes('--one-per-brand')
const brandsArg = args.find((a) => a.startsWith('--brands='))?.slice('--brands='.length)
const brandFilter = brandsArg ? new Set(brandsArg.split(',').map((b) => b.trim()).filter(Boolean)) : null

async function getJson<T>(url: string): Promise<T> {
  const response = await fetch(url, {
    headers: { 'User-Agent': 'axis3d-open-homologation-sync/0.1' },
  })
  if (!response.ok) throw new Error(`HTTP ${response.status} em ${url}`)
  return (await response.json()) as T
}

const toInt = (v: unknown): number | null => {
  const n = Number(v)
  return Number.isFinite(n) && n > 0 ? Math.round(n) : null
}

const toNum = (v: unknown): number | null => {
  const n = Number(v)
  return Number.isFinite(n) && n > 0 ? n : null
}

function buildWhere(v: InputVehicle): string {
  const custom = QUERIES[v.id]
  if (custom) return `(${custom}) AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL`
  const b = v.brand.toUpperCase().replace(/'/g, "''")
  const m = v.model.toUpperCase().replace(/'/g, "''")
  return `merk='${b}' AND handelsbenaming like '%${m}%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL`
}

const input: InputVehicle[] = JSON.parse(await readFile(INPUT, 'utf8'))
let targets = brandFilter ? input.filter((v) => brandFilter.has(v.brand)) : input
if (onePerBrand) {
  const seen = new Set<string>()
  targets = targets.filter((v) => {
    if (seen.has(v.brand)) return false
    seen.add(v.brand)
    return true
  })
}

const previous: RdwVehicleRecord[] = await readFile(OUT, 'utf8')
  .then((raw) => JSON.parse(raw) as RdwVehicleRecord[])
  .catch(() => [])
const records = new Map(previous.map((r) => [r.id, r]))

let ok = 0
let missing = 0

for (const v of targets) {
  const where = buildWhere(v)
  const url = `${API_BASE}/m9d7-ebf2.json?$where=${encodeURIComponent(where)}&$order=datum_eerste_toelating DESC&$limit=5`
  try {
    const rows = await getJson<Array<Record<string, string>>>(url)
    const row = rows.find((r) => r.wielbasis) ?? rows[0]
    if (!row) {
      missing++
      console.log(`- ${v.brand} ${v.model}: sem registo`)
      continue
    }
    const fuelRows = await getJson<Array<Record<string, string>>>(`${API_BASE}/8ys7-d773.json?kenteken=${encodeURIComponent(row.kenteken)}`)
    const bodyRows = await getJson<Array<Record<string, string>>>(`${API_BASE}/vezc-m2t6.json?kenteken=${encodeURIComponent(row.kenteken)}`)

    const rec: RdwVehicleRecord = {
      id: v.id,
      brand: v.brand,
      model: v.model,
      source: 'open_homologation_cc0',
      matchedName: `${row.merk} ${row.handelsbenaming}`.trim(),
      typeApproval: row.typegoedkeuringsnummer ?? null,
      variant: row.variant ?? null,
      bodyTypeEu: bodyRows[0]?.carrosserietype ?? null,
      firstRegDate: row.datum_eerste_toelating ?? null,
      dimensionsMm: {
        lengthMm: Number(row.lengte) * 10,
        widthMm: Number(row.breedte) * 10,
        heightMm: Number(row.hoogte_voertuig) * 10,
        wheelbaseMm: row.wielbasis ? Number(row.wielbasis) * 10 : null,
      },
      precisionMm: 10,
      massKg: {
        emptyKg: toInt(row.massa_ledig_voertuig),
        runningOrderKg: toInt(row.massa_rijklaar),
        maxPermissibleKg: toInt(row.toegestane_maximum_massa_voertuig),
      },
      doors: toInt(row.aantal_deuren),
      seats: toInt(row.aantal_zitplaatsen),
      topSpeedKmh: toInt(row.maximale_constructiesnelheid),
      fuel: fuelRows.map((f) => ({
        type: f.brandstof_omschrijving ?? 'unknown',
        netPowerKw: toNum(f.netto_max_vermogen_elektrisch ?? f.nettomaximumvermogen),
        wltpRangeKm: toInt(f.actie_radius_enkel_elektrisch_wltp),
        wltpConsumptionWhKm: toNum(f.elektrisch_verbruik_enkel_elektrisch_wltp),
      })),
      fetchedAt: new Date().toISOString(),
    }
    records.set(v.id, rec)
    ok++
    console.log(
      `+ ${v.brand} ${v.model} -> ${rec.matchedName} | ${rec.dimensionsMm.lengthMm}x${rec.dimensionsMm.widthMm}x${rec.dimensionsMm.heightMm} WB:${rec.dimensionsMm.wheelbaseMm ?? '-'} mm | massa:${rec.massKg.runningOrderKg ?? '-'} kg`,
    )
  } catch (err) {
    missing++
    console.log(`! ${v.brand} ${v.model}: ${(err as Error).message}`)
  }
  await new Promise((r) => setTimeout(r, 150))
}

await mkdir(dirname(OUT), { recursive: true })
await writeFile(OUT, JSON.stringify([...records.values()], null, 2) + '\n', 'utf8')
console.log(`\nGravado: ${records.size} registos em ${OUT} (desta corrida: ${ok} ok, ${missing} falhas/sem registo).`)
