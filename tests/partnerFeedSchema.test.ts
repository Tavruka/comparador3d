import assert from 'node:assert/strict'
import test from 'node:test'
import { validatePartnerFeed } from '../src/services/vehicle/partnerFeedSchema.ts'

const validFeed = () => ({
  schemaVersion: '1.0' as const,
  partner: {
    name: 'Marca Exemplo PT',
    website: 'https://www.exemplo.pt',
    contactEmail: 'parcerias@exemplo.pt',
    authorized: true as const,
    authorizedAt: '2026-12-24',
    scope: 'new_vehicles_pt' as const,
  },
  generatedAt: '2026-12-24T18:00:00Z',
  vehicles: [
    {
      id: 'exemplo-suv-ev',
      brand: 'Exemplo',
      model: 'SUV EV',
      year: 2026,
      typeApproval: 'e9*2018/858*00001*00',
      bodyStyle: 'SUV' as const,
      fuelType: 'EV' as const,
      priceEur: 42900,
      officialUrl: 'https://www.exemplo.pt/modelos/suv-ev',
      dimensionsMm: {
        lengthMm: 4550,
        widthMm: 1850,
        heightMm: 1610,
        wheelbaseMm: 2760,
      },
      features: ['rear_camera', 'acc', 'heat_pump'],
    },
  ],
})

test('validatePartnerFeed aceita feed válido de carros novos autorizado', () => {
  const result = validatePartnerFeed(validFeed())
  assert.equal(result.ok, true)
})

test('validatePartnerFeed rejeita feed sem autorização expressa', () => {
  const feed = validFeed()
  const bad = { ...feed, partner: { ...feed.partner, authorized: false } }
  const result = validatePartnerFeed(bad)
  assert.equal(result.ok, false)
  assert.ok(result.issues.some((i) => i.includes('authorized')))
})

test('validatePartnerFeed rejeita URL não HTTPS ou dimensão fora dos limites', () => {
  const feed = validFeed()
  feed.vehicles[0].officialUrl = 'http://www.exemplo.pt/inseguro'
  feed.vehicles[0].dimensionsMm!.lengthMm = 500
  const result = validatePartnerFeed(feed)
  assert.equal(result.ok, false)
  assert.ok(result.issues.some((i) => i.includes('officialUrl')))
  assert.ok(result.issues.some((i) => i.includes('lengthMm')))
})
