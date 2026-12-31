import * as THREE from 'three'

export interface GltfFitDims {
  comprimento: number
  largura: number
  altura: number
  distancia_eixos?: number
}

export interface WheelbaseWarp {
  zMin: number
  zMax: number
  rearAxle: number
  frontAxle: number
  targetWheelbase: number
}

/** Escala independente: comprimento, largura sem espelhos e altura do catálogo. */
export function gltfFitScale(size: THREE.Vector3, dims: GltfFitDims, larguraCorpo: number) {
  return new THREE.Vector3(
    (dims.largura / 1000) / (size.x * larguraCorpo),
    (dims.altura / 1000) / size.y,
    (dims.comprimento / 1000) / size.z,
  )
}

/**
 * Reparte o eixo Z em três troços (traseira, entre-eixos, frente) para o
 * entre-eixos coincidir com o catálogo sem alterar o comprimento total.
 */
export function warpWheelbaseZ(z: number, warp: WheelbaseWarp) {
  const { zMin, zMax, rearAxle, frontAxle, targetWheelbase } = warp
  const half = targetWheelbase / 2
  const targetRear = -half
  const targetFront = half
  if (z <= rearAxle) {
    const span = rearAxle - zMin
    return span > 1e-6 ? zMin + ((z - zMin) / span) * (targetRear - zMin) : targetRear
  }
  if (z >= frontAxle) {
    const span = zMax - frontAxle
    return span > 1e-6 ? targetFront + ((z - frontAxle) / span) * (zMax - targetFront) : targetFront
  }
  const span = frontAxle - rearAxle
  return span > 1e-6 ? targetRear + ((z - rearAxle) / span) * (targetFront - targetRear) : 0
}

function cloneGeometries(root: THREE.Object3D) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh
    if (mesh.isMesh) mesh.geometry = mesh.geometry.clone()
  })
}

function contactZs(root: THREE.Object3D, contactY: number) {
  const zs: number[] = []
  const v = new THREE.Vector3()
  root.updateWorldMatrix(true, true)
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh
    if (!mesh.isMesh) return
    const pos = mesh.geometry.getAttribute('position')
    if (!pos) return
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld)
      if (v.y <= contactY) zs.push(v.z)
    }
  })
  return zs
}

function clusterAxles(zs: number[]) {
  if (zs.length < 16) return null
  let rear = zs[0]
  let front = zs[0]
  for (const z of zs) {
    if (z < rear) rear = z
    if (z > front) front = z
  }
  for (let i = 0; i < 16; i++) {
    const rearGroup: number[] = []
    const frontGroup: number[] = []
    for (const z of zs) (Math.abs(z - rear) <= Math.abs(z - front) ? rearGroup : frontGroup).push(z)
    if (rearGroup.length < 8 || frontGroup.length < 8) return null
    rear = rearGroup.reduce((s, z) => s + z, 0) / rearGroup.length
    front = frontGroup.reduce((s, z) => s + z, 0) / frontGroup.length
  }
  return rear < front ? { rearAxle: rear, frontAxle: front } : { rearAxle: front, frontAxle: rear }
}

/** Entre-eixos estimado pelos vértices junto ao chão, com a frente em +Z. */
export function estimateWheelbase(root: THREE.Object3D) {
  const box = new THREE.Box3().setFromObject(root)
  const size = box.getSize(new THREE.Vector3())
  if (size.y <= 0 || size.z <= 0) return null
  const contactY = box.min.y + Math.max(0.04, size.y * 0.08)
  const zs = contactZs(root, contactY)
  const axles = clusterAxles(zs)
  if (!axles) return null
  const wheelbase = axles.frontAxle - axles.rearAxle
  if (wheelbase < size.z * 0.4 || wheelbase > size.z * 0.85) return null
  return { wheelbase, frontAxle: axles.frontAxle, rearAxle: axles.rearAxle, zMin: box.min.z, zMax: box.max.z, height: size.y }
}

function wheelbaseWarpScaleZ(z: number, warp: WheelbaseWarp) {
  const { zMin, zMax, rearAxle, frontAxle, targetWheelbase } = warp
  const half = targetWheelbase / 2
  const targetRear = -half
  const targetFront = half
  if (z <= rearAxle) {
    const span = rearAxle - zMin
    return span > 1e-6 ? (targetRear - zMin) / span : 1
  }
  if (z >= frontAxle) {
    const span = zMax - frontAxle
    return span > 1e-6 ? (zMax - targetFront) / span : 1
  }
  const span = frontAxle - rearAxle
  return span > 1e-6 ? targetWheelbase / span : 1
}

