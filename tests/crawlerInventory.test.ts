import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildCrawlerInventory, foldBrand, vehicleHasRealMeasures } from '../src/services/vehicle/crawlerInventory.ts'
import type { SiteTreeFile } from '../src/services/vehicle/siteTree.ts'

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
          name: 'aceman',
          parent: 'MINI',
          overviewUrl: 'https://www.mini.pt/pt_PT/home/gama/mini-aceman.html',
          specificationsUrl: 'https://www.mini.pt/pt_PT/home/gama/mini-aceman/dados-tecnicos.html',
          pages: [
            {
              role: 'overview',
              url: 'https://www.mini.pt/pt_PT/home/gama/mini-aceman.html',
              text: 'MINI Aceman',
              parent: 'MINI',
            },
            {
              role: 'specifications',
              url: 'https://www.mini.pt/pt_PT/home/gama/mini-aceman/dados-tecnicos.html',
              text: 'Dados Técnicos',
              parent: 'https://www.mini.pt/pt_PT/home/gama/mini-aceman.html',
            },
          ],
          versions: [],
        },
        {
          key: 'clubman',
          name: 'clubman',
          parent: 'MINI',
          overviewUrl: 'https://www.mini.pt/pt_PT/home/gama/mini-clubman.html',
          specificationsUrl: null,
          pages: [
            {
              role: 'overview',
              url: 'https://www.mini.pt/pt_PT/home/gama/mini-clubman.html',
              text: 'EXPLORAR',
              parent: 'MINI',
            },
          ],
          versions: [],
        },
      ],
      other: [],
    },
  ],
}

test('inventário: distingue ficha com medidas, texto arquivado e só link', () => {
  const inventory = buildCrawlerInventory({
    tree,
    catalog: [{ brand: 'MINI', links: [{}, {}] }],
    vehicles: [
      {
        id: 'mini-aceman',
        brand: 'MINI',
        model: 'ACEMAN',
        sourceUrl: 'https://www.mini.pt/pt_PT/home/gama/mini-aceman/dados-tecnicos.html',
        dimensions: { lengthMm: 4079, widthMm: 1754, heightMm: 1514, wheelbaseMm: 2606 },
      },
    ],
    archives: [
      {
        url: 'https://www.mini.pt/pt_PT/home/gama/mini-aceman/dados-tecnicos.html',
        specs: { comprimento: 4079, largura: 1754, altura: 1514 },
      },
    ],
    generatedAt: '2026-12-27T00:00:00.000Z',
  })

  const aceman = inventory.models.find((row) => row.key === 'aceman')
  const clubman = inventory.models.find((row) => row.key === 'clubman')
  assert.equal(aceman?.status, 'ficha_com_medidas')
  assert.equal(aceman?.archiveHasMeasures, true)
  assert.equal(clubman?.status, 'so_link')
  assert.equal(inventory.summary.modelsComFichaMedidas, 1)
  assert.equal(inventory.summary.modelsSoLink, 1)
})

test('inventário: medidas placeholder não contam como ficha real', () => {
  assert.equal(
    vehicleHasRealMeasures({
      id: 'x',
      brand: 'MINI',
      model: 'X',
      dimensions: { lengthMm: 4050, widthMm: 1800, heightMm: 1450, wheelbaseMm: 2430 },
    }),
    false,
  )
})

test('inventário: DS e DS Automobiles contam como a mesma marca', () => {
  assert.equal(foldBrand('DS'), foldBrand('DS Automobiles'))
})
