import assert from 'node:assert/strict'
import { test } from 'node:test'
import { resumoTroca } from '../src/lib/resumoTroca.ts'
import type { Car } from '../src/data/cars.ts'

const car = (modelo: string, cv?: number, kg?: number, litros?: number, comprimento = 4500) =>
  ({ marca: 'X', modelo, potencia_cv: cv, peso_kg: kg, dimensoes_mm: { comprimento, largura: 1800, altura: 1500, bagageira_litros: litros } }) as Car

test('mais potência com mais peso', () => {
  assert.match(resumoTroca(car('um', 204, 1960), car('dois', 333, 2315))!, /dois: \+129 cv, mas \+355 kg$/)
})

test('mais potência e mais leve', () => {
  assert.match(resumoTroca(car('um', 300, 1500), car('dois', 200, 1700))!, /um: \+100 cv e −200 kg$/)
})

test('sem peso, o custo é a bagageira', () => {
  assert.match(resumoTroca(car('um', 204, undefined, 525), car('dois', 333, undefined, 484))!, /dois: \+129 cv, mas −41 L de bagageira$/)
})

test('só medidas: diz o comprimento; sem diferenças não diz nada', () => {
  assert.match(resumoTroca(car('um'), car('dois', undefined, undefined, undefined, 4900))!, /dois: \+400 mm de comprimento$/)
  assert.equal(resumoTroca(car('um'), car('dois')), null)
})
