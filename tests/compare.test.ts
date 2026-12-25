import assert from 'node:assert/strict'
import test from 'node:test'
import type { Car } from '../src/data/cars.ts'
import {
  DEFAULT_TARIFFS,
  carName,
  conclusionFor,
  consumptionOf,
  costPer100Km,
  diffBA,
  electricRows,
  formatEurDelta,
  formatEur2Delta,
  formatSigned,
  sourceDetail,
  summaryRows,
} from '../src/lib/compare.ts'

const plain = (text: string) => text.replace(/[\u00a0\u202f]/g, ' ')

const car = (overrides: Partial<Car> = {}): Car => ({
  id: 'test',
  marca: 'Marca',
  modelo: 'Base',
  segmento: 'Sedan',
  dimensoes_mm: { comprimento: 4500, largura: 1800, altura: 1500, distancia_eixos: 2700 },
  modelPath: '',
  ...overrides,
})

test('comprimento: diferença em mm antes de arredondar, em mm e cm', () => {
  const a = car({ id: 'a', dimensoes_mm: { comprimento: 4102, largura: 1800, altura: 1500 } })
  const b = car({ id: 'b', dimensoes_mm: { comprimento: 4723, largura: 1800, altura: 1500 } })
  const row = summaryRows(a, b).find((r) => r.key === 'comprimento')!
  assert.equal(plain(row.deltaText!), '+621 mm (+62,1 cm)')
  assert.equal(row.better, null)
  assert.ok(Math.abs(b.dimensoes_mm.comprimento / a.dimensoes_mm.comprimento - 1.1514) < 0.01)
})

test('preço: +38 900 € e conclusão que inverte com a troca', () => {
  const a = car({ id: 'a', marca: 'Alpha', modelo: 'Um', preco_eur: 16400 })
  const b = car({ id: 'b', marca: 'Beta', modelo: 'Dois', preco_eur: 55300 })
  const row = summaryRows(a, b).find((r) => r.key === 'preco')!
  assert.equal(plain(row.deltaText!), '+38 900 €')
  assert.equal(row.better, 'A')
  assert.match(plain(conclusionFor(a, b).headline), /Beta Dois custa mais 38 900 € do que Alpha Um\./)

  // Inverter o par: sinais, nomes e conclusão mudam.
  const swapped = summaryRows(b, a).find((r) => r.key === 'preco')!
  assert.equal(plain(swapped.deltaText!), '-38 900 €')
  assert.equal(swapped.better, 'B')
  assert.match(plain(conclusionFor(b, a).headline), /Alpha Um custa menos 38 900 € do que Beta Dois\./)
})

test('potência: +162 cv e -162 cv ao inverter', () => {
  const a = car({ id: 'a', potencia_cv: 110 })
  const b = car({ id: 'b', potencia_cv: 272 })
  assert.equal(diffBA(a.potencia_cv, b.potencia_cv), 162)
  assert.equal(plain(summaryRows(a, b).find((r) => r.key === 'potencia')!.deltaText!), '+162 cv')
  assert.equal(plain(summaryRows(b, a).find((r) => r.key === 'potencia')!.deltaText!), '-162 cv')
  assert.equal(formatSigned(-162), '-162')
})

test('sem preço: conclusão passa para outra métrica comparável', () => {
  const a = car({ id: 'a', marca: 'Toyota', modelo: 'Yaris', dimensoes_mm: { comprimento: 3960, largura: 1745, altura: 1500 } })
  const b = car({ id: 'b', marca: 'BMW', modelo: 'i5', dimensoes_mm: { comprimento: 5060, largura: 1900, altura: 1515 } })
  const conclusion = conclusionFor(a, b)
  assert.equal(conclusion.kind, 'fallback')
  assert.match(plain(conclusion.headline), /BMW i5 é 110 cm mais comprido do que Toyota Yaris \(\+1 100 mm\)\./)
  assert.match(plain(conclusion.note!), /Preço sem dados nos dois carros/)

  // Inversão: o mais curto passa a ser B e o sinal muda.
  const swapped = conclusionFor(b, a)
  assert.match(plain(swapped.headline), /Toyota Yaris é 110 cm mais curto do que BMW i5 \(-1 100 mm\)\./)
})

