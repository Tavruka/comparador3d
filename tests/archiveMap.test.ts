import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  archivePageType,
  archiveSectionFromUrl,
  buildArchiveMap,
  createArchiveBrandResolver,
  isModelSection,
  vehicleKeyFromArchiveUrl,
} from '../src/services/vehicle/archiveMap.ts'
import type { SiteTreeFile } from '../src/services/vehicle/siteTree.ts'

test('secção do arquivo: primeiro segmento com significado do caminho', () => {
  assert.equal(archiveSectionFromUrl('https://www.dsautomobiles.pt/modelos/ds3/eletrico.html'), 'modelos')
  assert.equal(
    archiveSectionFromUrl('https://www.dsautomobiles.pt/comprar-alugar/ofertas-particulares/ds3-hybrid-145cv.html'),
    'comprar-alugar',
  )
  assert.equal(archiveSectionFromUrl('https://www.bmw.pt/pt/all-models/x-series/ix3/bmw-ix3.html'), 'all-models')
  assert.equal(archiveSectionFromUrl('https://www.mini.pt/pt_PT/home/gama/mini-aceman.html'), 'gama')
  assert.equal(archiveSectionFromUrl('https://kia.pt/modelos/kia-ev3/especificacoes/'), 'modelos')
  assert.equal(archiveSectionFromUrl('https://www.dsautomobiles.pt/'), 'raiz')
  assert.equal(archiveSectionFromUrl('https://oficinasonline-pt.dsautomobiles.pt/Home/onlinebooking'), 'onlinebooking')
})

test('secções de modelo reconhecidas sem apanhar usados nem apoio', () => {
  assert.equal(isModelSection('modelos'), true)
  assert.equal(isModelSection('models'), true)
  assert.equal(isModelSection('all-models'), true)
  assert.equal(isModelSection('showroom'), true)
  assert.equal(isModelSection('veiculos-hibridos'), true)
  assert.equal(isModelSection('comprar-alugar'), false)
  assert.equal(isModelSection('o-seu-ds'), false)
  assert.equal(isModelSection('carros-usados'), false)
  assert.equal(isModelSection('raiz'), false)
})

test('tipo de página: ofertas ficam ofertas; serviços e manuais ficam apoio', () => {
  const offer = 'https://www.dsautomobiles.pt/comprar-alugar/ofertas-particulares/ds3-hybrid-145cv.html'
  const service = 'https://www.dsautomobiles.pt/o-seu-ds/manutencao/servicos-apos-venda.html'
  const tutorial = 'https://www.dsautomobiles.pt/o-seu-ds/my-ds/manuais-tutoriais/N4.html'
  assert.equal(archivePageType(offer), 'offers')
  assert.equal(archivePageType(service), 'support')
  assert.equal(archivePageType(tutorial), 'support')
})

test('marca pelo host: domínio principal, subdomínio e token no host; ruído fica sem marca', () => {
  const resolver = createArchiveBrandResolver({
    catalog: [
      {
        brand: 'DS Automobiles',
        startUrl: 'https://www.dsautomobiles.pt/',
        links: [{ url: 'https://www.dsautomobiles.pt/modelos/ds3/eletrico.html', text: 'Descobrir' }],
      },
      { brand: 'Kia', startUrl: 'https://kia.pt/', links: [] },
    ],
    sources: [
      { brand: 'DS Automobiles', url: 'https://www.dsautomobiles.pt/' },
      { brand: 'Kia', url: 'https://kia.pt/' },
    ],
  })

  assert.equal(resolver.brandForUrl('https://www.dsautomobiles.pt/modelos/ds3/eletrico.html'), 'DS Automobiles')
  assert.equal(resolver.brandForUrl('https://store.dsautomobiles.pt/selector/configurable/x'), 'DS Automobiles')
  assert.equal(resolver.brandForUrl('https://oficinasonline-pt.dsautomobiles.pt/Home/onlinebooking'), 'DS Automobiles')
  assert.equal(
    resolver.brandForUrl('https://dsautomobiles.stellantis-customercare.com/dsautomobiles/s/case-webform'),
    'DS Automobiles',
  )
  assert.equal(resolver.brandForUrl('https://kia.pt/modelos/kia-ev5/especificacoes/'), 'Kia')
  assert.equal(resolver.brandForUrl('https://www.google.com/analytics/tag-manager'), null)
  assert.equal(resolver.brandForUrl('chromewebdata://x'), null)
})

