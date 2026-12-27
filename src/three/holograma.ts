import * as THREE from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/** Valores para afinar o holograma. */
export const HOLO = {
  /** Graus entre faces a partir dos quais se desenha uma linha. Menor = mais linhas. */
  edgeThreshold: 18,
  /** Maior = o brilho fica mais encostado ao contorno. */
  fresnelPower: 2.5,
  fresnelStrength: 0.8,
  /** Preenchimento do interior (0 = só contorno). */
  baseAlpha: 0.02,
  lineOpacity: 0.55,
}

export interface HoloOptions {
  opacity?: number
  /** Esconde a parte de trás do próprio carro. Desligar na sobreposição, senão um carro tapa o outro. */
  occlude?: boolean
  wireframe?: boolean
}

const vertexShader = /* glsl */ `
  varying vec3 vNormal; varying vec3 vView;
  void main() {
    vec4 p = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    // Na câmara ortográfica todos os raios são paralelos.
    vView = projectionMatrix[3][3] == 1.0 ? vec3(0.0, 0.0, 1.0) : -p.xyz;
    gl_Position = projectionMatrix * p;
  }`

const fragmentShader = /* glsl */ `
  uniform vec3 uColor; uniform float uPower; uniform float uStrength; uniform float uBase; uniform float uOpacity;
  varying vec3 vNormal; varying vec3 vView;
  void main() {
    float rim = pow(clamp(1.0 - abs(dot(normalize(vNormal), normalize(vView))), 0.0, 1.0), uPower);
    gl_FragColor = vec4(uColor, (uBase + rim * uStrength) * uOpacity);
    #include <colorspace_fragment>
  }`

/** Aplica o holograma a todos os meshes. Devolve a função que repõe o original. */
export function applyHologram(root: THREE.Object3D, color: string, options: HoloOptions = {}) {
  const { opacity = 1, occlude = true, wireframe = false } = options
  const fill = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uPower: { value: HOLO.fresnelPower },
      uStrength: { value: HOLO.fresnelStrength },
      uBase: { value: HOLO.baseAlpha },
      uOpacity: { value: opacity },
    },
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    wireframe,
  })
  const line = new THREE.LineBasicMaterial({
    color,
    transparent: true,
    opacity: HOLO.lineOpacity * opacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
  // Só escreve profundidade, ligeiramente recuado para não esconder as próprias linhas.
  const depth = new THREE.MeshBasicMaterial({ colorWrite: false, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 })

  // O GLB combinado traz "Interior" separado do "Exterior"; no holograma só interessa o exterior.
  const interior = new Set<THREE.Object3D>()
  root.traverse((obj) => {
    if (obj.name === 'Interior') obj.traverse((child) => interior.add(child))
  })
  const hidden: Array<[THREE.Object3D, boolean]> = []
  interior.forEach((obj) => {
    hidden.push([obj, obj.visible])
    obj.visible = false
  })

  const meshes: THREE.Mesh[] = []
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh && !interior.has(obj)) meshes.push(obj as THREE.Mesh)
  })

  const undo = meshes.map((mesh) => {
    const original = { geometry: mesh.geometry, material: mesh.material }
    // Une vértices repetidos e alisa as normais: é o que tira o aspeto granulado.
    const bare = new THREE.BufferGeometry()
    bare.setAttribute('position', original.geometry.getAttribute('position'))
    bare.setIndex(original.geometry.getIndex())
    const smooth = mergeVertices(bare, 1e-4)
    smooth.computeVertexNormals()
    mesh.geometry = smooth
    mesh.material = fill

    const edges = new THREE.EdgesGeometry(smooth, HOLO.edgeThreshold)
    const lines = new THREE.LineSegments(edges, line)
    mesh.add(lines)
    const mask = occlude ? new THREE.Mesh(smooth, depth) : null
    if (mask) mesh.add(mask)

    return () => {
      lines.removeFromParent()
      mask?.removeFromParent()
      edges.dispose()
      smooth.dispose()
      mesh.geometry = original.geometry
      mesh.material = original.material
    }
  })

  return () => {
    undo.forEach((restore) => restore())
    hidden.forEach(([obj, visible]) => { obj.visible = visible })
    fill.dispose()
    line.dispose()
    depth.dispose()
  }
}
