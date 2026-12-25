import assert from 'node:assert/strict'
import { test } from 'node:test'
import { filterByType, vehicleType } from '../src/lib/vehicleType.ts'

const car = (bodyStyle: 'Hatchback' | 'SUV' | 'Sedan' | 'Estate' | 'Coupe' | undefined, comprimento: number, segmento: 'SUV' | 'Sedan' | 'Citadino' = 'Sedan') =>
  ({ bodyStyle, segmento, dimensoes_mm: { comprimento } })

test('hatchback separa citadino de compacto aos 4200 mm', () => {
  assert.equal(vehicleType(car('Hatchback', 4199)), 'citadino')
  assert.equal(vehicleType(car('Hatchback', 4200)), 'compacto')
})

test('cada carroçaria tem o seu tipo', () => {
  assert.equal(vehicleType(car('SUV', 4000)), 'suv')
  assert.equal(vehicleType(car('Sedan', 4700)), 'berlina')
  assert.equal(vehicleType(car('Estate', 4700)), 'carrinha')
  assert.equal(vehicleType(car('Coupe', 4500)), 'coupe')
})

test('sem carroçaria usa o segmento', () => {
  assert.equal(vehicleType(car(undefined, 4500, 'SUV')), 'suv')
  assert.equal(vehicleType(car(undefined, 3900, 'Citadino')), 'citadino')
  assert.equal(vehicleType(car(undefined, 4700)), 'berlina')
})

test('filtro vazio deixa passar tudo; com vários tipos junta-os', () => {
  const cars = [car('SUV', 4500), car('Sedan', 4700), car('Hatchback', 3900)]
  assert.equal(filterByType(cars, []).length, 3)
  assert.equal(filterByType(cars, ['suv', 'citadino']).length, 2)
})
