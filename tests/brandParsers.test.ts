import assert from 'node:assert/strict'
import test from 'node:test'
import { parseBrandText } from '../src/services/vehicle/brandParsers.ts'

test('DS Automobiles: resolve modelos inequivocamente pelo URL', () => {
  const cases = [
    {
      url: 'https://www.dsautomobiles.pt/modelos/ds3/eletrico.html',
      text: 'DS 3 E-tense | SUV compacto elétrico\nDESCUBRA\nSAIBA MAIS\n100% ELÉTRICO',
      model: 'DS 3 E-TENSE',
      fuelType: 'EV',
    },
    {
      url: 'https://www.dsautomobiles.pt/modelos/ds3/hibrido.html',
      text: 'DS 3 Hybrid\nDESCUBRA\nA partir de 36 170€',
      model: 'DS 3 HYBRID',
      fuelType: 'HEV',
    },
    {
      url: 'https://www.dsautomobiles.pt/modelos/dsn4/e-tense.html',
      text: 'DS Nº4 E-TENSE\n100% Elétrico\nDESCUBRA',
      model: 'N°4 E-TENSE',
      fuelType: 'EV',
    },
    {
      url: 'https://www.dsautomobiles.pt/modelos/dsn4/hybrid.html',
      text: 'DS Nº4\nHíbrido\nA partir de 38 120€',
      model: 'N°4 HYBRID',
      fuelType: 'HEV',
    },
    {
      url: 'https://www.dsautomobiles.pt/modelos/dsn4/plug-in-hybrid.html',
      text: 'DS Nº4\nHíbrido Plug-in\nA partir de 46 170€',
      model: 'N°4 PLUG-IN HYBRID',
      fuelType: 'PHEV',
    },
    {
      url: 'https://www.dsautomobiles.pt/modelos/ds7/hibrido-plug-in.html',
      text: 'DS 7\nHÍBRIDO PLUG-IN\nPEDIR PROPOSTA',
      model: 'DS 7 PLUG-IN HYBRID',
      fuelType: 'PHEV',
    },
    {
      url: 'https://www.dsautomobiles.pt/modelos/ds7/diesel.html',
      text: 'DS 7\nDiesel BlueHDi\nDESCUBRA',
      model: 'DS 7 DIESEL',
      fuelType: 'Diesel',
    },
    {
      url: 'https://www.dsautomobiles.pt/modelos/dsn7/hibrido.html',
      text: 'DS N°7 Híbrido\nN°7 HYBRID\nHíbrido',
      model: 'N°7 HYBRID',
      fuelType: 'HEV',
    },
    {
      url: 'https://www.dsautomobiles.pt/modelos/dsn7/eletrico.html',
      text: 'DS N°7 E-Tense\nN°7 E-TENSE\n100% elétrico',
      model: 'N°7 E-TENSE',
      fuelType: 'EV',
    },
    {
      url: 'https://www.dsautomobiles.pt/modelos/dsn8.html',
      text: 'N°8 | SUV Elétrico\n100% Elétrico\nA partir de 59 500€',
      model: 'N°8 E-TENSE',
      fuelType: 'EV',
    },
  ]

  for (const c of cases) {
    const res = parseBrandText({ brand: 'DS Automobiles', url: c.url, text: c.text })
    assert.ok(res, `esperava resultado para ${c.url}`)
    assert.equal(res.brand, 'DS')
    assert.equal(res.model, c.model)
    assert.equal(res.fuelType, c.fuelType)
  }
})

test('DS Automobiles: rejeita CTAs e páginas institucionais/ofertas/configurador', () => {
  assert.equal(
    parseBrandText({
      brand: 'DS Automobiles',
      title: 'DESCUBRA',
      text: 'DESCUBRA\nSAIBA MAIS\nPEDIR PROPOSTA\nSER CONTACTADO\nCONTACTE-NOS\nMARQUE UMA VISITA',
    }),
    null,
  )
  assert.equal(
    parseBrandText({
      brand: 'DS Automobiles',
      url: 'https://www.dsautomobiles.pt/modelos/ds3/ofertas.html',
      text: 'Ofertas privadas\nDS 3 HYBRID\nSIMPLY DRIVE',
    }),
    null,
  )
  assert.equal(
    parseBrandText({
      brand: 'DS Automobiles',
      url: 'https://www.dsautomobiles.pt/modelos/ds3/configurador.html',
      text: 'Configurador DS 3',
    }),
    null,
  )
  assert.equal(
    parseBrandText({
      brand: 'DS Automobiles',
      url: 'https://www.dsautomobiles.pt/o-seu-ds/my-ds.html',
      text: 'MyDS serviços conectados',
    }),
    null,
  )
  assert.equal(
    parseBrandText({
      brand: 'DS Automobiles',
      url: 'https://www.dsautomobiles.pt/comprar-alugar/ofertas-empresas.html',
      text: 'DS 3 E-TENSE 156cv ofertas empresas',
    }),
    null,
  )
})

