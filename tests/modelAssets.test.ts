import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { BODY_STYLES, modelUrl, parseModelManifest, parseSprites, resolveModelAsset, resolveSprites, spriteFrames, type ModelManifestEntry } from '../src/lib/modelManifest.ts'
import { VEHICLE_TYPES, vehicleType } from '../src/lib/vehicleType.ts'
import { toCar, type CatalogEntry } from '../src/lib/catalog.ts'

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
  // Todas as vistas registadas existem em public/.
  for (const m of models) {
    if (!m.sprites) continue
    for (const url of spriteFrames(m.sprites)) assert.ok(existsSync(new URL(`../public${url}`, import.meta.url)), `${url} existe`)
  }
})

const SPRITE_MODELS: ModelManifestEntry[] = [
  { id: 'ix3', path: 'models/bmw/ix3.glb', larguraCorpo: 0.9, carIds: ['cat-bmw-ix3'], devOnly: true,
    sprites: { dir: 'sprites/bmw/ix3', count: 16, ext: 'webp', defaultFrame: 2, width: 480, height: 270 } },
  { id: 'golf', path: 'models/vw/golf.glb', larguraCorpo: 0.9, carIds: ['cat-vw-golf'] },
  { id: 'suv', path: 'models/generic/suv.glb', larguraCorpo: 0.8, fallbackFor: ['suv', 'compacto'],
    sprites: { dir: 'sprites/generic/suv', count: 8, ext: 'png', defaultFrame: 1, width: 320, height: 180 } },
]

test('sprites: valores por omissão e validação', () => {
  assert.deepEqual(parseSprites({ dir: '/sprites/a/' }).sprites, { dir: 'sprites/a', count: 16, ext: 'webp', defaultFrame: 2, width: 480, height: 270 })
  assert.equal(parseSprites({ dir: 'sprites/a', count: 24 }).sprites?.defaultFrame, 3)
  for (const bad of [null, 'x', {}, { dir: '../x' }, { dir: 'https://cdn/x' }, { dir: 'x', count: 0 }, { dir: 'x', count: 2.5 },
    { dir: 'x', ext: 'gif' }, { dir: 'x', count: 8, defaultFrame: 8 }, { dir: 'x', width: 0 }]) {
    assert.ok(parseSprites(bad).error, JSON.stringify(bad))
  }
})

test('sprites inválidos não invalidam o modelo (fica sem sprites, com motivo)', () => {
  const { models, errors } = parseModelManifest({ models: [{ id: 'a', path: 'models/a.glb', larguraCorpo: 0.9, carIds: ['a'], sprites: { dir: 'x', ext: 'gif' } }] })
  assert.equal(models.length, 1)
  assert.equal(models[0].sprites, undefined)
  assert.match(errors[0], /sprites\.ext/)
})

test('sprites: próprio do carro, genérico do tipo, devOnly e BASE_URL', () => {
  const own = resolveSprites(SPRITE_MODELS, 'cat-bmw-ix3', 'suv', { dev: true })
  assert.equal(own?.frames.length, 16)
  assert.equal(own?.frames[0], '/sprites/bmw/ix3/00.webp')
  assert.equal(own?.frames[15], '/sprites/bmw/ix3/15.webp')
  assert.equal(own?.defaultFrame, 2)
  assert.equal(own?.sideFrame, 4)
  // Em produção o iX3 (devOnly) cai nos sprites do genérico SUV.
  const prod = resolveSprites(SPRITE_MODELS, 'cat-bmw-ix3', 'suv', { dev: false, baseUrl: '/comparador/' })
  assert.equal(prod?.frames[0], '/comparador/sprites/generic/suv/00.png')
  assert.equal(prod?.sideFrame, 2)
  assert.equal(prod?.width, 320)
  // Modelo próprio sem sprites → sprites do genérico do tipo; sem nada → undefined (silhueta).
  assert.equal(resolveSprites(SPRITE_MODELS, 'cat-vw-golf', 'compacto', { dev: false })?.frames[0], '/sprites/generic/suv/00.png')
  assert.equal(resolveSprites(SPRITE_MODELS, 'cat-fiat-500', 'citadino', { dev: true }), undefined)
  // Manifesto antigo (sem sprites) continua válido.
  assert.equal(resolveSprites(MODELS, 'cat-bmw-ix3', 'suv', { dev: true }), undefined)
})

