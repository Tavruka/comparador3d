import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { estimateWheelbase, fitGltfToCar, gltfFitScale, warpWheelbaseZ } from '../src/three/fitGltf.ts'

function carStub({ length = 4.3, width = 1.8, height = 1.46, wheelbase = 2.64 } = {}) {
  const root = new THREE.Group()
  const body = new THREE.Mesh(new THREE.BoxGeometry(width * 0.86, height * 0.72, length * 0.92))
  body.position.y = height * 0.5
  root.add(body)
  const wheelGeom = new THREE.BoxGeometry(0.22, 0.32, 0.32)
  for (const x of [-width * 0.38, width * 0.38]) {
    for (const z of [-wheelbase / 2, wheelbase / 2]) {
      const wheel = new THREE.Mesh(wheelGeom)
      wheel.position.set(x, 0.16, z)
      root.add(wheel)
    }
  }
  const mirror = new THREE.Mesh(new THREE.BoxGeometry(width, 0.08, 0.08))
  mirror.position.set(0, height * 0.62, length * 0.18)
  root.add(mirror)
  return root
}

test('a escala independente leva o GLB ao comprimento, largura sem espelhos e altura do catálogo', () => {
  const size = new THREE.Vector3(1.8, 1.46, 4.3)
  const scale = gltfFitScale(size, { comprimento: 2558, largura: 1400, altura: 1400 }, 0.86)
  assert.ok(Math.abs(size.z * scale.z - 2.558) < 1e-9)
  assert.ok(Math.abs(size.y * scale.y - 1.4) < 1e-9)
  assert.ok(Math.abs(size.x * scale.x * 0.86 - 1.4) < 1e-9)
})

test('o warp do entre-eixos preserva o comprimento e coloca os eixos no sítio', () => {
  const warp = { zMin: -2.15, zMax: 2.15, rearAxle: -1.32, frontAxle: 1.32, targetWheelbase: 1.535 }
  assert.equal(warpWheelbaseZ(-2.15, warp), -2.15)
  assert.equal(warpWheelbaseZ(2.15, warp), 2.15)
  assert.ok(Math.abs(warpWheelbaseZ(-1.32, warp) + 0.7675) < 1e-9)
  assert.ok(Math.abs(warpWheelbaseZ(1.32, warp) - 0.7675) < 1e-9)
})

test('fitGltfToCar ajusta um genérico às medidas e não altera a malha original', () => {
  const source = carStub()
  const original = source.children[0] as THREE.Mesh
  const before = original.geometry.getAttribute('position').getZ(0)
  const fitted = fitGltfToCar(source, { comprimento: 2558, largura: 1400, altura: 1400, distancia_eixos: 1535 }, 0.86)
  const box = new THREE.Box3().setFromObject(fitted)
  const size = box.getSize(new THREE.Vector3())
  assert.ok(Math.abs(size.z - 2.558) < 0.01, `comprimento ${size.z}`)
  assert.ok(Math.abs(size.y - 1.4) < 0.01, `altura ${size.y}`)
  assert.ok(Math.abs(box.min.y) < 0.01, `chão ${box.min.y}`)
  const wb = estimateWheelbase(fitted)
  assert.ok(wb, 'entre-eixos estimado')
  assert.ok(Math.abs(wb!.wheelbase - 1.535) < 0.04, `entre-eixos ${wb!.wheelbase}`)
  assert.equal(original.geometry.getAttribute('position').getZ(0), before)
})

test('sem entre-eixos no catálogo o comprimento continua a ser o do carro', () => {
  const fitted = fitGltfToCar(carStub(), { comprimento: 4400, largura: 1844, altura: 1556 }, 0.86)
  const size = new THREE.Box3().setFromObject(fitted).getSize(new THREE.Vector3())
  assert.ok(Math.abs(size.z - 4.4) < 0.01)
  assert.ok(Math.abs(size.y - 1.556) < 0.01)
})
