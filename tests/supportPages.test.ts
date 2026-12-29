import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isSupportPageUrl, supportPageMatch } from '../src/services/vehicle/supportPages.ts'

test('páginas de apoio: plurais e derivados dos radicais', () => {
  for (const url of [
    'https://www.bmw.pt/pt/servicos.html',
    'https://www.bmw.pt/pt/manutencao',
    'https://www.bmw.pt/pt/garantia',
    'https://www.bmw.pt/pt/acessorios',
    'https://www.bmw.pt/pt/reparacoes',
    'https://www.bmw.pt/pt/oficina',
    'https://www.bmw.pt/pt/ofertas',
    'https://www.bmw.pt/pt/campanhas',
    'https://www.bmw.pt/pt/promocoes',
    'https://www.bmw.pt/pt/configurador',
    'https://www.bmw.pt/pt/noticias',
    'https://www.bmw.pt/pt/concessionarios',
    'https://www.bmw.pt/pt/test-drive',
    'https://www.bmw.pt/pt/my-bmw',
    'https://www.bmw.pt/pt/links-uteis',
    'https://www.bmw.pt/pt/mencoes-legais',
    'https://www.bmw.pt/pt/catalogo-geral',
    'https://www.bmw.pt/pt/politica-de-privacidade',
    'https://www.standvirtual.com/carros',
    'https://www.bmw.pt/pt/modelos/x3?utm_source=newsletter',
  ]) {
    assert.equal(isSupportPageUrl(url), true, url)
  }
})

test('páginas de apoio: host, query e radicais com exclusões', () => {
  assert.equal(isSupportPageUrl('https://www.bmw.pt/pt/models/x3?ref=loja'), true)
  assert.equal(isSupportPageUrl('https://loja.bmw.pt/modelo'), true)
  assert.equal(isSupportPageUrl('https://www.bmw.pt/pt/application/form'), false) // app excluído
  assert.equal(supportPageMatch('https://www.bmw.pt/pt/servicos'), 'servic')
  assert.equal(supportPageMatch('https://www.bmw.pt/pt/modelos/x3'), null)
})

test('páginas de modelo não são confundidas com páginas de apoio', () => {
  for (const url of [
    'https://www.bmw.pt/pt/all-models/x-series/ix3/bmw-ix3.html',
    'https://www.bmw.pt/pt/all-models/x-series/ix3/bmw-ix3-dados-tecnicos.html',
    'https://www.bmw.pt/pt/standard',
    'https://www.bmw.pt/pt/standard-equipment',
    'https://www.bmw.pt/pt/apple-carplay',
    'https://www.bmw.pt/pt/approved',
    'https://www.bmw.pt/pt/apply-online',
    'https://www.bmw.pt/pt/comercializacao',
    'https://www.bmw.pt/pt/comercializacao-de-veiculos',
    'https://pt.smart.com/pt/models/hashtag-three',
    'https://www.bmw.pt/pt/models/x3',
  ]) {
    assert.equal(isSupportPageUrl(url), false, url)
  }
  assert.equal(isSupportPageUrl(''), false)
  assert.equal(isSupportPageUrl(null), false)
})
