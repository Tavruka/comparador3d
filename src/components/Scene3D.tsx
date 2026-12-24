import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { Html, Line, PerformanceMonitor } from '@react-three/drei'
import { Bloom, EffectComposer, N8AO, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import * as THREE from 'three'
import CarModel, { type ModelReport } from './CarModel'
import Atmosphere from '../three/Atmospheres'
import CameraDirector, { type Framing } from '../three/CameraDirector'
import WindStreams from '../three/WindStreams'
import { BayLines, Clearance } from '../three/ParkingBay'
import { BAY, assessGarage, type GarageBay } from '../lib/garage'
import { scanUniform } from '../three/materials'
import { ATMOSPHERES, SLOT_COLORS, type AtmosphereId, type CameraView, type Slot, type ViewMode } from '../lib/theme'
import { MEASURE_STATUS_META, measureStatus } from '../lib/measureStatus'
import type { FitMode, Orientation } from '../lib/normalize'
import type { Car, MeasureKey } from '../data/cars'

export interface SlotConfig {
  car: Car
  url: string
  orientation: Orientation
}

export interface SceneSettings {
  mode: ViewMode
  view: CameraView
  atmosphere: AtmosphereId
  fit: FitMode
  wireframe: boolean
  showDimensions: boolean
  /** Lado a lado: arrastar um carro roda só esse carro. */
  turntable: boolean
  cinema: boolean
  /** Teste de garagem: lugar configurável em mm. */
  garage: boolean
  garageBay?: GarageBay
}

interface Scene3DProps extends SceneSettings {
  a: SlotConfig
  b: SlotConfig
  reports: Record<string, ModelReport>
  onReport: (carId: string, report: ModelReport) => void
}

const metres = (car: Car) => ({
  length: car.dimensoes_mm.comprimento / 1000,
  width: car.dimensoes_mm.largura / 1000,
  height: car.dimensoes_mm.altura / 1000,
})

/** Cotagem editorial: linhas no chão e uma única referência vertical na traseira. */
function DimensionSet({ car, side, color, light }: { car: Car; side: -1 | 1; color: string; light: boolean }) {
  const { comprimento, largura, altura, distancia_eixos } = car.dimensoes_mm
  const length = comprimento / 1000
  const width = largura / 1000
  const height = altura / 1000
  const wheelbase = (distancia_eixos ?? comprimento * 0.6) / 1000
  const outer = side * (width / 2 + 0.42)
  const wheelLane = side * (width / 2 + 0.68)
  const rear = -length / 2
  const front = length / 2
  const stroke = light ? '#53636a' : color
  const dotColor = (key: MeasureKey) => {
    const s = measureStatus(car, key)
    return s === 'verified' ? '#34d399' : s === 'estimated' ? '#fbbf24' : s === 'missing' ? '#fb7185' : '#7dd3fc'
  }
  const tick = 0.09
  const lineProps = { color: stroke, lineWidth: 1, depthTest: false, toneMapped: false } as const
  const extProps = { color: stroke, lineWidth: 0.75, transparent: true, opacity: 0.45, depthTest: false, toneMapped: false } as const
  const dims = [
    {
      key: 'comprimento' as const,
      label: 'C',
      value: `${comprimento} mm`,
      title: `Comprimento · ${MEASURE_STATUS_META[measureStatus(car, 'comprimento')].label}`,
      from: [outer, 0.035, rear] as [number, number, number],
      to: [outer, 0.035, front] as [number, number, number],
      ticks: [
        [[outer - tick, 0.035, rear], [outer + tick, 0.035, rear]],
        [[outer - tick, 0.035, front], [outer + tick, 0.035, front]],
      ] as [[number, number, number], [number, number, number]][],
      pos: [outer, 0.06, front] as [number, number, number],
    },
    {
      key: 'distancia_eixos' as const,
      label: 'EE',
      value: distancia_eixos ? `${Math.round(distancia_eixos)} mm` : 'em falta',
      title: `Entre eixos · ${MEASURE_STATUS_META[measureStatus(car, 'distancia_eixos')].label}`,
      from: [wheelLane, 0.035, -wheelbase / 2] as [number, number, number],
      to: [wheelLane, 0.035, wheelbase / 2] as [number, number, number],
      ticks: [
        [[wheelLane - tick, 0.035, -wheelbase / 2], [wheelLane + tick, 0.035, -wheelbase / 2]],
        [[wheelLane - tick, 0.035, wheelbase / 2], [wheelLane + tick, 0.035, wheelbase / 2]],
      ] as [[number, number, number], [number, number, number]][],
      pos: [side * (width / 2 + 0.24), 0.06, -wheelbase / 2] as [number, number, number],
    },
    {
      key: 'largura' as const,
      label: 'L',
      value: `${largura} mm`,
      title: `Largura · ${MEASURE_STATUS_META[measureStatus(car, 'largura')].label}`,
      from: [-width / 2, 0.035, front + 0.25] as [number, number, number],
      to: [width / 2, 0.035, front + 0.25] as [number, number, number],
      ticks: [
        [[-width / 2, 0.035, front + 0.25 - tick], [-width / 2, 0.035, front + 0.25 + tick]],
        [[width / 2, 0.035, front + 0.25 - tick], [width / 2, 0.035, front + 0.25 + tick]],
      ] as [[number, number, number], [number, number, number]][],
      pos: [0, 0.06, front + 0.25] as [number, number, number],
    },
    {
      key: 'altura' as const,
      label: 'A',
      value: `${altura} mm`,
      title: `Altura · ${MEASURE_STATUS_META[measureStatus(car, 'altura')].label}`,
      from: [side * (width / 2 + 0.18), 0.035, rear - 0.2] as [number, number, number],
      to: [side * (width / 2 + 0.18), height, rear - 0.2] as [number, number, number],
      ticks: [
        [[side * (width / 2 + 0.18) - tick, 0.035, rear - 0.2], [side * (width / 2 + 0.18) + tick, 0.035, rear - 0.2]],
        [[side * (width / 2 + 0.18) - tick, height, rear - 0.2], [side * (width / 2 + 0.18) + tick, height, rear - 0.2]],
      ] as [[number, number, number], [number, number, number]][],
      pos: [side * (width / 2 + 0.18), height * 0.65, rear - 0.2] as [number, number, number],
    },
  ]

  return <group>{dims.map((dim) => (
    <group key={dim.key}>
      <Line points={[dim.from, dim.to]} {...lineProps} />
      {dim.ticks.map((points, i) => (
        <Line key={i} points={points} {...extProps} />
      ))}
      <Html position={dim.pos} center distanceFactor={10} zIndexRange={[8, 0]} style={{ pointerEvents: 'none' }}>
        <span className="cota inline-flex items-center gap-1.5" style={{ borderLeftColor: stroke }} title={dim.title}>
          <span className="size-1.5 rounded-full" style={{ background: dotColor(dim.key) }} />
          <span className="opacity-65">{dim.label}</span>
          <span className="num font-semibold">{dim.value}</span>
        </span>
      </Html>
    </group>
  ))}</group>
}

/** Desliza o carro para a posição da vista atual e permite rodá-lo individualmente. */
function Stage({
  position,
  turntable,
  size,
  children,
}: {
  position: [number, number]
  turntable: boolean
  size: Framing
  children: ReactNode
}) {
  const group = useRef<THREE.Group>(null)
  const spin = useRef(0)
  const drag = useRef<number | null>(null)
  const controls = useThree((s) => s.controls) as unknown as { enabled: boolean } | null
  const initial = useRef(position)

  useEffect(() => {
    if (!turntable) spin.current = 0
  }, [turntable])

  useFrame((_, delta) => {
    const g = group.current
    if (!g) return
    g.position.x = THREE.MathUtils.damp(g.position.x, position[0], 5, delta)
    g.position.z = THREE.MathUtils.damp(g.position.z, position[1], 5, delta)
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, spin.current, 9, delta)
  })

  const release = () => {
    drag.current = null
    if (controls) controls.enabled = true
  }

  return (
    <group ref={group} position={[initial.current[0], 0, initial.current[1]]}>
      {children}
      {turntable && (
        <mesh
          position={[0, size.height / 2, 0]}
          onPointerDown={(e: ThreeEvent<PointerEvent>) => {
            e.stopPropagation()
            ;(e.target as Element).setPointerCapture(e.pointerId)
            drag.current = e.clientX
            if (controls) controls.enabled = false
          }}
          onPointerMove={(e) => {
            if (drag.current === null) return
            spin.current += (e.clientX - drag.current) * 0.01
            drag.current = e.clientX
          }}
          onPointerUp={release}
          onPointerCancel={release}
          onLostPointerCapture={release}
        >
          <boxGeometry args={[size.width, size.height, size.length]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
      )}
    </group>
  )
}

/** Avança o varrimento Lidar e, na sobreposição, desenha a linha laser correspondente no chão. */
function Scanner({
  length,
  width,
  animate,
  light,
  showLine = true,
}: {
  length: number
  width: number
  animate: boolean
  light: boolean
  showLine?: boolean
}) {
  const line = useRef<THREE.Group>(null)
  const phase = useRef(0.3)
  useFrame((_, delta) => {
    if (animate) phase.current = (phase.current + delta / 4) % 1
    const z = THREE.MathUtils.lerp(length / 2 + 0.4, -length / 2 - 0.4, phase.current)
    scanUniform.value = z
    if (line.current) line.current.position.z = z
  })
  if (!showLine) return null
  return (
    <group ref={line}>
      <Line
        points={[[-width, 0.02, 0], [width, 0.02, 0]]}
        color={light ? '#33302b' : new THREE.Color(3, 3.4, 4)}
        lineWidth={1.5}
        toneMapped={false}
      />
    </group>
  )
}

function Content({ a, b, onReport, animate, lowQuality, ...settings }: Scene3DProps & { animate: boolean; lowQuality: boolean }) {
  const { mode, view, atmosphere, cinema, garage } = settings
  const singleCar = mode === 'single'
  const overlay = mode === 'overlay'
  const light = ATMOSPHERES[atmosphere].light
  const sizeA = metres(a.car)
  const sizeB = metres(b.car)
  const max: Framing = singleCar
    ? sizeA
    : {
        length: Math.max(sizeA.length, sizeB.length),
        width: Math.max(sizeA.width, sizeB.width),
        height: Math.max(sizeA.height, sizeB.height),
      }

  // Onde fica cada carro, consoante a vista: em linha no perfil, lado a lado nas restantes.
  const inLine = !singleCar && !overlay && view === 'lateral' && !cinema
  const cotas = settings.showDimensions && !cinema
  const activeBay = settings.garageBay ?? BAY
  const bay = { length: activeBay.comprimento / 1000, width: activeBay.largura / 1000 }
  // Com cotas há um corredor entre os carros, para as linhas não ficarem atrás de nenhuma carroçaria.
  const gap = cotas ? 1.35 : view === 'topo' ? 0.55 : 0.75
  // Distância de cada carro ao centro. Na garagem são dois lugares, contíguos quando não há cotas.
  const lane = (size: Framing) => {
    if (!garage) return size.width / 2 + gap
    return cotas ? Math.max(bay.width / 2, size.width / 2 + gap) : bay.width / 2
  }
  const place = (slot: Slot, size: Framing): [number, number] => {
    if (singleCar || overlay) return [0, 0]
    const sign = slot === 'A' ? -1 : 1
    if (inLine) return [0, -sign * (garage ? bay.length / 2 + 0.2 : size.length / 2 + 0.6)]
    return [sign * lane(size), 0]
  }

  const margin = cotas ? 1.4 : 0
  const single = singleCar || overlay
    ? { length: max.length + 1.2, width: max.width + 1.6 }
    : inLine
      ? { length: sizeA.length + sizeB.length + 2.6, width: max.width }
      : { length: max.length + 1.2, width: sizeA.width + sizeB.width + gap * 2 + 1.2 }
  const parking = inLine
    ? { length: bay.length * 2 + 0.6, width: bay.width }
    : { length: bay.length + 0.4, width: (singleCar || overlay ? bay.width : lane(sizeA) + lane(sizeB) + bay.width) + 0.6 }
  const framing: Framing = {
    length: Math.max(single.length, garage ? parking.length : 0) + margin * 0.6,
    width: Math.max(single.width, garage ? parking.width : 0) + margin,
    height: max.height,
  }

  const activeSlots = singleCar ? ([['A', a, sizeA]] as const) : ([['A', a, sizeA], ['B', b, sizeB]] as const)

  const worst = [a.car, b.car]
    .map((c) => assessGarage(c, activeBay).status)
    .sort((x, y) => ['critico', 'justo', 'ok'].indexOf(x) - ['critico', 'justo', 'ok'].indexOf(y))[0]

  const car = (slot: Slot, config: SlotConfig) => (
    <CarModel
      car={config.car}
      url={config.url}
      orientation={config.orientation}
      color={SLOT_COLORS[slot]}
      // Estilo holograma consistente em todos os modos (unitário, lado a lado e sobreposição).
      look="hologram"
      lightBackground={light}
      wireframe={settings.wireframe}
      fit={settings.fit}
      showBox={false}
      onReport={onReport}
    />
  )

  return (
    <>
      <CameraDirector view={view} framing={framing} cinema={cinema} raised={cotas && !overlay} />
      <Atmosphere id={atmosphere} animate={animate} lowQuality={lowQuality} />

      {activeSlots.map(([slot, config, size]) => (
        <Stage key={slot} position={place(slot, size)} turntable={!overlay && settings.turntable && !cinema && !garage} size={size}>
          {car(slot, config)}
          {atmosphere === 'tunnel' && !overlay && <WindStreams {...size} animate={animate} />}
          {garage && !overlay && <BayLines status={assessGarage(config.car, activeBay).status} light={light} bay={activeBay} />}
          {garage && (
            <Clearance
              car={config.car}
              light={light}
              bay={activeBay}
              labelZ={size.length / 2 - (slot === 'A' ? 0.15 : 1.1)}
              showLabels={!cinema && view === 'topo'}
            />
          )}
          {cotas && !overlay && <DimensionSet car={config.car} side={slot === 'A' ? -1 : 1} color={SLOT_COLORS[slot]} light={light} />}
        </Stage>
      ))}

      {atmosphere === 'tunnel' && overlay && <WindStreams {...max} animate={animate} />}
      {garage && overlay && <BayLines status={worst} light={light} bay={activeBay} />}
      <Scanner length={max.length} width={max.width * 0.72} animate={animate} light={light} showLine={overlay} />
    </>
  )
}

function useReducedMotion() {
  const [reduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  return reduced
}

export default function Scene3D(props: Scene3DProps) {
  // ?qualidade=alta fixa a qualidade máxima; por omissão adapta-se ao desempenho.
  const [forced] = useState(() => new URLSearchParams(location.search).get('qualidade') === 'alta')
  const [lowQuality, setLowQuality] = useState(false)
  const animate = !useReducedMotion()

  return (
    <Canvas
      dpr={lowQuality ? 1 : [1, 1.5]}
      gl={{ antialias: false, powerPreference: 'high-performance' }}
      camera={{ fov: 30, near: 0.5, far: 250, position: [9, 4, 10] }}
    >
      {!forced && <PerformanceMonitor onDecline={() => setLowQuality(true)} />}
      <Content {...props} animate={animate} lowQuality={lowQuality} />

      <EffectComposer multisampling={0}>
        {/* Em máquinas lentas o AO é o primeiro a sair. */}
        {lowQuality ? <></> : <N8AO halfRes quality="medium" aoRadius={0.55} distanceFalloff={1} intensity={2.4} />}
        {/* Bloom mínimo: só acima de 1,2, para as silhuetas mates nunca brilharem. */}
        <Bloom mipmapBlur luminanceThreshold={1.2} intensity={0.12} />
        {/* O compositor desliga o tone mapping do renderer: Neutral preserva o ciano e o âmbar. */}
        <ToneMapping mode={ToneMappingMode.NEUTRAL} />
        <Vignette eskil={false} offset={0.1} darkness={0.7} />
        <SMAA />
      </EffectComposer>
    </Canvas>
  )
}
