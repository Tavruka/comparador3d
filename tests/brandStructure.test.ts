import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { CatalogEntry } from '../src/lib/catalog.ts'
import { brandSlug, buildBrandStructure } from '../src/services/vehicle/brandStructure.ts'
import type { ManufacturerSource } from '../src/services/vehicle/manufacturerSources.ts'

const sources: ManufacturerSource[] = [
  { brand: 'BMW', group: 'compra-online', url: 'https://www.bmw.pt/' },
  { brand: 'Kia', group: 'generalistas', url: 'https://kia.pt/' },
  { brand: 'Polestar', group: 'compra-online', url: 'https://www.polestar.com/pt/' },
]

function vehicle(overrides: Partial<CatalogEntry> & Pick<CatalogEntry, 'id' | 'brand' | 'model'>): CatalogEntry {
  return {
    year: 2026,
    priceEur: null,
    powerHp: 200,
    fuelType: 'EV',
    bodyStyle: 'SUV',
    weightKg: null,
    dimensions: { lengthMm: 4500, widthMm: 1850, heightMm: 1600, wheelbaseMm: 2700 },
    source: 'stagehand',
    sourceUrl: 'https://example.com/modelo',
    updatedAt: '2026-12-24T10:00:00.000Z',
    ...overrides,
  }
}

test('brandSlug: minúsculas, sem acentos e com hífenes', () => {
  assert.equal(brandSlug('BMW'), 'bmw')
  assert.equal(brandSlug('Citroën'), 'citroen')
  assert.equal(brandSlug('Mercedes-Benz'), 'mercedes-benz')
  assert.equal(brandSlug('Alfa Romeo'), 'alfa-romeo')
  assert.equal(brandSlug('DS Automóveis'), 'ds-automoveis')
  assert.equal(brandSlug('  '), 'marca')
})

test('buildBrandStructure: agrupa por marca e mantém sourceUrl de cada veículo', () => {
  const vehicles = [
    vehicle({ id: 'bmw-ix3', brand: 'BMW', model: 'iX3', sourceUrl: 'https://www.bmw.pt/ix3', updatedAt: '2026-12-24T11:00:00.000Z' }),
    vehicle({ id: 'bmw-ix2', brand: 'BMW', model: 'iX2', sourceUrl: 'https://www.bmw.pt/ix2', updatedAt: '2026-12-24T12:00:00.000Z' }),
    vehicle({ id: 'kia-ev3', brand: 'Kia', model: 'EV3', sourceUrl: 'https://kia.pt/ev3', updatedAt: '2026-12-20T09:00:00.000Z' }),
    vehicle({ id: 'extra-1', brand: 'Mystery', model: 'One', sourceUrl: 'https://mystery.pt/one', updatedAt: '2026-12-01T00:00:00.000Z' }),
  ]

  const file = buildBrandStructure({
    sources,
    vehicles,
    generatedAt: '2026-12-25T00:00:00.000Z',
    catalog: [
      {
        brand: 'BMW',
        startUrl: 'https://www.bmw.pt/',
        links: [
          { url: 'https://www.bmw.pt/pt/all-models/x/ix3/bmw-ix3.html', text: 'BMW iX3' },
          { url: 'https://www.bmw.pt/pt/all-models/x/ix3/bmw-ix3.html', text: 'duplicado' },
          { url: 'https://www.bmw.pt/pt/all-models/x/ix2/visao-geral.html', text: 'Ver modelo' },
        ],
      },
    ],
  })

  assert.equal(file.schemaVersion, 1)
  assert.equal(file.generatedAt, '2026-12-25T00:00:00.000Z')
  assert.deepEqual(file.brands.map((brand) => brand.brand), ['BMW', 'Kia', 'Polestar', 'Mystery'])

  const bmw = file.brands[0]
  assert.equal(bmw.slug, 'bmw')
  assert.equal(bmw.group, 'compra-online')
  assert.equal(bmw.sourceUrl, 'https://www.bmw.pt/')
  assert.equal(bmw.updatedAt, '2026-12-24T12:00:00.000Z')
  assert.deepEqual(bmw.vehicles.map((entry) => entry.model), ['iX2', 'iX3'])
  assert.equal(bmw.vehicles[0].sourceUrl, 'https://www.bmw.pt/ix2')
  assert.equal(bmw.vehicles[1].sourceUrl, 'https://www.bmw.pt/ix3')
  assert.equal(bmw.catalog.length, 2, 'links duplicados ficam só uma vez')
  assert.equal(bmw.catalog[0].model, 'iX3')
  assert.equal(bmw.catalog[1].model, 'ix2')
  assert.equal(bmw.models.length, 2)
  assert.equal(bmw.models.some((model) => model.overviewUrl?.includes('ix2')), true)

  const kia = file.brands[1]
  assert.equal(kia.sourceUrl, 'https://kia.pt/')
  assert.equal(kia.updatedAt, '2026-12-20T09:00:00.000Z')
  assert.deepEqual(kia.catalog, [])

  const polestar = file.brands[2]
  assert.equal(polestar.vehicles.length, 0)
  assert.equal(polestar.updatedAt, null)

  const extra = file.brands[3]
  assert.equal(extra.group, null)
  assert.equal(extra.sourceUrl, null)
  assert.equal(extra.slug, 'mystery')
  assert.equal(extra.vehicles[0].sourceUrl, 'https://mystery.pt/one')
})

test('buildBrandStructure: não altera as fichas recebidas', () => {
  const input = vehicle({ id: 'bmw-ix3', brand: 'BMW', model: 'iX3' })
  const snapshot = JSON.stringify(input)
  const file = buildBrandStructure({ sources, vehicles: [input] })
  assert.equal(JSON.stringify(input), snapshot)
  assert.equal(file.brands.find((brand) => brand.brand === 'BMW')?.vehicles[0], input)
})
