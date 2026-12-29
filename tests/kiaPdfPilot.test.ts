import { test } from 'node:test'
import assert from 'node:assert/strict'
import { KIA_PROFILE } from '../src/services/vehicle/brandProfiles.ts'
import {
  KIA_PDF_GAP_REASONS,
  KIA_PDF_SHEET_NOTES,
  KIA_PDF_SHEET_VEHICLE,
  buildKiaPdfReport,
} from '../src/services/vehicle/kiaPdfPilot.ts'

test('Kia PDF: mapeamento de fichas aponta para veículos canónicos do perfil', () => {
  const canonical = new Set(KIA_PROFILE.aliases.map((alias) => alias.canonical))
  for (const [table, key] of Object.entries(KIA_PDF_SHEET_VEHICLE)) {
    assert.ok(canonical.has(key), `${table} -> ${key} não é canónico`)
  }
  for (const table of Object.keys(KIA_PDF_SHEET_NOTES)) {
    assert.ok(table in KIA_PDF_SHEET_VEHICLE, `nota sem ficha mapeada: ${table}`)
  }
  for (const key of Object.keys(KIA_PDF_GAP_REASONS)) {
    assert.ok(canonical.has(key), `lacuna sem veículo canónico: ${key}`)
  }
})

test('Kia PDF: relatório agrega versões por veículo e registra lacunas', () => {
  const table = `#TRIMS: TECH | GT-LINE
## Motor ICE
Potência máxima (cv / rpm) || 115 / 6.000 || 120 / 6.000
Combustível || Gasolina || Gasolina
## Dimensões
Compr. / Larg. / Alt. (mm) || 4.440 / 1.850 / 1.435 || 4.440 / 1.850 / 1.435
`
  const report = buildKiaPdfReport({
    canonicalKeys: ['k4', 'ev4', 'rio'],
    generatedAt: '2026-01-02',
    sheets: [
      {
        table: 'Ficha-de-Produto-K4-MY26',
        text: table,
        layoutSource: 'ocr',
        pdfUrl: 'https://example.invalid/k4.pdf',
        pageUrls: ['https://example.invalid/modelos/kia-k4/especificacoes'],
      },
      { table: 'Tabela-Desconhecida', text: table },
    ],
  })

  assert.equal(report.generatedAt, '2026-01-02')
  assert.deepEqual(report.warnings, ['Tabela sem mapeamento canónico: Tabela-Desconhecida'])
  assert.deepEqual(report.summary, {
    canonicalVehicles: 3,
    vehiclesWithSheets: 1,
    vehiclesWithoutSheets: 2,
    sheets: 1,
    versions: 2,
    fieldCoverage: {
      powerHp: 2,
      powerKw: 0,
      torqueNm: 0,
      batteryKwh: 0,
      rangeWltpKm: 0,
      consumption: 0,
      co2Gkm: 0,
      lengthMm: 2,
      widthMm: 2,
      heightMm: 2,
      wheelbaseMm: 0,
      weightKg: 0,
      maxPermissibleKg: 0,
      boot: 0,
      accel0to100S: 0,
      topSpeedKmh: 0,
      chargeAcKw: 0,
      chargeDcKw: 0,
      seats: 0,
    },
  })
  assert.deepEqual(
    report.gaps.withoutSheet.map((gap) => gap.key),
    ['ev4', 'rio'],
  )
  assert.equal(report.gaps.withoutSheet[1]?.reason, KIA_PDF_GAP_REASONS.rio)

  const k4 = report.vehicles.k4
  assert.equal(k4?.versionCount, 2)
  assert.equal(k4?.sheets?.length, 1)
  const sheet = k4?.sheets?.[0]
  assert.equal(sheet?.layoutSource, 'ocr')
  assert.equal(sheet?.pdf, '.cache/kia-pdfs/Ficha-de-Produto-K4-MY26.pdf')
  assert.equal(sheet?.pdfUrl, 'https://example.invalid/k4.pdf')
  assert.deepEqual(sheet?.pageUrls, ['https://example.invalid/modelos/kia-k4/especificacoes'])
  assert.deepEqual(sheet?.trims, ['TECH', 'GT-Line'])
  assert.equal(sheet?.note, KIA_PDF_SHEET_NOTES['Ficha-de-Produto-K4-MY26'])
  assert.deepEqual(sheet?.versions.map((v) => v.versionName), ['TECH', 'GT-Line'])
  assert.equal(report.vehicles.ev4?.versionCount, 0)
  assert.equal(report.vehicles.ev4?.sheets, undefined)
  assert.equal(report.vehicles.rio?.versionCount, 0)
})
