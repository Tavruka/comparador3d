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
 * Citadino e berlina usam segmentos direitos: capot, para-brisas, tejadilho e traseira ficam marcados.
 * SUV e carrinha mantêm, para já, o perfil suave antigo.
 */
export const SIDE_PROFILES: Record<SilhouetteType, [number, number][]> = {
  citadino: [[0, 0.6], [0.055, 0.93], [0.13, 0.995], [0.56, 1], [0.72, 0.64], [0.93, 0.56], [1, 0.4]],
  berlina: [[0, 0.62], [0.04, 0.66], [0.18, 0.68], [0.36, 0.96], [0.58, 1], [0.75, 0.65], [0.94, 0.55], [1, 0.4]],
  suv: [[0, 0.58], [0.05, 0.9], [0.14, 0.99], [0.34, 1], [0.55, 0.97], [0.71, 0.68], [0.95, 0.55], [1, 0.42]],
  carrinha: [[0, 0.6], [0.03, 0.93], [0.1, 0.99], [0.34, 1], [0.58, 0.97], [0.73, 0.68], [0.95, 0.54], [1, 0.4]],
}

/** Perfis já convertidos em carroçaria nova (segmentos direitos). */
const CRISP_TYPES: ReadonlySet<SilhouetteType> = new Set(['citadino', 'berlina'])

