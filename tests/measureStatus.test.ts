import assert from 'node:assert/strict'
import test from 'node:test'
import { measureStatus, summarizeMeasures } from '../src/lib/measureStatus.ts'
import type { Car } from '../src/data/cars.ts'

const baseCar = (): Car => ({
  id: 'test-car',
  marca: 'Marca',
  modelo: 'Modelo',
  segmento: 'SUV',
  dimensoes_mm: {
    comprimento: 4500,
    largura: 1850,
    altura: 1600,
    distancia_eixos: 2700,
  },
  modelPath: '',
})

test('measureStatus: missing values never fall back to verified or to_confirm', () => {
  const car = baseCar()
  car.dimensoes_mm.distancia_eixos = undefined
  assert.equal(measureStatus(car, 'distancia_eixos'), 'missing')

  car.dimensoes_mm.largura = 0
  assert.equal(measureStatus(car, 'largura'), 'missing')
})

test('measureStatus: estimated and demo entries are marked estimated', () => {
  const car = baseCar()
  car.estimados = ['distancia_eixos']
  assert.equal(measureStatus(car, 'distancia_eixos'), 'estimated')
  assert.equal(measureStatus(car, 'comprimento'), 'to_confirm')

  const demo = baseCar()
  demo.demo = true
  assert.equal(measureStatus(demo, 'comprimento'), 'estimated')
})

test('measureStatus: respects explicit cross-check verification when present', () => {
  const car = baseCar()
  car.verificacao = { comprimento: 'verified', largura: 'verified', altura: 'to_confirm' }
  assert.equal(measureStatus(car, 'comprimento'), 'verified')
  assert.equal(measureStatus(car, 'largura'), 'verified')
  assert.equal(measureStatus(car, 'altura'), 'to_confirm')
  assert.equal(measureStatus(car, 'distancia_eixos'), 'to_confirm')
})

test('summarizeMeasures: counts all four dimensions', () => {
  const car = baseCar()
  car.dimensoes_mm.distancia_eixos = undefined
  car.estimados = ['altura']
  car.verificacao = { comprimento: 'verified' }
  assert.deepEqual(summarizeMeasures(car), {
    verified: 1,
    to_confirm: 1,
    estimated: 1,
    missing: 1,
  })
})
