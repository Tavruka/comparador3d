import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  applyPick,
  swapPicks,
  buildQuery,
  dedupeCars,
  foldText,
  fuelOf,
  parseQuery,
  prunePicks,
  rangeOf,
  resolvePair,
  resolvePick,
} from '../src/lib/axisRules.ts'
import type { Car } from '../src/data/cars.ts'

const car = (data: Partial<Car> & Pick<Car, 'id' | 'marca' | 'modelo'>): Car => ({
  segmento: 'Sedan',
  dimensoes_mm: { comprimento: 4700, largura: 1800, altura: 1450 },
  modelPath: '',
  ...data,
})

const preset = car({
  id: 'preset-i4',
  marca: 'BMW',
  modelo: 'i4 eDrive40',
  potencia_cv: 340,
})

const demo = car({
  id: 'demo-i4',
  marca: 'BMW',
  modelo: 'i4 eDrive40',
  demo: true,
  potencia_cv: 340,
  autonomia_ou_consumo: { tipo: 'autonomia', valor: 590, unidade: 'km' },
})

const fake = car({ id: 'aurora-terra', marca: 'Aurora', modelo: 'Terra' })

test('foldText ignora acentos e maiúsculas', () => {
  assert.equal(foldText('  Citroën Ë-C4 '), 'citroen e-c4')
  assert.equal(foldText('PEUGEOT 2008'), 'peugeot 2008')
})

test('fuelOf normaliza EV, híbridos e combustão', () => {
  assert.equal(fuelOf('EV'), 'Elétrico')
  assert.equal(fuelOf('Elétrico, tração traseira'), 'Elétrico')
  assert.equal(fuelOf('PHEV'), 'Híbrido')
  assert.equal(fuelOf('HEV'), 'Híbrido')
  assert.equal(fuelOf('Híbrido 1.6 turbo'), 'Híbrido')
  assert.equal(fuelOf('Gasolina 1.0'), 'Combustão')
  assert.equal(fuelOf('Diesel'), 'Combustão')
  assert.equal(fuelOf(''), undefined)
  assert.equal(fuelOf(undefined), undefined)
})

test('dedupeCars tira fictícios e junta duplicados pelo nome', () => {
  const result = dedupeCars([fake, preset], ['aurora-terra'])
  assert.deepEqual(result.map((entry) => entry.id), ['preset-i4'])
})

test('dedupeCars prefere ficha real a ficha de demonstração, mesmo com menos campos', () => {
  const result = dedupeCars([demo, preset], [])
  assert.equal(result.length, 1)
  assert.equal(result[0].id, 'preset-i4')
  assert.equal(result[0].potencia_cv, 340)
  // A ordem não muda o vencedor.
  assert.equal(dedupeCars([preset, demo], [])[0].id, 'preset-i4')
})

test('dedupeCars entre fichas do mesmo tipo fica com a mais completa', () => {
  const sparse = car({ id: 'a', marca: 'Marca', modelo: 'Modelo' })
  const rich = car({ id: 'b', marca: 'Marca', modelo: 'Modelo', potencia_cv: 150 })
  assert.equal(dedupeCars([sparse, rich], [])[0].id, 'b')
  assert.equal(dedupeCars([rich, sparse], [])[0].id, 'b')
})

test('dedupeCars junta nomes com acentos ou capitalização diferentes', () => {
  const one = car({ id: 'a', marca: 'Citroën', modelo: 'C4' })
  const two = car({ id: 'b', marca: 'CITROEN', modelo: 'c4', potencia_cv: 120 })
  const result = dedupeCars([one, two], [])
  assert.deepEqual(result.map((entry) => entry.id), ['b'])
})

test('rangeOf só devolve autonomia (não consumo)', () => {
  assert.equal(rangeOf(demo), 590)
  assert.equal(rangeOf(car({ id: 'x', marca: 'X', modelo: 'Y', autonomia_ou_consumo: { tipo: 'consumo', valor: 5.2, unidade: 'l/100 km' } })), undefined)
  assert.equal(rangeOf(preset), undefined)
})

test('applyPick preenche slots vazios e limpa com id vazio', () => {
  assert.deepEqual(applyPick({}, 'A', 'x'), { A: 'x' })
  assert.deepEqual(applyPick({ A: 'x' }, 'B', 'y'), { A: 'x', B: 'y' })
  assert.deepEqual(applyPick({ A: 'x', B: 'y' }, 'A', ''), { B: 'y' })
  assert.deepEqual(applyPick({ A: 'x' }, 'A', ''), {})
})

