import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  catalogBasePath,
  dedupeLinks,
  diffCatalogLinks,
  dropListingPages,
  isAllModelsEntry,
  isListingUrl,
  isModelDetailLink,
  isSpecificationsEntry,
  modelNameFromLink,
  normalizeLinkUrl,
  rankModelLinks,
  scoreModelLink,
} from '../src/services/vehicle/linkDiscovery.ts'

const base = 'https://www.bmw.pt/pt/all-models/bmw-i/i4.html'

test('normalizeLinkUrl: absoluto, sem fragmento nem tracking', () => {
  assert.equal(normalizeLinkUrl('/pt/modelos/i4.html#specs', base), 'https://www.bmw.pt/pt/modelos/i4.html')
  assert.equal(
    normalizeLinkUrl('https://www.bmw.pt/pt/x?utm_source=a&modelo=i4', base),
    'https://www.bmw.pt/pt/x?modelo=i4',
  )
  assert.equal(
    normalizeLinkUrl(
      'https://www.bmw.pt/pt/all-models/bmw-i/ix2/bmw-ix2-dados-tecnicos.html/bmw-ix2-edrive20.bmw',
      base,
    ),
    'https://www.bmw.pt/pt/all-models/bmw-i/ix2/bmw-ix2-dados-tecnicos.html/bmw-ix2-edrive20.bmw',
  )
  assert.equal(normalizeLinkUrl('mailto:a@b.pt', base), null)
  assert.equal(normalizeLinkUrl('javascript:void(0)', base), null)
})

test('dedupeLinks: uma entrada por URL absoluto', () => {
  const links = dedupeLinks(
    [
      { url: 'https://x.pt/a', text: 'A' },
      { url: 'https://x.pt/a#top', text: 'A repetido' },
      { url: 'https://x.pt/b', text: 'B' },
    ],
    'https://x.pt',
  )
  assert.deepEqual(links.map((link) => link.url), ['https://x.pt/a', 'https://x.pt/b'])
  assert.equal(links[0].text, 'A')
})

test('isAllModelsEntry distingue a gama de páginas de apoio', () => {
  assert.equal(isAllModelsEntry({ url: 'https://x.pt/modelos', text: 'Todos os modelos' }), true)
  assert.equal(isAllModelsEntry({ url: 'https://x.pt/modelos', text: 'Modelos' }), true)
  assert.equal(isAllModelsEntry({ url: 'https://x.pt/financiamento', text: 'Financiamento' }), false)
  assert.equal(isAllModelsEntry({ url: 'https://x.pt/stock-cars/modelo', text: 'Modelos em stock' }), false)
  assert.equal(isAllModelsEntry({ url: 'https://x.pt/servicos/pos-venda', text: 'Modelos e serviços' }), false)
  assert.equal(isAllModelsEntry({ url: 'https://x.pt/preowned-cars/p2', text: 'Modelos' }), false)
  assert.equal(isAllModelsEntry({ url: 'https://x.pt/profissional/viaturas', text: 'Modelos' }), false)
  assert.equal(isListingUrl('https://www.mini.pt/pt_PT/home/gama.html'), true)
  assert.equal(isAllModelsEntry({ url: 'https://www.mini.pt/pt_PT/home/gama.html', text: 'Explorar modelos MINI' }), true)
  assert.equal(
    isAllModelsEntry({ url: 'https://www.mini.pt/pt_PT/home/gama/mini-aceman.html', text: 'MINI Aceman' }),
    false,
  )
  assert.equal(
    isAllModelsEntry({
      url: 'https://www.mini.pt/pt_PT/home/gama/mini-aceman/modelos.html',
      text: 'Modelos & Preços',
    }),
    false,
  )
  assert.equal(
    isAllModelsEntry({
      url: 'https://www.mini.pt/pt_PT/home/mini-mobilidade-eletrica/familia-mini-eletrica.html',
      text: 'Gama Elétrica MINI',
    }),
    false,
  )
})

test('catálogo: prefixo e links de modelo válidos', () => {
  const entry = 'https://www.bmw.pt/pt/all-models.html'
  const base = catalogBasePath(entry)
  assert.equal(base, '/pt/all-models')
  assert.equal(catalogBasePath('https://www.skoda.pt/models/overview'), '/models')
  assert.equal(catalogBasePath('https://www.porsche.com/portugal/models/macan/macan-gts'), '/portugal/models')

  assert.equal(
    isModelDetailLink(
      { url: 'https://www.bmw.pt/pt/all-models/bmw-i/i4/bmw-i4-gran-coupe.html', text: 'BMW i4' },
      base,
    ),
    true,
  )
  // Listagem intermédia (série): entra aqui, mas o dropListingPages remove-a.
  assert.equal(
    isModelDetailLink({ url: 'https://www.bmw.pt/pt/all-models/bmw-i.html', text: 'BMW i' }, base),
    true,
  )
  assert.equal(
    isModelDetailLink({ url: 'https://www.bmw.pt/pt/financiamento', text: 'Financiamento' }, base),
    false,
  )
  assert.equal(
    isModelDetailLink(
      { url: 'https://www.bmw.pt/pt/all-models/bmw-i/i4/configurador', text: 'Configurador' },
      base,
    ),
    false,
  )
  assert.equal(
    isModelDetailLink(
      { url: 'https://www.bmw.pt/pt/all-models/carros-conceito/bmw-m-concept.html', text: 'Veículos-conceito' },
      base,
    ),
    false,
  )
})