function applyWheelbaseWarp(root: THREE.Object3D, warp: WheelbaseWarp, height: number, groundY: number) {
  const inv = new THREE.Matrix4()
  const normalMat = new THREE.Matrix3()
  const invNormalMat = new THREE.Matrix3()
  const v = new THREE.Vector3()
  const n = new THREE.Vector3()
  const wheelRadius = Math.max(0.18, height * 0.22)
  const wheelTop = groundY + height * 0.48
  const rearDelta = -warp.targetWheelbase / 2 - warp.rearAxle
  const frontDelta = warp.targetWheelbase / 2 - warp.frontAxle
  root.updateWorldMatrix(true, true)
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh
    if (!mesh.isMesh) return
    const pos = mesh.geometry.getAttribute('position')
    if (!pos) return
    const normalAttr = mesh.geometry.getAttribute('normal')
    let normalsUpdated = false
    inv.copy(mesh.matrixWorld).invert()
    if (normalAttr) {
      normalMat.getNormalMatrix(mesh.matrixWorld)
      invNormalMat.setFromMatrix4(mesh.matrixWorld).transpose()
    }
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld)
      const nearRear = v.y <= wheelTop && Math.abs(v.z - warp.rearAxle) <= wheelRadius
      const nearFront = v.y <= wheelTop && Math.abs(v.z - warp.frontAxle) <= wheelRadius
      let dzScale = 1
      if (nearRear) {
        v.z += rearDelta
      } else if (nearFront) {
        v.z += frontDelta
      } else {
        dzScale = wheelbaseWarpScaleZ(v.z, warp)
        v.z = warpWheelbaseZ(v.z, warp)
      }
      v.applyMatrix4(inv)
      pos.setXYZ(i, v.x, v.y, v.z)
      if (normalAttr && dzScale !== 1 && Math.abs(dzScale) > 1e-6) {
        n.fromBufferAttribute(normalAttr, i).applyMatrix3(normalMat)
        n.z /= dzScale
        n.applyMatrix3(invNormalMat)
        if (n.lengthSq() > 1e-12) {
          n.normalize()
          normalAttr.setXYZ(i, n.x, n.y, n.z)
          normalsUpdated = true
        }
      }
    }
    pos.needsUpdate = true
    if (normalAttr) {
      if (normalsUpdated) normalAttr.needsUpdate = true
    } else {
      mesh.geometry.computeVertexNormals()
    }
  })
}

/**
 * Clona o GLB, escala-o às medidas do catálogo e, se houver entre-eixos,
 * reposiciona os eixos. A geometria é clonada para não alterar a cache do GLTF.
 */
export function fitGltfToCar(source: THREE.Object3D, dims: GltfFitDims, larguraCorpo: number) {
  const scene = source.clone(true)
  cloneGeometries(scene)
  const box = new THREE.Box3().setFromObject(scene)
  const size = box.getSize(new THREE.Vector3())
  if (size.x > 0 && size.y > 0 && size.z > 0 && larguraCorpo > 0) {
    scene.scale.copy(gltfFitScale(size, dims, larguraCorpo))
  }
  const fitted = new THREE.Box3().setFromObject(scene)
  const center = fitted.getCenter(new THREE.Vector3())
  scene.position.x -= center.x
  scene.position.y -= fitted.min.y
  scene.position.z -= center.z

  const targetWb = dims.distancia_eixos !== undefined ? dims.distancia_eixos / 1000 : undefined
  const length = dims.comprimento / 1000
  if (targetWb && targetWb > 0 && targetWb < length) {
    const estimated = estimateWheelbase(scene)
    if (estimated && Math.abs(estimated.wheelbase - targetWb) > 0.008) {
      applyWheelbaseWarp(scene, {
        zMin: estimated.zMin,
        zMax: estimated.zMax,
        rearAxle: estimated.rearAxle,
        frontAxle: estimated.frontAxle,
        targetWheelbase: targetWb,
      }, estimated.height, 0)
    }
  }
  return scene
}