test('estados: Sem dados, Não aplicável e Estimado são distintos', () => {
  const a = car({ id: 'a', preco_eur: 30000, demo: true })
  const b = car({ id: 'b', preco_eur: undefined, motorizacao: 'Elétrico', autonomia_ou_consumo: { tipo: 'autonomia', valor: 500, unidade: 'km' } })
  const rows = summaryRows(a, b)
  const price = rows.find((r) => r.key === 'preco')!
  assert.equal(plain(price.a.text), '30 000 €')
  assert.equal(price.a.state, 'estimated')
  assert.equal(price.b.text, 'Sem dados')
  assert.equal(price.b.state, 'missing')
  assert.equal(price.better, null)

  const ev = electricRows(a, b)!
  const range = ev.find((r) => r.key === 'ev-autonomia')!
  assert.equal(range.a.text, 'Não aplicável')
  assert.equal(range.a.state, 'na')
  assert.equal(plain(range.b.text), '500 km')
  assert.equal(range.deltaText, undefined)

  // Texto de origem para "Ver fontes": cada estado tem uma descrição própria.
  assert.equal(sourceDetail(a, price.a), 'Estimado (dados de demonstração)')
  assert.equal(sourceDetail(b, price.b), 'sem origem indicada')
  assert.equal(sourceDetail(a, range.a), 'não se aplica a este carro')
  assert.equal(sourceDetail(b, range.b), 'Catálogo (sem fonte indicada)')
})

test('larguras: com espelhos fica em linha própria e nunca é comparada com a sem espelhos', () => {
  const a = car({ id: 'a', dimensoes_mm: { comprimento: 4500, largura: 1800, altura: 1500, largura_com_espelhos: 2050 } })
  const b = car({ id: 'b', dimensoes_mm: { comprimento: 4500, largura: 1820, altura: 1500 } })
  const rows = summaryRows(a, b)
  const sem = rows.find((r) => r.key === 'largura')!
  assert.equal(plain(sem.deltaText!), '+20 mm (+2 cm)')
  const com = rows.find((r) => r.key === 'largura_com_espelhos')!
  assert.equal(plain(com.a.text), '2 050 mm')
  assert.equal(com.b.text, 'Sem dados')
  assert.equal(com.deltaText, undefined)
  assert.equal(com.better, null)
})

test('custo por 100 km: só com consumos compatíveis', () => {
  const evA = car({ id: 'a', motorizacao: 'Elétrico', consumo_wltp: { valor: 15, unidade: 'kWh/100 km' } })
  const evB = car({ id: 'b', motorizacao: 'Elétrico', consumo_wltp: { valor: 20, unidade: 'kWh/100 km' } })
  const evCost = costPer100Km(evA, evB, DEFAULT_TARIFFS)
  assert.equal(evCost.comparable, true)
  if (evCost.comparable) {
    assert.equal(evCost.entries[0].cost, 15 * 0.25)
    assert.equal(evCost.entries[1].cost, 20 * 0.25)
    assert.equal(plain(formatEur2Delta(evCost.diff)), '+1,25 €')
    assert.equal(evCost.better, 'A')
  }

  const petrolA = car({ id: 'a', motorizacao: 'Gasolina 1.0', consumo_wltp: { valor: 5, unidade: 'l/100 km' } })
  const petrolB = car({ id: 'b', motorizacao: 'Gasolina 1.4', consumo_wltp: { valor: 6, unidade: 'l/100 km' } })
  const petrolCost = costPer100Km(petrolA, petrolB, DEFAULT_TARIFFS)
  assert.equal(petrolCost.comparable, true)
  if (petrolCost.comparable) {
    assert.equal(petrolCost.entries[0].tariffLabel, 'Gasolina')
    assert.equal(petrolCost.diff, 1.75)
  }

  // EV contra gasolina: consumos em unidades diferentes, sem custo comparado.
  const mixed = costPer100Km(evA, petrolA, DEFAULT_TARIFFS)
  assert.equal(mixed.comparable, false)
  if (!mixed.comparable) assert.match(mixed.reason, /não são compatíveis/)
})

test('dois elétricos e dois gasolina usam as linhas certas', () => {
  const evA = car({ id: 'a', motorizacao: 'Elétrico', autonomia_ou_consumo: { tipo: 'autonomia', valor: 600, unidade: 'km' }, consumo_wltp: { valor: 16, unidade: 'kWh/100 km' }, carregamento_dc_kw: 150 })
  const evB = car({ id: 'b', motorizacao: 'Elétrico', autonomia_ou_consumo: { tipo: 'autonomia', valor: 500, unidade: 'km' }, consumo_wltp: { valor: 18, unidade: 'kWh/100 km' }, carregamento_dc_kw: 100 })
  const evRows = electricRows(evA, evB)!
  assert.equal(evRows.find((r) => r.key === 'ev-autonomia')!.better, 'A')
  assert.equal(evRows.find((r) => r.key === 'ev-dc')!.better, 'A')
  assert.equal(evRows.find((r) => r.key === 'ev-consumo')!.better, 'A')
  // Consumo comparável na linha "Consumo (WLTP)"; autonomia fica na secção do elétrico.
  assert.equal(summaryRows(evA, evB).find((r) => r.key === 'energia')!.label, 'Consumo (WLTP)')

  const pA = car({ id: 'a', motorizacao: 'Gasolina 1.0', consumo_wltp: { valor: 5, unidade: 'l/100 km' } })
  const pB = car({ id: 'b', motorizacao: 'Gasolina 1.4', consumo_wltp: { valor: 6, unidade: 'l/100 km' } })
  assert.equal(electricRows(pA, pB), null)
  assert.equal(summaryRows(pA, pB).find((r) => r.key === 'energia')!.label, 'Consumo (WLTP)')
})

