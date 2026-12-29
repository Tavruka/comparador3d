/**
 * Piloto Kia — relatório das fichas de produto em PDF.
 *
 *   npm run dados:kia-pdf
 *
 * Lê (offline):
 * - `.cache/kia-pdfs/table/*.txt` — tabelas normalizadas (pré-processamento Python);
 * - `.cache/kia-pdfs/layout/*.json` — só para registar `source` (text/ocr);
 * - `.cache/kia-specs-pdfs.json` — mapa página de especificações → PDFs;
 * - `.cache/pilots/kia-vehicles.json` — veículos canónicos do perfil Kia.
 *
 * Escreve `.cache/pilots/kia-pdf-specs.json` com as versões extraídas pelo
 * `parseKiaSheet`, cobertura de campos, lacunas e avisos.
 *
 * Pré-requisitos (a partir dos PDFs em `.cache/kia-pdfs/`):
 *   python scripts/kia_pdf_layout.py
 *   python scripts/kia_pdf_tables.py
 */
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import {
  buildKiaPdfReport,
  KIA_PDF_SHEET_VEHICLE,
  type KiaPdfSheetInput,
} from '../src/services/vehicle/kiaPdfPilot'

const TABLE_DIR = '.cache/kia-pdfs/table'
const LAYOUT_DIR = '.cache/kia-pdfs/layout'
const PDF_INDEX = '.cache/kia-specs-pdfs.json'
const PILOT_VEHICLES = '.cache/pilots/kia-vehicles.json'
const OUT = '.cache/pilots/kia-pdf-specs.json'

interface PdfIndexRow {
  url?: string
  pdfs?: string[]
}

async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    return JSON.parse(await readFile(file, 'utf8')) as T
  } catch {
    return fallback
  }
}

function decodeBaseName(url: string): string {
  const last = url.split('/').pop() ?? ''
  let decoded = last
  try {
    decoded = decodeURIComponent(last)
  } catch {
    // mantém o nome tal como veio
  }
  return decoded.replace(/\.pdf$/i, '')
}

const [vehiclesFile, pdfIndex, tableFiles] = await Promise.all([
  readJson<Array<{ vehicles?: Array<{ key: string }> }>>(PILOT_VEHICLES, []),
  readJson<PdfIndexRow[]>(PDF_INDEX, []),
  readdir(TABLE_DIR).catch(() => [] as string[]),
])

const canonicalKeys: string[] = []
const seen = new Set<string>()
for (const section of vehiclesFile) {
  for (const vehicle of section.vehicles ?? []) {
    if (seen.has(vehicle.key)) continue
    seen.add(vehicle.key)
    canonicalKeys.push(vehicle.key)
  }
}

const pdfEntries = new Map<string, Array<{ url: string; pageUrl: string }>>()
for (const entry of pdfIndex) {
  if (!entry.url) continue
  for (const pdfUrl of entry.pdfs ?? []) {
    if (/EU-Data-Act/i.test(pdfUrl)) continue
    const base = decodeBaseName(pdfUrl)
    const list = pdfEntries.get(base) ?? []
    list.push({ url: pdfUrl, pageUrl: entry.url })
    pdfEntries.set(base, list)
  }
}

const tables = tableFiles.filter((name) => name.endsWith('.txt')).sort()
const sheets: KiaPdfSheetInput[] = []
for (const fileName of tables) {
  const table = fileName.replace(/\.txt$/i, '')
  if (!KIA_PDF_SHEET_VEHICLE[table]) continue
  const text = await readFile(path.join(TABLE_DIR, fileName), 'utf8')
  const layout = await readJson<{ source?: string }>(path.join(LAYOUT_DIR, `${table}.json`), {})
  const entries = pdfEntries.get(table) ?? []
  sheets.push({
    table,
    text,
    ...(layout.source ? { layoutSource: layout.source } : {}),
    ...(entries[0]?.url ? { pdfUrl: entries[0].url } : {}),
    pageUrls: [...new Set(entries.map((entry) => entry.pageUrl))],
  })
}

const report = buildKiaPdfReport({ canonicalKeys, sheets })
await mkdir(path.dirname(OUT), { recursive: true })
await writeFile(OUT, `${JSON.stringify(report, null, 2)}\n`, 'utf8')

const { summary } = report
console.log(`OK ${OUT}`)
console.log(
  `Kia PDF: ${summary.canonicalVehicles} veículos canónicos · ${summary.vehiclesWithSheets} com ficha · ` +
    `${summary.vehiclesWithoutSheets} sem ficha · ${summary.sheets} fichas · ${summary.versions} versões`,
)
console.log(`sem ficha: ${report.gaps.withoutSheet.map((gap) => gap.key).join(', ') || 'nenhum'}`)
console.log(`warnings: ${report.warnings.length ? report.warnings.join('; ') : 'nenhum'}`)
