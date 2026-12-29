import { test } from 'node:test'
import assert from 'node:assert/strict'
import { preserveMeasuredDimensions, reprocessVehicleEntry } from '../src/services/vehicle/reprocessText.ts'
import type { VehicleData } from '../src/services/vehicle/types.ts'

function existingVehicle(overrides: Partial<VehicleData> = {}): VehicleData {
  return {
    id: 'audi-a3-2026',
    brand: 'Audi',
    model: 'A3',
    year: 2026,
    priceEur: 435000,
    powerHp: 150,
    fuelType: 'Petrol',
    bodyStyle: 'Hatchback',
    weightKg: null,
    dimensions: { lengthMm: 4050, widthMm: 1800, heightMm: 1450, wheelbaseMm: 2430 },
    source: 'stagehand',
    estimated: ['year', 'lengthMm', 'widthMm', 'heightMm', 'wheelbaseMm'],
    ...overrides,
  }
}

const OVERVIEW_AUDI = `
  Audi A3 Sportback
  Comprimento: 4 354 mm
  Largura: 1 814 mm
  Altura: 1 449 mm
  Distância entre eixos: 2 636 mm
  Potência: 150 cv
  Peso: 1 420 kg
  Preço: 38 900 €
  AUDI AG
  Capital social 435.000,00 Euros
`

const SPECS_AUDI = `
  Audi A3 Sportback 35 TFSI
  Comprimento: 4 354 mm
  Largura: 1 814 mm
  Altura: 1 449 mm
  Distância entre eixos: 2 636 mm
  Potência: 150 cv
  Peso: 1 420 kg
  Bagageira: 380 litros
  Binário máximo: 250 Nm
  Emissões de CO2: 128 g/km
`

test('reprocessText: corrige preço falso e junta visão geral + ficha técnica', () => {
  const result = reprocessVehicleEntry(
    { vehicle: existingVehicle() },
    { overview: OVERVIEW_AUDI, specs: SPECS_AUDI },
  )
  assert.ok(result)
  assert.equal(result.merged, true)
  assert.equal(result.complete, true)
  // O 435 000 € (capital social) desaparece e fica o preço real.
  assert.equal(result.vehicle.priceEur, 38900)
  // Medidas reais lidas da visão geral; ano estimado preservado.
  assert.equal(result.vehicle.dimensions.lengthMm, 4354)
  assert.ok(result.vehicle.estimated?.includes('year'))
  assert.ok(result.vehicle.estimated?.includes('fuelType'))
  assert.ok(!result.vehicle.estimated?.includes('lengthMm'))
  // Campos extra da ficha técnica.
  assert.equal(result.vehicle.bootLitres, 380)
  assert.equal(result.vehicle.torqueNm, 250)
  assert.equal(result.vehicle.co2Gkm, 128)
  assert.ok(result.issues.some((issue) => /435000|435 000/.test(issue)) === false)
})

test('reprocessText: sem título preserva o ano modelo existente', () => {
  const real = reprocessVehicleEntry(
    { vehicle: existingVehicle({ year: 2024, estimated: ['lengthMm'] }) },
    { specs: SPECS_AUDI },
  )
  assert.ok(real)
  assert.equal(real.merged, false)
  assert.equal(real.vehicle.year, 2024)
  assert.ok(!real.vehicle.estimated?.includes('year'))
  assert.equal(real.vehicle.id, 'audi-a3-2024')

  const estimated = reprocessVehicleEntry(
    { vehicle: existingVehicle({ year: 2025, estimated: ['year'] }) },
    { specs: SPECS_AUDI },
  )
  assert.ok(estimated)
  assert.equal(estimated.vehicle.year, 2025)
  assert.ok(estimated.vehicle.estimated?.includes('year'))
})