test('swapPicks troca A e B numa só passagem', () => {
  assert.deepEqual(swapPicks({ A: 'x', B: 'y' }), { A: 'y', B: 'x' })
  assert.deepEqual(swapPicks({ A: 'x' }), { B: 'x' })
})

test('applyPick troca os carros quando se escolhe num slot o carro que está no outro', () => {
  assert.deepEqual(applyPick({ A: 'x', B: 'y' }, 'A', 'y'), { A: 'y', B: 'x' })
  assert.deepEqual(applyPick({ A: 'x', B: 'y' }, 'B', 'x'), { A: 'y', B: 'x' })
  // Se o slot de destino estava vazio, o carro muda de slot.
  assert.deepEqual(applyPick({ A: 'x' }, 'B', 'x'), { B: 'x' })
})

test('resolvePick mantém IDs públicos e mapeia duplicados escondidos', () => {
  const all = [preset, demo, fake]
  const cars = dedupeCars(all, ['aurora-terra'])
  assert.equal(resolvePick('preset-i4', all, cars), 'preset-i4')
  assert.equal(resolvePick('demo-i4', all, cars), 'preset-i4')
  assert.equal(resolvePick('aurora-terra', all, cars), undefined)
  assert.equal(resolvePick('desconhecido', all, cars), undefined)
  assert.equal(resolvePick(undefined, all, cars), undefined)
})

test('prunePicks corrige IDs antigos e remove inválidos', () => {
  const all = [preset, demo, fake]
  const cars = dedupeCars(all, ['aurora-terra'])
  assert.deepEqual(prunePicks({ A: 'demo-i4', B: 'nope' }, all, cars), { A: 'preset-i4' })
  assert.deepEqual(prunePicks({ A: 'aurora-terra' }, all, cars), {})
  // URL com o mesmo carro nos dois lados: fica só A (nunca A = B).
  assert.deepEqual(prunePicks({ A: 'preset-i4', B: 'preset-i4' }, all, cars), { A: 'preset-i4' })
  assert.deepEqual(prunePicks({ A: 'preset-i4', B: 'demo-i4' }, all, cars), { A: 'preset-i4' })
  assert.deepEqual(prunePicks({ B: 'aurora-terra', A: 'preset-i4' }, all, cars), { A: 'preset-i4' })
})

test('resolvePair respeita a seleção e evita comparar um carro consigo próprio', () => {
  const cla = car({ id: 'cla', marca: 'Mercedes-Benz', modelo: 'CLA 250+ EQ', demo: true })
  const other = car({ id: 'm3', marca: 'Tesla', modelo: 'Model 3' })
  const cars = [other, preset, cla]

  assert.deepEqual(resolvePair(cars, {}), { a: cla, b: preset })
  assert.deepEqual(resolvePair(cars, { A: 'm3' }), { a: other, b: preset })
  assert.deepEqual(resolvePair(cars, { B: 'm3' }), { a: cla, b: other })
  // B igual a A nunca é devolvido: cai no par preferido diferente de A.
  assert.deepEqual(resolvePair(cars, { A: 'm3', B: 'm3' }), { a: other, b: preset })
  // Com um único carro, é o mesmo nos dois lados (não há alternativa).
  assert.deepEqual(resolvePair([other], {}), { a: other, b: other })
})

test('parseQuery infere comparador quando há carros e ignora vistas inválidas', () => {
  assert.deepEqual(parseQuery(''), { view: 'home', picks: {} })
  assert.deepEqual(parseQuery('?view=catalog'), { view: 'catalog', picks: {} })
  assert.deepEqual(parseQuery('?a=x&b=y'), { view: 'compare', picks: { A: 'x', B: 'y' } })
  assert.deepEqual(parseQuery('?view=rankings&a=x'), { view: 'rankings', picks: { A: 'x' } })
  assert.deepEqual(parseQuery('?view=inexistente'), { view: 'home', picks: {} })
})

test('buildQuery é canónico e faz round-trip com parseQuery', () => {
  assert.equal(buildQuery('home', {}), '')
  assert.equal(buildQuery('home', { A: 'x' }), '?a=x')
  assert.equal(buildQuery('compare', { A: 'x', B: 'y' }), '?view=compare&a=x&b=y')
  assert.equal(buildQuery('catalog', {}), '?view=catalog')

  for (const [view, picks] of [
    ['home', {}],
    ['compare', { A: 'x', B: 'y' }],
    ['catalog', { B: 'y' }],
    ['rankings', {}],
  ] as const) {
    assert.deepEqual(parseQuery(buildQuery(view, picks)), { view, picks })
  }
})
