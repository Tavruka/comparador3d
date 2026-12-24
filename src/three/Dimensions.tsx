import { useEffect, useMemo } from 'react'
import { Html, Line } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { num } from '../lib/format'
import { MEASURE_STATUS_META, measureStatus } from '../lib/measureStatus'
import { SLOT_COLORS, type CameraView, type Slot } from '../lib/theme'
import type { Car, MeasureKey } from '../data/cars'
import type { Placement } from './sceneLayout'

type Point = [number, number, number]

/** Cotas que fazem sentido ver em cada vista (as outras ficam de perfil e não se veem). */
export const VIEW_DIMENSIONS: Record<CameraView, MeasureKey[]> = {
  lateral: ['comprimento', 'altura', 'distancia_eixos'],
  frente: ['largura', 'altura'],
  topo: ['comprimento', 'largura', 'distancia_eixos'],
  '3d': ['comprimento', 'largura', 'altura', 'distancia_eixos'],
}

/** Cotas iniciais por vista; o utilizador pode escolher outras no menu "Mais". */
export const DEFAULT_DIMENSIONS: Record<CameraView, MeasureKey[]> = {
  lateral: ['comprimento'],
  frente: ['largura', 'altura'],
  topo: ['comprimento', 'largura'],
  '3d': ['comprimento', 'largura', 'altura'],
}

export const MEASURE_LABELS: Record<MeasureKey, string> = {
  comprimento: 'Comprimento',
  largura: 'Largura',
  altura: 'Altura',
  distancia_eixos: 'Entre eixos',
}

const SHORT: Record<MeasureKey, string> = {
  comprimento: 'C',
  largura: 'L',
  altura: 'A',
  distancia_eixos: 'EE',
}

interface DimensionsProps {
  car: Car
  slot: Slot
  color: string
  view: CameraView
  placement: Placement
  keys: MeasureKey[]
  /** Lado do carro onde ficam as linhas: A à esquerda, B à direita (evita sobreposição). */
  side: -1 | 1
  light: boolean
}

interface Item {
  key: MeasureKey
  label: string
  value: string
  title: string
  priority: number
  from: Point
  to: Point
  tick: Point
  labelAt: Point
}

