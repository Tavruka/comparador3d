import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html, Line } from '@react-three/drei'
import * as THREE from 'three'
import { num, signed } from '../lib/format'
import type { CameraView } from '../lib/theme'
import type { Dimensoes } from '../data/cars'

type Point = [number, number, number]

/** Distância das cotas à bounding box (m). */
const OFFSET = 0.3
/** Separação entre linhas paralelas (m). */
const STEP = 0.32

interface DimensionsProps {
  dims: Dimensoes
  /** Dimensões da malha carregada: se for maior que o catálogo (espelhos), as cotas afastam-se mais. */
  mesh?: { comprimento: number; largura: number; altura: number }
  compareTo?: Dimensoes
  color: string
  view: CameraView
  /** -1 = carro A (esquerda), 1 = carro B (direita). */
  side: 1 | -1
  /** Segunda "faixa" de cotas, na sobreposição. */
  outerLane: boolean
  ceiling: number
  lightBackground: boolean
}

interface Item {
  key: string
  name: string
  value: number
  delta?: number
  from: Point
  to: Point
  tick: Point
  /** Posição da etiqueta ao longo da linha (0 a 1). */
  t: number
  extensions?: [Point, Point][]
}

/** Lados virados para a câmara, no referencial do próprio carro (acompanha a rotação). */
function useFacing(ref: React.RefObject<THREE.Group | null>) {
  const [facing, setFacing] = useState({ x: 1, z: 1, cos: 0.75, sin: 0.66 })
  const local = useMemo(() => new THREE.Vector3(), [])
  useFrame(({ camera }) => {
    if (!ref.current) return
    ref.current.worldToLocal(local.copy(camera.position))
    const length = Math.hypot(local.x, local.z)
    if (length < 0.5) return // vista de topo: mantém os lados atuais
    const sin = local.x / length
    const cos = local.z / length
    // Zona morta para não saltar quando a câmara está de perfil.
    const x = Math.abs(sin) > 0.08 ? Math.sign(sin) : facing.x
    const z = Math.abs(cos) > 0.08 ? Math.sign(cos) : facing.z
    if (x !== facing.x || z !== facing.z) setFacing({ x, z, cos, sin })
  })
  return facing
}

/** Caixas dos carros em cena, para saber se uma etiqueta está atrás de algum. */
const boxes = new Set<{ group: THREE.Object3D; box: THREE.Box3 }>()

function Label({ position, color, children }: { position: Point; color: string; children: React.ReactNode }) {
  const anchor = useRef<THREE.Group>(null)
  const el = useRef<HTMLDivElement>(null)
  const [tmp] = useState(() => ({ ray: new THREE.Ray(), cam: new THREE.Vector3(), point: new THREE.Vector3(), hit: new THREE.Vector3() }))
  useFrame(({ camera }) => {
    if (!anchor.current || !el.current) return
    let hidden = false
    for (const { group, box } of boxes) {
      group.worldToLocal(tmp.cam.copy(camera.position))
      group.worldToLocal(anchor.current.getWorldPosition(tmp.point))
      const distance = tmp.cam.distanceTo(tmp.point)
      tmp.ray.set(tmp.cam, tmp.point.sub(tmp.cam).normalize())
      if (tmp.ray.intersectBox(box, tmp.hit) && tmp.hit.distanceTo(tmp.cam) < distance) hidden = true
    }
    el.current.style.opacity = hidden ? '0.3' : '1'
  })
  return (
    <group ref={anchor} position={position}>
      <Html center zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
        <div ref={el} className="cota" style={{ borderLeftColor: color }}>{children}</div>
      </Html>
    </group>
  )
}