test('chave do veículo a partir do URL: agrupa páginas auxiliares do mesmo modelo', () => {
  assert.equal(vehicleKeyFromArchiveUrl('https://kia.pt/modelos/kia-ev5/especificacoes/', 'Kia'), 'ev5')
  assert.equal(
    vehicleKeyFromArchiveUrl('https://www.opel.pt/carros/gama-corsa/novo-corsa/vista-geral.html', 'Opel'),
    'gama-corsa-novo-corsa',
  )
  assert.equal(
    vehicleKeyFromArchiveUrl('https://www.opel.pt/carros/gama-corsa/novo-corsa.html', 'Opel'),
    'gama-corsa-novo-corsa',
  )
  assert.equal(
    vehicleKeyFromArchiveUrl(
      'https://www.peugeot.pt/showroom/novo-peugeot-208-GTi/specifications-dimensions.html',
      'Peugeot',
    ),
    'showroom-novo-peugeot-208-gti',
  )
})

const tree: SiteTreeFile = {
  schemaVersion: 1,
  generatedAt: '2026-12-28T00:00:00.000Z',
  brands: [
    {
      brand: 'DS Automobiles',
      startUrl: 'https://www.dsautomobiles.pt/',
      parent: null,
      models: [
        {
          key: 'ds3-eletrico',
          name: 'Descubra',
          parent: 'DS Automobiles',
          overviewUrl: 'https://www.dsautomobiles.pt/modelos/ds3/eletrico.html',
          specificationsUrl: null,
          pages: [
            {
              role: 'versions',
              url: 'https://www.dsautomobiles.pt/modelos/ds3/eletrico.html',
              text: 'Descobrir',
              parent: 'DS Automobiles',
            },
          ],
          versions: [],
        },
        {
          key: 'dsn4-e-tense',
          name: 'Descubra',
          parent: 'DS Automobiles',
          overviewUrl: 'https://www.dsautomobiles.pt/modelos/dsn4/e-tense.html',
          specificationsUrl: null,
          pages: [
            {
              role: 'versions',
              url: 'https://www.dsautomobiles.pt/modelos/dsn4/e-tense.html',
              text: 'Descobrir',
              parent: 'DS Automobiles',
            },
          ],
          versions: [],
        },
        {
          key: 'manuais-tutoriais-n4',
          name: 'TUTORIAIS Nº4',
          parent: 'DS Automobiles',
          overviewUrl: 'https://www.dsautomobiles.pt/o-seu-ds/my-ds/manuais-tutoriais/N4.html',
          specificationsUrl: null,
          pages: [
            {
              role: 'overview',
              url: 'https://www.dsautomobiles.pt/o-seu-ds/my-ds/manuais-tutoriais/N4.html',
              text: 'TUTORIAIS Nº4',
              parent: 'DS Automobiles',
            },
          ],
          versions: [],
        },
      ],
      other: [],
    },
    {
      brand: 'Kia',
      startUrl: 'https://kia.pt/',
      parent: null,
      models: [
        {
          key: 'ev3',
          name: 'EV3',
          parent: 'Kia',
          overviewUrl: 'https://kia.pt/modelos/kia-ev3/',
          specificationsUrl: null,
          pages: [
            { role: 'overview', url: 'https://kia.pt/modelos/kia-ev3/', text: 'EV3', parent: 'Kia' },
          ],
          versions: [],
        },
      ],
      other: [],
    },
  ],
}

