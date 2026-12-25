import * as THREE from 'three'
import type { Car } from '../data/cars'
import { vehicleType } from '../lib/vehicleType'

/**
 * Silhueta genérica de "maquete de estúdio", gerada só a partir de medidas.
 * Não reproduz o desenho de nenhum modelo: sem grelhas, faróis, jantes ou logótipos.
 * Respeita exatamente o comprimento, a largura e a altura do catálogo.
 *
 * Perfil em coordenadas normalizadas: u = 0 (traseira) a 1 (frente), v = 0 (chão) a 1 (tejadilho).
 */
export type SilhouetteType = 'citadino' | 'compacto' | 'berlina' | 'carrinha' | 'suv' | 'coupe'

export const SILHOUETTE_LABELS: Record<SilhouetteType, string> = {
  citadino: 'Citadino',
  compacto: 'Compacto',
  coupe: 'Coupé',
  berlina: 'Berlina',
  suv: 'SUV',
  carrinha: 'Carrinha',
}

/** A silhueta segue o mesmo tipo usado nos filtros. */
export function silhouetteType(car: Pick<Car, 'bodyStyle' | 'segmento'> & { dimensoes_mm: Pick<Car['dimensoes_mm'], 'comprimento'> }): SilhouetteType {
  return vehicleType(car)
}

/**
 * Perfil lateral por tipo (u: 0 = traseira, 1 = frente; v: 0 = chão, 1 = tejadilho).
 * Segmentos direitos para distinguir capot, para-brisas, tejadilho e traseira.
 */
export const SIDE_PROFILES: Record<SilhouetteType, [number, number][]> = {
  citadino: [[0, 0.6], [0.055, 0.93], [0.13, 0.995], [0.56, 1], [0.72, 0.64], [0.93, 0.56], [1, 0.4]],
  compacto: [[0, 0.58], [0.05, 0.86], [0.16, 0.98], [0.4, 1], [0.54, 0.98], [0.73, 0.65], [0.93, 0.56], [1, 0.4]],
  coupe: [[0, 0.6], [0.05, 0.69], [0.14, 0.74], [0.4, 0.98], [0.55, 1], [0.73, 0.68], [0.95, 0.53], [1, 0.38]],
  berlina: [[0, 0.62], [0.04, 0.66], [0.18, 0.68], [0.36, 0.96], [0.58, 1], [0.75, 0.65], [0.94, 0.55], [1, 0.4]],
  suv: [[0, 0.62], [0.05, 0.95], [0.12, 0.995], [0.5, 1], [0.71, 0.68], [0.94, 0.6], [1, 0.44]],
  carrinha: [[0, 0.62], [0.035, 0.94], [0.09, 0.995], [0.6, 1], [0.74, 0.65], [0.94, 0.57], [1, 0.4]],
}

/** Zonas de vidro (em u): [janela traseira, janela dianteira] e [base do vidro traseiro, topo; base do para-brisas, topo]. */
const GLASS_ZONES: Record<SilhouetteType, { side: [number, number]; rear: [number, number]; front: [number, number] }> = {
  citadino: { side: [0.17, 0.66], rear: [0.02, 0.135], front: [0.56, 0.72] },
  compacto: { side: [0.17, 0.67], rear: [0.05, 0.16], front: [0.54, 0.73] },
  coupe: { side: [0.24, 0.69], rear: [0.14, 0.4], front: [0.55, 0.73] },
  berlina: { side: [0.2, 0.71], rear: [0.18, 0.36], front: [0.58, 0.75] },
  suv: { side: [0.15, 0.65], rear: [0.02, 0.125], front: [0.5, 0.71] },
  carrinha: { side: [0.14, 0.69], rear: [0.02, 0.1], front: [0.6, 0.74] },
}

/** Entre eixos assumido (fração do comprimento) quando o catálogo não o tem. */
export const DEFAULT_WHEELBASE_RATIO = 0.6

/** Altura do perfil (v) num dado u, por interpolação linear entre os pontos. */
function linearProfile(pts: [number, number][]) {
  return (u: number) => {
    if (u <= pts[0][0]) return pts[0][1]
    for (let i = 1; i < pts.length; i++) {
      const [u1, v1] = pts[i]
      if (u <= u1) {
        const [u0, v0] = pts[i - 1]
        return THREE.MathUtils.mapLinear(u, u0, u1, v0, v1)
      }
    }
    return pts[pts.length - 1][1]
  }
}