test('Renault: extrai elétricos e híbridos e rejeita ofertas/configurador', () => {
  const r5 = parseBrandText({
    brand: 'Renault',
    url: 'https://www.renault.pt/veiculos-eletricos/r5-e-tech-eletrico/versoes.html',
    text: 'Versões e preços - Renault 5 E-Tech elétrico',
  })
  assert.deepEqual(r5, { brand: 'Renault', model: '5 E-Tech', fuelType: 'EV' })

  const captur = parseBrandText({
    brand: 'Renault',
    url: 'https://www.renault.pt/veiculos-hibridos/captur/motorizacoes.html',
    text: 'Motorizações - Captur full hybrid E-Tech',
  })
  assert.deepEqual(captur, { brand: 'Renault', model: 'Captur', fuelType: 'HEV' })

  assert.equal(
    parseBrandText({
      brand: 'Renault',
      url: 'https://www.renault.pt/veiculos-eletricos/renault-5-turbo-3e/como-reservar.html',
      text: 'Como reservar Renault 5 Turbo 3E',
    }),
    null,
  )
  assert.equal(
    parseBrandText({
      brand: 'Renault',
      url: 'https://www.renault.pt/ofertas/captur.html',
      text: 'Ofertas Renault Captur',
    }),
    null,
  )
})

test('Lexus: extrai modelos e rejeita build/grade-selector', () => {
  const lbx = parseBrandText({
    brand: 'Lexus',
    url: 'https://www.lexus.pt/novos/lbx',
    text: 'Lexus LBX | SUV híbrido compacto',
  })
  assert.deepEqual(lbx, { brand: 'Lexus', model: 'LBX', fuelType: 'HEV' })

  const rz = parseBrandText({
    brand: 'Lexus',
    url: 'https://www.lexus.pt/new-cars/rz',
    text: 'Lexus RZ | 100% elétrico',
  })
  assert.deepEqual(rz, { brand: 'Lexus', model: 'RZ', fuelType: 'EV' })

  assert.equal(
    parseBrandText({
      brand: 'Lexus',
      url: 'https://www.lexus.pt/novos/es/build.es.083.71472346-cb60-4a4b-a468-35c4283d4d08',
      text: 'Crie e configure o seu Lexus ES',
    }),
    null,
  )
  assert.equal(
    parseBrandText({
      brand: 'Lexus',
      url: 'https://www.lexus.pt/new-cars/nx/grade-selector',
      text: 'Escolha a versão do seu Lexus NX',
    }),
    null,
  )
})

test('Mazda: extrai modelos e rejeita configurador/ofertas', () => {
  const m6e = parseBrandText({
    brand: 'Mazda',
    url: 'https://www.mazda.pt/carros/mazda-6e',
    text: 'O Mazda6e 2027',
  })
  assert.deepEqual(m6e, { brand: 'Mazda', model: 'Mazda6e', fuelType: 'EV' })

  const cx60 = parseBrandText({
    brand: 'Mazda',
    url: 'https://www.mazda.pt/carros/mazda-cx-60',
    text: 'Mazda CX-60 | Híbrido plug-in',
  })
  assert.deepEqual(cx60, { brand: 'Mazda', model: 'CX-60', fuelType: 'PHEV' })

  assert.equal(
    parseBrandText({
      brand: 'Mazda',
      url: 'https://www.mazda.pt/crie-o-seu-mazda/cx-60',
      text: 'Crie o seu Mazda CX-60',
    }),
    null,
  )
})

test('Nissan: extrai modelos e rejeita shell vazio e ofertas', () => {
  const qashqai = parseBrandText({
    brand: 'Nissan',
    url: 'https://www.nissan.pt/cf/veiculos/novos-veiculos/qashqai',
    text: 'Nissan Qashqai | O novo híbrido e-POWER',
  })
  assert.deepEqual(qashqai, { brand: 'Nissan', model: 'Qashqai', fuelType: 'HEV' })

  const leaf = parseBrandText({
    brand: 'Nissan',
    url: 'https://www.nissan.pt/cf/veiculos/novos-veiculos/leaf',
    text: 'Nissan LEAF | Carro familiar elétrico',
  })
  assert.deepEqual(leaf, { brand: 'Nissan', model: 'Leaf', fuelType: 'EV' })

  assert.equal(
    parseBrandText({
      brand: 'Nissan',
      url: 'https://www.nissan.pt/cf/vehicles/new-vehicles/x-trail/dimensions',
      text: 'Nissan Content Factory\nSkip to main content',
    }),
    null,
  )
  assert.equal(
    parseBrandText({
      brand: 'Nissan',
      url: 'https://www.nissan.pt/veiculos/novos-veiculos/juke/offres.html',
      text: 'Ofertas Nissan Juke',
    }),
    null,
  )
})

