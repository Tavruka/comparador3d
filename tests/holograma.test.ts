import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { applyHologram } from '../src/three/holograma.ts'
import { cachedEdgesGeometry, fittedSceneClone, modelFitKey } from '../src/three/modelCache.ts'

test('holograma oculta o Interior e repõe-no na limpeza', () => {
  const geometry = new THREE.BoxGeometry(1, 1, 1)
  const root = new THREE.Group()
  const exterior = new THREE.Mesh(geometry)
  exterior.name = 'Exterior'
  root.add(exterior)
  const interiorGroup = new THREE.Group()
  interiorGroup.name = 'Interior'
  root.add(interiorGroup)
  const interiorMesh = new THREE.Mesh(geometry)
  interiorGroup.add(interiorMesh)

  const undo = applyHologram(root, '#00d8ff', { occlude: false })
  assert.equal(interiorGroup.visible, false)
  assert.equal(interiorMesh.visible, false)
  assert.equal(interiorMesh.children.length, 0)
  assert.equal(exterior.children.some((child) => child instanceof THREE.LineSegments), true)
  assert.equal(exterior.children.length, 1)

  undo()
  assert.equal(interiorGroup.visible, true)
  assert.equal(interiorMesh.visible, true)
  assert.equal(exterior.children.length, 0)
  geometry.dispose()
})

test('a cache do ajuste e das arestas reutiliza a mesma geometria', () => {
  const source = new THREE.Group()
  source.add(new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.4, 4.2)))
  const dims = { comprimento: 4700, largura: 1800, altura: 1450 }
  const key = modelFitKey('/models/test.glb', dims, 0.86)
  const first = fittedSceneClone(source, key, dims, 0.86)
  const second = fittedSceneClone(source, key, dims, 0.86)
  const meshA = first.children[0] as THREE.Mesh
  const meshB = second.children[0] as THREE.Mesh
  assert.equal(meshA.geometry, meshB.geometry)

  const undoA = applyHologram(first, '#00d8ff', { occlude: false, cacheKey: key })
  const edgesA = first.children[0].children.find((child) => child instanceof THREE.LineSegments) as THREE.LineSegments
  undoA()
  const undoB = applyHologram(second, '#00d8ff', { occlude: false, cacheKey: key })
  const edgesB = second.children[0].children.find((child) => child instanceof THREE.LineSegments) as THREE.LineSegments
  assert.equal(edgesA.geometry, edgesB.geometry)
  assert.equal(cachedEdgesGeometry(`${key}|0|edges`, meshB.geometry, 18), edgesB.geometry)
  undoB()
})
