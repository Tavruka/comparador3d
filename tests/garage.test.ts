import { test } from 'node:test'
import assert from 'node:assert/strict'
import { BAY, assessGarage, clampGarageBay } from '../src/lib/garage.ts'
import type { Car } from '../src/data/cars.ts'

const car = (dims: Partial<Car['dimensoes_mm']>) =>
  ({ dimensoes_mm: { comprimento: 4500, largura: 1800, altura: 1500, ...dims } }) as Car

test('um carro alto não passa no portão', () => {
  assert.equal(assessGarage(car({ altura: 2150 }), BAY).message, 'Não passa no portão')
})

test('os espelhos contam no portão e não nas portas', () => {
  const r = assessGarage(car({ largura_com_espelhos: 2300 }), BAY)
  assert.equal(r.side, 35)
  assert.equal(r.gateSide, 5)
  assert.equal(r.message, 'Portão justo')
})

test('uma garagem guardada sem altura nem portão fica com os valores de partida', () => {
  const bay = clampGarageBay({ comprimento: 6000, largura: 3000 })
  assert.equal(bay.altura, BAY.altura)
  assert.equal(bay.portaoAltura, BAY.portaoAltura)
})

test('folgas por vão: ponta a ponta com o carro centrado e teto distinto do portão', () => {
  const car = { dimensoes_mm: { comprimento: 4730, largura: 1860, altura: 1470 } } as never
  const r = assessGarage(car, { comprimento: 5000, largura: 2500, altura: 2400, portaoLargura: 2400, portaoAltura: 2100 })
  assert.equal(r.end, 13)
  assert.equal(r.roof, 93)
  assert.equal(r.gateTop, 63)
  assert.deepEqual(r.gaps, { side: 'justo', length: 'ok', roof: 'ok' })
})