test('dados incompletos, nomes longos e carro sem modelo não rebentam', () => {
  const empty = car({ id: 'a', marca: '', modelo: '', dimensoes_mm: { comprimento: 4000, largura: 1700, altura: 1500 } })
  assert.equal(carName(empty), 'Modelo sem nome')
  const long = car({ id: 'b', marca: 'Marca Com Um Nome Muito Comprido', modelo: 'Modelo Com Um Nome Ainda Mais Comprido Que o Normal', preco_eur: 40000 })
  const conclusion = conclusionFor(empty, long)
  assert.match(plain(conclusion.headline), /comprido|preço|Sem dados/)
  const rows = summaryRows(empty, long)
  assert.ok(rows.every((r) => typeof r.a.text === 'string' && typeof r.b.text === 'string'))
  // Sem nenhum valor comparável: conclusão vazia explícita, nunca uma vitória inventada.
  const bareA = car({ id: 'x', dimensoes_mm: { comprimento: 0, largura: 0, altura: 0 } })
  const bareB = car({ id: 'y', dimensoes_mm: { comprimento: 0, largura: 0, altura: 0 } })
  assert.equal(conclusionFor(bareA, bareB).kind, 'none')
})

test('consumo: estimado só quando o campo usado está marcado como estimado', () => {
  const outro = car({ id: 'a', consumo_wltp: { valor: 5, unidade: 'l/100 km' }, estimados: ['comprimento'] })
  const wltp = consumptionOf(outro)!
  assert.equal(wltp.source, 'consumo_wltp')
  assert.equal(summaryRows(outro, outro).find((r) => r.key === 'energia')!.a.state, 'ok')

  const estimado = car({ id: 'b', consumo_wltp: { valor: 5, unidade: 'l/100 km' }, estimados: ['consumo_wltp'] })
  assert.equal(summaryRows(estimado, estimado).find((r) => r.key === 'energia')!.a.state, 'estimated')

  // Sem consumo WLTP, usa a eficiência do catálogo e o estado segue esse campo.
  const fallback = car({ id: 'c', autonomia_ou_consumo: { tipo: 'consumo', valor: 6, unidade: 'l/100 km' }, estimados: ['autonomia_ou_consumo'] })
  assert.equal(consumptionOf(fallback)!.source, 'autonomia_ou_consumo')
  assert.equal(consumptionOf(fallback)!.value, 6)
})

test('cálculos não alteram os carros nem as tarifas recebidas', () => {
  const freeze = <T,>(value: T): T => {
    if (value && typeof value === 'object') {
      Object.values(value as object).forEach(freeze)
      Object.freeze(value)
    }
    return value
  }
  const a = freeze(car({ id: 'a', marca: 'Alfa', modelo: 'Um', preco_eur: 20000, potencia_cv: 100, motorizacao: 'Elétrico', consumo_wltp: { valor: 15, unidade: 'kWh/100 km' }, autonomia_ou_consumo: { tipo: 'autonomia', valor: 400, unidade: 'km' }, carregamento_dc_kw: 100, fonte: { url: 'https://exemplo.pt' } }))
  const b = freeze(car({ id: 'b', marca: 'Beta', modelo: 'Dois', preco_eur: 30000, potencia_cv: 150, motorizacao: 'Gasolina 1.0', consumo_wltp: { valor: 5, unidade: 'l/100 km' } }))
  const tariffs = freeze({ ...DEFAULT_TARIFFS })
  const before = JSON.stringify([a, b, tariffs])

  summaryRows(a, b)
  summaryRows(b, a)
  electricRows(a, b)
  conclusionFor(a, b)
  conclusionFor(b, a)
  costPer100Km(a, b, tariffs)
  costPer100Km(b, a, tariffs)

  assert.equal(JSON.stringify([a, b, tariffs]), before)
})

test('formatação pt-PT com sinais e arredondamento só no fim', () => {
  assert.equal(plain(formatEurDelta(38900)), '+38 900 €')
  assert.equal(plain(formatEurDelta(-38900)), '-38 900 €')
  assert.equal(plain(formatSigned(0.049, 1)), '0')
  // 4102/10 e 4723/10: a diferença formatada em cm vem do valor cru, não de dois arredondamentos.
  assert.equal(formatSigned((4723 - 4102) / 10, 1), '+62,1')
})
