import { test } from 'node:test'
import assert from 'node:assert/strict'
import { applyBrandProfile } from '../src/services/vehicle/brandProfileApply.ts'
import { KIA_PROFILE } from '../src/services/vehicle/brandProfiles.ts'
import type { ArchiveBrandMap } from '../src/services/vehicle/archiveMap.ts'

test('Kia: agrega aliases, deduplica URLs e separa oportunidades', () => {
  const brand: ArchiveBrandMap = {
    brand: 'Kia',
    hosts: ['kia.pt'],
    pages: 0,
    chars: 0,
    inTree: 0,
    inCatalog: 0,
    orphans: 0,
    treeModels: 0,
    treeModelsInModelSection: 0,
    vehicles: 0,
    sections: [
      {
        section: 'modelos',
        pages: 0,
        chars: 0,
        inTree: 0,
        inCatalog: 0,
        orphans: 0,
        types: [],
        treeModels: [],
        orphanPages: [
          { url: 'https://kia.pt/modelos/kia-ev3/especificacoes/', type: 'specifications', chars: 100, inTree: false, inCatalog: false },
        ],
        vehicles: [
          {
            key: 'ev6',
            name: 'ev6',
            inTree: true,
            types: ['versions'],
            pages: [{ url: 'https://kia.pt/modelos/kia-ev6/', type: 'versions', chars: 1, inTree: true, inCatalog: true }],
          },
          {
            key: 'kia-ev6',
            name: 'kia ev6',
            inTree: false,
            types: ['specifications'],
            pages: [{ url: 'https://kia.pt/modelos/kia-ev6/especificacoes/', type: 'specifications', chars: 2, inTree: false, inCatalog: false }],
          },
          {
            key: 'ev3-oportunidades',
            name: 'ev3 oportunidades',
            inTree: true,
            types: ['versions'],
            pages: [{ url: 'https://kia.pt/modelos/kia-ev3/oportunidades/', type: 'versions', chars: 3, inTree: true, inCatalog: true }],
          },
        ],
      },
    ],
  }

  const [model] = applyBrandProfile(brand, KIA_PROFILE)
  assert.equal(model.section, 'modelos')
  assert.deepEqual(model.ignored.map((v) => v.key), ['ev3-oportunidades'])

  const ev6 = model.vehicles.find((v) => v.key === 'ev6')
  assert.ok(ev6)
  assert.deepEqual(ev6.aliasesSeen, ['ev6', 'kia-ev6'])
  assert.equal(ev6.sources.specifications.length, 1)
  assert.equal(ev6.sources.versions.length, 1)

  const ev3 = model.vehicles.find((v) => v.key === 'ev3')
  assert.ok(ev3)
  assert.equal(ev3.sources.specifications[0].url, 'https://kia.pt/modelos/kia-ev3/especificacoes/')
})

test('brandProfileApply: generaliza secções e slug da marca para órfãs (Kia e outra marca)', () => {
  const kiaBrand: ArchiveBrandMap = {
    brand: 'Kia',
    hosts: ['kia.pt'],
    pages: 0,
    chars: 0,
    inTree: 0,
    inCatalog: 0,
    orphans: 0,
    treeModels: 0,
    treeModelsInModelSection: 0,
    vehicles: 0,
    sections: [
      {
        section: 'modelos',
        pages: 0,
        chars: 0,
        inTree: 0,
        inCatalog: 0,
        orphans: 0,
        types: [],
        treeModels: [],
        orphanPages: [
          { url: 'https://kia.pt/modelos/kia-ev3', type: 'overview', chars: 50, inTree: false, inCatalog: false },
          { url: 'https://kia.pt/modelos/ev3/especificacoes', type: 'specifications', chars: 120, inTree: false, inCatalog: false },
          { url: 'https://kia.pt/modelos/kia-ev3/oportunidades', type: 'versions', chars: 80, inTree: false, inCatalog: false },
        ],
        vehicles: [],
      },
    ],
  }
  const [kiaModel] = applyBrandProfile(kiaBrand, KIA_PROFILE)
  const kiaEv3 = kiaModel.vehicles.find((v) => v.key === 'ev3')
  assert.ok(kiaEv3)
  assert.equal(kiaEv3.sources.overview.length, 1)
  assert.equal(kiaEv3.sources.specifications.length, 1)
  assert.equal(kiaEv3.sources.versions.length, 0)

  const customProfile = {
    brand: 'DS Automobiles',
    modelSections: ['gama'],
    preferredPageTypes: ['specifications', 'overview', 'versions'] as Array<
      'specifications' | 'overview' | 'versions' | 'design' | 'performance' | 'other'
    >,
    ignoreAsModel: ['/oportunidades'],
    aliases: [{ canonical: 'ds-3', aliases: ['ds-3', 'ds-automobiles-ds-3'] }],
  }
  const dsBrand: ArchiveBrandMap = {
    brand: 'DS Automobiles',
    hosts: ['dsautomobiles.pt'],
    pages: 0,
    chars: 0,
    inTree: 0,
    inCatalog: 0,
    orphans: 0,
    treeModels: 0,
    treeModelsInModelSection: 0,
    vehicles: 0,
    sections: [
      {
        section: 'gama',
        pages: 0,
        chars: 0,
        inTree: 0,
        inCatalog: 0,
        orphans: 0,
        types: [],
        treeModels: [],
        orphanPages: [
          {
            url: 'https://www.dsautomobiles.pt/gama/ds-automobiles-ds-3/dados-tecnicos',
            type: 'specifications',
            chars: 200,
            inTree: false,
            inCatalog: false,
          },
        ],
        vehicles: [],
      },
    ],
  }
  const [dsModel] = applyBrandProfile(dsBrand, customProfile)
  const ds3 = dsModel.vehicles.find((v) => v.key === 'ds-3')
  assert.ok(ds3)
  assert.equal(ds3.sources.specifications.length, 1)
})
