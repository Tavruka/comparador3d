import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mergeVehicleData } from '../src/services/vehicle/mergeVehicleData.ts'
import type { VehicleData } from '../src/services/vehicle/types.ts'

function vehicle(overrides: Partial<VehicleData> = {}): VehicleData {
  return {
    id: 'modelo-2025',
    brand: 'Marca',
    model: 'Modelo',
    year: 2025,
    priceEur: null,
    powerHp: 150,
    fuelType: 'Petrol',
    bodyStyle: 'SUV',
    weightKg: null,
    dimensions: { lengthMm: 4500, widthMm: 1850, heightMm: 1620, wheelbaseMm: 2700 },
    source: 'stagehand',
    ...overrides,
  }
}

test('mergeVehicleData: prefere o lado não estimado em ano, combustível e medidas', () => {
  const overview = vehicle({
    year: 2024,
    fuelType: 'Petrol',
    estimated: ['fuelType'],
    priceEur: 35000,
    bodyStyle: 'SUV',
    dimensions: { lengthMm: 4400, widthMm: 1844, heightMm: 1556, wheelbaseMm: 2785 },
  })
  const detailed = vehicle({
    year: 2026,
    fuelType: 'EV',
    estimated: ['year', 'lengthMm', 'widthMm', 'heightMm', 'wheelbaseMm'],
    priceEur: 39950,
    powerHp: 272,
    weightKg: 1780,
    bodyStyle: 'Hatchback',
    dimensions: { lengthMm: 4050, widthMm: 1800, heightMm: 1450, wheelbaseMm: 2430 },
  })

  const merged = mergeVehicleData(overview, detailed)

  // Ano: visão geral é real; ficha técnica está estimada.
  assert.equal(merged.year, 2024)
  // Combustível: visão geral está estimada; ficha técnica é real.
  assert.equal(merged.fuelType, 'EV')
  // Medidas: visão geral tem valores reais; ficam esses.
  assert.deepEqual(merged.dimensions, {
    lengthMm: 4400,
    widthMm: 1844,
    heightMm: 1556,
    wheelbaseMm: 2785,
  })
  // Carroçaria: lado com altura/largura reais (visão geral).
  assert.equal(merged.bodyStyle, 'SUV')
  // Preço/potência/peso: ficha técnica quando tem valor.
  assert.equal(merged.priceEur, 39950)
  assert.equal(merged.powerHp, 272)
  assert.equal(merged.weightKg, 1780)
  assert.equal(merged.estimated, undefined)
})

test('mergeVehicleData: visão geral estimada não estraga a ficha técnica real', () => {
  const overview = vehicle({
    priceEur: 42000,
    dimensions: { lengthMm: 4050, widthMm: 1800, heightMm: 1450, wheelbaseMm: 2430 },
    estimated: ['year', 'fuelType', 'lengthMm', 'widthMm', 'heightMm', 'wheelbaseMm'],
  })
  const detailed = vehicle({
    year: 2026,
    fuelType: 'EV',
    powerHp: 204,
    dimensions: { lengthMm: 4783, widthMm: 1852, heightMm: 1448, wheelbaseMm: 2856 },
    bootLitres: 470,
    torqueNm: 430,
    co2Gkm: 0,
    batteryKwh: 81.3,
    rangeWltpKm: 491,
  })

  const merged = mergeVehicleData(overview, detailed)

  assert.equal(merged.year, 2026)
  assert.equal(merged.fuelType, 'EV')
  assert.deepEqual(merged.dimensions, {
    lengthMm: 4783,
    widthMm: 1852,
    heightMm: 1448,
    wheelbaseMm: 2856,
  })
  assert.equal(merged.priceEur, 42000) // preço da visão geral quando a ficha não traz
  assert.equal(merged.bootLitres, 470)
  assert.equal(merged.torqueNm, 430)
  assert.equal(merged.co2Gkm, 0)
  assert.equal(merged.batteryKwh, 81.3)
  assert.equal(merged.rangeWltpKm, 491)
  assert.equal(merged.estimated, undefined)
})

test('mergeVehicleData: mistura medidas reais e escolhe a carroçaria mais informativa', () => {
  const overview = vehicle({
    bodyStyle: 'SUV',
    dimensions: { lengthMm: 4500, widthMm: 1850, heightMm: 1600, wheelbaseMm: 2800 },
    estimated: ['lengthMm', 'wheelbaseMm'],
    priceEur: null,
  })
  const detailed = vehicle({
    bodyStyle: 'Hatchback',
    dimensions: { lengthMm: 4600, widthMm: 1850, heightMm: 1620, wheelbaseMm: 2850 },
    estimated: ['widthMm', 'heightMm', 'wheelbaseMm'],
    priceEur: 48000,
  })

  const merged = mergeVehicleData(overview, detailed)

  assert.equal(merged.dimensions.lengthMm, 4600) // ficha técnica real
  assert.equal(merged.dimensions.widthMm, 1850) // visão geral real
  assert.equal(merged.dimensions.heightMm, 1600) // visão geral real
  assert.equal(merged.bodyStyle, 'SUV') // altura+largura reais na visão geral
  assert.deepEqual(merged.estimated, ['wheelbaseMm'])
  assert.equal(merged.priceEur, 48000)
})

test('mergeVehicleData: nunca devolve distância entre eixos maior que o comprimento', () => {
  const overview = vehicle({
    dimensions: { lengthMm: 4200, widthMm: 1800, heightMm: 1500, wheelbaseMm: 2700 },
    estimated: ['lengthMm', 'widthMm', 'heightMm', 'wheelbaseMm'],
  })
  const detailed = vehicle({
    dimensions: { lengthMm: 4500, widthMm: 1850, heightMm: 1550, wheelbaseMm: 2750 },
    estimated: ['widthMm', 'wheelbaseMm'],
  })

  const merged = mergeVehicleData(overview, detailed)

  assert.ok(merged.dimensions.wheelbaseMm < merged.dimensions.lengthMm)
})
