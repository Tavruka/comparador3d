import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import {
  detectVersionsFromHints,
  detectVersionsFromText,
  findModel,
  groupCatalogIntoTree,
  inferSpecificationsUrl,
  modelKeyFromUrl,
  modelVisitTargets,
  pageRoleFromLink,
  pickSpecificationsLink,
} from '../src/services/vehicle/siteTree.ts'
import { isSpecificationsEntry } from '../src/services/vehicle/linkDiscovery.ts'

const bmwIx2Overview = {
  url: 'https://www.bmw.pt/pt/all-models/bmw-i/ix2/bmw-ix2-visao-geral.html',
  text: 'Saber mais',
}
const bmwIx2Specs = {
  url: 'https://www.bmw.pt/pt/all-models/bmw-i/ix2/bmw-ix2-dados-tecnicos.html',
  text: 'Dados técnicos',
}

test('BMW iX2: visão geral e dados técnicos ficam no mesmo modelo', () => {
  const tree = groupCatalogIntoTree(
    [
      {
        brand: 'BMW',
        startUrl: 'https://www.bmw.pt/',
        links: [bmwIx2Overview, bmwIx2Specs],
      },
    ],
    { generatedAt: '2026-12-27T00:00:00.000Z' },
  )

  const ix2 = findModel(tree, 'BMW', (model) => model.key === 'ix2' || /ix2/i.test(model.name))
  assert.ok(ix2, 'iX2 deve existir como modelo')
  assert.equal(ix2?.overviewUrl, bmwIx2Overview.url)
  assert.equal(ix2?.specificationsUrl, bmwIx2Specs.url)
  assert.equal(ix2?.pages.some((page) => page.role === 'overview' && page.url === bmwIx2Overview.url), true)
  assert.equal(ix2?.pages.some((page) => page.role === 'specifications' && page.url === bmwIx2Specs.url), true)
  assert.equal(ix2?.pages.find((page) => page.role === 'specifications')?.parent, bmwIx2Overview.url)
  assert.equal(tree.brands[0].models.length, 1)
})

test('BMW iX2: a visão geral sozinha infere a ficha técnica irmã', () => {
  assert.equal(inferSpecificationsUrl(bmwIx2Overview.url), bmwIx2Specs.url)
  const tree = groupCatalogIntoTree([{ brand: 'BMW', links: [bmwIx2Overview] }])
  const ix2 = findModel(tree, 'BMW', (model) => /ix2/i.test(model.key) || /ix2/i.test(model.name))
  assert.equal(ix2?.specificationsUrl, bmwIx2Specs.url)
  assert.equal(ix2?.pages.find((page) => page.role === 'specifications')?.inferred, true)
})

test('MINI: dados-tecnicos e ofertas não viram modelos separados', () => {
  const links = [
    { url: 'https://www.mini.pt/pt_PT/home/gama/mini-aceman/modelos.html', text: 'Modelos & Preços' },
    { url: 'https://www.mini.pt/pt_PT/home/gama/mini-aceman/dados-tecnicos.html', text: 'Dados Técnicos' },
    { url: 'https://www.mini.pt/pt_PT/home/gama/mini-aceman/ofertas.html', text: 'Ofertas' },
    { url: 'https://www.mini.pt/pt_PT/home/gama/john-cooper-works/desempenho.html', text: 'Desempenho' },
    { url: 'https://www.mini.pt/pt_PT/home/gama/john-cooper-works/design.html', text: 'Design' },
    { url: 'https://www.mini.pt/pt_PT/home/gama/compare-models.html', text: 'Comparador de viaturas' },
  ]
  const tree = groupCatalogIntoTree([{ brand: 'MINI', startUrl: 'https://www.mini.pt/', links }])
  const mini = tree.brands[0]
  const names = mini.models.map((model) => model.key)

  assert.equal(mini.models.length, 2)
  assert.equal(names.includes('aceman') || names.some((key) => key.includes('aceman')), true)
  assert.equal(names.some((key) => /dados|ofertas|desempenho|design|compar/i.test(key)), false)

  const aceman = mini.models.find((model) => model.key.includes('aceman'))
  assert.ok(aceman)
  assert.equal(aceman?.pages.some((page) => page.role === 'specifications'), true)
  assert.equal(aceman?.pages.some((page) => page.role === 'offers'), true)
  assert.equal(aceman?.specificationsUrl?.includes('dados-tecnicos'), true)
  assert.equal(
    aceman?.pages.filter((page) => page.role === 'offers' || page.role === 'specifications').every((page) => page.parent.includes('aceman')),
    true,
  )

  const jcw = mini.models.find((model) => model.key.includes('john-cooper-works'))
  assert.ok(jcw)
  assert.equal(jcw?.pages.some((page) => page.role === 'performance'), true)
  assert.equal(jcw?.pages.some((page) => page.role === 'design'), true)
  assert.equal(mini.other.some((page) => page.role === 'compare'), true)

  const targets = modelVisitTargets(tree, 'MINI')
  assert.equal(targets.some((target) => /ofertas|dados-tecnicos|compare-models/i.test(target.url)), false)
  assert.equal(targets.some((target) => /mini-aceman\/modelos\.html/i.test(target.url)), true)
})

