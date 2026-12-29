/**
 * Piloto Kia — fichas de produto em PDF.
 *
 * Cruza as tabelas normalizadas (`.cache/kia-pdfs/table/*.txt`) com o parser
 * `parseKiaSheet` e o mapa canónico do perfil Kia, gerando um relatório
 * interno por veículo (versões, campos extraídos, lacunas e avisos).
 *
 * Módulo puro: não lê ficheiros nem abre sites. O CLI é `server/kiaPdfSpecs.ts`.
 */

import { parseKiaSheet } from './kiaPdfParser.ts'
import type { ArchivedVersionSpecs } from './versionSpecs.ts'

/** Tabela normalizada (nome do ficheiro sem `.txt`) → chave canónica do veículo. */
export const KIA_PDF_SHEET_VEHICLE: Record<string, string> = {
  'Ficha-de-Produto-K4-MY26': 'k4',
  'FichadeProduto-K4SWMY26': 'k4-sw',
  'Ficha-de-Produto-SORENTO-HEV-MY27-1': 'sorento-hev',
  'FichadeProduto-SORENTOPHEVMY25': 'sorento-phev',
  'Ficha-de-Produto-SPORTAGE-HEV-MY27': 'sportage-hev',
  'Ficha-de-Produto-SPORTAGE-MY27': 'sportage',
  'Ficha-de-Produto-SPORTAGE-PHEV-MY26-2': 'sportage-phev',
  'Ficha-de-Produto-STONIC-MY26-ACTIVE': 'stonic',
  'Ficha-de-Produto-STONIC-MY27': 'stonic',
  'Ficha-de-Produto-XCEED-MY27': 'xceed',
  'Ficha-de-produto-EV2-MY27-1-1': 'ev2',
  'Ficha-de-produto-EV3-MY27': 'ev3',
  'Ficha-de-produto-EV4-FASTBACK-MY27': 'ev4-fastback',
  'Ficha-de-produto-EV4-MY27': 'ev4',
  'Ficha-de-produto-NIRO-HEV-MY26': 'niro-hev',
  'Ficha-de-produto-PV5-CARGO-MY27-1': 'pv5-cargo',
  'Ficha-de-produto-PV5-CHASSIS-MY27': 'pv5-cargo',
  'Ficha-de-produto-PV5-CREW-VAN-MY26': 'pv5-passenger',
  'Ficha-de-produto-PV5-PASSENGER-MY27-1': 'pv5-passenger',
  'FichadeProduto-EV6MY26-1': 'ev6',
  'FichadeProduto-EV9MY25': 'ev9',
  'Fichadeproduto-PICANTOMY26-1': 'picanto',
  'ficha-de-produto-ev5-my26': 'ev5',
  'ficha-de-produto-seltos-1': 'seltos',
}

/** Notas factuais por ficha (não publicar). */
export const KIA_PDF_SHEET_NOTES: Record<string, string> = {
  'Ficha-de-produto-PV5-CARGO-MY27-1': 'PV5 Cargo: 5 configurações L1H1/L2H1/L2H2 (Medium/Long Range).',
  'Ficha-de-produto-PV5-CHASSIS-MY27': 'PV5 Chassis L2 Long Range; consumo TBD e autonomia ">350" não usados.',
  'Ficha-de-produto-PV5-CREW-VAN-MY26': 'PV5 Crew Van L2H1 Medium Range (página PV5 Passenger).',
  'Ficha-de-produto-PV5-PASSENGER-MY27-1': 'PV5 Passenger 5L/7L/WAV (página PV5 Passenger).',
  'FichadeProduto-SORENTOPHEVMY25':
    'Sorento PHEV MY25: ficha não indica Tara; autonomia WLTP só urbana máxima (65 km), não usada.',
  'Ficha-de-Produto-STONIC-MY26-ACTIVE': 'Stonic MY26 ACTIVE (2 transmissões); ficha verificada visualmente.',
  'Ficha-de-Produto-STONIC-MY27': 'Stonic MY27 DRIVE/TECH (4 combinações de transmissão).',
  'Ficha-de-produto-EV4-FASTBACK-MY27': 'EV4 Fastback listado na página de especificações do EV4.',
  'Ficha-de-produto-EV3-MY27': 'EV3 MY27; ficha grande EV3_MY25_PT.pdf não extraída.',
  'Ficha-de-Produto-K4-MY26': 'K4 MY26; ficha verificada visualmente contra OCR.',
  'Ficha-de-Produto-SPORTAGE-PHEV-MY26-2': 'Sportage PHEV MY26; ficha verificada visualmente.',
  'Ficha-de-produto-NIRO-HEV-MY26': 'Niro HEV MY26; ficha verificada visualmente.',
}

/** Motivo das lacunas conhecidas (veículos canónicos sem ficha). */
export const KIA_PDF_GAP_REASONS: Record<string, string> = {
  'ceed-sw': 'Sem página de especificações/ficha no arquivo; apenas página de versões antiga.',
  'niro-ev': 'Sem ficha de produto; site só mantém aliases antigos (e-niro/novo-niro-ev).',
  rio: 'Sem ficha de produto; apenas página de versões antiga.',
  'seltos-hev': 'Página de especificações aponta para o mesmo PDF do Seltos ICE (hash igual); não há ficha HEV própria.',
  sorento: 'Sem página de especificações; só versão genérica antiga.',
  'xceed-phev': 'Sem página de especificações/ficha no arquivo.',
}

/** Campos em falta em fichas concretas (apesar de existir ficha). */
export const KIA_PDF_SHEET_MISSING_FIELDS: Record<string, string[]> = {
  'sorento-phev': [
    'weightKg (Tara não indicada na ficha MY25)',
    'rangeWltpKm combinado (só urbana máxima 65 km)',
  ],
}