test('mapa do arquivo: marca → secção → tipo → veículo, com ruído fora dos veículos e órfãs visíveis', () => {
  const map = buildArchiveMap({
    catalog: [
      {
        brand: 'DS Automobiles',
        startUrl: 'https://www.dsautomobiles.pt/',
        links: [
          { url: 'https://www.dsautomobiles.pt/modelos/ds3/eletrico.html', text: 'Descobrir' },
          { url: 'https://www.dsautomobiles.pt/modelos/dsn4/e-tense.html', text: 'Descobrir' },
          {
            url: 'https://www.dsautomobiles.pt/comprar-alugar/ofertas-particulares/ds3-hybrid-145cv.html',
            text: 'Pedir Proposta',
          },
        ],
      },
      { brand: 'Kia', startUrl: 'https://kia.pt/', links: [] },
    ],
    tree,
    sources: [
      { brand: 'DS Automobiles', url: 'https://www.dsautomobiles.pt/' },
      { brand: 'Kia', url: 'https://kia.pt/' },
    ],
    archives: [
      {
        url: 'https://www.dsautomobiles.pt/modelos/ds3/eletrico.html',
        chars: 1000,
        file: 'a.txt',
      },
      {
        url: 'https://www.dsautomobiles.pt/modelos/dsn4/e-tense.html',
        chars: 2000,
        file: 'b.txt',
      },
      {
        url: 'https://www.dsautomobiles.pt/comprar-alugar/ofertas-particulares/ds3-hybrid-145cv.html',
        chars: 500,
        file: 'c.txt',
      },
      {
        url: 'https://www.dsautomobiles.pt/o-seu-ds/my-ds/manuais-tutoriais/N4.html',
        chars: 300,
        file: 'd.txt',
      },
      {
        url: 'https://dsautomobiles.stellantis-customercare.com/dsautomobiles/s/case-webform',
        chars: 200,
        file: 'e.txt',
      },
      {
        url: 'https://kia.pt/modelos/kia-ev5/especificacoes/',
        chars: 400,
        file: 'f.txt',
      },
      {
        url: 'https://kia.pt/modelos/kia-ev3/',
        chars: 600,
        file: 'g.txt',
      },
      {
        url: 'https://www.google.com/analytics/tag-manager',
        chars: 50,
        file: 'h.txt',
      },
    ],
    generatedAt: '2026-12-28T00:00:00.000Z',
  })

  assert.equal(map.summary.pages + map.summary.unmatched, 8)
  assert.equal(map.summary.unmatched, 1)
  assert.equal(map.summary.orphans, 2)
  assert.equal(map.unmatched[0].url, 'https://www.google.com/analytics/tag-manager')

  const ds = map.brands.find((brand) => brand.brand === 'DS Automobiles')
  assert.ok(ds)
  assert.equal(ds?.pages, 5)
  assert.equal(ds?.inTree, 3)
  assert.equal(ds?.inCatalog, 3)
  assert.equal(ds?.orphans, 1)
  assert.equal(ds?.treeModels, 3)
  assert.equal(ds?.treeModelsInModelSection, 2)
  assert.equal(ds?.vehicles, 2)

  const models = ds?.sections.find((section) => section.section === 'modelos')
  assert.ok(models)
  assert.deepEqual(
    models?.vehicles.map((vehicle) => vehicle.key),
    ['ds3-eletrico', 'dsn4-e-tense'],
  )
  assert.deepEqual(models?.types, [{ type: 'versions', pages: 2, chars: 3000 }])
  assert.equal(models?.treeModels.length, 2)

  const ownDs = ds?.sections.find((section) => section.section === 'o-seu-ds')
  assert.ok(ownDs)
  assert.equal(ownDs?.vehicles.length, 0, 'páginas institucionais não viram veículos')
  assert.equal(ownDs?.types[0].type, 'support')

  const buy = ds?.sections.find((section) => section.section === 'comprar-alugar')
  assert.ok(buy)
  assert.equal(buy?.types[0].type, 'offers')
  assert.equal(buy?.vehicles.length, 0)

  const kia = map.brands.find((brand) => brand.brand === 'Kia')
  assert.ok(kia)
  assert.equal(kia?.orphans, 1)
  const kiaModels = kia?.sections.find((section) => section.section === 'modelos')
  assert.ok(kiaModels)
  assert.equal(kiaModels?.orphanPages[0].url, 'https://kia.pt/modelos/kia-ev5/especificacoes/')
  assert.equal(kiaModels?.orphanPages[0].type, 'specifications')
  const ev5 = kiaModels?.vehicles.find((vehicle) => vehicle.key === 'ev5')
  assert.ok(ev5)
  assert.equal(ev5?.inTree, false)
  const ev3 = kiaModels?.vehicles.find((vehicle) => vehicle.key === 'ev3')
  assert.ok(ev3)
  assert.equal(ev3?.inTree, true)
})