/** Cotas de um carro, nas coordenadas do mundo (posição do carro já incluída). */
export default function Dimensions({ car, slot, color, view, placement, keys, side, light }: DimensionsProps) {
  const m = useMemo(() => {
    const l = car.dimensoes_mm.comprimento / 1000
    const w = car.dimensoes_mm.largura / 1000
    const h = car.dimensoes_mm.altura / 1000
    const wb = car.dimensoes_mm.distancia_eixos !== undefined ? car.dimensoes_mm.distancia_eixos / 1000 : undefined
    return { l, w, h, wb }
  }, [car])

  const { x: ox, y: oy, z: oz } = placement
  const stroke = useMemo(() => new THREE.Color(color).multiplyScalar(light ? 0.4 : 1), [color, light])
  const p = (x: number, y: number, z: number): Point => [ox + x, oy + y, oz + z]
  const items: Item[] = []

  const add = (key: MeasureKey, from: Point, to: Point, tick: Point, labelAt: Point, compactValue: string, priority = 1) => {
    if (car.dimensoes_mm[key] === undefined && key !== 'comprimento') return
    const status = MEASURE_STATUS_META[measureStatus(car, key)]
    items.push({
      key,
      label: SHORT[key],
      value: compactValue,
      title: `${MEASURE_LABELS[key]} · ${status.label}`,
      priority,
      from,
      to,
      tick,
      labelAt,
    })
  }

  // Posição da etiqueta ao longo da linha: A e B usam pontos diferentes para não colidirem.
  const along = (t: number) => (side < 0 ? 0.24 + (t - 0.5) * 0.3 : 0.76 + (t - 0.5) * 0.3)

  if (view === 'lateral' || view === 'topo' || view === '3d') {
    if (keys.includes('comprimento')) {
      const x = side * (m.w / 2 + 0.4)
      const y = 0.05
      const from = p(x, y, -m.l / 2)
      const to = p(x, y, m.l / 2)
      const t = along(0.5)
      add('comprimento', from, to, [0.09, 0, 0], p(x, y, -m.l / 2 + m.l * t), `${num(car.dimensoes_mm.comprimento)} mm`)
    }
  }

  if (view === 'frente' || view === 'topo' || view === '3d') {
    if (keys.includes('largura')) {
      const z = view === 'frente' ? m.l / 2 + 0.36 : -m.l / 2 - 0.36
      const y = 0.05
      const from = p(-m.w / 2, y, z)
      const to = p(m.w / 2, y, z)
      const lx = side * m.w * 0.22
      add('largura', from, to, [0, 0, 0.09], p(lx, y, z), `${num(car.dimensoes_mm.largura)} mm`)
    }
  }

  if (view === 'lateral' || view === 'frente' || view === '3d') {
    if (keys.includes('altura')) {
      let x: number
      let z: number
      if (view === 'lateral') {
        x = side * (m.w / 2 + 0.4)
        z = -m.l / 2 - 0.28
      } else if (view === 'frente') {
        x = side * (m.w / 2 + 0.38)
        z = m.l / 2 + 0.08
      } else {
        x = side * (m.w / 2 + 0.4)
        z = -m.l / 2 - 0.28
      }
      const from = p(x, 0, z)
      const to = p(x, m.h, z)
      const ly = m.h * (side < 0 ? 0.42 : 0.72)
      add('altura', from, to, [0.09, 0, 0], p(x, ly, z), `${num(car.dimensoes_mm.altura)} mm`)
    }
  }

  if ((view === 'lateral' || view === 'topo' || view === '3d') && m.wb) {
    if (keys.includes('distancia_eixos')) {
      const x = side * (m.w / 2 + (view === 'lateral' || view === '3d' ? 0.68 : 0.72))
      const y = 0.05
      const from = p(x, y, -m.wb / 2)
      const to = p(x, y, m.wb / 2)
      const t = along(0.5)
      add('distancia_eixos', from, to, [0.09, 0, 0], p(x, y, -m.wb / 2 + m.wb * t), `${num(car.dimensoes_mm.distancia_eixos!)} mm`, 2)
    }
  }

  const line = { color: stroke, lineWidth: 1, depthTest: false, toneMapped: false, transparent: true, opacity: 0.9, renderOrder: 10 } as const

  return (
    <group>
      {items.map((item) => {
        const { from, to, tick } = item
        const cap = (q: Point): Point[] => [
          [q[0] - tick[0], q[1] - tick[1], q[2] - tick[2]],
          [q[0] + tick[0], q[1] + tick[1], q[2] + tick[2]],
        ]
        return (
          <group key={item.key}>
            <Line points={[from, to]} {...line} />
            <Line points={cap(from)} {...line} lineWidth={1.4} />
            <Line points={cap(to)} {...line} lineWidth={1.4} />
            <Html position={item.labelAt} center zIndexRange={[8, 0]} style={{ pointerEvents: 'none' }}>
              <span
                className="cota inline-flex items-center gap-1.5"
                data-cota={item.key}
                data-slot={slot}
                data-priority={item.priority}
                style={{ borderLeftColor: SLOT_COLORS[slot] }}
                title={item.title}
              >
                <span className="opacity-60">{item.label}</span>
                <span className="num font-semibold">{item.value}</span>
              </span>
            </Html>
          </group>
        )
      })}
    </group>
  )
}

/**
 * Testa colisões entre etiquetas e limites do canvas.
 * Mantém as primárias (comprimento, largura, altura); oculta as secundárias que choquem ou fiquem cortadas.
 */
export function LabelGuard({ active }: { active: boolean }) {
  const gl = useThree((s) => s.gl)

  useEffect(() => {
    if (!active) return
    // O drei Html acrescenta as etiquetas acima do canvas (fora do wrapper interno).
    const host = gl.domElement.parentElement?.parentElement ?? gl.domElement.parentElement
    if (!host) return
    const run = () => {
      const hostRect = host.getBoundingClientRect()
      const nodes = Array.from(host.querySelectorAll<HTMLElement>('[data-cota]'))
      const kept: DOMRect[] = []
      const sorted = nodes
        .map((el) => ({ el, priority: Number(el.dataset.priority ?? 1) }))
        .sort((a, b) => a.priority - b.priority)
      for (const { el } of sorted) {
        el.style.visibility = 'visible'
        const rect = el.getBoundingClientRect()
        if (rect.width === 0 || rect.height === 0) continue
        const margin = 6
        const outside =
          rect.left < hostRect.left + margin ||
          rect.right > hostRect.right - margin ||
          rect.top < hostRect.top + margin ||
          rect.bottom > hostRect.bottom - margin
        const clash = kept.some(
          (k) => rect.left < k.right + 4 && rect.right > k.left - 4 && rect.top < k.bottom + 4 && rect.bottom > k.top - 4,
        )
        if (outside || clash) {
          el.style.visibility = 'hidden'
          el.dataset.culled = '1'
        } else {
          delete el.dataset.culled
          kept.push(rect)
        }
      }
    }
    run()
    const timer = window.setInterval(run, 160)
    return () => window.clearInterval(timer)
  }, [active, gl])

  return null
}
