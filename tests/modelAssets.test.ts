import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { modelUrl, parseModelManifest, resolveModelAsset, type ModelManifestEntry } from '../src/lib/modelManifest.ts'
import { VEHICLE_TYPES } from '../src/lib/vehicleType.ts'

const MODELS: ModelManifestEntry[] = [
  { id: 'ix3', path: 'models/bmw/ix3_real_car.glb', larguraCorpo: 0.919, carIds: ['cat-bmw-ix3'], devOnly: true },
  { id: 'suv', path: 'models/generic/suv_concept_45.glb', larguraCorpo: 0.81, fallbackFor: ['suv'] },
  { id: 'golf', path: '/models/vw/golf.glb', larguraCorpo: 0.9, carIds: ['cat-vw-golf'] },
]

test('resolve pelo ID exato do carro antes do genérico do tipo', () => {
  assert.deepEqual(resolveModelAsset(MODELS, 'cat-bmw-ix3', 'suv', { dev: true }), { url: '/models/bmw/ix3_real_car.glb', larguraCorpo: 0.919 })
  assert.equal(resolveModelAsset(MODELS, 'cat-vw-golf', 'compacto', { dev: false })?.url, '/models/vw/golf.glb')
})

test('devOnly só conta em desenvolvimento; em produção cai no genérico do tipo', () => {
  assert.deepEqual(resolveModelAsset(MODELS, 'cat-bmw-ix3', 'suv', { dev: false }), { url: '/models/generic/suv_concept_45.glb', larguraCorpo: 0.81 })
})

test('genérico por tipo de carroçaria; sem modelo devolve undefined (silhueta)', () => {
  assert.equal(resolveModelAsset(MODELS, 'cat-kia-ev3', 'suv', { dev: false })?.larguraCorpo, 0.81)
  assert.equal(resolveModelAsset(MODELS, 'cat-fiat-500', 'citadino', { dev: true }), undefined)
})

test('BASE_URL é juntado ao caminho (com ou sem barra)', () => {
  assert.equal(modelUrl('models/a.glb', '/comparador/'), '/comparador/models/a.glb')
  assert.equal(modelUrl('/models/a.glb', '/comparador'), '/comparador/models/a.glb')
  assert.equal(modelUrl('models/a.glb'), '/models/a.glb')
  assert.equal(resolveModelAsset(MODELS, 'x', 'suv', { dev: false, baseUrl: './' })?.url, './models/generic/suv_concept_45.glb')
})

test('entradas inválidas ficam de fora com motivo; as válidas continuam', () => {
  const { models, errors } = parseModelManifest({
    models: [
      MODELS[1],
      { id: 'sem-path', larguraCorpo: 0.9, carIds: ['a'] },
      { id: 'png', path: 'models/a.png', larguraCorpo: 0.9, carIds: ['a'] },
      { id: 'externo', path: 'https://cdn.x/a.glb', larguraCorpo: 0.9, carIds: ['a'] },
      { id: 'largura', path: 'models/a.glb', larguraCorpo: 1.4, carIds: ['a'] },
      { id: 'tipo', path: 'models/a.glb', larguraCorpo: 0.9, fallbackFor: ['tanque'] },
      { id: 'orfao', path: 'models/a.glb', larguraCorpo: 0.9 },
      { id: 'suv', path: 'models/b.glb', larguraCorpo: 0.9, carIds: ['b'] },
      'lixo',
    ],
  })
  assert.deepEqual(models.map((m) => m.id), ['suv'])
  assert.equal(errors.length, 8)
  assert.ok(errors.some((e) => e.includes('"suv"') && e.includes('repetido')))
  assert.deepEqual(parseModelManifest(null), { models: [], errors: ['manifesto sem lista "models"'] })
  assert.equal(parseModelManifest({}).models.length, 0)
})

test('data/models.json é válido e todos os GLBs existem em public/', () => {
  const raw = JSON.parse(readFileSync(new URL('../data/models.json', import.meta.url), 'utf8'))
  const { models, errors } = parseModelManifest(raw)
  assert.deepEqual(errors, [])
  assert.ok(models.length > 0)
  for (const m of models) assert.ok(existsSync(new URL(`../public/${m.path.replace(/^\/+/, '')}`, import.meta.url)), `${m.path} existe`)
  // Comportamento anterior: iX3 só em dev; todos os SUV com o genérico.
  assert.equal(resolveModelAsset(models, 'cat-bmw-ix3-50-xdrive', 'suv', { dev: true })?.url, '/models/bmw/ix3_real_car.glb')
  assert.equal(resolveModelAsset(models, 'cat-bmw-ix3-50-xdrive', 'suv', { dev: false })?.url, '/models/generic/suv_concept_45.glb')
  for (const m of models) for (const t of m.fallbackFor ?? []) assert.ok(VEHICLE_TYPES.includes(t))
})
