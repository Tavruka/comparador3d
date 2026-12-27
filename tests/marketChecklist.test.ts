import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  buildOfficialHaystacks,
  compareMarketChecklist,
  parseStandvirtualSitemap,
} from '../src/services/vehicle/marketChecklist.ts'
import type { SiteTreeFile } from '../src/services/vehicle/siteTree.ts'

test('sitemap Standvirtual: lê marca e modelo sem preços', () => {
  const models = parseStandvirtualSitemap(`
    <url><loc>https://www.standvirtual.com/carros/novos/mini-store/aceman</loc></url>
    <url><loc>https://www.standvirtual.com/carros/novos/catalogo/mini</loc></url>
    <url><loc>https://www.standvirtual.com/carros/novos/bmw-store/serie-1</loc></url>
  `)
  assert.deepEqual(
    models.map((model) => `${model.brand}/${model.slug}`),
    ['MINI/aceman', 'BMW/serie-1'],
  )
})

test('checklist: Aceman oficial conta; Tesla sem recolha; Mazda 2 curto não casa com CX-30', () => {
  const tree: SiteTreeFile = {
    schemaVersion: 1,
    generatedAt: '2026-12-27T00:00:00.000Z',
    brands: [
      {
        brand: 'MINI',
        startUrl: 'https://www.mini.pt/',
        parent: null,
        models: [
          {
            key: 'aceman',
            name: 'Aceman',
            parent: 'MINI',
            overviewUrl: 'https://www.mini.pt/pt_PT/home/gama/mini-aceman.html',
            specificationsUrl: null,
            pages: [],
            versions: [],
          },
          {
            key: 'cooper-3-portas',
            name: 'Cooper 3 Portas',
            parent: 'MINI',
            overviewUrl: 'https://www.mini.pt/pt_PT/home/gama/mini-3-door.html',
            specificationsUrl: null,
            pages: [],
            versions: [],
          },
        ],
        other: [],
      },
      {
        brand: 'Mazda',
        startUrl: 'https://www.mazda.pt/',
        parent: null,
        models: [
          {
            key: 'carros-cx-30',
            name: 'CX-30',
            parent: 'Mazda',
            overviewUrl: 'https://www.mazda.pt/carros/mazda-cx-30',
            specificationsUrl: null,
            pages: [],
            versions: [],
          },
        ],
        other: [],
      },
      {
        brand: 'Citroën',
        startUrl: 'https://www.citroen.pt/',
        parent: null,
        models: [
          {
            key: 'c3-aircross',
            name: 'C3 Aircross',
            parent: 'Citroën',
            overviewUrl: 'https://www.citroen.pt/modelos/c3-aircross.html',
            specificationsUrl: null,
            pages: [],
            versions: [],
          },
        ],
        other: [],
      },
      {
        brand: 'Volkswagen',
        startUrl: 'https://www.volkswagen.pt/',
        parent: null,
        models: [
          {
            key: 'id-polo',
            name: 'ID. Polo',
            parent: 'Volkswagen',
            overviewUrl: 'https://www.volkswagen.pt/id-polo/id-polo',
            specificationsUrl: null,
            pages: [],
            versions: [],
          },
          {
            key: 'vw-carro-urbano-polo',
            name: 'Polo',
            parent: 'Volkswagen',
            overviewUrl: 'https://www.volkswagen.pt/polo/vw-carro-urbano-polo',
            specificationsUrl: null,
            pages: [],
            versions: [],
          },
        ],
        other: [],
      },
      {
        brand: 'Tesla',
        startUrl: 'https://www.tesla.com/pt_PT',
        parent: null,
        models: [],
        other: [],
      },
    ],
  }

  const haystacks = buildOfficialHaystacks({
    tree,
    catalog: [
      { brand: 'MINI', links: [{ url: 'https://www.mini.pt/pt_PT/home/gama/mini-aceman.html', text: 'Aceman' }] },
      { brand: 'Mazda', links: [{ url: 'https://www.mazda.pt/formularios/pedido-de-proposta/?model=MAZDA%206e', text: 'Pedido' }] },
      { brand: 'Citroën', links: [{ url: 'https://www.citroen.pt/modelos/c3-aircross.html', text: 'C3 Aircross' }] },
      { brand: 'Volkswagen', links: [{ url: 'https://www.volkswagen.pt/polo/vw-carro-urbano-polo', text: 'Polo' }] },
      { brand: 'Tesla', links: [] },
    ],
    vehicles: [],
    projectBrands: ['MINI', 'Mazda', 'Citroën', 'Volkswagen', 'Tesla'],
  })

  const report = compareMarketChecklist({
    models: parseStandvirtualSitemap(`
      https://www.standvirtual.com/carros/novos/mini-store/aceman
      https://www.standvirtual.com/carros/novos/mini-store/mini-3p
      https://www.standvirtual.com/carros/novos/mazda-store/2
      https://www.standvirtual.com/carros/novos/citroen-store/e-c3
      https://www.standvirtual.com/carros/novos/vw-store/polo
      https://www.standvirtual.com/carros/novos/tesla-store/model-3
      https://www.standvirtual.com/carros/novos/omoda-store/5
    `),
    haystacks,
    projectBrands: ['MINI', 'Mazda', 'Citroën', 'Volkswagen', 'Tesla'],
  })

  const bySlug = Object.fromEntries(report.rows.map((row) => [`${row.make}/${row.slug}`, row]))
  assert.equal(bySlug['mini/aceman']?.status, 'na_recolha_oficial')
  assert.equal(bySlug['mini/mini-3p']?.status, 'na_recolha_oficial')
  assert.equal(bySlug['mazda/2']?.status, 'em_falta')
  assert.equal(bySlug['citroen/e-c3']?.status, 'em_falta')
  assert.equal(bySlug['vw/polo']?.status, 'na_recolha_oficial')
  assert.equal(bySlug['vw/polo']?.evidence, 'Polo')
  assert.equal(bySlug['tesla/model-3']?.status, 'marca_sem_recolha')
  assert.equal(bySlug['omoda/5']?.status, 'marca_fora_do_projeto')
})
