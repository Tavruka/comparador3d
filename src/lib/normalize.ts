import * as THREE from 'three'
import { clone as cloneScene } from 'three/examples/jsm/utils/SkeletonUtils.js'
import type { Dimensoes } from '../data/cars'

/** uniform: mantém as proporções do modelo | exact: força comprimento, largura e altura reais */
export type FitMode = 'uniform' | 'exact'

export interface Orientation {
  /** Inverte frente e traseira (não é possível detetá-las automaticamente). */
  flip: boolean
  /** Para modelos exportados com Z para cima. */
  zUp: boolean
}

/**
 * Devolve um grupo onde o modelo está:
 *  - com o comprimento ao longo do eixo Z, igual ao real (1 unidade = 1 m)
 *  - centrado em X e Z
 *  - com o ponto mais baixo (rodas) em Y = 0
 */
export function normalizeModel(source: THREE.Object3D, dims: Dimensoes, fit: FitMode, orientation: Orientation) {
  const model = cloneScene(source)

  model.traverse((obj) => {
    // Luzes embutidas no ficheiro alterariam a iluminação do estúdio.
    if ((obj as THREE.Light).isLight) obj.visible = false
    const mesh = obj as THREE.Mesh
    // O material Raio-X precisa de normais.
    if (mesh.isMesh && !mesh.geometry.attributes.normal) mesh.geometry.computeVertexNormals()
  })

  const upright = new THREE.Group()
  upright.add(model)
  upright.rotation.x = orientation.zUp ? -Math.PI / 2 : 0

  const heading = new THREE.Group()
  heading.add(upright)

  // `precise = true` percorre os vértices: a caixa fica justa mesmo com rotações.
  const box = new THREE.Box3().setFromObject(heading, true)
  const size = box.getSize(new THREE.Vector3())

  // Assume-se que o lado horizontal maior é o comprimento.
  const autoYaw = size.x > size.z ? Math.PI / 2 : 0
  heading.rotation.y = autoYaw + (orientation.flip ? Math.PI : 0)
  box.setFromObject(heading, true)
  box.getSize(size)

  if (box.isEmpty() || Math.min(size.x, size.y, size.z) <= 0) {
    throw new Error('O modelo não tem geometria com volume.')
  }

  const uniform = dims.comprimento / 1000 / size.z
  const scale = new THREE.Vector3(uniform, uniform, uniform)
  if (fit === 'exact') {
    scale.x = dims.largura / 1000 / size.x
    scale.y = dims.altura / 1000 / size.y
  }

  const center = box.getCenter(new THREE.Vector3())
  const root = new THREE.Group()
  root.add(heading)
  root.scale.copy(scale)
  root.position.set(-center.x * scale.x, -box.min.y * scale.y, -center.z * scale.z)

  const medidas = {
    comprimento: size.z * scale.z * 1000,
    largura: size.x * scale.x * 1000,
    altura: size.y * scale.y * 1000,
  }

  return { root, medidas }
}
