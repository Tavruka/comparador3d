import * as THREE from 'three'
import { cachedEdgesGeometry, cachedPreparedGeometry, isCachedGeometry } from './modelCache.ts'

/** Valores para afinar o holograma. */
export const HOLO = {
  /** Graus entre faces a partir dos quais se desenha uma linha. Menor = mais linhas. */
  edgeThreshold: 18,
  /** Maior = o brilho fica mais encostado ao contorno; menor = brilho mais espalhado. */
  fresnelPower: 1.5,
  fresnelStrength: 0.8,
  /** Preenchimento do interior (0 = só contorno). */
  baseAlpha: 0.05,
  lineOpacity: 0.65,
  /** Modelos com textura de linhas (shader tipo Gemini: volume + linhas vivas). */
  texBase: 0.10,
  texRim: 0.65,
  texLines: 1.6,
  texWhite: 0,
  /** Intensidade do lado escondido (0 = opaco). */
  hiddenStrength: 0,
}

export interface HoloOptions {
  opacity?: number
  /** Esconde a parte de trás do próprio carro. Desligar na sobreposição, senão um carro tapa o outro. */
  occlude?: boolean
  wireframe?: boolean
  /** Quando existe, as arestas e a geometria preparada reutilizam-se na troca A/B. */
  cacheKey?: string
  /** Textura de linhas (flipY=false). Só se usa em meshes com UVs; substitui as EdgesGeometry. */
  lineMap?: THREE.Texture | null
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

const texturedVertex = /* glsl */ `
  varying vec3 vNormal; varying vec3 vView; varying vec2 vUv;
  void main() {
    vec4 p = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = projectionMatrix[3][3] == 1.0 ? vec3(0.0, 0.0, 1.0) : -p.xyz;
    vUv = uv;
    gl_Position = projectionMatrix * p;
  }`

const texturedFragment = /* glsl */ `
  uniform vec3 uColor; uniform float uPower; uniform float uRim; uniform float uBase;
  uniform float uLines; uniform float uOpacity; uniform float uK; uniform float uWhite; uniform sampler2D uMap;
  varying vec3 vNormal; varying vec3 vView; varying vec2 vUv;
  void main() {
    vec3 normal = normalize(vNormal);
    vec3 viewDir = normalize(vView);
    // Fresnel suave: espalha brilho para o interior (volume, menos "oco").
    float fresnel = pow(1.0 - abs(dot(normal, viewDir)), uPower);
    // Linhas com contraste (smoothstep) e emissão.
    float rawLine = texture2D(uMap, vUv).r;
    float lines = smoothstep(0.15, 0.85, rawLine) * uLines;
    // Mistura base com núcleo claro azulado nas linhas/bordas.
    float glowFactor = clamp(fresnel * 0.55 + lines * 0.45, 0.0, 1.0);
    vec3 finalColor = mix(uColor, vec3(0.72, 0.96, 1.0), glowFactor * uWhite);
    // Opacidade: corpo translúcido vivo + linhas marcadas.
    float alpha = clamp(uBase + (fresnel * uRim) + lines, 0.0, 0.95) * uOpacity * uK;
    gl_FragColor = vec4(finalColor, alpha);
    #include <colorspace_fragment>
  }`

/** Aplica o holograma a todos os meshes. Devolve a função que repõe o original. */
export function applyHologram(root: THREE.Object3D, color: string, options: HoloOptions = {}) {
  const { opacity = 1, occlude = true, wireframe = false, cacheKey, lineMap = null } = options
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

  // Via da textura: 1) só profundidade; 2) frente; 3) o que está escondido, mais fraco.
  const textured = (k: number, depthFunc: THREE.DepthModes) =>
    new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(color) },
        uPower: { value: HOLO.fresnelPower },
        uRim: { value: HOLO.texRim },
        uBase: { value: HOLO.texBase },
        uLines: { value: HOLO.texLines },
        uOpacity: { value: opacity },
        uK: { value: k },
        uWhite: { value: HOLO.texWhite },
        uMap: { value: lineMap },
      },
      vertexShader: texturedVertex,
      fragmentShader: texturedFragment,
      transparent: true,
      depthWrite: false,
      depthFunc,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      wireframe,
    })
  const front = lineMap ? textured(1, THREE.LessEqualDepth) : null
  const behind = lineMap && occlude && HOLO.hiddenStrength > 0 ? textured(HOLO.hiddenStrength, THREE.GreaterDepth) : null
  // "transparent" para ser desenhado depois da grelha do chão, que assim continua visível.
  const prepass = lineMap && occlude
    ? new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 })
    : null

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

  const undo = meshes.map((mesh, index) => {
    const original = { geometry: mesh.geometry, material: mesh.material }
    // Conserva as normais do GLB (vincos do EdgeSplit). Só as calcula se faltarem.
    const meshKey = cacheKey ? `${cacheKey}|${index}` : ''
    const prepared = meshKey ? cachedPreparedGeometry(meshKey, original.geometry) : original.geometry.clone()
    if (!meshKey && !prepared.getAttribute('normal')) prepared.computeVertexNormals()
    mesh.geometry = prepared
    if (front && prepared.getAttribute('uv')) {
      const order = mesh.renderOrder
      mesh.material = front
      mesh.renderOrder = 2
      const extra: THREE.Mesh[] = []
      for (const [material, renderOrder] of [[prepass, 1], [behind, 2]] as const) {
        if (!material) continue
        const copy = new THREE.Mesh(prepared, material)
        copy.renderOrder = renderOrder
        mesh.add(copy)
        extra.push(copy)
      }
      return () => {
        extra.forEach((copy) => copy.removeFromParent())
        if (!meshKey || !isCachedGeometry(prepared)) prepared.dispose()
        mesh.renderOrder = order
        mesh.geometry = original.geometry
        mesh.material = original.material
      }
    }
    mesh.material = fill

    const edges = meshKey
      ? cachedEdgesGeometry(`${meshKey}|edges`, prepared, HOLO.edgeThreshold)
      : new THREE.EdgesGeometry(prepared, HOLO.edgeThreshold)
    const lines = new THREE.LineSegments(edges, line)
    mesh.add(lines)
    const mask = occlude ? new THREE.Mesh(prepared, depth) : null
    if (mask) mesh.add(mask)

    return () => {
      lines.removeFromParent()
      mask?.removeFromParent()
      if (!meshKey) {
        edges.dispose()
        prepared.dispose()
      } else if (!isCachedGeometry(prepared)) {
        prepared.dispose()
      }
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
    front?.dispose()
    behind?.dispose()
    prepass?.dispose()
  }
}


