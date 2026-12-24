import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseNumber, parseSpecs } from '../src/lib/parseSpecs.ts'

test('números em formatos diferentes', () => {
  for (const s of ['4620', '4 620', '4.620', '4,620']) assert.equal(parseNumber(s), 4620, s)
  assert.equal(parseNumber('4,62'), 4.62)
  assert.equal(parseNumber('44.900,00'), 44900)
  assert.equal(parseNumber('44,900.50'), 44900.5)
  assert.equal(parseNumber('0,125'), 0.125)
})

test('ficha portuguesa com etiqueta e valor na mesma linha', () => {
  const { specs } = parseSpecs(`
    Comprimento: 4.620 mm
    Largura (sem espelhos): 1.880 mm
    Largura com espelhos: 2.120 mm
    Altura: 1.680 mm
    Altura ao solo: 180 mm
    Distância entre eixos: 2.750 mm
    Capacidade da bagageira: 560 litros
    Potência máxima: 158 kW (215 cv)
    Peso em ordem de marcha: 1.780 kg
    Consumo combinado: 5,8 l/100 km
    Preço desde 44.900 €
    Ou 399 €/mês
  `)
  assert.deepEqual(specs, {
    comprimento: 4620, largura: 1880, largura_com_espelhos: 2120, altura: 1680,
    distancia_eixos: 2750, bagageira_litros: 560, potencia_cv: 215, peso_kg: 1780,
    consumo: 5.8, consumo_unidade: 'l/100 km', preco_eur: 44900,
  })
})

test('tabela copiada de um site: valor na linha seguinte, unidade na etiqueta', () => {
  const { specs } = parseSpecs(`Comprimento (mm)\n4694\nLargura (mm)\n1849\nAltura (mm)\n1443\nEntre-eixos (mm)\n2875\nBagageira (l)\n594\nAutonomia (WLTP)\n702 km\nBateria útil\n75 kWh\nPotência\n283 CV\n39 990 €`)
  assert.equal(specs.comprimento, 4694)
  assert.equal(specs.largura, 1849)
  assert.equal(specs.altura, 1443)
  assert.equal(specs.distancia_eixos, 2875)
  assert.equal(specs.bagageira_litros, 594)
  assert.equal(specs.autonomia_km, 702)
  assert.equal(specs.bateria_kwh, 75)
  assert.equal(specs.potencia_cv, 283)
  assert.equal(specs.preco_eur, 39990)
})

test('ficha inglesa combinada, kW convertido', () => {
  const { specs } = parseSpecs(`Dimensions (L x W x H): 4,694 x 1,849 x 1,443 mm
Width including mirrors: 2,089 mm
Wheelbase\t2,875 mm
Max power 150 kW
Consumption 14.9 kWh/100 km
Range up to 420 km
Price €45,000`)
  assert.equal(specs.comprimento, 4694)
  assert.equal(specs.largura, 1849)
  assert.equal(specs.altura, 1443)
  assert.equal(specs.largura_com_espelhos, 2089)
  assert.equal(specs.distancia_eixos, 2875)
  assert.equal(specs.potencia_cv, 204)
  assert.equal(specs.consumo_unidade, 'kWh/100 km')
  assert.equal(specs.bateria_kwh, undefined)
  assert.equal(specs.autonomia_km, 420)
  assert.equal(specs.preco_eur, 45000)
})

test('metros, larguras com e sem espelhos na mesma linha', () => {
  const { specs } = parseSpecs('Comprimento 3,69 m\nLargura sem/com espelhos: 1,74 / 1,97 m\nAltura 1,52 m')
  assert.equal(specs.comprimento, 3690)
  assert.equal(specs.largura, 1740)
  assert.equal(specs.largura_com_espelhos, 1970)
  assert.equal(specs.altura, 1520)
})

test('texto sem dados não inventa nada', () => {
  assert.deepEqual(parseSpecs('Um carro fantástico, desde 199 €/mês.').specs, {})
})

