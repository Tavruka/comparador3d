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
  const { specs } = parseSpecs(`Comprimento (mm)\n4694\nLargura (mm)\n1849\nAltura (mm)\n1443\nEntre-eixos (mm)\n2875\nBagageira (l)\n594\nAutonomia (WLTP)\n702 km\nBateria útil\n75 kWh\nPotência\n283 CV\nPreço\n39 990 €`)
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

test('preço: exige sinal de preço e ignora capital social/rodapé', () => {
  // Linha isolada sem contexto nem "+ IVA": não é preço.
  assert.equal(parseSpecs('Potência\n283 CV\n39 990 €').specs.preco_eur, undefined)
  // Linha isolada com "+ IVA": aceite.
  assert.equal(parseSpecs('34 900 € + IVA').specs.preco_eur, 34900)
  // "esta configuração por" na linha anterior autoriza o valor isolado.
  assert.equal(parseSpecs('Esta configuração por\n48.150 €').specs.preco_eur, 48150)
  assert.equal(parseSpecs('Por:15.900€').specs.preco_eur, 15900)

  const social = parseSpecs('Preço: 44.900 €\nCapital social 435.000,00 Euros')
  assert.equal(social.specs.preco_eur, 44900)
  assert.deepEqual(social.specs.precos_eur, undefined)

  const footerOnly = parseSpecs('AUDI AG\nSede em Ingolstadt\nCapital social 435.000,00 Euros')
  assert.equal(footerOnly.specs.preco_eur, undefined)

  // Mensalidade continua fora, mesmo com um valor dentro do intervalo.
  assert.equal(parseSpecs('Preço: 3.500 €/mês').specs.preco_eur, undefined)
})

test('preço: escolhe o mais frequente e guarda todos por ordem de aparição', () => {
  const { specs, warnings } = parseSpecs(`
    Entrada inicial 8 000 €
    A partir de 36 450 € c/IVA
    A partir de 19 990 € c/IVA
    A partir de 39 950 € c/IVA
    A partir de 39 950 € c/IVA
  `)
  assert.equal(specs.preco_eur, 39950)
  assert.deepEqual(specs.precos_eur, [36450, 19990, 39950])
  assert.ok(warnings.some((warning) => /mais frequente/.test(warning)))

  // Empate: fica o primeiro que apareceu.
  const tie = parseSpecs('Preço: 45 000 €\n48 000 €')
  assert.equal(tie.specs.preco_eur, 45000)
  assert.deepEqual(tie.specs.precos_eur, [45000, 48000])
})

