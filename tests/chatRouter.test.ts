import { test } from 'node:test'
import assert from 'node:assert/strict'
import { processUserQuery } from '../src/utils/chatRouter.ts'
import { buildConsultantPrompt, parseConsultantReply } from '../src/utils/aiFallback.ts'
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

test('preço e orçamento seguem para a IA sem expor campos de preço no prompt', () => {
  const legacyA = { ...a, preco_eur: 35000, priceEur: 35000 } as Car
  const legacyB = { ...b, preco_eur: 42000, priceEur: 42000 } as Car
  for (const query of ['qual é o mais barato?', 'até 36 000 €', 'qual compensa no preço?']) {
    const result = processUserQuery(query, legacyA, legacyB, [legacyA, legacyB])
    assert.equal(result.needsAi, true)
    assert.equal(result.text, '')
    assert.ok(!result.text.includes('€'))
    assert.equal(result.suggestedCars, undefined)
  }

  const prompt = buildConsultantPrompt('qual compensa no preço?', legacyA, legacyB, [legacyA, legacyB])
  assert.ok(!prompt.includes('preco_eur'))
  assert.ok(!prompt.includes('priceEur'))
  assert.ok(!prompt.includes('35000'))
  assert.ok(!prompt.includes('42000'))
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

test('perguntas fora de âmbito são respondidas localmente sem chamar a IA', () => {
  for (const query of ['como está o tempo hoje em Lisboa?', 'dá-me uma receita de bacalhau', 'vai haver chuva amanhã?']) {
    const result = processUserQuery(query, a, b, [a, b])
    assert.equal(Boolean(result.needsAi), false)
    assert.equal(result.action, undefined)
    assert.ok(result.text.length > 0)
  }
})

test('query vazia ou só espaços é respondida localmente sem chamar a IA', () => {
  for (const query of ['', '   \t\n  ']) {
    const result = processUserQuery(query, a, b, [a, b])
    assert.equal(Boolean(result.needsAi), false)
    assert.equal(result.action, undefined)
    assert.ok(result.text.length > 0)
  }
})

test('parseConsultantReply aceita apenas tags válidas e descarta inválidas', () => {
  const valid = parseConsultantReply('O Alfa A encaixa melhor. [ACTION:GARAGE_VIEW]')
  assert.equal(valid.text, 'O Alfa A encaixa melhor.')
  assert.equal(valid.action, 'GARAGE_TOP_VIEW')
  assert.equal(valid.loadCarId, undefined)

  const withLoad = parseConsultantReply('Experimenta o Beta. [LOAD_B:b] [ACTION:SIDE_VIEW]')
  assert.equal(withLoad.text, 'Experimenta o Beta.')
  assert.equal(withLoad.loadCarId, 'b')
  assert.equal(withLoad.action, 'SIDE_VIEW')

  const invalid = parseConsultantReply('Resposta normal. [ACTION:DELETE_ALL] [ACTION:UNKNOWN_TAG]')
  assert.equal(invalid.text, 'Resposta normal.')
  assert.equal(invalid.action, undefined)

  const proto = parseConsultantReply('Teste [ACTION:CONSTRUCTOR] [ACTION:TO_STRING]')
  assert.equal(proto.action, undefined)

  const validThenInvalid = parseConsultantReply('Vista. [ACTION:TOP_VIEW] [ACTION:INVALID]')
  assert.equal(validThenInvalid.action, 'TOP_VIEW')

  const emptyLoad = parseConsultantReply('Sugestão [LOAD_B:   ]')
  assert.equal(emptyLoad.loadCarId, undefined)
})
