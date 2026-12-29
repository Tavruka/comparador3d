import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  inferBodyStyle,
  inferFuelType,
  normalizeVehicleData,
  parseNumeric,
  toEuros,
  toHorsepower,
  toKilograms,
  toMillimeters,
} from '../src/services/vehicle/normalizer.ts'

test('parseNumeric: separadores de milhares e decimais', () => {
  assert.equal(parseNumeric('4620'), 4620)
  assert.equal(parseNumeric('4 620'), 4620)
  assert.equal(parseNumeric('4.620'), 4620)
  assert.equal(parseNumeric('4,620'), 4620)
  assert.equal(parseNumeric('44.900 €'), 44900)
  assert.equal(parseNumeric('44 900,50 €'), 44900.5)
  assert.equal(parseNumeric('0,125'), 0.125)
  assert.equal(parseNumeric('1.850 kg'), 1850)
  assert.equal(parseNumeric('sem números'), null)
})

test('dimensões: tudo em milímetros inteiros', () => {
  assert.equal(toMillimeters('4 620 mm'), 4620)
  assert.equal(toMillimeters('4,62 m'), 4620)
  assert.equal(toMillimeters('4.62m'), 4620)
  assert.equal(toMillimeters('480 cm'), 4800)
  assert.equal(toMillimeters(4.8), 4800)
  assert.equal(toMillimeters('1460'), 1460)
})

test('peso, potência e preço: unidades convertidas', () => {
  assert.equal(toKilograms('1.850 kg'), 1850)
  assert.equal(toKilograms('1,85 t'), 1850)
  assert.equal(toKilograms('1.850 t'), 1850) // separador de milhares, já em kg
  assert.equal(toKilograms('Tara: 1850'), 1850) // o "t" de "Tara" não é tonelada
  assert.equal(toKilograms('1850'), 1850)

  assert.equal(toHorsepower('150 kW'), 204) // 150 x 1.35962
  assert.equal(toHorsepower('204 cv'), 204)
  assert.equal(toHorsepower('201 hp'), 204)
  assert.equal(toHorsepower('204 cv (150 kW)'), 204) // usa a unidade do número extraído
  assert.equal(toHorsepower('150 kW (204 cv)'), 204)

  assert.equal(toEuros('44.900 €'), 44900)
  assert.equal(toEuros('44 900 €'), 44900)
  assert.equal(toEuros('99'), null) // fora do intervalo plausível
})

test('dimensões: unidade na etiqueta antes do número', () => {
  assert.equal(toMillimeters('Comprimento (mm): 4 620'), 4620)
  assert.equal(toMillimeters('Altura: 1,46 m'), 1460)
})

test('inferência de carroçaria e combustível', () => {
  assert.equal(inferBodyStyle('SUV'), 'SUV')
  assert.equal(inferBodyStyle(undefined, 'BYD Seal'), 'Hatchback')
  assert.equal(inferBodyStyle(undefined, 'Model Y', { heightMm: 1624 }), 'SUV')
  assert.equal(inferBodyStyle(undefined, 'Golf', { heightMm: 1456 }), 'Hatchback')
  assert.equal(inferBodyStyle(undefined, 'Classe C Berlina', { heightMm: 1440 }), 'Sedan')
  // Sem carroçaria explícita: comprido e baixo -> sedan.
  assert.equal(inferBodyStyle(undefined, 'BYD Seal', { lengthMm: 4800, heightMm: 1460 }), 'Sedan')

  assert.equal(inferFuelType('EV'), 'EV')
  assert.equal(inferFuelType('Elétrico'), 'EV')
  assert.equal(inferFuelType('Plug-in hybrid'), 'PHEV')
  assert.equal(inferFuelType('Híbrido'), 'HEV')
  assert.equal(inferFuelType('Gasóleo'), 'Diesel')
  assert.equal(inferFuelType('Gasolina'), 'Petrol')
})

test('normalizador: nunca devolve null/0 nas dimensões', () => {
  const issues: string[] = []
  const vehicle = normalizeVehicleData({}, issues)

  for (const value of Object.values(vehicle.dimensions)) {
    assert.ok(Number.isFinite(value) && value > 0, `dimensão inválida: ${value}`)
  }
  assert.ok(vehicle.dimensions.wheelbaseMm < vehicle.dimensions.lengthMm)
  assert.ok(issues.length > 0, 'as estimativas devem ser registadas')
})