test('MINI JCW: o hub john-cooper-works.html é a visão geral, não as versões', () => {
  const links = [
    { url: 'https://www.mini.pt/pt_PT/home/gama/john-cooper-works/opcoes-precos.html', text: 'Versões (Versão E Preço)' },
    { url: 'https://www.mini.pt/pt_PT/home/gama/john-cooper-works.html', text: 'Destaques' },
    { url: 'https://www.mini.pt/pt_PT/home/gama/john-cooper-works/desempenho.html', text: 'Desempenho' },
    { url: 'https://www.mini.pt/pt_PT/home/gama/john-cooper-works/model-hub.31GD.S07KQ.html', text: 'Detalhes do veículo' },
  ]
  const tree = groupCatalogIntoTree([{ brand: 'MINI', startUrl: 'https://www.mini.pt/', links }])
  const jcw = tree.brands[0].models.find((model) => model.key === 'john-cooper-works')
  assert.ok(jcw)
  assert.equal(jcw?.overviewUrl, 'https://www.mini.pt/pt_PT/home/gama/john-cooper-works.html')
  assert.equal(jcw?.pages.some((page) => page.role === 'overview' && page.url.endsWith('john-cooper-works.html')), true)
  assert.equal(jcw?.pages.some((page) => page.url.includes('model-hub.31GD')), true)
  assert.equal(tree.brands[0].models.length, 1)
})

test('MINI: a ficha técnica escolhida é a do modelo atual, não a do Aceman', () => {
  const picked = pickSpecificationsLink(
    [
      { url: 'https://www.mini.pt/pt_PT/home/gama/mini-aceman/dados-tecnicos.html', text: 'Dados Técnicos' },
      { url: 'https://www.mini.pt/pt_PT/home/gama/mini-cooper-3-portas/dados-tecnicos.html', text: 'Dados Técnicos' },
    ],
    'https://www.mini.pt/pt_PT/home/gama/mini-cooper-3-portas/modelos.html',
  )
  assert.equal(picked?.url, 'https://www.mini.pt/pt_PT/home/gama/mini-cooper-3-portas/dados-tecnicos.html')
})

test('papel da página e chave do modelo a partir do URL', () => {
  assert.equal(pageRoleFromLink(bmwIx2Specs), 'specifications')
  assert.equal(pageRoleFromLink({ url: bmwIx2Specs.url, text: '' }), 'specifications')
  assert.equal(pageRoleFromLink({ url: 'https://www.mini.pt/pt_PT/home/gama/mini-aceman/ofertas.html', text: 'Ofertas' }), 'offers')
  assert.equal(modelKeyFromUrl(bmwIx2Overview.url, 'BMW'), 'ix2')
  assert.equal(modelKeyFromUrl(bmwIx2Specs.url, 'BMW'), 'ix2')
  assert.equal(isSpecificationsEntry({ url: bmwIx2Specs.url, text: 'Saber mais' }), true)
})

