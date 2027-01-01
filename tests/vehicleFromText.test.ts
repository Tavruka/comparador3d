import { test } from 'node:test'
import assert from 'node:assert/strict'
import { splitBrandModel, vehicleFromText } from '../src/services/vehicle/vehicleFromText.ts'

const SMART_OVERVIEW = `
  MODELOS
  smart #1
  Um SUV urbano sofisticado. A partir de 36 450 € c/IVA (23%)
  smart #3
  Motor elétrico. Elegância orientada para o desempenho. A partir de 39 950 € c/IVA (23%)
  Comprimento: 4 400 mm
  Largura: 1 844 mm
  Altura: 1 556 mm
  Distância entre eixos: 2 785 mm
  Potência: 272 cv
  Peso em ordem de marcha: 1 780 kg
  Bagageira: 370 litros
  Binário máximo: 343 Nm
  Emissões de CO2: 0 g/km
  Bateria: 66 kWh
  Autonomia WLTP: 455 km
  smart #5
  Aventureiro. A partir de 52 400 € c/IVA (23%)
`

test('vehicleFromText: ignora capital social e lê o preço com sinal de preço', () => {
  const text = `
    Comprimento: 4 500 mm
    Largura: 1 820 mm
    Altura: 1 450 mm
    Distância entre eixos: 2 680 mm
    Potência: 150 cv
    Preço: 38 900 €
    Capital social 435.000,00 Euros
  `
  const { vehicle, complete } = vehicleFromText('Audi A3', text, 'Audi A3 2026')
  assert.equal(vehicle.priceEur, 38900)
  assert.equal(complete, true)
  assert.ok(vehicle.estimated?.includes('fuelType'))
  assert.ok(!vehicle.estimated?.includes('lengthMm'))
})

test('vehicleFromText: só com capital social no rodapé não inventa preço', () => {
  const text = `
    Comprimento: 4 300 mm
    Largura: 1 800 mm
    Altura: 1 450 mm
    Capital social 435.000,00 Euros
  `
  const { vehicle } = vehicleFromText('Volkswagen Golf', text, 'Volkswagen Golf 2026')
  assert.equal(vehicle.priceEur, null)
})

test('vehicleFromText: escolhe o preço do modelo procurado e guarda campos extra', () => {
  const { vehicle, complete } = vehicleFromText('Smart #3', SMART_OVERVIEW, 'Smart #3 2026')
  assert.equal(vehicle.id, 'smart-3-2026')
  assert.equal(vehicle.priceEur, 39950)
  assert.equal(vehicle.powerHp, 272)
  assert.equal(vehicle.weightKg, 1780)
  assert.equal(vehicle.fuelType, 'EV')
  assert.equal(vehicle.bootLitres, 370)
  assert.equal(vehicle.torqueNm, 343)
  assert.equal(vehicle.co2Gkm, 0)
  assert.equal(vehicle.batteryKwh, 66)
  assert.equal(vehicle.rangeWltpKm, 455)
  assert.deepEqual(vehicle.dimensions, {
    lengthMm: 4400,
    widthMm: 1844,
    heightMm: 1556,
    wheelbaseMm: 2785,
  })
  assert.equal(complete, true)
  assert.ok(vehicle.estimated?.includes('fuelType'))
  assert.ok(!vehicle.estimated?.includes('year')) // ano lido do título
})

test('vehicleFromText: opções preservam identidade e ano ao reprocessar o arquivo', () => {
  const { vehicle } = vehicleFromText('Smart #3', SMART_OVERVIEW, '', {
    brand: 'Smart',
    model: '#3',
    year: 2024,
    estimated: ['year'],
  })
  assert.equal(vehicle.brand, 'Smart')
  assert.equal(vehicle.model, '#3')
  assert.equal(vehicle.year, 2024)
  assert.equal(vehicle.id, 'smart-3-2024')
  assert.equal(vehicle.priceEur, 39950)
  assert.ok(vehicle.estimated?.includes('year'))
  assert.ok(vehicle.estimated?.includes('fuelType'))
})

test('vehicleFromText: combustível sem pista no texto fica estimado (Petrol por omissão)', () => {
  const text = `
    Comprimento: 4 300 mm
    Largura: 1 800 mm
    Altura: 1 450 mm
  `
  const { vehicle } = vehicleFromText('Volkswagen Golf', text, 'Volkswagen Golf 2026')
  assert.equal(vehicle.fuelType, 'Petrol')
  assert.ok(vehicle.estimated?.includes('fuelType'))
})

test('vehicleFromText: não atribui ao XCeed a motorização de outros modelos do menu', () => {
  const text = 'Kia XCeed\nCombustível\nGasolina\nSportage PHEV\nSorento Híbrido Plug-in'
  const { vehicle } = vehicleFromText('Kia XCeed', text, 'Kia XCeed | Modelos Plug-in')
  assert.equal(vehicle.fuelType, 'Petrol')
  assert.ok(vehicle.estimated?.includes('fuelType'))
})

test('vehicleFromText: distingue o híbrido ligeiro do completo e do plug-in', () => {
  assert.equal(vehicleFromText('Kia XCeed 1.0 T-GDi MHEV', '').vehicle.fuelType, 'Petrol')
  assert.equal(vehicleFromText('Kia Seltos HEV', 'Combustível: Gasolina').vehicle.fuelType, 'HEV')
  assert.equal(vehicleFromText('BMW X1 xDrive30e Plug-in', 'Combustível: Gasolina').vehicle.fuelType, 'PHEV')
  assert.equal(vehicleFromText('Kia EV4', 'Sportage PHEV').vehicle.fuelType, 'EV')
})

test('splitBrandModel: marcas com várias palavras', () => {
  assert.deepEqual(splitBrandModel('BMW i4 eDrive40'), { brand: 'BMW', model: 'i4 eDrive40' })
  assert.deepEqual(splitBrandModel('Mercedes-Benz CLA 250'), {
    brand: 'Mercedes-Benz',
    model: 'CLA 250',
  })
})

test('vehicleFromText: encaminha options.url para o parser da marca mantendo fuelType em estimated', () => {
  const text = `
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
  const { vehicle, complete } = vehicleFromText('DS Automobiles DS 3', text, '', {
    brand: 'DS Automobiles',
    url: 'https://www.dsautomobiles.pt/modelos/ds3/eletrico.html',
    year: 2026,
  })
  assert.equal(vehicle.brand, 'DS')
  assert.equal(vehicle.model, 'DS 3 E-TENSE')
  assert.equal(vehicle.fuelType, 'EV')
  assert.equal(complete, true)
  assert.equal(vehicle.dimensions.heightMm, 1536)
  assert.ok(vehicle.estimated?.includes('fuelType'))
})

test('vehicleFromText: substitui CTA genérico pelo modelo do parser da marca', () => {
  const text = `
    DS N°4 E-TENSE
    100% ELÉTRICO
    Comprimento: 4 400 mm
    Largura: 1 830 mm
    Altura: 1 470 mm
  `
  const { vehicle } = vehicleFromText('DS Automobiles DESCUBRA', text, '', {
    brand: 'DS Automobiles',
    model: 'DESCUBRA',
    url: 'https://www.dsautomobiles.pt/modelos/dsn4/e-tense.html',
    year: 2026,
  })
  assert.equal(vehicle.brand, 'DS')
  assert.equal(vehicle.model, 'N°4 E-TENSE')
  assert.equal(vehicle.fuelType, 'EV')
})
