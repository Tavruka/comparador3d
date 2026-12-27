import { test } from 'node:test'
import assert from 'node:assert/strict'
import { linhasComDados, resumoDestaque, temValor } from '../src/lib/destaques.ts'

test('temValor aceita 0 e rejeita null/undefined/NaN', () => {
  assert.equal(temValor(0), true)
  assert.equal(temValor(undefined), false)
  assert.equal(temValor(null), false)
  assert.equal(temValor(Number.NaN), false)
})

test('métrica sem "melhor" (comprimento) nunca tem vencedor', () => {
  const r = resumoDestaque({ nome: 'Comprimento', un: 'mm', a: 4500, b: 4700 })
  assert.equal(r.ganha, null)
  assert.equal(r.maior, 'B')
  assert.equal(r.dif, 200)
})

test('vencedor respeita maior/menor', () => {
  assert.equal(resumoDestaque({ nome: 'Potência', un: 'cv', a: 200, b: 150, melhor: 'maior' }).ganha, 'A')
  assert.equal(resumoDestaque({ nome: 'Consumo', un: 'kWh/100 km', a: 18, b: 15, melhor: 'menor' }).ganha, 'B')
  assert.deepEqual(resumoDestaque({ nome: 'Potência', un: 'cv', a: 150, b: 150, melhor: 'maior' }), { dif: 0, ganha: null, maior: null })
})

test('0 conta como valor: entra na lista e compara', () => {
  const linhas = [
    { nome: 'Consumo', un: 'l/100 km', a: 0, b: 5, melhor: 'menor' as const },
    { nome: 'Autonomia', un: 'km' },
  ]
  assert.deepEqual(linhasComDados(linhas).map((l) => l.nome), ['Consumo'])
  assert.equal(resumoDestaque(linhas[0]).ganha, 'A')
  assert.equal(resumoDestaque({ nome: 'X', un: '', a: 3 }).dif, null)
})