export const KIA_PDF_FIELDS = [
  'powerHp',
  'powerKw',
  'torqueNm',
  'batteryKwh',
  'rangeWltpKm',
  'consumption',
  'co2Gkm',
  'lengthMm',
  'widthMm',
  'heightMm',
  'wheelbaseMm',
  'weightKg',
  'maxPermissibleKg',
  'boot',
  'accel0to100S',
  'topSpeedKmh',
  'chargeAcKw',
  'chargeDcKw',
  'seats',
] as const

export type KiaPdfField = (typeof KIA_PDF_FIELDS)[number]

export interface KiaPdfSheetInput {
  table: string
  text: string
  layoutSource?: string
  pdfUrl?: string
  pageUrls?: string[]
}

export interface KiaPdfSheetReport {
  table: string
  layoutSource?: string
  pdf: string
  pdfUrl?: string
  pageUrls: string[]
  trims: string[]
  warnings: string[]
  note?: string
  versions: ArchivedVersionSpecs[]
}

export interface KiaPdfVehicleReport {
  sheets?: KiaPdfSheetReport[]
  versionCount: number
}

export interface KiaPdfReportSummary {
  canonicalVehicles: number
  vehiclesWithSheets: number
  vehiclesWithoutSheets: number
  sheets: number
  versions: number
  fieldCoverage: Record<KiaPdfField, number>
}

export interface KiaPdfReport {
  brand: string
  generatedAt: string
  source: string
  summary: KiaPdfReportSummary
  gaps: {
    withoutSheet: Array<{ key: string; reason: string }>
    sheetFieldsMissing: Record<string, string[]>
  }
  warnings: string[]
  vehicles: Record<string, KiaPdfVehicleReport>
}

export function buildKiaPdfReport(input: {
  canonicalKeys: string[]
  sheets: KiaPdfSheetInput[]
  generatedAt?: string
}): KiaPdfReport {
  const canonicalKeys = [...new Set(input.canonicalKeys)]
  const warnings: string[] = []
  const fieldCoverage = Object.fromEntries(KIA_PDF_FIELDS.map((field) => [field, 0])) as Record<
    KiaPdfField,
    number
  >
  const drafts = new Map<string, { sheets: KiaPdfSheetReport[]; versionCount: number }>()
  const ensureDraft = (key: string): { sheets: KiaPdfSheetReport[]; versionCount: number } => {
    let draft = drafts.get(key)
    if (!draft) {
      draft = { sheets: [], versionCount: 0 }
      drafts.set(key, draft)
    }
    return draft
  }
  for (const key of canonicalKeys) ensureDraft(key)

  let sheetCount = 0
  let versionCount = 0

  for (const inputSheet of input.sheets) {
    const canonical = KIA_PDF_SHEET_VEHICLE[inputSheet.table]
    if (!canonical) {
      warnings.push(`Tabela sem mapeamento canónico: ${inputSheet.table}`)
      continue
    }
    const draft = ensureDraft(canonical)
    const result = parseKiaSheet(inputSheet.text)
    const note = KIA_PDF_SHEET_NOTES[inputSheet.table]
    const sheet: KiaPdfSheetReport = {
      table: inputSheet.table,
      ...(inputSheet.layoutSource ? { layoutSource: inputSheet.layoutSource } : {}),
      pdf: `.cache/kia-pdfs/${inputSheet.table}.pdf`,
      ...(inputSheet.pdfUrl ? { pdfUrl: inputSheet.pdfUrl } : {}),
      pageUrls: inputSheet.pageUrls ?? [],
      trims: result.trims,
      warnings: result.warnings,
      ...(note ? { note } : {}),
      versions: result.versions,
    }
    draft.sheets.push(sheet)
    draft.versionCount += result.versions.length
    sheetCount += 1
    versionCount += result.versions.length
    for (const warning of result.warnings) warnings.push(`${inputSheet.table}: ${warning}`)
    for (const version of result.versions) {
      const record = version as unknown as Record<string, unknown>
      for (const field of KIA_PDF_FIELDS) {
        if (record[field] != null) fieldCoverage[field] += 1
      }
    }
  }

  const withoutSheet = canonicalKeys.filter((key) => (drafts.get(key)?.sheets.length ?? 0) === 0)
  const vehicles: Record<string, KiaPdfVehicleReport> = {}
  for (const key of canonicalKeys) {
    const draft = drafts.get(key)
    vehicles[key] =
      draft && draft.sheets.length > 0
        ? { sheets: draft.sheets, versionCount: draft.versionCount }
        : { versionCount: 0 }
  }
  for (const [key, draft] of drafts) {
    if (key in vehicles) continue
    vehicles[key] = { sheets: draft.sheets, versionCount: draft.versionCount }
  }

  return {
    brand: 'Kia',
    generatedAt: input.generatedAt ?? new Date().toISOString().slice(0, 10),
    source:
      'Fichas de produto Kia (página 2, PDF) extraídas em .cache/kia-pdfs e normalizadas em .cache/kia-pdfs/table',
    summary: {
      canonicalVehicles: canonicalKeys.length,
      vehiclesWithSheets: canonicalKeys.length - withoutSheet.length,
      vehiclesWithoutSheets: withoutSheet.length,
      sheets: sheetCount,
      versions: versionCount,
      fieldCoverage,
    },
    gaps: {
      withoutSheet: withoutSheet.map((key) => ({
        key,
        reason: KIA_PDF_GAP_REASONS[key] ?? 'Sem ficha de produto no arquivo.',
      })),
      sheetFieldsMissing: KIA_PDF_SHEET_MISSING_FIELDS,
    },
    warnings,
    vehicles,
  }
}