export default function Dimensions(props: DimensionsProps) {
  const { dims, mesh, compareTo, color, view, side, outerLane, ceiling, lightBackground } = props
  const root = useRef<THREE.Group>(null)
  const facing = useFacing(root)

  const l = Math.max(dims.comprimento, mesh?.comprimento ?? 0) / 1000
  const w = Math.max(dims.largura, mesh?.largura ?? 0) / 1000
  const wb = dims.distancia_eixos ? dims.distancia_eixos / 1000 : undefined

  const height = dims.altura / 1000
  useEffect(() => {
    if (!root.current) return
    // Caixa encolhida: a carroçaria não enche os cantos.
    const entry = { group: root.current, box: new THREE.Box3(new THREE.Vector3(-w * 0.45, 0.1, -l * 0.47), new THREE.Vector3(w * 0.45, height * 0.85, l * 0.47)) }
    boxes.add(entry)
    return () => void boxes.delete(entry)
  }, [w, l, height])

  // Cores HDR (> 1) para o Bloom; no fundo claro usam-se tons escuros.
  const stroke = useMemo(
    () => new THREE.Color(color).multiplyScalar(lightBackground ? 0.45 : 1.8),
    [color, lightBackground],
  )

  const flat = view === '3d' || view === 'topo'
  const nx = facing.x
  const nz = facing.z
  const sideLane = outerLane ? STEP * 2 : 0
  const endLane = outerLane ? STEP : 0
  const upper = ceiling + OFFSET + (outerLane ? 0.36 : 0)
  const under = -OFFSET - (outerLane ? 0.3 : 0)
  const items: Item[] = []
  const delta = (key: 'comprimento' | 'largura' | 'altura' | 'distancia_eixos') => {
    const other = compareTo?.[key]
    const mine = dims[key]
    return other !== undefined && mine !== undefined ? mine - other : undefined
  }

  // Distância entre eixos, ao nível do chão (eixos supostos centrados no comprimento).
  if (wb && view === 'topo') {
    const x = flat ? nx * (w / 2 + OFFSET + sideLane) : 0
    const y = flat ? 0.012 : under
    items.push({
      key: 'eixos', name: 'entre eixos', value: dims.distancia_eixos!, delta: delta('distancia_eixos'),
      from: [x, y, -wb / 2], to: [x, y, wb / 2], tick: flat ? [0.08, 0, 0] : [0, 0.08, 0], t: 0.5,
      extensions: [-1, 1].map((s) => [
        [flat ? nx * (w / 2) : 0, flat ? y : 0.05, (s * wb) / 2],
        [x, y, (s * wb) / 2],
      ]),
    })
  }
  if (view === '3d' || view === 'lateral') {
    const x = flat ? nx * (w / 2 + OFFSET + sideLane) : 0
    const y = flat ? 0.012 : upper
    items.push({
      key: 'comprimento', name: 'comp.', value: dims.comprimento, delta: delta('comprimento'),
      from: [x, y, -l / 2], to: [x, y, l / 2], tick: flat ? [0.08, 0, 0] : [0, 0.08, 0], t: outerLane ? 0.24 : 0.8,
    })
  }
  if (view === '3d' || view === 'frente') {
    const front = view === 'frente'
    const z = front ? 0 : nz * (l / 2 + OFFSET + endLane)
    const y = front ? upper : 0.012
    items.push({
      key: 'largura', name: 'larg.', value: dims.largura, delta: delta('largura'),
      from: [-w / 2, y, z], to: [w / 2, y, z], tick: front ? [0, 0.08, 0] : [0, 0, 0.08], t: 0.5,
    })
  }
  if (view === '3d' || view === 'lateral') {
    let x = side * (w / 2 + OFFSET)
    let z = 0
    if (view === 'lateral') {
      x = 0
      z = -side * (l / 2 + OFFSET)
    } else if (view === '3d') {
      // Das duas arestas do contorno, A usa a da esquerda do ecrã e B a da direita.
      const corners: [number, number][] = [[facing.x, -facing.z], [-facing.x, facing.z]]
      const screenX = ([cx, cz]: [number, number]) => cx * facing.cos * w - cz * facing.sin * l
      const [cx, cz] = corners.sort((p, q) => side * (screenX(q) - screenX(p)))[0]
      x = cx * (w / 2 + OFFSET)
      z = cz * (l / 2 + OFFSET)
    }
    items.push({
      key: 'altura', name: 'alt.', value: dims.altura, delta: delta('altura'),
      from: [x, 0, z], to: [x, dims.altura / 1000, z], tick: view === 'lateral' ? [0, 0, 0.08] : [0.08, 0, 0], t: 0.7,
    })
  }

  // Desenhadas sem teste de profundidade: a carroçaria nunca as tapa.
  const line = { color: stroke, toneMapped: false, depthTest: false, transparent: true, renderOrder: 10 } as const

  return (
    <group ref={root}>
      {items.map((item) => {
        const { from, to, tick } = item
        const cap = (p: Point): Point[] => [
          [p[0] - tick[0], p[1] - tick[1], p[2] - tick[2]],
          [p[0] + tick[0], p[1] + tick[1], p[2] + tick[2]],
        ]
        const label = [0, 1, 2].map((i) => from[i] + (to[i] - from[i]) * item.t) as Point
        return (
          <group key={item.key}>
            <Line points={[from, to]} lineWidth={1} {...line} />
            <Line points={cap(from)} lineWidth={1.5} {...line} />
            <Line points={cap(to)} lineWidth={1.5} {...line} />
            {item.extensions?.map((points, i) => <Line key={i} points={points} lineWidth={0.6} {...line} opacity={0.5} />)}
            <Label position={label} color={color}>
              <span className="opacity-60">{item.name}</span> {num(item.value)} mm
                {item.delta !== undefined && <strong>{item.delta === 0 ? 'igual' : `${signed(item.delta)} mm`}</strong>}
            </Label>
          </group>
        )
      })}
    </group>
  )
}