test('recolhe dados extra da ficha (torque, 0-100, carregamentos, pesos)', () => {
  const { specs } = parseSpecs(`
    Potência em kW (cv)
    250 (340)
    Binário máximo em Nm
    430
    Aceleração 0–100 km/h em seg.
    5,6
    Velocidade máxima em modo elétrico em km/h
    190
    Potência de carregamento máxima CC em kW
    205
    Potência de carregamento máxima CA em kW
    11
    Emissões de CO₂, combinadas, WLTP em g/km
    0
    Peso bruto admissível em kg
    2 605
    5 lugares
    Bateria de alta tensão/48 V, carregamento
    81,3
    Autonomia elétrica, WLTP em km
    491 - 600
    Consumo de energia elétrica, combinado, WLTP, em kWh/100 km
    15,4 - 18,7
    Volume da bagageira em l
    470 - 1 290
  `)

  assert.equal(specs.potencia_cv, 340)
  assert.equal(specs.torque_nm, 430)
  assert.equal(specs.aceleracao_0_100_s, 5.6)
  assert.equal(specs.velocidade_maxima_kmh, 190)
  assert.equal(specs.carregamento_dc_kw, 205)
  assert.equal(specs.carregamento_ac_kw, 11)
  assert.equal(specs.co2_g_km, 0)
  assert.equal(specs.peso_bruto_kg, 2605)
  assert.equal(specs.lugares, 5)
  assert.equal(specs.bateria_kwh, 81.3)
  assert.equal(specs.autonomia_km, 491)
  assert.equal(specs.consumo, 15.4)
  assert.equal(specs.consumo_unidade, 'kWh/100 km')
  assert.equal(specs.bagageira_litros, 470)
})

test('potência em kW (cv): usa o cv entre parênteses ou converte', () => {
  assert.equal(parseSpecs('Potência em kW (cv)\n250 (340)').specs.potencia_cv, 340)
  assert.equal(parseSpecs('Potência em kW (cv)\n150').specs.potencia_cv, 204)
})

test('várias versões: guarda todas as potências e preços', () => {
  const { specs } = parseSpecs('Potência: 272 cv\n368 cv\n428 cv\nPreço: 50 000 €\n60 000 €')

  assert.equal(specs.potencia_cv, 272)
  assert.deepEqual(specs.potencias_cv, [272, 368, 428])
  assert.equal(specs.preco_eur, 50000)
  assert.deepEqual(specs.precos_eur, [50000, 60000])
})

test('recolhe a lista de equipamento', () => {
  const { specs } = parseSpecs(
    'Equipamento de série\n- Ar condicionado\n- Câmara traseira\nPreço: 30 000 €',
  )
  assert.deepEqual(specs.equipamento, ['ar condicionado', 'camara traseira'])
})

test('várias potências geram aviso', () => {
  const { specs, warnings } = parseSpecs('Versão base 150 cv\nVersão Sport 200 cv')
  assert.equal(specs.potencia_cv, 150)
  assert.equal(warnings.length, 1)
})

test('ignora CSS/JSON com border-width, px e ids tipo ac2022', () => {
  const { specs } = parseSpecs(`
    "color": "{\\"css\\":\\"border:0px solid #AFADC2;border-width:1px !important;border-color:rgb(185,185,205)\\",\\"description\\":\\"ac2022\\"}"
    "hero": "https://cdn.example.com/banner.png?imwidth=768"
    width: 600px; max-width: 1.2rem;
  `)
  assert.equal(specs.largura, undefined)
  assert.equal(specs.comprimento, undefined)
})

test('ignora ano em prosa depois da palavra comprimento', () => {
  const { specs } = parseSpecs(
    'Com apenas 2,5 metros de comprimento, motor traseiro, foi remodelado em 2002.',
  )
  assert.equal(specs.comprimento, undefined)
})

test('não mistura peso bruto ou máximo autorizado em peso_kg', () => {
  const { specs } = parseSpecs(`
    Peso bruto admissível: 2 625 kg
    Peso máximo autorizado: 1 930 kg
    Massa máxima em carga: 2 695 kg
  `)
  assert.equal(specs.peso_kg, undefined)
  assert.equal(specs.peso_bruto_kg, 2625)
})