export function buildSilhouette(car: Car, color: string): THREE.Group {
  const type = silhouetteType(car)
  const L = car.dimensoes_mm.comprimento / 1000
  const W = car.dimensoes_mm.largura / 1000
  const H = car.dimensoes_mm.altura / 1000
  const radius = Math.min(H * 0.22, 0.37)
  const floor = radius * 0.62
  // Entre eixos real quando é conhecido; senão, uma proporção típica (assinalada na interface).
  const axle = (car.dimensoes_mm.distancia_eixos ?? L * 1000 * DEFAULT_WHEELBASE_RATIO) / 2000

  // Perfil lateral por segmentos direitos.
  const points = SIDE_PROFILES[type]
  const topAt = linearProfile(points)
  const roof = (u: number) => topAt(u) * H
  const zAt = (u: number) => (u - 0.5) * L
  /** Fundo da carroçaria, com as duas cavas das rodas. */
  const sill = (z: number) => {
    const arch = radius * 1.14
    const d = Math.min(Math.abs(z - axle), Math.abs(z + axle))
    return d < arch ? Math.max(floor, radius + Math.sqrt(arch * arch - d * d)) : floor
  }
  // "Loft" de secções: o perfil lateral é extrudido com largura variável (planta e tejadilho).
  const SLICES = 220
  const RING = 64
  const vertices: number[] = []
  const index: number[] = []
  // Secção quase retangular (superelipse): laterais direitas, cantos redondos.
  const power = (v: number) => Math.sign(v) * Math.abs(v) ** (2 / 4.5)
  for (let i = 0; i <= SLICES; i++) {
    const u = i / SLICES
    const z = zAt(u)
    const edge = Math.abs(2 * u - 1)
    // Planta: mais estreito na frente e na traseira, com cantos redondos.
    const round = 1 - 0.26 * THREE.MathUtils.smoothstep(edge, 0.68, 1) ** 1.4
    const top = roof(u)
    const bottom = Math.min(sill(z), top - 0.08)
    const mid = (top + bottom) / 2
    const halfHeight = (top - bottom) / 2
    for (let j = 0; j < RING; j++) {
      const a = (j / RING) * Math.PI * 2
      const y = mid + halfHeight * power(Math.sin(a))
      const taper = 1 - 0.2 * THREE.MathUtils.smoothstep(y / H, 0.52, 0.98)
      vertices.push((W / 2) * round * power(Math.cos(a)) * taper, y, z)
    }
  }
  for (let i = 0; i < SLICES; i++) {
    for (let j = 0; j < RING; j++) {
      const a = i * RING + j
      const b = i * RING + ((j + 1) % RING)
      const c = a + RING
      const d = b + RING
      index.push(a, b, c, b, d, c)
    }
  }
  // Fecha as duas extremidades.
  for (const end of [0, SLICES]) {
    const center = vertices.length / 3
    const u = end / SLICES
    const first = end * RING
    let y = 0
    for (let j = 0; j < RING; j++) y += vertices[(first + j) * 3 + 1] / RING
    vertices.push(0, y, zAt(u))
    for (let j = 0; j < RING; j++) {
      const a = first + j
      const b = first + ((j + 1) % RING)
      if (end === 0) index.push(center, b, a)
      else index.push(center, a, b)
    }
  }

  const body = new THREE.BufferGeometry()
  body.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
  body.setIndex(index)
  body.computeVertexNormals()

  // Mate, com pouco brilho: lê-se o volume sem parecer a pintura de um modelo real.
  const paint = new THREE.MeshStandardMaterial({ color, metalness: 0.25, roughness: 0.48 })
  const glass = new THREE.MeshStandardMaterial({ color: '#0d141d', metalness: 0.5, roughness: 0.16, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 })
  const rubber = new THREE.MeshStandardMaterial({ color: '#101113', roughness: 0.9 })
  const rim = new THREE.MeshStandardMaterial({ color: '#aeb4bd', metalness: 0.7, roughness: 0.35 })

  const group = new THREE.Group()
  group.add(new THREE.Mesh(body, paint))

  /** Meia-largura exata da secção (superelipse) a uma altura y, para assentar os vidros. */
  const surfaceX = (u: number, y: number) => {
    const top = roof(u)
    const bottom = Math.min(sill(zAt(u)), top - 0.08)
    const s = Math.min(1, Math.abs((y - (top + bottom) / 2) / ((top - bottom) / 2)))
    const cos = Math.sqrt(Math.max(0, 1 - s ** 4.5))
    const edge = Math.abs(2 * u - 1)
    const round = 1 - 0.26 * THREE.MathUtils.smoothstep(edge, 0.68, 1) ** 1.4
    const taper = 1 - 0.2 * THREE.MathUtils.smoothstep(y / H, 0.52, 0.98)
    return (W / 2) * round * power(cos) * taper
  }

  /** Painel de vidro em grelha, para acompanhar a curvatura da carroçaria sem a atravessar. */
  const panel = (at: (t: number, k: number) => THREE.Vector3) => {
    const COLS = 40
    const ROWS = 14
    const points: number[] = []
    const faces: number[] = []
    for (let i = 0; i <= COLS; i++) {
      for (let k = 0; k <= ROWS; k++) {
        const p = at(i / COLS, k / ROWS)
        points.push(p.x, p.y, p.z)
        if (i < COLS && k < ROWS) {
          const a = i * (ROWS + 1) + k
          const b = a + ROWS + 1
          faces.push(a, a + 1, b, a + 1, b + 1, b)
        }
      }
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
    geometry.setIndex(faces)
    geometry.computeVertexNormals()
    group.add(new THREE.Mesh(geometry, glass))
  }

  const zones = GLASS_ZONES[type]
  const belt = 0.64 * H
  for (const s of [-1, 1]) {
    panel((t, k) => {
      const u = THREE.MathUtils.lerp(zones.side[0], zones.side[1], t)
      const y = THREE.MathUtils.lerp(belt, Math.max(belt, roof(u) - 0.085 * H), k)
      return new THREE.Vector3(s * (surfaceX(u, y) + 0.012), y, zAt(u))
    })
  }
  for (const [from, to] of [zones.front, zones.rear]) {
    panel((t, k) => {
      const u = THREE.MathUtils.lerp(from, to, t)
      // Segue o arredondado do topo: mais baixo junto às laterais.
      const half = surfaceX(u, roof(u) - 0.05 * H) * 0.92
      const x = THREE.MathUtils.lerp(-half, half, k)
      const top = roof(u)
      const bottom = Math.min(sill(zAt(u)), top - 0.08)
      const full = surfaceX(u, (top + bottom) / 2)
      const across = Math.min(1, Math.abs(x) / full)
      const y = (top + bottom) / 2 + ((top - bottom) / 2) * (1 - across ** 4.5) ** (1 / 4.5)
      return new THREE.Vector3(x, y + 0.012, zAt(u))
    })
  }

  // Rodas: pneu, jante em anel e cubo.
  const tyreWidth = 0.22
  const wheelX = W / 2 - tyreWidth / 2
  const tyre = new THREE.CylinderGeometry(radius, radius, tyreWidth, 48).rotateZ(Math.PI / 2)
  const ring = new THREE.TorusGeometry(radius * 0.6, radius * 0.07, 10, 48).rotateY(Math.PI / 2)
  const hub = new THREE.CylinderGeometry(radius * 0.18, radius * 0.18, 0.03, 24).rotateZ(Math.PI / 2)
  for (const x of [-1, 1]) {
    for (const s of [-1, 1]) {
      for (const [geometry, material, offset] of [[tyre, rubber, 0], [ring, rim, tyreWidth / 2], [hub, rim, tyreWidth / 2]] as const) {
        const mesh = new THREE.Mesh(geometry, material)
        mesh.position.set(x * (wheelX + offset), radius, s * axle)
        group.add(mesh)
      }
    }
  }

  // Contorno: só aparece no modo "outline" (carro B na sobreposição).
  const outline: THREE.Vector3[] = []
  const line = (x: number, pts: [number, number][]) => {
    for (let i = 1; i < pts.length; i++) outline.push(new THREE.Vector3(x, pts[i - 1][1], pts[i - 1][0]), new THREE.Vector3(x, pts[i][1], pts[i][0]))
  }
  for (const s of [-1, 1]) {
    const x = s * (W / 2)
    const upper = points.map(([u, v]) => [zAt(u), v * H] as [number, number])
    const lower = Array.from({ length: 121 }, (_, i) => {
      const z = zAt(i / 120)
      return [z, Math.min(sill(z), roof(i / 120) - 0.08)] as [number, number]
    })
    line(x, upper)
    line(x, lower)
    line(x, [upper[0], lower[0]])
    line(x, [upper[upper.length - 1], lower[lower.length - 1]])
    for (const z of [-axle, axle]) {
      line(x, Array.from({ length: 41 }, (_, i) => [z + radius * Math.cos((i / 20) * Math.PI), radius + radius * Math.sin((i / 20) * Math.PI)] as [number, number]))
    }
  }
  for (const [u, v] of points) outline.push(new THREE.Vector3(-W / 2, v * H, zAt(u)), new THREE.Vector3(W / 2, v * H, zAt(u)))
  const contour = new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints(outline),
    new THREE.LineBasicMaterial({ color, transparent: true, depthTest: false, toneMapped: false }),
  )
  contour.name = 'contorno'
  contour.visible = false
  group.add(contour)

  // Sombra de contacto suave, para o carro assentar no chão.
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(W * 1.5, L * 1.2).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying vec2 vUv; void main(){ float d = length((vUv - 0.5) * 2.0); gl_FragColor = vec4(0.0, 0.0, 0.0, 0.7 * (1.0 - smoothstep(0.3, 1.0, d))); }',
    }),
  )
  shadow.name = 'sombra'
  shadow.position.y = 0.004
  group.add(shadow)

  return group
}
