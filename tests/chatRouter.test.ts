import { test } from 'node:test'
import assert from 'node:assert/strict'
import { processUserQuery } from '../src/utils/chatRouter.ts'
import type { Car } from '../src/data/cars.ts'

const car = (data: Partial<Car> & Pick<Car, 'id' | 'marca' | 'modelo'>): Car => ({
  segmento: 'Sedan',
  dimensoes_mm: { comprimento: 4700, largura: 1800, altura: 1450 },
  modelPath: '',
  ...data,
})

const a = car({
  id: 'a',
  marca: 'Alfa',
  modelo: 'A',
  potencia_cv: 200,
  autonomia_ou_consumo: { tipo: 'autonomia', valor: 500, unidade: 'km' },
  dimensoes_mm: { comprimento: 4700, largura: 1800, altura: 1450, bagageira_litros: 400 },
})

const b = car({
  id: 'b',
  marca: 'Beta',
  modelo: 'B',
  potencia_cv: 150,
  autonomia_ou_consumo: { tipo: 'autonomia', valor: 400, unidade: 'km' },
  dimensoes_mm: { comprimento: 4900, largura: 1900, altura: 1500, bagageira_litros: 500 },
})

test('preço e orçamento não devolvem valores de preço', () => {
  for (const query of ['qual é o mais barato?', 'até 36 000 €', 'qual compensa no preço?']) {
    const result = processUserQuery(query, a, b, [a, b])
    assert.ok(!result.text.includes('€'))
    assert.equal(result.suggestedCars, undefined)
  }
})

test('garagem: calcula folga e pede a vista de topo', () => {
  const result = processUserQuery('cabe na garagem?', a, b, [a, b])
  assert.equal(result.action, 'GARAGE_TOP_VIEW')
  assert.match(result.text, /cabe/)
})

test('bagageira: compara litros e pede vista traseira', () => {
  const result = processUserQuery('qual tem mais bagageira?', a, b, [a, b])
  assert.equal(result.action, 'REAR_VIEW')
  assert.match(result.text, /Beta B/)
})

test('autonomia: compara km', () => {
  const result = processUserQuery('qual tem mais autonomia?', a, b, [a, b])
  assert.match(result.text, /Alfa A/)
})

test('potência: compara cv', () => {
  const result = processUserQuery('qual é mais potente?', a, b, [a, b])
  assert.match(result.text, /Alfa A/)
  assert.match(result.text, /50 cv/)
})

test('pergunta aberta segue para a IA', () => {
  const result = processUserQuery('qual é a melhor para cidade?', a, b, [a, b])
  assert.equal(result.needsAi, true)
  assert.equal(result.text, '')
})
