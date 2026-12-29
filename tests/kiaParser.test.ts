import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseKiaSpecs } from '../src/services/vehicle/kiaParser.ts'

test('Kia: extrai dimensões e volume da página de versão (PV5 Cargo)', () => {
  const text = `
PV5 Cargo
Comprimento: 4.495 mm
Largura: 1.895 mm
Altura: 1.899 mm
Volume de carga
5,2m³ de capacidade
Até 416 km (WLTP)
Bateria de 71,2 kWh
`
  const out = parseKiaSpecs([{ type: 'versions', url: 'https://kia.pt/modelos/kia-pv5-cargo', text }])
  assert.equal(out.lengthMm, 4495)
  assert.equal(out.widthMm, 1895)
  assert.equal(out.heightMm, 1899)
  assert.equal(out.bootLitres, 5200)
  assert.equal(out.rangeKm, 416)
  assert.equal(out.batteryKwh, 71.2)
  assert.ok(out.sourceUrls.includes('https://kia.pt/modelos/kia-pv5-cargo'))
})

test('Kia: extrai potência/autonomia/bagageira/consumo de texto de specs marketing', () => {
  const text = `
Especificações
Até 600 km de autonomia
204cv de potência
460l de bagageira
Consumo combinado (l/100km) 5,7
`
  const out = parseKiaSpecs([{ type: 'specifications', url: 'https://kia.pt/modelos/kia-ev3/especificacoes', text }])
  assert.equal(out.rangeKm, 600)
  assert.equal(out.powerHp, 204)
  assert.equal(out.bootLitres, 460)
  assert.equal(out.fuelConsumptionL100, 5.7)
})

test('Kia: não inventa valores ausentes', () => {
  const out = parseKiaSpecs([{ type: 'versions', url: 'https://kia.pt/modelos/kia-ev9', text: 'Kia EV9 elétrico' }])
  assert.equal(out.lengthMm, undefined)
  assert.equal(out.powerHp, undefined)
  assert.deepEqual(out.evidence, [])
})
