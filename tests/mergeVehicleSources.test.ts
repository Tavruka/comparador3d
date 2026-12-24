import assert from 'node:assert/strict'
import test from 'node:test'
import type { CatalogEntry } from '../src/lib/catalog.ts'
import { mergeCatalogs, mergeVehicleRecord, type OpenHomologationRecord } from '../src/lib/mergeVehicleSources.ts'

const officialSample = (): CatalogEntry => ({
  id: 'cupra-raval',
  brand: 'CUPRA',
  model: 'Raval',
  year: 2026,
  priceEur: 26990,
  powerHp: 226,
  fuelType: 'EV',
  bodyStyle: 'Hatchback',
  weightKg: null,
  dimensions: { lengthMm: 4046, widthMm: 1784, heightMm: 1514, wheelbaseMm: 2428 },
  estimated: ['wheelbaseMm'],
  source: 'stagehand',
  sourceUrl: 'https://www.cupraofficial.pt/cupra-raval/cupra-raval',
  updatedAt: '2026-12-23T00:00:00.000Z',
})

const openSample = (): OpenHomologationRecord => ({
  id: 'cupra-raval',
  brand: 'CUPRA',
  model: 'Raval',
  source: 'open_homologation_cc0',
  matchedName: 'CUPRA RAVAL 155KW',
  typeApproval: 'e9*2018/858*00001',
  variant: 'A',
  bodyTypeEu: 'AB',
  firstRegDate: '20261201',
  dimensionsMm: { lengthMm: 4050, widthMm: 1780, heightMm: 1510, wheelbaseMm: 2590 },
  precisionMm: 10,
  massKg: { emptyKg: 1502, runningOrderKg: 1602, maxPermissibleKg: 2020 },
  doors: 5,
  seats: 5,
  topSpeedKmh: 160,
  fuel: [{ type: 'Elektriciteit', netPowerKw: 155, wltpRangeKm: 420, wltpConsumptionWhKm: 155 }],
  fetchedAt: '2026-12-24T16:50:00.000Z',
})

test('modo público com marca não autorizada expõe apenas dados abertos CC0', () => {
  const { entry } = mergeVehicleRecord(officialSample(), openSample(), {
    mode: 'public',
    access: { CUPRA: { authorized: false } },
  })
  assert.equal(entry.priceEur, null)
  assert.equal(entry.source, 'preset')
  assert.equal(entry.dimensions.lengthMm, 4050)
  assert.equal(entry.dimensions.wheelbaseMm, 2590)
  assert.equal(entry.weightKg, 1602)
  assert.equal(entry.verification?.lengthMm, 'to_confirm')
  assert.equal(JSON.stringify(entry).toLowerCase().includes('rdw'), false)
})

test('modo local cruza dimensões, substitui entre eixos estimado e marca verificadas', () => {
  const { entry, notes } = mergeVehicleRecord(officialSample(), openSample(), {
    mode: 'local',
    access: { CUPRA: { authorized: false } },
  })
  assert.equal(entry.priceEur, 26990)
  assert.equal(entry.dimensions.lengthMm, 4046)
  assert.equal(entry.dimensions.wheelbaseMm, 2590)
  assert.equal(entry.estimated?.includes('wheelbaseMm'), false)
  assert.equal(entry.verification?.lengthMm, 'verified')
  assert.equal(entry.verification?.widthMm, 'verified')
  assert.equal(entry.verification?.heightMm, 'verified')
  assert.equal(entry.verification?.wheelbaseMm, 'to_confirm')
  assert.equal(entry.weightKg, 1602)
  assert.ok(notes.some((n) => n.kind === 'filled_wheelbase'))
})

test('substitui peso bruto provável pela massa em ordem de marcha aberta', () => {
  const off = officialSample()
  off.weightKg = 2010
  const { entry, notes } = mergeVehicleRecord(off, openSample(), { mode: 'local' })
  assert.equal(entry.weightKg, 1602)
  assert.ok(notes.some((n) => n.kind === 'replaced_gross_weight'))
})

test('mergeCatalogs ignora marcas não autorizadas sem registo aberto no modo público', () => {
  const { entries, skipped } = mergeCatalogs([officialSample()], [], {
    mode: 'public',
    access: { CUPRA: { authorized: false } },
  })
  assert.equal(entries.length, 0)
  assert.deepEqual(skipped, ['cupra-raval'])
})
