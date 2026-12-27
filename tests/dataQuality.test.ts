import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { toCar, type CatalogEntry } from '../src/lib/catalog.ts'
import { DATA_CONFIDENCE, estadoDados, isDataConfidence } from '../src/lib/dataQuality.ts'

const publicCatalog = JSON.parse(readFileSync(new URL('../public/data/veiculos-abertos.json', import.meta.url), 'utf8')) as CatalogEntry[]
const entry = (id: string) => {
  const found = publicCatalog.find((v) => v.id === id)
  assert.ok(found, `${id} existe no catálogo aberto`)
  return found
}

test('toCar passa dataConfidence do catálogo aberto e ignora valores inválidos', () => {
  for (const v of publicCatalog) {
    const car = toCar(v)
    if (isDataConfidence(v.dataConfidence)) assert.equal(car.dataConfidence, v.dataConfidence)
    else assert.equal(car.dataConfidence, undefined)
  }
  const sample = { ...publicCatalog[0], dataConfidence: 'inventado' } as unknown as CatalogEntry
  assert.equal(toCar(sample).dataConfidence, undefined)
  assert.ok(Object.values(DATA_CONFIDENCE).every((c) => c.label && c.descricao))
})

test('cupra-formentor é SUV pela curadoria (sem correção no código); C-HR continua corrigido', () => {
  const formentor = entry('cupra-formentor')
  assert.equal(formentor.bodyStyle, 'SUV')
  assert.equal(toCar(formentor).segmento, 'SUV')
  assert.equal(toCar(entry('toyota-c-hr')).bodyStyle, 'SUV')
})

test('selo de dados: bagageira/peso em falta não impedem "Dados essenciais", mas ficam no detalhe', () => {
  const base = toCar(entry('cupra-formentor'))
  const car = { ...base, potencia_cv: 204, estimados: [], dimensoes_mm: { ...base.dimensoes_mm, bagageira_litros: undefined }, peso_kg: undefined,
    autonomia_ou_consumo: { tipo: 'consumo' as const, valor: 1.2, unidade: 'l/100 km' as const } }
  const estado = estadoDados(car)
  assert.equal(estado.label, 'Dados essenciais')
  assert.equal(estado.tom, 'ok')
  assert.match(estado.detalhe ?? '', /peso e bagageira/)

  const completo = estadoDados({ ...car, peso_kg: 1600, dimensoes_mm: { ...car.dimensoes_mm, bagageira_litros: 420 } })
  assert.equal(completo.label, 'Dados completos')

  const semPotencia = estadoDados({ ...car, potencia_cv: undefined })
  assert.equal(semPotencia.label, '1 a confirmar')
  assert.match(semPotencia.detalhe ?? '', /potência/)
  assert.equal(estadoDados({ ...car, demo: true }).label, 'Demonstração')
})

test('o selo é atingível no catálogo aberto atual', () => {
  const ok = publicCatalog.map(toCar).filter((car) => estadoDados(car).tom === 'ok')
  assert.ok(ok.length > 0)
})
