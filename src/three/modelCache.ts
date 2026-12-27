import * as THREE from 'three'
import { fitGltfToCar, type GltfFitDims } from './fitGltf.ts'

const fittedScenes = new Map<string, THREE.Object3D>()
const preparedGeometries = new Map<string, THREE.BufferGeometry>()
const edgeGeometries = new Map<string, THREE.EdgesGeometry>()

/** Chave estável do ajuste às medidas do catálogo. */
export function modelFitKey(url: string, dims: GltfFitDims, larguraCorpo: number) {
  return `${url}|${dims.comprimento}|${dims.largura}|${dims.altura}|${dims.distancia_eixos ?? ''}|${larguraCorpo}`
}

/**
 * Devolve um clone de cena já ajustada. A geometria fica partilhada com a cache,
 * para a troca A/B não voltar a clonar milhões de vértices.
 */
export function fittedSceneClone(source: THREE.Object3D, key: string, dims: GltfFitDims, larguraCorpo: number) {
  let fitted = fittedScenes.get(key)
  if (!fitted) {
    fitted = fitGltfToCar(source, dims, larguraCorpo)
    fittedScenes.set(key, fitted)
  }
  return fitted.clone(true)
}

export function cachedPreparedGeometry(key: string, source: THREE.BufferGeometry) {
  const cached = preparedGeometries.get(key)
  if (cached) return cached
  const prepared = source.clone()
  if (!prepared.getAttribute('normal')) prepared.computeVertexNormals()
  preparedGeometries.set(key, prepared)
  return prepared
}

export function cachedEdgesGeometry(key: string, geometry: THREE.BufferGeometry, threshold: number) {
  const cached = edgeGeometries.get(key)
  if (cached) return cached
  const edges = new THREE.EdgesGeometry(geometry, threshold)
  edgeGeometries.set(key, edges)
  return edges
}

export function isCachedGeometry(geometry: THREE.BufferGeometry) {
  for (const cached of preparedGeometries.values()) if (cached === geometry) return true
  for (const scene of fittedScenes.values()) {
    let found = false
    scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh
      if (mesh.isMesh && mesh.geometry === geometry) found = true
    })
    if (found) return true
  }
  return false
}
