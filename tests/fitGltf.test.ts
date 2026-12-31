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

test('fitGltfToCar preserva normais das rodas e ajusta analiticamente split normals nos troços alongados', () => {
  const source = new THREE.Group()
  const length = 4.4
  const width = 1.8
  const height = 1.44
  const srcWheelbase = 2.6
  const targetWheelbase = 2.85

  // Corpo sintético não-indexado com arestas partidas (perpendiculares + rampa a 45°)
  // situado acima de wheelTop (0.6912 m) e dentro do troço central [-1.3, 1.3].
  const positions = new Float32Array([
    // Face de topo horizontal (normal 0, 1, 0)
    -0.8, 1.2, -0.5,  -0.8, 1.2, 0.5,   0.8, 1.2, 0.5,
    // Face frontal vertical perpendicular (partilha vértices em z = 0.5, normal 0, 0, 1)
    -0.8, 1.2, 0.5,   -0.8, 0.8, 0.5,   0.8, 0.8, 0.5,
    // Rampa inclinada a 45° no troço central (normal 0, 1/√2, 1/√2)
    -0.8, 1.44, 0.0,  -0.8, 1.2, 0.24,  0.8, 1.2, 0.24,
    // Extremos para fixar comprimento = 4.4 m e largura = 1.8 m (escala unitária)
    -0.9, 1.0, -2.2,  -0.9, 1.0, 2.2,   0.9, 1.0, 2.2,
  ])
  const s = Math.SQRT1_2
  const normals = new Float32Array([
    0, 1, 0,  0, 1, 0,  0, 1, 0,
    0, 0, 1,  0, 0, 1,  0, 0, 1,
    0, s, s,  0, s, s,  0, s, s,
    0, 1, 0,  0, 1, 0,  0, 1, 0,
  ])
  const bodyGeom = new THREE.BufferGeometry()
  bodyGeom.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  bodyGeom.setAttribute('normal', new THREE.BufferAttribute(normals, 3))
  const body = new THREE.Mesh(bodyGeom)
  body.name = 'Body'
  source.add(body)

  // 4 rodas em z = ±1.3 m com vértices abaixo de wheelTop e split normals de cubo
  const wheelGeom = new THREE.BoxGeometry(0.22, 0.32, 0.32)
  const wheelNames: string[] = []
  let idx = 0
  for (const x of [-0.75, 0.75]) {
    for (const z of [-srcWheelbase / 2, srcWheelbase / 2]) {
      const wheel = new THREE.Mesh(wheelGeom)
      wheel.name = `Wheel_${idx++}`
      wheel.position.set(x, 0.16, z)
      source.add(wheel)
      wheelNames.push(wheel.name)
    }
  }

  const fitted = fitGltfToCar(
    source,
    { comprimento: length * 1000, largura: width * 1000, altura: height * 1000, distancia_eixos: targetWheelbase * 1000 },
    1,
  )

  const wb = estimateWheelbase(fitted)
  assert.ok(wb, 'entre-eixos estimado')
  assert.ok(Math.abs(wb!.wheelbase - targetWheelbase) < 0.001, `entre-eixos ${wb!.wheelbase} != ${targetWheelbase}`)

  // Normais das rodas têm de ficar exactamente intactas.
  const srcWheelNorm = wheelGeom.getAttribute('normal')
  for (const name of wheelNames) {
    const wheel = fitted.getObjectByName(name) as THREE.Mesh
    assert.ok(wheel, name)
    const dstNorm = wheel.geometry.getAttribute('normal')
    assert.equal(dstNorm.count, srcWheelNorm.count)
    for (let i = 0; i < srcWheelNorm.count; i++) {
      assert.equal(dstNorm.getX(i), srcWheelNorm.getX(i))
      assert.equal(dstNorm.getY(i), srcWheelNorm.getY(i))
      assert.equal(dstNorm.getZ(i), srcWheelNorm.getZ(i))
    }
  }

  // Normais do corpo alongado continuam unitárias, distintas e seguem a inversa-transposta.
  const fittedBody = fitted.getObjectByName('Body') as THREE.Mesh
  const bodyNorm = fittedBody.geometry.getAttribute('normal')
  const nTop = new THREE.Vector3().fromBufferAttribute(bodyNorm, 1)
  const nFront = new THREE.Vector3().fromBufferAttribute(bodyNorm, 3)
  const nSlope = new THREE.Vector3().fromBufferAttribute(bodyNorm, 6)

  for (let i = 0; i < bodyNorm.count; i++) {
    const len = new THREE.Vector3().fromBufferAttribute(bodyNorm, i).length()
    assert.ok(Math.abs(len - 1) < 1e-6, `normal ${i} não unitária: ${len}`)
  }
  assert.ok(Math.abs(nTop.dot(nFront)) < 1e-6, `split normals misturadas: dot=${nTop.dot(nFront)}`)
  assert.ok(Math.abs(nTop.y - 1) < 1e-6)
  assert.ok(Math.abs(nFront.z - 1) < 1e-6)

  const dzScale = targetWheelbase / srcWheelbase
  const expectedSlope = new THREE.Vector3(0, s, s / dzScale).normalize()
  assert.ok(nSlope.distanceTo(expectedSlope) < 1e-5, `rampa ${nSlope.toArray()} != ${expectedSlope.toArray()}`)
})