test('Peugeot: extrai modelos e rejeita categorias/faq/ofertas', () => {
  const e3008 = parseBrandText({
    brand: 'Peugeot',
    url: 'https://www.peugeot.pt/showroom/peugeot-3008/3008-eletrico.html',
    text: 'PEUGEOT E-3008 | 100% elétrico',
  })
  assert.deepEqual(e3008, { brand: 'Peugeot', model: 'E-3008', fuelType: 'EV' })

  const p408 = parseBrandText({
    brand: 'Peugeot',
    url: 'https://www.peugeot.pt/showroom/peugeot-408/hybrid.html',
    text: 'Novo PEUGEOT 408 Fastback híbrido plug-in | PHEV e MHEV',
  })
  assert.deepEqual(p408, { brand: 'Peugeot', model: '408', fuelType: 'PHEV' })

  assert.equal(
    parseBrandText({
      brand: 'Peugeot',
      url: 'https://www.peugeot.pt/showroom/categoria-suv.html',
      text: 'SUV Peugeot',
    }),
    null,
  )
  assert.equal(
    parseBrandText({
      brand: 'Peugeot',
      url: 'https://www.peugeot.pt/showroom/peugeot-3008/faq.html',
      text: 'FAQ Peugeot 3008',
    }),
    null,
  )
})

test('Fiat: extrai modelos e versões e rejeita promoções', () => {
  const f500e = parseBrandText({
    brand: 'Fiat',
    url: 'https://www.fiat.pt/modelos/fiat-500-eletrico',
    text: 'Fiat 500 Elétrico: citadino icónico',
  })
  assert.deepEqual(f500e, { brand: 'Fiat', model: '500e', fuelType: 'EV' })

  const dolce = parseBrandText({
    brand: 'Fiat',
    url: 'https://www.fiat.pt/modelos/fiat-500-hybrid-dolcevita',
    text: 'Novo FIAT 500 Hybrid Dolcevita',
  })
  assert.deepEqual(dolce, { brand: 'Fiat', model: '500 Hybrid', version: 'Dolcevita', fuelType: 'HEV' })

  assert.equal(
    parseBrandText({
      brand: 'Fiat',
      url: 'https://www.fiat.pt/promocoes-carros-particulares/500',
      text: 'Promoções Fiat 500',
    }),
    null,
  )
})

test('Dacia: extrai modelos e rejeita opiniões/acessórios/ofertas', () => {
  const jogger = parseBrandText({
    brand: 'Dacia',
    url: 'https://www.dacia.pt/gama/jogger-hibrido.html',
    text: 'Novo Jogger: o veículo familiar híbrido de 5 a 7 lugares',
  })
  assert.deepEqual(jogger, { brand: 'Dacia', model: 'Jogger', fuelType: 'HEV' })

  const spring = parseBrandText({
    brand: 'Dacia',
    url: 'https://www.dacia.pt/gama-hibrida-eletrica/spring-citadino.html',
    text: 'Dacia Spring 100% elétrico',
  })
  assert.deepEqual(spring, { brand: 'Dacia', model: 'Spring', fuelType: 'EV' })

  assert.equal(
    parseBrandText({
      brand: 'Dacia',
      url: 'https://www.dacia.pt/gama/jogger-hibrido/opinioes-clientes-certificadas.html',
      text: '36 opiniões de clientes Dacia Jogger',
    }),
    null,
  )
})

test('Smart: extrai #1..#5 e rejeita customizer/order-request', () => {
  const s3 = parseBrandText({
    brand: 'Smart',
    url: 'https://pt.smart.com/pt/models/hashtag-three',
    text: 'smart #3 - Explora o SUV elétrico elegante',
  })
  assert.deepEqual(s3, { brand: 'Smart', model: '#3', fuelType: 'EV' })

  assert.equal(
    parseBrandText({
      brand: 'Smart',
      url: 'https://pt.smart.com/pt/models/hashtag-two/order-request',
      text: 'Encomenda já o novo smart #2',
    }),
    null,
  )
  assert.equal(
    parseBrandText({
      brand: 'Smart',
      url: 'https://pt.smart.com/pt/customizer/hashtag-one',
      text: 'Configurator smart #1',
    }),
    null,
  )
})