/** Limites (em u) dos vidros: óculo traseiro e para-brisas. Só se usam no perfil suave antigo. */
const GLASS: Record<SilhouetteType, [number, number, number, number]> = {
  suv: [0.06, 0.13, 0.55, 0.71],
  berlina: [0.2, 0.33, 0.6, 0.75],
  citadino: [0.07, 0.17, 0.52, 0.73],
  carrinha: [0.05, 0.11, 0.57, 0.73],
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
  const crisp = CRISP_TYPES.has(type)
  const L = car.dimensoes_mm.comprimento / 1000
  const W = car.dimensoes_mm.largura / 1000
  const H = car.dimensoes_mm.altura / 1000
  const radius = Math.min(H * 0.22, 0.36)
  const floor = radius * 0.62
  // Entre eixos real quando é conhecido; senão, uma proporção típica (assinalada na interface).
  const axle = (car.dimensoes_mm.distancia_eixos ?? L * 1000 * DEFAULT_WHEELBASE_RATIO) / 2000

  // Perfil lateral: segmentos direitos no citadino e na berlina; curva suave nos restantes.
  const points = SIDE_PROFILES[type]
  const smooth = new THREE.SplineCurve(points.map(([u, v]) => new THREE.Vector2(u, v)))
  const samples = smooth.getPoints(200)
  const linearTop = crisp ? linearProfile(points) : null
  const roof = (u: number) => {
    if (linearTop) return linearTop(u) * H
    const i = Math.max(1, samples.findIndex((p) => p.x >= u))
    const [p, q] = [samples[i - 1], samples[i]]
    return Math.min(1, THREE.MathUtils.mapLinear(u, p.x, q.x, p.y, q.y)) * H
  }
  /** Fundo da carroçaria, com as duas cavas das rodas. */
  const sill = (z: number) => {
    const arch = radius * 1.16
    const d = Math.min(Math.abs(z - axle), Math.abs(z + axle))
    return d < arch ? Math.max(floor, radius + Math.sqrt(arch * arch - d * d)) : floor
  }

  // "Loft" de secções: o perfil lateral é extrudido com largura variável (planta e tejadilho).
  const SLICES = 220
  const RING = 64
  const vertices: number[] = []
  const paintIndex: number[] = []
  const glassIndex: number[] = []
  // Secção quase retangular (superelipse): laterais direitas, cantos redondos.
  const exponent = crisp ? 2 / 4.5 : 0.5
  const power = (v: number) => Math.sign(v) * Math.abs(v) ** exponent
  for (let i = 0; i <= SLICES; i++) {
    const u = i / SLICES
    const z = (u - 0.5) * L
    const edge = Math.abs(2 * u - 1)
    // Planta: mais estreito na frente e na traseira, com cantos redondos.
    const round = crisp
      ? 1 - 0.26 * THREE.MathUtils.smoothstep(edge, 0.68, 1) ** 1.4
      : Math.max(0.02, 1 - edge ** 14) ** 0.3
    const top = roof(u)
    const bottom = Math.min(sill(z), top - 0.08)
    const mid = (top + bottom) / 2
    // Nas formas novas a altura não encolhe nas pontas: só a largura (planta) fecha o carro.
    const halfHeight = ((top - bottom) / 2) * (crisp ? 1 : round)
    const halfWidth = (W / 2) * round
    for (let j = 0; j < RING; j++) {
      const a = (j / RING) * Math.PI * 2
      const y = mid + halfHeight * power(Math.sin(a))
      // Estreita o habitáculo em direção ao tejadilho (tumblehome).
      const taper = crisp
        ? 1 - 0.2 * THREE.MathUtils.smoothstep(y / H, 0.52, 0.98)
        : 1 - 0.2 * THREE.MathUtils.smoothstep(y / H, 0.55, 1)
      vertices.push(halfWidth * power(Math.cos(a)) * taper, y, z)
    }
  }
  const [rear0, rear1, front0, front1] = GLASS[type]
  for (let i = 0; i < SLICES; i++) {
    for (let j = 0; j < RING; j++) {
      const a = i * RING + j
      const b = i * RING + ((j + 1) % RING)
      const c = a + RING
      const d = b + RING
      const u = (i + 0.5) / SLICES
      if (crisp) {
        // Zona envidraçada entra no passo seguinte; para já, carroçaria inteira.
        paintIndex.push(a, b, c, b, d, c)
        continue
      }
      // Decidido pelo ângulo do anel: o limite acompanha a superfície, sem "escadas".
      const s = Math.sin(((j + 0.5) / RING) * Math.PI * 2)
      const side = s > 0.22 && s < 0.8 && u > rear0 + 0.04 && u < front1 - 0.04 - Math.max(0, s - 0.22) * 0.15
      const screen = s >= 0.8 && ((u > front0 && u < front1) || (u > rear0 && u < rear1))
      ;(side || screen ? glassIndex : paintIndex).push(a, b, c, b, d, c)
    }
  }
  // Fecha as duas extremidades.
  for (const end of [0, SLICES]) {
    const center = vertices.length / 3
    const u = end / SLICES
    const first = end * RING
    let y = 0
    for (let j = 0; j < RING; j++) y += vertices[(first + j) * 3 + 1] / RING
    vertices.push(0, y, (u - 0.5) * L)
    for (let j = 0; j < RING; j++) {
      const a = first + j
      const b = first + ((j + 1) % RING)
      if (end === 0) paintIndex.push(center, b, a)
      else paintIndex.push(center, a, b)
    }
  }

  const body = new THREE.BufferGeometry()
  body.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
  body.setIndex(crisp ? paintIndex : [...paintIndex, ...glassIndex])
  body.addGroup(0, paintIndex.length, 0)
  if (!crisp) body.addGroup(paintIndex.length, glassIndex.length, 1)
  body.computeVertexNormals()

  // Tudo mate: nada reflete nem emite luz, para não haver brilho nem néon.
  const paint = new THREE.MeshStandardMaterial({ color, metalness: 0.05, roughness: 0.82 })
  const glass = new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(0.22), metalness: 0, roughness: 0.6 })
  const rubber = new THREE.MeshStandardMaterial({ color: '#17191c', roughness: 0.95 })
  const hubMaterial = new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(0.5), roughness: 0.85 })

  const group = new THREE.Group()
  group.add(new THREE.Mesh(body, crisp ? paint : [paint, glass]))

  // Rodas lisas: um pneu e um disco, sem desenho de jante.
  const tyre = new THREE.CylinderGeometry(radius, radius, 0.23, 40).rotateZ(Math.PI / 2)
  const hub = new THREE.CylinderGeometry(radius * 0.62, radius * 0.62, 0.236, 32).rotateZ(Math.PI / 2)
  for (const x of [-1, 1]) {
    for (const s of [-1, 1]) {
      for (const [geometry, material] of [[tyre, rubber], [hub, hubMaterial]] as const) {
        const mesh = new THREE.Mesh(geometry, material)
        mesh.position.set(x * (W / 2 - 0.13), radius, s * axle)
        group.add(mesh)
      }
    }
  }

  return group
}