test('preço: contexto do modelo prefere o valor junto ao nome procurado', () => {
  const text = `
    MODELOS
    smart #1
    Um SUV urbano. A partir de 36 450 € c/IVA
    smart #3
    Elegância orientada para o desempenho. A partir de 39 950 € c/IVA
  `
  assert.equal(parseSpecs(text).specs.preco_eur, 36450)
  assert.equal(parseSpecs(text, { model: '#3' }).specs.preco_eur, 39950)
  assert.equal(parseSpecs(text, { model: '#1' }).specs.preco_eur, 36450)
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

test('a largura Ford com retrovisores recolhíveis não preenche as outras larguras', () => {
  const { specs } = parseSpecs(`
    Comprimento total
    4214 mm
    Largura total com retrovisores recolhíveis
    1805 mm
    Largura total incluindo retrovisores
    1930 mm
    Altura total
    1555 mm
  `)
  assert.equal(specs.largura, undefined)
  assert.equal(specs.largura_com_espelhos, 1930)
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

test('não lê valores de outra dimensão/raio de viragem depois da etiqueta', () => {
  // "2,50 m de comprimento" já tem o valor antes da etiqueta; o número seguinte
  // pertence à largura, não ao comprimento.
  const reverse = parseSpecs(
    'O modelo mede 2,50 m de comprimento, 1,50 m de largura e 1,50 m de altura.',
  )
  assert.equal(reverse.specs.comprimento, undefined)
  assert.equal(reverse.specs.largura, undefined)
  assert.equal(reverse.specs.altura, undefined)

  // O raio de viragem na frase seguinte não pode virar comprimento/altura.
  const prose = parseSpecs(
    'O seu raio de viragem diminuiu de quase 9 m. ' +
      'O modelo mantém o mesmo comprimento. O seu raio de viragem é de 7 m. ' +
      'A altura é de 1,55 m e o raio de viragem de 8,5 m.',
  )
  assert.equal(prose.specs.comprimento, undefined)
  assert.equal(prose.specs.altura, 1550)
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

test('remove soft hyphens (\\u00AD) nas etiquetas (ex.: Mazda)', () => {
  const { specs } = parseSpecs(
    'Com\u00ADpri\u00ADmento\n4995 mm\nLar\u00ADgu\u00ADra\n1890 mm\nAl\u00ADtu\u00ADra\n1713 mm\nDistância En\u00ADtre-Ei\u00ADxos\n3120 mm',
  )
  assert.equal(specs.comprimento, 4995)
  assert.equal(specs.largura, 1890)
  assert.equal(specs.altura, 1713)
  assert.equal(specs.distancia_eixos, 3120)
})

test('blocos verticais de 3 linhas (etiqueta / valor / unidade) e prioridade sobre prosa', () => {
  const ds3Excerpt = [
    'As dimensões do DS 3 E-TENSE foram concebidas para garantir uma habitabilidade modular ótima: 4.118 mm de comprimento e 1.534 mm de altura.',
    'O DS 3 tem altura de 1.534 mm na versão de referência em prosa.',
    'Altura exterior',
    '1536',
    'mm',
    'Largura exterior',
    '1791',
    'mm',
    'Comprimento exterior',
    '4118',
    'mm',
  ].join('\n')
  const { specs } = parseSpecs(ds3Excerpt)
  assert.equal(specs.comprimento, 4118)
  assert.equal(specs.largura, 1791)
  assert.equal(specs.altura, 1536)

  const metricBlock = parseSpecs('Altura exterior\n1,53\nm\nLargura exterior\n179,1\ncm')
  assert.equal(metricBlock.specs.altura, 1530)
  assert.equal(metricBlock.specs.largura, 1791)
})

test('headerUnit na etiqueta sem unidade no valor (ex.: Renault)', () => {
  const { specs } = parseSpecs(
    'comprimento total (mm)\n4144\nlargura total (mm)\n1800\naltura total (mm)\n1500\ndistância entre eixos (mm)\n2600',
  )
  assert.equal(specs.comprimento, 4144)
  assert.equal(specs.largura, 1800)
  assert.equal(specs.altura, 1500)
  assert.equal(specs.distancia_eixos, 2600)
})

test('prefixos (B)/(C), linha única separada por vírgula e separadores de milhares (Polestar/Smart/Nissan)', () => {
  const polestar = parseSpecs(
    '(B) Distância entre eixos 2 999 mm\n(C) Comprimento 4 840 mm\n(D) Largura 1 968 mm\n(A) Altura 1 614 mm',
  )
  assert.equal(polestar.specs.distancia_eixos, 2999)
  assert.equal(polestar.specs.comprimento, 4840)
  assert.equal(polestar.specs.largura, 1968)
  assert.equal(polestar.specs.altura, 1614)

  const smart = parseSpecs(
    'Dimensões: Comprimento: 4695\u202fmm, Largura (com espelhos): 2169\u202fmm, Altura: 1705\u202fmm, Distância entre eixos: 2900\u202fmm',
  )
  assert.equal(smart.specs.comprimento, 4695)
  assert.equal(smart.specs.largura_com_espelhos, 2169)
  assert.equal(smart.specs.altura, 1705)
  assert.equal(smart.specs.distancia_eixos, 2900)

  const nissan = parseSpecs('Comprimento: 4 210 MM\nLargura: 1,810 mm')
  assert.equal(nissan.specs.comprimento, 4210)
  assert.equal(nissan.specs.largura, 1810)

  const nissanComma = parseSpecs('Comprimento: 4,690 mm')
  assert.equal(nissanComma.specs.comprimento, 4690)
})
