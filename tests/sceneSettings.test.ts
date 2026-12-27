import { test } from 'node:test'
import assert from 'node:assert/strict'
import { nextSceneSettings, sceneCaption } from '../src/lib/sceneSettings.ts'
import type { SceneSettings } from '../src/components/Scene3D.tsx'

const BASE: SceneSettings = {
  mode: 'side', view: 'lateral', atmosphere: 'obsidian', fit: 'uniform', wireframe: false, showDimensions: false,
  dimensions: null, overlayAlign: 'center', overlayOpacity: 0.55, turntable: false, rear: false, cinema: false, garage: false,
}

test('consultor: Topo e Garagem em topo deixam de ser forçados para Lateral', () => {
  assert.equal(nextSceneSettings(BASE, { view: 'topo' }).view, 'topo')
  const garage = nextSceneSettings(BASE, { garage: true, view: 'topo' })
  assert.equal(garage.view, 'topo')
  assert.equal(garage.garage, true)
})

test('consultor: traseira = 3D a partir de trás, com rodar ligado', () => {
  const rear = nextSceneSettings(BASE, { view: '3d', rear: true, turntable: true })
  assert.equal(rear.view, '3d')
  assert.equal(rear.rear, true)
  assert.equal(rear.turntable, true)
  // Escolher outra vista desliga a traseira e o rodar.
  const side = nextSceneSettings(rear, { view: 'lateral' })
  assert.equal(side.rear, false)
  assert.equal(side.turntable, false)
  // Outras alterações (cotas) não mexem na vista.
  const dims = nextSceneSettings(rear, { showDimensions: true })
  assert.equal(dims.rear, true)
  assert.equal(dims.turntable, true)
})

test('rodar carros pelo Dock mantém-se até mudar de vista; traseira só em 3D', () => {
  const spin = nextSceneSettings(BASE, { turntable: true })
  assert.equal(spin.turntable, true)
  assert.equal(nextSceneSettings(spin, { mode: 'single' }).turntable, true)
  assert.equal(nextSceneSettings(BASE, { rear: true }).rear, false)
})

test('entrar na sobreposição liga as cotas (comportamento anterior mantido)', () => {
  assert.equal(nextSceneSettings(BASE, { mode: 'overlay' }).showDimensions, true)
  assert.equal(nextSceneSettings(BASE, { mode: 'single' }).showDimensions, false)
})

test('legenda da cena reflete GLB vs silhueta', () => {
  assert.equal(sceneCaption([['A', { status: 'ready', origem: 'silhueta' }], ['B', undefined]]), 'Silhueta ilustrativa · aproximação pelas medidas')
  assert.equal(sceneCaption([['A', { status: 'ready', origem: 'glb' }]]), 'Modelo 3D gerado (protótipo) · ajustado às medidas reais')
  assert.match(sceneCaption([['A', { status: 'ready', origem: 'glb' }], ['B', { status: 'ready', origem: 'silhueta' }]]), /A: modelo 3D gerado · B: silhueta ilustrativa/)
  assert.match(sceneCaption([['A', { status: 'loading', origem: 'silhueta' }]]), /A carregar/)
  assert.equal(sceneCaption([['A', { status: 'error', origem: 'silhueta' }]]), 'Silhueta ilustrativa · aproximação pelas medidas')
})
