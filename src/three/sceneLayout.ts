import type { CameraView } from '../lib/theme'

export type OverlayAlign = 'center' | 'front' | 'frontAxle'

export interface CarSize {
  length: number
  width: number
  height: number
  wheelbase?: number
}

export interface Placement {
  x: number
  y: number
  z: number
}

export interface SceneBounds {
  xMin: number
  xMax: number
  yMin: number
  yMax: number
  zMin: number
  zMax: number
}

export interface SceneLayout {
  a: Placement
  b: Placement
  /** Na lateral separada os carros ficam em filas, um acima do outro. */
  rows: boolean
  /** z da guia vertical que alinha as extremidades dianteiras (só em filas). */
  guideZ?: number
  bounds: SceneBounds
}

interface LayoutOptions {
  mode: 'single' | 'side' | 'overlay'
  view: CameraView
  a: CarSize
  b: CarSize
  align: OverlayAlign
  garage: boolean
  bay?: { length: number; width: number }
  cinema: boolean
}

const ZERO: Placement = { x: 0, y: 0, z: 0 }

/**
 * Posições dos dois carros e limites do conjunto, em metros.
 * A mesma função serve a cena, as cotas e a câmara: todos usam a mesma escala.
 */
export function computeLayout({ mode, view, a, b, align, garage, bay, cinema }: LayoutOptions): SceneLayout {
  const single = mode === 'single'
  const overlay = mode === 'overlay'
  const effectiveView = cinema ? '3d' : view

  // Lateral separada: filas, frente alinhada na mesma guia vertical (z = +maxL/2).
  const rows = !single && !overlay && effectiveView === 'lateral' && !garage
  if (rows) {
    const maxL = Math.max(a.length, b.length)
    const front = maxL / 2
    const gap = 0.75
    const aP: Placement = { x: 0, y: 0, z: front - a.length / 2 }
    const bP: Placement = { x: 0, y: Math.max(a.height, b.height) + gap, z: front - b.length / 2 }
    return { a: aP, b: bP, rows: true, guideZ: front, bounds: boundsOf(aP, a, bP, b) }
  }

  if (overlay) {
    let dz = 0
    if (align === 'front') dz = (a.length - b.length) / 2
    else if (align === 'frontAxle' && a.wheelbase && b.wheelbase) dz = (a.wheelbase - b.wheelbase) / 2
    const bP: Placement = { x: 0, y: 0, z: dz }
    return { a: { ...ZERO }, b: bP, rows: false, bounds: boundsOf(ZERO, a, bP, b) }
  }

  if (single) {
    return { a: { ...ZERO }, b: { ...ZERO }, rows: false, bounds: boundsOf(ZERO, a, ZERO, a) }
  }

  // Lado a lado: A à esquerda, B à direita, com um corredor para cotas e etiquetas.
  const gap = 0.95
  let ax: number
  let bx: number
  if (garage && bay) {
    ax = -bay.width / 2
    bx = bay.width / 2
  } else {
    const maxW = Math.max(a.width, b.width)
    ax = -(maxW / 2 + gap / 2)
    bx = maxW / 2 + gap / 2
  }
  const aP: Placement = { x: ax, y: 0, z: 0 }
  const bP: Placement = { x: bx, y: 0, z: 0 }
  return { a: aP, b: bP, rows: false, bounds: boundsOf(aP, a, bP, b) }
}

function boundsOf(aP: Placement, a: CarSize, bP: Placement, b: CarSize): SceneBounds {
  // Margem extra para as linhas e etiquetas das cotas, fora da carroçaria.
  const padX = 0.95
  const padZ = 0.85
  const padTop = 0.55
  const padBottom = 0.25
  const xMin = Math.min(aP.x - a.width / 2, bP.x - b.width / 2) - padX
  const xMax = Math.max(aP.x + a.width / 2, bP.x + b.width / 2) + padX
  const zMin = Math.min(aP.z - a.length / 2, bP.z - b.length / 2) - padZ
  const zMax = Math.max(aP.z + a.length / 2, bP.z + b.length / 2) + padZ
  const yMax = Math.max(aP.y + a.height, bP.y + b.height) + padTop
  return { xMin, xMax, yMin: -padBottom, yMax, zMin, zMax }
}
