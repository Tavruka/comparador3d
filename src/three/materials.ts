import * as THREE from 'three'

/** Partilhado por todos os hologramas: a mesma linha de varrimento atravessa os dois carros. */
export const scanUniform = { value: 0 }

export function createHologramMaterial(color: string, wireframe: boolean, lightBackground: boolean, opacity = 1) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uScan: scanUniform,
      uLight: { value: lightBackground ? 1 : 0 },
      uWire: { value: wireframe ? 1 : 0 },
      uOpacity: { value: opacity },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vView;
      varying vec3 vWorld;
      void main() {
        vec4 local = vec4(position, 1.0);
        vec3 n = normal;
        #ifdef USE_INSTANCING
          local = instanceMatrix * local;
          n = mat3(instanceMatrix) * n;
        #endif
        vWorld = (modelMatrix * local).xyz;
        vec4 mv = modelViewMatrix * local;
        vNormal = normalize(normalMatrix * n);
        vView = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uScan;
      uniform float uLight;
      uniform float uWire;
      uniform float uOpacity;
      varying vec3 vNormal;
      varying vec3 vView;
      varying vec3 vWorld;
      void main() {
        float facing = abs(dot(normalize(vNormal), normalize(vView)));
        float fresnel = pow(max(1.0 - facing, 0.0), 2.2);
        // Varrimento da frente (+Z) para trǭs, com rasto curto.
        float d = vWorld.z - uScan;
        float band = exp(-d * d * 500.0);
        float trail = step(0.0, d) * exp(-d * 4.5);

        // Contorno (fresnel) dominante para leitura da forma; grelha interna mínima.
        float alpha = 0.02 + 0.45 * fresnel + 0.22 * band + 0.03 * trail;
        if (uWire > 0.5) alpha = 0.10 + 0.40 * band + 0.06 * trail;
        vec3 glow = uColor * (0.35 + 0.75 * fresnel + 1.2 * band);
        vec3 ink = uColor * 0.45;
        gl_FragColor = vec4(mix(glow, ink, uLight), clamp(mix(alpha, alpha * 1.4 + 0.03, uLight), 0.0, 1.0) * uOpacity);
      }
    `,
    wireframe,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  })
}

export const createClayMaterial = () =>
  new THREE.MeshStandardMaterial({ color: '#d9d5ce', roughness: 0.82, metalness: 0, envMapIntensity: 0.7 })

/** Verdadeiro se o GLB trouxer texturas PBR ou múltiplos materiais distintos entre meshes. */
export function hasEmbeddedPbrMaterial(root: THREE.Object3D): boolean {
  const materials = new Set<THREE.Material>()
  let foundPbrTexture = false
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh
    if (!mesh.isMesh) return
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
    for (const mat of mats) {
      if (!mat) continue
      materials.add(mat)
      if (mat instanceof THREE.MeshStandardMaterial || mat instanceof THREE.MeshPhysicalMaterial) {
        if (mat.map || mat.normalMap || mat.roughnessMap || mat.metalnessMap) {
          foundPbrTexture = true
        }
      }
    }
  })
  return foundPbrTexture || materials.size > 1
}

export function createStudioMaquetteMaterial(
  slot: 'A' | 'B',
  opts?: { overlayGhost?: boolean; opacity?: number },
) {
  if (opts?.overlayGhost) {
    return new THREE.MeshPhysicalMaterial({
      color: slot === 'A' ? '#8ec5ff' : '#ff9a3c',
      transparent: true,
      opacity: THREE.MathUtils.clamp((opts.opacity ?? 0.55) * 0.62, 0.15, 0.75),
      roughness: 0.38,
      metalness: 0.05,
      depthWrite: false,
      side: THREE.FrontSide,
    })
  }
  if (slot === 'B') {
    return new THREE.MeshPhysicalMaterial({
      color: '#cf8b4e',
      roughness: 0.5,
      metalness: 0.08,
      clearcoat: 0.16,
      clearcoatRoughness: 0.4,
      envMapIntensity: 0.72,
    })
  }
  return new THREE.MeshPhysicalMaterial({
    color: '#e2e6ec',
    roughness: 0.52,
    metalness: 0.04,
    clearcoat: 0.16,
    clearcoatRoughness: 0.4,
    envMapIntensity: 0.72,
  })
}

/**
 * Aplica acabamento de estúdio: preserva PBR embebido quando existir (exceto no modo fantasma),
 * ou aplica maquete mate (A cerâmico branco, B âmbar acetinado). Esconde "Interior".
 */
export function applyStudioAppearance(
  root: THREE.Object3D,
  opts: { slot: 'A' | 'B'; overlayGhost?: boolean; opacity?: number },
): () => void {
  const overlayGhost = Boolean(opts.overlayGhost)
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

  const preservePbr = hasEmbeddedPbrMaterial(root) && !overlayGhost
  const saved: Array<{ mesh: THREE.Mesh; material: THREE.Material | THREE.Material[]; castShadow: boolean; receiveShadow: boolean }> = []
  const disposables: THREE.Material[] = []

  if (preservePbr) {
    const clones = new Map<THREE.Material, THREE.Material>()
    const cloneMat = (mat: THREE.Material) => {
      let cloned = clones.get(mat)
      if (!cloned) {
        cloned = mat.clone()
        if (cloned instanceof THREE.MeshStandardMaterial || cloned instanceof THREE.MeshPhysicalMaterial) {
          if (cloned.envMapIntensity > 1) cloned.envMapIntensity = 0.85
        }
        clones.set(mat, cloned)
        disposables.push(cloned)
      }
      return cloned
    }
    for (const mesh of meshes) {
      saved.push({
        mesh,
        material: mesh.material,
        castShadow: mesh.castShadow,
        receiveShadow: mesh.receiveShadow,
      })
      mesh.material = Array.isArray(mesh.material) ? mesh.material.map(cloneMat) : cloneMat(mesh.material)
      mesh.castShadow = true
      mesh.receiveShadow = true
    }
  } else {
    const maquette = createStudioMaquetteMaterial(opts.slot, { overlayGhost, opacity: opts.opacity })
    disposables.push(maquette)
    for (const mesh of meshes) {
      saved.push({
        mesh,
        material: mesh.material,
        castShadow: mesh.castShadow,
        receiveShadow: mesh.receiveShadow,
      })
      mesh.material = maquette
      mesh.castShadow = !overlayGhost
      mesh.receiveShadow = !overlayGhost
    }
  }

  return () => {
    for (const entry of saved) {
      entry.mesh.material = entry.material
      entry.mesh.castShadow = entry.castShadow
      entry.mesh.receiveShadow = entry.receiveShadow
    }
    for (const [obj, visible] of hidden) obj.visible = visible
    for (const mat of disposables) mat.dispose()
  }
}
