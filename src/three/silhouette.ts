import * as THREE from 'three'
import type { Car } from '../data/cars'

/**
 * Silhueta genérica de "maquete de estúdio", gerada só a partir de medidas.
 * Não reproduz o desenho de nenhum modelo: sem grelhas, faróis, jantes ou logótipos.
 * Respeita exatamente o comprimento, a largura e a altura do catálogo.
 *
 * Perfil em coordenadas normalizadas: u = 0 (traseira) a 1 (frente), v = 0 (chão) a 1 (tejadilho).
 */
export type SilhouetteType = 'citadino' | 'berlina' | 'suv' | 'carrinha'

export const SILHOUETTE_LABELS: Record<SilhouetteType, string> = {
  citadino: 'Citadino',
  berlina: 'Berlina',
  suv: 'SUV',
  carrinha: 'Carrinha',
}

/** O tipo vem da carroçaria do catálogo; Coupé usa o perfil de berlina (não há um sexto perfil). */
export function silhouetteType(car: Pick<Car, 'bodyStyle' | 'segmento'>): SilhouetteType {
  switch (car.bodyStyle) {
    case 'SUV': return 'suv'
    case 'Hatchback': return 'citadino'
    case 'Estate': return 'carrinha'
    case 'Sedan':
    case 'Coupe': return 'berlina'
  }
  return car.segmento === 'SUV' ? 'suv' : car.segmento === 'Citadino' ? 'citadino' : 'berlina'
}

/**
 * Perfil lateral por tipo (u: 0 = traseira, 1 = frente; v: 0 = chão, 1 = tejadilho).
 * Segmentos direitos para distinguir capot, para-brisas, tejadilho e traseira.
 */
export const SIDE_PROFILES: Record<SilhouetteType, [number, number][]> = {
  citadino: [[0, 0.6], [0.055, 0.93], [0.13, 0.995], [0.56, 1], [0.72, 0.64], [0.93, 0.56], [1, 0.4]],
  berlina: [[0, 0.62], [0.04, 0.66], [0.18, 0.68], [0.36, 0.96], [0.58, 1], [0.75, 0.65], [0.94, 0.55], [1, 0.4]],
  suv: [[0, 0.62], [0.05, 0.95], [0.12, 0.995], [0.5, 1], [0.71, 0.68], [0.94, 0.6], [1, 0.44]],
  carrinha: [[0, 0.62], [0.035, 0.94], [0.09, 0.995], [0.6, 1], [0.74, 0.65], [0.94, 0.57], [1, 0.4]],
}

/** Zonas de vidro (em u): [janela traseira, janela dianteira] e [base do vidro traseiro, topo; base do para-brisas, topo]. */
const GLASS_ZONES: Record<SilhouetteType, { side: [number, number]; rear: [number, number]; front: [number, number] }> = {
  citadino: { side: [0.17, 0.66], rear: [0.02, 0.135], front: [0.56, 0.72] },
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
  /** Meia-largura da carroçaria a uma altura y (habitáculo mais estreito que a base). */
  const halfWidthAt = (u: number, y: number) => {
    const edge = Math.abs(2 * u - 1)
    const plan = 1 - 0.26 * THREE.MathUtils.smoothstep(edge, 0.68, 1) ** 1.4
    const taper = 1 - 0.2 * THREE.MathUtils.smoothstep(y / H, 0.52, 0.98)
    return (W / 2) * plan * taper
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

  // Tudo mate: nada reflete nem emite luz, para não haver brilho nem néon.
  const paint = new THREE.MeshStandardMaterial({ color, metalness: 0.05, roughness: 0.82 })
  const rubber = new THREE.MeshStandardMaterial({ color: '#17191c', roughness: 0.95 })
  const hubMaterial = new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(0.5), roughness: 0.85 })

  const group = new THREE.Group()
  group.add(new THREE.Mesh(body, paint))

  // Zona envidraçada: desenhada com linhas finas, recuada para dentro da carroçaria.
  const zones = GLASS_ZONES[type]
  const glassInset = 0.78
  const glassPts: [number, number, number][] = []
  const segment = (a: [number, number, number], b: [number, number, number]) => { glassPts.push(a, b) }
  for (const s of [-1, 1]) {
    const sideX = (u: number, y: number) => s * halfWidthAt(u, y) * glassInset
    const belt = 0.6 * H
    // Janela lateral: segue o tejadilho em cima e a linha de cintura em baixo.
    const steps = 18
    let prevTop: [number, number, number] | undefined
    let prevBottom: [number, number, number] | undefined
    for (let i = 0; i <= steps; i++) {
      const u = THREE.MathUtils.lerp(zones.side[0], zones.side[1], i / steps)
      const yTop = roof(u) - 0.055 * H
      const top: [number, number, number] = [sideX(u, yTop), yTop, zAt(u)]
      const bottom: [number, number, number] = [sideX(u, belt), belt, zAt(u)]
      if (prevTop) segment(prevTop, top)
      if (prevBottom) segment(prevBottom, bottom)
      prevTop = top
      prevBottom = bottom
    }
    if (prevTop && prevBottom) segment(prevTop, prevBottom)
    // Extremidade traseira e dianteira da janela lateral.
    segment([sideX(zones.side[0], belt), belt, zAt(zones.side[0])], [sideX(zones.side[0], roof(zones.side[0]) - 0.055 * H), roof(zones.side[0]) - 0.055 * H, zAt(zones.side[0])])
  }
  // Para-brisas e vidro traseiro: duas linhas transversais em cada vidro.
  const across = (u: number, lift: number) => {
    const y = roof(u) - lift * H
    const hw = halfWidthAt(u, y) * glassInset
    return segment([-hw, y, zAt(u)], [hw, y, zAt(u)])
  }
  across(zones.front[0], 0.02)
  across(zones.front[1], 0.02)
  across(zones.rear[0], 0.02)
  across(zones.rear[1], 0.02)
  const glassGeo = new THREE.BufferGeometry().setFromPoints(glassPts.map(([x, y, z]) => new THREE.Vector3(x, y, z)))
  const glassLines = new THREE.LineSegments(
    glassGeo,
    new THREE.LineBasicMaterial({ color: new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.3), transparent: true, opacity: 0.85, toneMapped: false }),
  )
  group.add(glassLines)

  // Rodas finas: um pneu e um disco simples, alinhadas com a largura e sem sobressair.
  const tyreWidth = 0.2
  const wheelX = W / 2 - tyreWidth / 2 - 0.02
  const tyre = new THREE.CylinderGeometry(radius, radius, tyreWidth, 40).rotateZ(Math.PI / 2)
  const hub = new THREE.CylinderGeometry(radius * 0.58, radius * 0.58, tyreWidth + 0.004, 32).rotateZ(Math.PI / 2)
  for (const x of [-1, 1]) {
    for (const s of [-1, 1]) {
      for (const [geometry, material] of [[tyre, rubber], [hub, hubMaterial]] as const) {
        const mesh = new THREE.Mesh(geometry, material)
        mesh.position.set(x * wheelX, radius, s * axle)
        group.add(mesh)
      }
    }
  }

  return group
}
