import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Canvas, useFrame, useStore, useThree, type ThreeEvent } from '@react-three/fiber'
import { Html, Line, PerformanceMonitor } from '@react-three/drei'
import { Bloom, EffectComposer, N8AO, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import * as THREE from 'three'
import CarModel, { type Look, type ModelReport } from './CarModel'
import Atmosphere from '../three/Atmospheres'
import CameraDirector from '../three/CameraDirector'
import WindStreams from '../three/WindStreams'
import { BayLines, Clearance, GarageRoom, GarageRulers } from '../three/ParkingBay'
import { BAY, assessGarage, type GarageBay } from '../lib/garage'
import { scanUniform } from '../three/materials'
import { ATMOSPHERES, SLOT_COLORS, type AtmosphereId, type CameraView, type Slot, type ViewMode } from '../lib/theme'
import type { FitMode } from '../lib/normalize'
import type { Car, MeasureKey } from '../data/cars'
import Dimensions, { DEFAULT_DIMENSIONS, LabelGuard, VIEW_DIMENSIONS } from '../three/Dimensions'
import { computeLayout, type CarSize, type OverlayAlign, type Placement } from '../three/sceneLayout'

export interface SlotConfig {
  car: Car
}

export interface SceneSettings {
  mode: ViewMode
  view: CameraView
  atmosphere: AtmosphereId
  fit: FitMode
  wireframe: boolean
  /** Maquete argila (independente da atmosfera). */
  look: Look
  showDimensions: boolean
  /** null = cotas automáticas por vista; lista = escolha do utilizador. */
  dimensions: MeasureKey[] | null
  /** Sobreposição: alinhar pelo centro, pela frente ou pelo eixo dianteiro. */
  overlayAlign: OverlayAlign
  /** Sobreposição: opacidade do veículo de cima (B). */
  overlayOpacity: number
  /** Lado a lado: arrastar um carro roda só esse carro. */
  turntable: boolean
  /** Vista 3D a partir da traseira (ex.: pedido do consultor para ver a bagageira). */
  rear?: boolean
  cinema: boolean
  /** Teste de garagem: lugar configurável em mm. */
  garage: boolean
  garageBay?: GarageBay
  /** Na garagem vê-se um carro de cada vez. */
  garageSlot?: 'A' | 'B'
  /** Ecrã estreito: na vista de topo da garagem o carro fica ao alto. */
  portrait?: boolean
}

interface Scene3DProps extends SceneSettings {
  a: SlotConfig
  b: SlotConfig
  reports: Record<string, ModelReport>
  onReport: (carId: string, report: ModelReport) => void
  /** Etiquetas presas por cima de cada carro (só na vista 3D, fora da sobreposição). */
  tags?: { A: ReactNode; B: ReactNode }
}

const metres = (car: Car): CarSize => ({
  length: car.dimensoes_mm.comprimento / 1000,
  width: car.dimensoes_mm.largura / 1000,
  height: car.dimensoes_mm.altura / 1000,
  wheelbase: car.dimensoes_mm.distancia_eixos !== undefined ? car.dimensoes_mm.distancia_eixos / 1000 : undefined,
})

/** Desliza o carro para a posição atual e permite rodá-lo individualmente. */
function Stage({
  position,
  turntable,
  size,
  children,
}: {
  position: Placement
  turntable: boolean
  size: CarSize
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
    g.position.x = THREE.MathUtils.damp(g.position.x, position.x, 5, delta)
    g.position.y = THREE.MathUtils.damp(g.position.y, position.y, 5, delta)
    g.position.z = THREE.MathUtils.damp(g.position.z, position.z, 5, delta)
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, spin.current, 9, delta)
  })

  const release = () => {
    drag.current = null
    if (controls) controls.enabled = true
  }

  return (
    <group ref={group} position={[initial.current.x, initial.current.y, initial.current.z]}>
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
        color={light ? '#33302b' : new THREE.Color(1.6, 1.8, 2.1)}
        lineWidth={1}
        toneMapped={false}
      />
    </group>
  )
}

