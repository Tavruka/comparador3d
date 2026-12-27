import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { applyHologram } from '../src/three/holograma.ts'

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