test('normalizador: regras de fallback por carroçaria', () => {
  const suv = normalizeVehicleData({ bodyStyle: 'SUV' })
  assert.equal(suv.dimensions.heightMm, 1620)
  assert.equal(suv.dimensions.widthMm, 1850)

  const hatch = normalizeVehicleData({ bodyStyle: 'Hatchback' })
  assert.equal(hatch.dimensions.heightMm, 1450)
  assert.equal(hatch.dimensions.widthMm, 1800)

  const wheelbase = normalizeVehicleData({
    dimensions: { lengthMm: 4800, widthMm: 1875, heightMm: 1460 },
  })
  assert.equal(wheelbase.dimensions.wheelbaseMm, 2880) // 60% de 4800
})

test('normalizador: limpa texto com unidades e preenche o contrato', () => {
  const vehicle = normalizeVehicleData({
    brand: 'BYD',
    model: 'Seal',
    year: '2026',
    priceEur: '44.900 €' as unknown as number,
    powerHp: '390 kW' as unknown as number,
    fuelType: 'Elétrico' as never,
    bodyStyle: 'Sedan',
    weightKg: '2.185 kg' as unknown as number,
    dimensions: {
      lengthMm: '4 800 mm' as unknown as number,
      widthMm: '1.875 mm' as unknown as number,
      heightMm: '1,46 m' as unknown as number,
      wheelbaseMm: '2.920 mm' as unknown as number,
    },
  })

  assert.equal(vehicle.brand, 'BYD')
  assert.equal(vehicle.year, 2026)
  assert.equal(vehicle.priceEur, 44900)
  assert.equal(vehicle.powerHp, 530) // 390 kW x 1.35962
  assert.equal(vehicle.fuelType, 'EV')
  assert.equal(vehicle.weightKg, 2185)
  assert.deepEqual(vehicle.dimensions, {
    lengthMm: 4800,
    widthMm: 1875,
    heightMm: 1460,
    wheelbaseMm: 2920,
  })
  assert.equal(vehicle.source, 'preset')
  assert.ok(vehicle.id.length > 0)
})

test('normalizador: campos extra opcionais validados e só incluídos quando presentes', () => {
  const extras = normalizeVehicleData({
    bootLitres: '520 litros' as unknown as number,
    torqueNm: '500 Nm' as unknown as number,
    co2Gkm: 0,
    batteryKwh: '82,6 kWh' as unknown as number,
    rangeWltpKm: '532 km' as unknown as number,
  })
  assert.equal(extras.bootLitres, 520)
  assert.equal(extras.torqueNm, 500)
  assert.equal(extras.co2Gkm, 0)
  assert.equal(extras.batteryKwh, 82.6)
  assert.equal(extras.rangeWltpKm, 532)

  const invalid = normalizeVehicleData({
    bootLitres: 10,
    torqueNm: 9999,
    co2Gkm: 999,
    batteryKwh: 1,
    rangeWltpKm: 10,
  })
  const empty = normalizeVehicleData({})
  for (const key of ['bootLitres', 'torqueNm', 'co2Gkm', 'batteryKwh', 'rangeWltpKm'] as const) {
    assert.ok(!(key in invalid), `valor inválido não devia ficar: ${key}`)
    assert.ok(!(key in empty), `campo ausente não devia aparecer: ${key}`)
  }
})

test('normalizador: valores implausíveis caem no fallback', () => {
  const vehicle = normalizeVehicleData({
    dimensions: { lengthMm: 0, widthMm: -10, heightMm: 99_999, wheelbaseMm: 9999 },
  })
  assert.equal(vehicle.dimensions.lengthMm, 4050) // Hatchback por omissão
  assert.equal(vehicle.dimensions.widthMm, 1800)
  assert.equal(vehicle.dimensions.heightMm, 1450)
  assert.equal(vehicle.dimensions.wheelbaseMm, Math.round(4050 * 0.6))
})