test('versões iX2/iX1/i5 a partir do texto arquivado e de selectores HTML', () => {
  const ix2Specs = `
Dados técnicos do BMW iX2.
Selecionar modelo
BMW iX2 eDrive20
Potência em kW (cv)
150 (204)
BMW iX2 xDrive30: Consumo de energia
`
  const ix2 = detectVersionsFromText(ix2Specs, {
    brand: 'BMW',
    model: 'ix2',
    specificationsUrl: bmwIx2Specs.url,
    pageUrl: `${bmwIx2Specs.url}/bmw-ix2-edrive20.bmw`,
  })
  const ix2Names = ix2.map((version) => version.name.toLowerCase())
  assert.equal(ix2Names.some((name) => name.includes('edrive20')), true)
  assert.equal(ix2Names.some((name) => name.includes('xdrive30')), true)

  const ix1 = detectVersionsFromText(
    'Selecionar modelo\nBMW iX1 eDrive20\nBMW iX1 xDrive30: Consumo',
    { brand: 'BMW', model: 'ix1', specificationsUrl: 'https://www.bmw.pt/pt/all-models/bmw-i/ix1/bmw-ix1-dados-tecnicos.html' },
  )
  assert.equal(ix1.some((version) => /edrive20/i.test(version.name)), true)
  assert.equal(ix1.some((version) => /xdrive30/i.test(version.name)), true)

  const i5 = detectVersionsFromText('Selecionar modelo\nBMW i5 eDrive40 Berlina\nPotência', {
    brand: 'BMW',
    model: 'i5',
    specificationsUrl: 'https://www.bmw.pt/pt/all-models/bmw-i/i5/bmw-i5-dados-tecnicos.html',
  })
  assert.equal(i5.some((version) => /edrive40/i.test(version.name)), true)
  assert.equal(i5.filter((version) => /edrive40/i.test(version.name)).length, 1)

  const fromHtml = detectVersionsFromHints(
    [
      { name: 'BMW iX2 eDrive20', value: 'bmw-ix2-edrive20.bmw' },
      { name: 'BMW iX2 xDrive30', url: `${bmwIx2Specs.url}/bmw-ix2-xdrive30.bmw` },
      { name: 'Selecionar modelo' },
    ],
    bmwIx2Specs.url,
  )
  assert.equal(fromHtml.length, 2)
})

test('catálogo local BMW/MINI agrupa iX2 e não promove páginas MINI a modelos', async () => {
  let catalog: Array<{ brand: string; startUrl?: string; links?: Array<{ url: string; text?: string }> }>
  try {
    catalog = JSON.parse(await readFile('.cache/catalog-all.json', 'utf8')) as typeof catalog
  } catch {
    return
  }

  const archives = []
  try {
    archives.push({
      url: 'https://www.bmw.pt/pt/all-models/bmw-i/ix2/bmw-ix2-dados-tecnicos.html/bmw-ix2-edrive20.bmw',
      text: await readFile('.cache/vehicle-text/www-bmw-pt-pt-all-models-bmw-i-ix2-bmw-ix2-dados-tecnicos-ht-0a3262ce7d.txt', 'utf8'),
    })
    archives.push({
      url: bmwIx2Overview.url,
      text: await readFile('.cache/vehicle-text/www-bmw-pt-pt-all-models-bmw-i-ix2-bmw-ix2-visao-geral-html-4c944499e4.txt', 'utf8'),
    })
  } catch {
    // Arquivo local ausente: o agrupamento do catálogo continua a ser testado.
  }

  const tree = groupCatalogIntoTree(catalog, { archives })
  const ix2 = findModel(tree, 'BMW', (model) => model.key === 'ix2' || /ix2/i.test(model.name))
  assert.ok(ix2)
  assert.equal(ix2?.overviewUrl, bmwIx2Overview.url)
  assert.equal(ix2?.specificationsUrl, bmwIx2Specs.url)
  if (archives.length) {
    assert.equal(ix2?.versions.some((version) => /edrive20/i.test(version.name)), true)
    assert.equal(ix2?.versions.some((version) => /xdrive30/i.test(version.name)), true)
  }

  const mini = tree.brands.find((brand) => brand.brand === 'MINI')
  assert.ok(mini)
  assert.equal(mini!.models.some((model) => /dados-tecnicos|ofertas|desempenho|^design$/i.test(model.key)), false)
  assert.equal(
    mini!.models.every((model) => model.pages.every((page) => page.role !== 'overview' || !/dados-tecnicos|ofertas/.test(page.url))),
    true,
  )
})