test('reprocessText: textos iguais contam como uma só página', () => {
  const text = 'Comprimento: 4 354 mm\nLargura: 1 814 mm\nAltura: 1 449 mm\nPreço: 38 900 €'
  const result = reprocessVehicleEntry(
    { vehicle: existingVehicle() },
    { overview: text, specs: `\n${text}\n  ` },
  )
  assert.ok(result)
  assert.equal(result.merged, false)
  assert.equal(result.vehicle.priceEur, 38900)
  assert.equal(result.complete, true)
})

test('reprocessText: sem texto arquivado devolve null', () => {
  assert.equal(reprocessVehicleEntry({ vehicle: existingVehicle() }, {}), null)
  assert.equal(
    reprocessVehicleEntry({ vehicle: existingVehicle() }, { overview: '', specs: '   ' }),
    null,
  )
})

test('preserveMeasuredDimensions: medidas reais não são trocadas por estimadas', () => {
  const existing = existingVehicle({
    estimated: ['year'],
    dimensions: { lengthMm: 4500, widthMm: 1845, heightMm: 1616, wheelbaseMm: 2692 },
  })
  const parsed = existingVehicle({
    estimated: ['year', 'fuelType', 'lengthMm', 'widthMm', 'heightMm', 'wheelbaseMm'],
    dimensions: { lengthMm: 4050, widthMm: 1800, heightMm: 1450, wheelbaseMm: 2430 },
  })
  const kept = preserveMeasuredDimensions(existing, parsed)
  assert.deepEqual(kept.dimensions, existing.dimensions)
  assert.deepEqual(kept.estimated, ['year', 'fuelType'])

  const realParsed = existingVehicle({
    estimated: ['year', 'fuelType'],
    dimensions: { lengthMm: 4495, widthMm: 1845, heightMm: 1616, wheelbaseMm: 2692 },
  })
  const updated = preserveMeasuredDimensions(existing, realParsed)
  assert.equal(updated.dimensions.lengthMm, 4495)
  assert.deepEqual(updated.estimated, ['year', 'fuelType'])
})

test('reprocessText: identidade da cache prevalece sobre o texto', () => {
  const result = reprocessVehicleEntry(
    { vehicle: existingVehicle({ brand: 'Audi', model: 'A3', year: 2026 }) },
    { overview: 'BMW iX3\nPreço: 69 900 €\nComprimento: 4 782 mm\nLargura: 1 895 mm\nAltura: 1 635 mm' },
  )
  assert.ok(result)
  assert.equal(result.vehicle.brand, 'Audi')
  assert.equal(result.vehicle.model, 'A3')
  assert.equal(result.vehicle.priceEur, 69900)
})

test('reprocessText: encaminha overviewUrl e specsUrl para o parser da marca', () => {
  const dsText = `
    DS 3
    100% ELÉTRICO
    Altura exterior
    1536
    mm
    Largura exterior
    1791
    mm
    Comprimento exterior
    4118
    mm
  `
  const result = reprocessVehicleEntry(
    {
      vehicle: existingVehicle({
        id: 'ds-3-2026',
        brand: 'DS',
        model: 'ds3',
        year: 2026,
      }),
    },
    {
      specs: dsText,
      specsUrl: 'https://www.dsautomobiles.pt/modelos/ds3/eletrico.html',
    },
  )
  assert.ok(result)
  assert.equal(result.vehicle.brand, 'DS')
  assert.equal(result.vehicle.model, 'DS 3 E-TENSE')
  assert.equal(result.vehicle.fuelType, 'EV')
  assert.equal(result.vehicle.dimensions.heightMm, 1536)
  assert.ok(result.vehicle.estimated?.includes('fuelType'))

  const sameText = reprocessVehicleEntry(
    {
      vehicle: existingVehicle({
        id: 'ds-3-2026',
        brand: 'DS',
        model: 'ds3',
        year: 2026,
      }),
    },
    {
      overview: dsText,
      specs: dsText,
      specsUrl: 'https://www.dsautomobiles.pt/modelos/ds3/eletrico.html',
    },
  )
  assert.ok(sameText)
  assert.equal(sameText.merged, false)
  assert.equal(sameText.vehicle.model, 'DS 3 E-TENSE')
})