function Content({ a, b, onReport, tags, animate, lowQuality, ...settings }: Scene3DProps & { animate: boolean; lowQuality: boolean }) {
  const { mode, view, atmosphere, cinema, garage } = settings
  const singleCar = mode === 'single' || garage
  const overlay = mode === 'overlay' && !garage
  const light = ATMOSPHERES[atmosphere].light
  const view3d: CameraView = cinema ? '3d' : view
  const sizeA = metres(a.car)
  const sizeB = metres(b.car)

  const activeBay = settings.garageBay ?? BAY
  const bay = { length: activeBay.comprimento / 1000, width: activeBay.largura / 1000 }
  const soloSlot: Slot = garage && mode !== 'single' ? (settings.garageSlot ?? 'A') : 'A'
  const layout = computeLayout({
    mode: singleCar ? 'single' : mode,
    view: view3d,
    a: soloSlot === 'B' ? sizeB : sizeA,
    b: sizeB,
    align: settings.overlayAlign,
    garage,
    bay,
    cinema,
  })
  const cotas = settings.showDimensions && !cinema
  const tagged = Boolean(tags) && view3d === '3d' && !overlay && !cinema && !garage
  // Espaço livre por cima dos carros para as etiquetas não ficarem cortadas.
  const room = {
    xMin: -bay.width / 2 - 0.5,
    xMax: bay.width / 2 + 0.5,
    yMin: -0.25,
    yMax: activeBay.altura / 1000 + 0.3,
    zMin: -bay.length / 2 - 0.5,
    zMax: bay.length / 2 + 0.5,
  }
  const bounds = garage ? room : tagged ? { ...layout.bounds, yMax: layout.bounds.yMax + 1.1 } : layout.bounds
  const dimensionKeys = (settings.dimensions ?? DEFAULT_DIMENSIONS[view3d]).filter((key) => VIEW_DIMENSIONS[view3d].includes(key))

  const solo = soloSlot === 'B' ? ([['B', b, sizeB, layout.a]] as const) : ([['A', a, sizeA, layout.a]] as const)
  const activeSlots = singleCar
    ? solo
    : ([['A', a, sizeA, layout.a], ['B', b, sizeB, layout.b]] as const)

  const car = (slot: Slot, config: SlotConfig) => (
    <CarModel
      car={config.car}
      slot={slot}
      color={SLOT_COLORS[slot]}
      look={
        settings.look === 'clay'
          ? 'clay'
          : settings.wireframe
            ? 'hologram'
            : overlay && slot === 'B'
              ? 'outline'
              : 'original'
      }
      lightBackground={light}
      wireframe={settings.wireframe}
      fit={settings.fit}
      showBox={false}
      overlay={overlay}
      opacity={overlay && slot === 'B' ? settings.overlayOpacity : 1}
      onReport={onReport}
    />
  )

  return (
    <>
      <CameraDirector view={view3d} bounds={bounds} cinema={cinema} raised={cotas && !overlay} rear={Boolean(settings.rear)} vertical={garage && Boolean(settings.portrait)} inset={garage && !settings.portrait && !cinema ? 300 : 0} />
      <Atmosphere id={atmosphere} animate={animate} lowQuality={lowQuality} />

      {/* Lateral separada: guia vertical que alinha as extremidades dianteiras. */}
      {layout.rows && layout.guideZ !== undefined && (
        <Line
          points={[[layout.a.x, 0, layout.guideZ], [layout.a.x, layout.bounds.yMax, layout.guideZ]]}
          color={light ? '#4b5560' : '#7d8a9c'}
          lineWidth={1}
          transparent
          opacity={0.5}
          depthTest={false}
          toneMapped={false}
        />
      )}

      {activeSlots.map(([slot, config, size, placement]) => (
        <Stage key={slot} position={placement} turntable={!overlay && settings.turntable && !cinema && !garage} size={size}>
          {car(slot, config)}
          {tagged && tags && (
            <Html position={[0, size.height + 0.12, 0]} zIndexRange={[9, 0]} style={{ transform: 'translate(-50%, -100%)' }}>
              {tags[slot]}
            </Html>
          )}
          {atmosphere === 'tunnel' && !overlay && <WindStreams length={size.length} width={size.width} height={size.height} animate={animate} />}
          {garage && <BayLines status={assessGarage(config.car, activeBay).status} light={light} bay={activeBay} />}
          {garage && <Clearance car={config.car} light={light} bay={activeBay} />}
          {garage && cotas && <GarageRulers car={config.car} view={view3d} bay={activeBay} />}
        </Stage>
      ))}

      {/* Na garagem as medidas do carro dão lugar às réguas dos vãos. */}
      {cotas && !garage &&
        activeSlots.map(([slot, config, , placement]) => (
          <Dimensions
            key={`dim-${slot}`}
            car={config.car}
            slot={slot}
            color={SLOT_COLORS[slot]}
            view={view3d}
            placement={placement}
            keys={dimensionKeys}
            side={slot === 'A' ? -1 : 1}
            light={light}
          />
        ))}
      {cotas && !garage && <LabelGuard active />}

      {atmosphere === 'tunnel' && overlay && <WindStreams {...sizeA} animate={animate} />}
      {garage && <GarageRoom bay={activeBay} light={light} ceiling={view3d !== 'topo'} />}
      <Scanner length={Math.max(sizeA.length, sizeB.length)} width={Math.max(sizeA.width, sizeB.width) * 0.72} animate={animate} light={light} showLine={overlay} />
    </>
  )
}