test('bodyStyles: genérico da carroçaria tem prioridade sobre o tipo; próprio continua primeiro', () => {
  const models: ModelManifestEntry[] = [
    { id: 'coupe', path: 'models/generic/coupe.glb', larguraCorpo: 0.87, fallbackFor: ['coupe'], bodyStyles: ['Coupe'] },
    { id: 'cabrio', path: 'models/generic/cabrio.glb', larguraCorpo: 0.87, bodyStyles: ['Cabrio'], sprites: { dir: 'sprites/generic/cabrio', count: 16, ext: 'webp', defaultFrame: 2, width: 480, height: 270 } },
    { id: 'mx5', path: 'models/mazda/mx5.glb', larguraCorpo: 0.9, carIds: ['cat-mazda-mx5'] },
  ]
  assert.equal(resolveModelAsset(models, 'cat-bmw-z4', 'coupe', { dev: false, bodyStyle: 'Cabrio' })?.url, '/models/generic/cabrio.glb')
  assert.equal(resolveModelAsset(models, 'cat-bmw-m4', 'coupe', { dev: false, bodyStyle: 'Coupe' })?.url, '/models/generic/coupe.glb')
  assert.equal(resolveModelAsset(models, 'cat-x', 'coupe', { dev: false })?.url, '/models/generic/coupe.glb')
  assert.equal(resolveModelAsset(models, 'cat-mazda-mx5', 'coupe', { dev: false, bodyStyle: 'Cabrio' })?.url, '/models/mazda/mx5.glb')
  // Sprites: o próprio (mx5) não tem sprites → os da carroçaria.
  assert.equal(resolveSprites(models, 'cat-mazda-mx5', 'coupe', { dev: false, bodyStyle: 'Cabrio' })?.frames[0], '/sprites/generic/cabrio/00.webp')
  const bad = parseModelManifest({ models: [{ id: 'x', path: 'models/x.glb', larguraCorpo: 0.9, bodyStyles: ['Limousine'] }] })
  assert.equal(bad.models.length, 0)
  assert.match(bad.errors[0], /bodyStyles/)
  assert.equal(parseModelManifest({ models: [{ id: 'y', path: 'models/y.glb', larguraCorpo: 0.9, bodyStyles: ['Van'] }] }).models.length, 1)
})

test('todos os carros do catálogo aberto têm GLB e sprites em produção', () => {
  const raw = JSON.parse(readFileSync(new URL('../data/models.json', import.meta.url), 'utf8'))
  const { models } = parseModelManifest(raw)
  const catalog = JSON.parse(readFileSync(new URL('../public/data/veiculos-abertos.json', import.meta.url), 'utf8')) as CatalogEntry[]
  const bodies = new Set<string>()
  for (const entry of catalog) {
    const car = toCar(entry)
    if (car.bodyStyle) bodies.add(car.bodyStyle)
    const opts = { dev: false, bodyStyle: car.bodyStyle }
    assert.ok(resolveModelAsset(models, car.id, vehicleType(car), opts), `${car.id} tem GLB`)
    assert.equal(resolveSprites(models, car.id, vehicleType(car), opts)?.frames.length, 16, `${car.id} tem 16 sprites`)
    assert.ok(car.dimensoes_mm.comprimento > 0 && car.dimensoes_mm.largura > 0 && car.dimensoes_mm.altura > 0, `${car.id} tem medidas`)
  }
  for (const b of bodies) assert.ok((BODY_STYLES as readonly string[]).includes(b), `${b} é uma carroçaria conhecida`)
})
