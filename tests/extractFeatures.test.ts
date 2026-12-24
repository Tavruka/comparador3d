import assert from 'node:assert/strict'
import test from 'node:test'
import { extractCanonicalFeatures, isEquipmentNoise } from '../src/lib/extractFeatures.ts'

test('isEquipmentNoise: filtra menus e ruído de navegação', () => {
  for (const noise of ['menu', 'frota e empresas', 'collection mercedes-benz', '(abre numa nova janela)', 'servicos', 'cookies']) {
    assert.equal(isEquipmentNoise(noise), true, noise)
  }
  for (const real of ['Câmara traseira', 'Bomba de calor', 'ISOFIX', 'Apple CarPlay', 'HUD']) {
    assert.equal(isEquipmentNoise(real), false, real)
  }
})

test('extractCanonicalFeatures: deteta tags canónicas em PT e EN', () => {
  const found = extractCanonicalFeatures(
    'Equipamento: câmara traseira, bomba de calor, Apple CarPlay, cruise control adaptativo, ISOFIX, teto panorâmico, V2L',
  )
  assert.deepEqual(
    found.sort(),
    ['acc', 'carplay_android', 'heat_pump', 'isofix', 'panoramic_roof', 'rear_camera', 'v2l'].sort(),
  )
})