/**
 * Mantém o canvas com o tamanho real do contentor. O observer aplica o novo tamanho no
 * próprio instante da mudança, sem temporizadores nem re-renders pelo meio; o useFrame
 * corrige o tamanho se outra configuração do React o tiver reposto com um valor antigo.
 */
function CanvasSizeSync() {
  const store = useStore()
  const measured = useRef<{ width: number; height: number; top: number; left: number } | null>(null)

  const apply = useCallback(() => {
    const next = measured.current
    if (!next) return
    const { size, setSize, invalidate } = store.getState()
    if (size.width === next.width && size.height === next.height) return
    setSize(next.width, next.height, next.top, next.left)
    invalidate()
  }, [store])

  useEffect(() => {
    const element = store.getState().gl.domElement.parentElement
    if (!element) return
    const measure = () => {
      const rect = element.getBoundingClientRect()
      measured.current = rect.width > 0 && rect.height > 0
        ? { width: rect.width, height: rect.height, top: rect.top, left: rect.left }
        : null
      apply()
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    window.addEventListener('resize', measure)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [apply, store])

  useFrame(apply)
  return null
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
  // A oclusão ambiente põe grão no holograma: desliga apenas no modo wireframe/holograma.
  const allHologram = props.wireframe

  return (
    <Canvas
      // Sem atraso na medição: o temporizador de 50 ms do useMeasure podia não disparar
      // (ex.: Chrome sem GPU) e o canvas ficava com a largura antiga depois de fechar o painel.
      resize={{ scroll: false, debounce: 0 }}
      dpr={lowQuality ? 1 : [1, 1.5]}
      gl={{ antialias: false, powerPreference: 'high-performance' }}
      camera={{ fov: 30, near: 0.5, far: 250, position: [9, 4, 10] }}
    >
      <CanvasSizeSync />
      {!forced && <PerformanceMonitor onDecline={() => setLowQuality(true)} />}
      <Content {...props} animate={animate} lowQuality={lowQuality} />

      <EffectComposer multisampling={0}>
        {/* Em máquinas lentas o AO é o primeiro a sair. */}
        {lowQuality || allHologram ? <></> : <N8AO halfRes quality="medium" aoRadius={0.55} distanceFalloff={1} intensity={2.2} />}
        {/* Bloom mínimo: só acima de 1,35, para as silhuetas mates nunca brilharem. */}
        <Bloom mipmapBlur luminanceThreshold={1.35} intensity={0.06} />
        {/* O compositor desliga o tone mapping do renderer: Neutral preserva o ciano e o âmbar. */}
        <ToneMapping mode={ToneMappingMode.NEUTRAL} />
        <Vignette eskil={false} offset={0.1} darkness={0.6} />
        <SMAA />
      </EffectComposer>
    </Canvas>
  )
}