test('Polestar: extrai modelos e rejeita configure/offers/preowned', () => {
  const p4 = parseBrandText({
    brand: 'Polestar',
    url: 'https://www.polestar.com/pt/polestar-4-models/polestar-4-coupe',
    text: 'Polestar 4 coupé – Visão geral',
  })
  assert.deepEqual(p4, { brand: 'Polestar', model: 'Polestar 4 Coupé', fuelType: 'EV' })

  const p2 = parseBrandText({
    brand: 'Polestar',
    url: 'https://www.polestar.com/pt/polestar-2-bst-edition-230',
    text: 'Polestar 2 BST edition 230',
  })
  assert.deepEqual(p2, { brand: 'Polestar', model: 'Polestar 2', version: 'BST edition 230', fuelType: 'EV' })

  assert.equal(
    parseBrandText({
      brand: 'Polestar',
      url: 'https://www.polestar.com/pt/configure/polestar-2',
      text: 'Configure Polestar 2',
    }),
    null,
  )
  assert.equal(
    parseBrandText({
      brand: 'Polestar',
      url: 'https://www.polestar.com/pt/offers/private-2',
      text: 'Ofertas Polestar 2',
    }),
    null,
  )
})

test('CUPRA: extrai modelos e rejeita campanhas', () => {
  const formentor = parseBrandText({
    brand: 'CUPRA',
    url: 'https://www.cupraofficial.pt/cupra-formentor/cupra-formentor',
    text: 'Novo CUPRA Formentor e-HYBRID',
  })
  assert.deepEqual(formentor, { brand: 'CUPRA', model: 'Formentor', fuelType: 'PHEV' })

  const born = parseBrandText({
    brand: 'CUPRA',
    url: 'https://www.cupraofficial.pt/cupra-born/cupra-born',
    text: 'Novo CUPRA Born 2026 100% elétrico',
  })
  assert.deepEqual(born, { brand: 'CUPRA', model: 'Born', fuelType: 'EV' })

  assert.equal(
    parseBrandText({
      brand: 'CUPRA',
      url: 'https://www.cupraofficial.pt/campanhas-carros-novos/campanha-novo-cupra-born-empresas',
      text: 'Campanha CUPRA Born empresas',
    }),
    null,
  )
})

test('Citroën: extrai modelos e rejeita homepage genérica/configurador', () => {
  const c3 = parseBrandText({
    brand: 'Citroën',
    url: 'https://www.citroen.pt/modelos/C3.html',
    text: 'Citroën C3 | O icónico citadino\nGasolina e Híbrido',
  })
  assert.deepEqual(c3, { brand: 'Citroën', model: 'C3', fuelType: 'HEV' })

  const berlingo = parseBrandText({
    brand: 'Citroën',
    url: 'https://www.citroen.pt/models/berlingo-electrique.html',
    text: 'Citroën ë-Berlingo | Electric Family MPV',
  })
  assert.deepEqual(berlingo, { brand: 'Citroën', model: 'ë-Berlingo', fuelType: 'EV' })

  assert.equal(
    parseBrandText({
      brand: 'Citroën',
      url: 'https://www.citroen.pt/models/c5-x-plug-in-hybrid-white-label.html',
      text: 'Site oficial da Citroën | Automóveis novos e usados | Citroën PT',
    }),
    null,
  )
  assert.equal(
    parseBrandText({
      brand: 'Citroën',
      url: 'https://www.citroen.pt/configurador/c3',
      text: 'Configurador Citroën C3',
    }),
    null,
  )
})

test('Mercedes-Benz: extrai modelos e rejeita páginas de categoria/compare', () => {
  const cClass = parseBrandText({
    brand: 'Mercedes-Benz',
    url: 'https://www.mercedes-benz.pt/passengercars/models/saloon/c-class/overview.html',
    text: 'Classe C Limousine | Preços & Especificações | Mercedes-Benz',
  })
  assert.deepEqual(cClass, { brand: 'Mercedes-Benz', model: 'Classe C' })

  const glaEv = parseBrandText({
    brand: 'Mercedes-Benz',
    url: 'https://www.mercedes-benz.pt/passengercars/models/suv/gla-electric/overview.html',
    text: 'GLA elétrico | Preços e Especificações | Mercedes-Benz',
  })
  assert.deepEqual(glaEv, { brand: 'Mercedes-Benz', model: 'GLA Elétrico', fuelType: 'EV' })

  assert.equal(
    parseBrandText({
      brand: 'Mercedes-Benz',
      url: 'https://www.mercedes-benz.pt/passengercars/models/electric.html',
      text: 'Modelos elétricos Mercedes-Benz',
    }),
    null,
  )
  assert.equal(
    parseBrandText({
      brand: 'Mercedes-Benz',
      url: 'https://www.mercedes-benz.pt/compare/c-class',
      text: 'Comparar Classe C',
    }),
    null,
  )
})