test('modelNameFromLink: texto, CTA e páginas auxiliares', () => {
  assert.equal(modelNameFromLink('BMW', { url: 'https://x.pt/ix3', text: 'Saber mais' }), 'ix3')
  assert.equal(
    modelNameFromLink('CUPRA', { url: 'https://x.pt/cupra-raval', text: 'Descobrir o CUPRA Raval' }),
    'Raval',
  )
  // Páginas auxiliares herdam o modelo do pai.
  assert.equal(
    modelNameFromLink('BMW', { url: 'https://x.pt/i4/dados-tecnicos', text: 'Dados técnicos' }),
    'i4',
  )
  assert.equal(
    modelNameFromLink('BMW', { url: 'https://x.pt/i4/modelos-precos', text: 'Preços' }),
    'i4',
  )
  // Sem modelo pai identificável, descarta.
  assert.equal(modelNameFromLink('MINI', { url: 'https://x.pt/mini/ofertas', text: 'Ofertas' }), '')
  assert.equal(
    modelNameFromLink('MINI', {
      url: 'https://www.mini.pt/pt_PT/home/gama/mini-aceman/modelos.html',
      text: 'Modelos & Preços',
    }),
    'aceman',
  )
})

test('diffCatalogLinks deteta links novos e removidos', () => {
  const previous = [
    { url: 'https://x.pt/a', text: 'A' },
    { url: 'https://x.pt/b', text: 'B' },
  ]
  const current = [
    { url: 'https://x.pt/b', text: 'B' },
    { url: 'https://x.pt/c', text: 'C' },
  ]

  const diff = diffCatalogLinks(previous, current)
  assert.deepEqual(diff.added.map((link) => link.url), ['https://x.pt/c'])
  assert.deepEqual(diff.removed.map((link) => link.url), ['https://x.pt/a'])
})

test('dropListingPages remove navegação intermédia', () => {
  const links = [
    { url: 'https://x.pt/modelos/bmw-i.html', text: 'BMW i' },
    { url: 'https://x.pt/modelos/bmw-i/i4/bmw-i4.html', text: 'BMW i4' },
    { url: 'https://x.pt/modelos/bmw-i/i5/bmw-i5.html', text: 'BMW i5' },
  ]
  assert.deepEqual(
    dropListingPages(links).map((link) => link.text),
    ['BMW i4', 'BMW i5'],
  )
})

test('dropListingPages mantém o hub MINI e o JCW', () => {
  const links = [
    { url: 'https://www.mini.pt/pt_PT/home/gama/mini-aceman.html', text: 'MINI Aceman' },
    { url: 'https://www.mini.pt/pt_PT/home/gama/mini-aceman/modelos.html', text: 'Modelos & Preços' },
    { url: 'https://www.mini.pt/pt_PT/home/gama/mini-aceman/dados-tecnicos.html', text: 'Dados Técnicos' },
    { url: 'https://www.mini.pt/pt_PT/home/gama/john-cooper-works.html', text: 'Destaques' },
    { url: 'https://www.mini.pt/pt_PT/home/gama/john-cooper-works/opcoes-precos.html', text: 'Versões' },
  ]
  assert.deepEqual(
    dropListingPages(links).map((link) => link.url),
    links.map((link) => link.url),
  )
})

test('isSpecificationsEntry encontra a ficha técnica', () => {
  assert.equal(isSpecificationsEntry({ url: 'https://x.pt/i4/dados-tecnicos', text: 'Dados técnicos' }), true)
  assert.equal(isSpecificationsEntry({ url: 'https://x.pt/i4/specs', text: 'Technical specifications' }), true)
  assert.equal(isSpecificationsEntry({ url: 'https://x.pt/contactos', text: 'Contactos' }), false)
})

test('isSpecificationsEntry deteta o caminho dados-tecnicos mesmo sem texto útil', () => {
  assert.equal(
    isSpecificationsEntry({
      url: 'https://www.bmw.pt/pt/all-models/bmw-i/ix2/bmw-ix2-dados-tecnicos.html',
      text: 'Saber mais',
    }),
    true,
  )
  assert.equal(
    isSpecificationsEntry({
      url: 'https://www.mini.pt/pt_PT/home/gama/mini-aceman/dados-tecnicos.html',
      text: '',
    }),
    true,
  )
  assert.equal(
    isSpecificationsEntry({
      url: 'https://www.bmw.pt/pt/all-models/bmw-i/ix2/bmw-ix2-visao-geral.html',
      text: 'Saber mais',
    }),
    false,
  )
})

test('scoreModelLink: descarta páginas de apoio e prefere detalhes', () => {
  assert.equal(scoreModelLink({ url: 'https://x.pt/configurador', text: 'Configurador' }, 'BMW i4'), -1)
  assert.equal(scoreModelLink({ url: 'https://x.pt/noticias/bmw', text: 'Notícias BMW' }, 'BMW i4'), -1)

  const detail = scoreModelLink(
    { url: 'https://x.pt/modelos/bmw-i4-edrive40', text: 'BMW i4 eDrive40' },
    'BMW i4 eDrive40',
  )
  const brand = scoreModelLink({ url: 'https://x.pt/modelos', text: 'BMW' }, 'BMW i4 eDrive40')
  assert.ok(detail > brand, `${detail} deve ser maior que ${brand}`)
})

test('rankModelLinks ordena por relevância e exclui ruído', () => {
  const ranked = rankModelLinks(
    [
      { url: 'https://x.pt/modelos', text: 'Modelos BMW' },
      { url: 'https://x.pt/modelos/bmw-i4-edrive40', text: 'BMW i4 eDrive40' },
      { url: 'https://x.pt/modelos/bmw-i5', text: 'BMW i5' },
      { url: 'https://x.pt/noticias', text: 'Notícias' },
    ],
    'BMW i4 eDrive40',
  )

  assert.equal(ranked[0].url, 'https://x.pt/modelos/bmw-i4-edrive40')
  assert.ok(ranked.every((link) => !link.url.includes('noticias')))
})
