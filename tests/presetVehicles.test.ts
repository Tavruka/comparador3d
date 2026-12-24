import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PRESET_VEHICLES } from '../src/services/vehicle/presetVehicles.ts'
import { normalizeVehicleData } from '../src/services/vehicle/normalizer.ts'

test('base local: 15 modelos, ids únicos e campos obrigatórios', () => {
  assert.equal(PRESET_VEHICLES.length, 15)
  assert.equal(new Set(PRESET_VEHICLES.map((vehicle) => vehicle.id)).size, PRESET_VEHICLES.length)

  for (const vehicle of PRESET_VEHICLES) {
    assert.ok(vehicle.brand.length > 0, vehicle.id)
    assert.ok(vehicle.model.length > 0, vehicle.id)
    assert.ok(vehicle.year >= 1950, vehicle.id)
    assert.equal(vehicle.source, 'preset', vehicle.id)
  }
})

test('base local: dimensões válidas para a cena 3D', () => {
  for (const vehicle of PRESET_VEHICLES) {
    const { lengthMm, widthMm, heightMm, wheelbaseMm } = vehicle.dimensions

    for (const [name, value] of Object.entries(vehicle.dimensions)) {
      assert.ok(Number.isInteger(value) && value > 0, `${vehicle.id}: ${name} inválido (${value})`)
    }
    assert.ok(widthMm < lengthMm, `${vehicle.id}: largura >= comprimento`)
    assert.ok(heightMm < lengthMm, `${vehicle.id}: altura >= comprimento`)
    assert.ok(wheelbaseMm < lengthMm, `${vehicle.id}: entre-eixos >= comprimento`)
  }
})

test('base local: o normalizador não precisa de estimar nada', () => {
  for (const vehicle of PRESET_VEHICLES) {
    const issues: string[] = []
    const normalized = normalizeVehicleData(vehicle, issues)

    assert.deepEqual(issues, [], `${vehicle.id}: ${issues.join(' ')}`)
    assert.deepEqual(normalized.dimensions, vehicle.dimensions, vehicle.id)
    assert.equal(normalized.bodyStyle, vehicle.bodyStyle, vehicle.id)
    assert.equal(normalized.fuelType, vehicle.fuelType, vehicle.id)
    assert.equal(normalized.powerHp, vehicle.powerHp, vehicle.id)
    assert.equal(normalized.priceEur, vehicle.priceEur, vehicle.id)
  }
})
