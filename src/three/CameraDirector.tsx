import { useLayoutEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { CameraControls, CameraControlsImpl, OrthographicCamera, PerspectiveCamera } from '@react-three/drei'
import * as THREE from 'three'
import type { CameraView } from '../lib/theme'
import type { SceneBounds } from './sceneLayout'

interface DirectorProps {
  view: CameraView
  bounds: SceneBounds
  cinema: boolean
  /** Sobe a câmara 3D para se ver o chão entre os carros (cotas lado a lado). */
  raised: boolean
  /** Vista 3D a partir da traseira (3/4 traseiro). */
  rear?: boolean
  /** Vista de topo com o comprimento na vertical (frente para cima). */
  vertical?: boolean
  /** Píxeis tapados à direita por um painel: o conjunto é centrado no espaço que sobra. */
  inset?: number
}

const { ACTION } = CameraControlsImpl

const centreOf = (b: SceneBounds): [number, number, number] => [(b.xMin + b.xMax) / 2, (b.yMin + b.yMax) / 2, (b.zMin + b.zMax) / 2]

/** Vistas técnicas: projeção ortográfica, sem perspetiva, com uma escala única para o conjunto. */
function OrthoRig({ view, bounds, vertical = false, inset = 0 }: { view: Exclude<CameraView, '3d'>; bounds: SceneBounds; vertical?: boolean; inset?: number }) {
  const cam = useRef<THREE.OrthographicCamera>(null)
  const size = useThree((s) => s.size)
  const { xMin, xMax, yMin, yMax, zMin, zMax } = bounds
  const [cx, cy, cz] = centreOf(bounds)

  useLayoutEffect(() => {
    const camera = cam.current
    if (!camera) return
    // Margem em píxeis para as etiquetas das cotas não ficarem cortadas.
    const padX = Math.min(96, Math.max(34, size.width * 0.085))
    // Só há painel por cima da cena quando ela é larga.
    const covered = size.width >= 900 ? inset : 0
    const padY = Math.min(84, Math.max(34, size.height * 0.09))
    const availableW = Math.max(120, size.width - covered - padX * 2)
    const availableH = Math.max(120, size.height - padY * 2)
    const distance = 40

    let worldW: number
    let worldH: number
    if (view === 'lateral') {
      worldW = zMax - zMin
      worldH = yMax - yMin
      camera.up.set(0, 1, 0)
      // Câmara do lado -X: a frente (+Z) fica à direita, igual para os dois carros.
      camera.position.set(cx - distance, cy, cz)
    } else if (view === 'frente') {
      worldW = xMax - xMin
      worldH = yMax - yMin
      camera.up.set(0, 1, 0)
      camera.position.set(cx, cy, cz + distance)
    } else if (vertical) {
      worldW = xMax - xMin
      worldH = zMax - zMin
      camera.up.set(0, 0, 1)
      camera.position.set(cx, cy + distance, cz)
    } else {
      // Topo: comprimento na horizontal (frente à direita) e largura na vertical.
      worldW = zMax - zMin
      worldH = xMax - xMin
      camera.up.set(1, 0, 0)
      camera.position.set(cx, cy + distance, cz)
    }

    camera.left = -size.width / 2
    camera.right = size.width / 2
    camera.top = size.height / 2
    camera.bottom = -size.height / 2
    camera.near = 0.1
    camera.far = 200
    // Zoom = píxeis por metro, calculado para o conjunto (nunca por carro).
    camera.zoom = Math.min(availableW / worldW, availableH / worldH)
    camera.lookAt(cx, cy, cz)
    // Desloca a câmara, sem descentrar a projeção (os efeitos de imagem ficam pretos com ela descentrada).
    camera.translateX(covered / 2 / camera.zoom)
    camera.updateProjectionMatrix()
  }, [view, xMin, xMax, yMin, yMax, zMin, zMax, cx, cy, cz, size.width, size.height, vertical, inset])

  return <OrthographicCamera ref={cam} makeDefault />
}

/** Vista 3D livre: perspetiva e órbita (roda, zoom, arrastar). */
function PerspectiveRig({ bounds, cinema, raised, rear = false }: { bounds: SceneBounds; cinema: boolean; raised: boolean; rear?: boolean }) {
  const controls = useRef<CameraControlsImpl>(null)
  const size = useThree((s) => s.size)
  const base = useRef({ distance: 14, polar: 1.3, clock: 0 })
  const first = useRef(true)
  const { xMin, xMax, yMin, yMax, zMin, zMax } = bounds
  const [cx, cy, cz] = centreOf(bounds)
  const fov = 30
  // A frente do carro está em +Z: 3/4 dianteiro por omissão, 3/4 traseiro a pedido.
  const azimuth = rear && !cinema ? Math.PI - 0.72 : 0.72

  useFrame(({ camera }, delta) => {
    const cam = camera as THREE.PerspectiveCamera
    if (Math.abs(cam.fov - fov) > 0.01) {
      cam.fov = THREE.MathUtils.damp(cam.fov, fov, 5, delta)
      cam.updateProjectionMatrix()
    }
    const c = controls.current
    if (!c || !cinema) return
    // Órbita lenta com uma ligeira "respiração" de altura e distância.
    const b = base.current
    b.clock += delta
    const ease = Math.min(b.clock / 2.5, 1)
    c.rotateTo(c.azimuthAngle + delta * 0.11 * ease, b.polar - Math.sin(b.clock * 0.19) * 0.1, true)
    c.dollyTo(b.distance * (0.93 + Math.sin(b.clock * 0.13) * 0.09), true)
  })

  useLayoutEffect(() => {
    const c = controls.current
    if (!c) return
    const aspect = size.width / size.height
    const tan = Math.tan(THREE.MathUtils.degToRad(fov / 2))
    const length = zMax - zMin
    const width = xMax - xMin
    const height = yMax - yMin
    const across = Math.hypot(length, width) * 0.9
    const up = height * 1.08
    const lifted = raised && !cinema
    const polar = lifted ? 1.14 : 1.33
    const distance = (lifted ? 1.3 : 1.12) * Math.max((across * 0.57) / (tan * aspect), (up * 0.8) / tan)
    base.current = { distance, polar, clock: 0 }
    const smooth = !first.current
    first.current = false
    c.normalizeRotations()
    const drop = lifted ? distance * tan * 0.16 : 0
    c.moveTo(cx, cy - drop, cz, smooth)
    c.rotateTo(azimuth, polar, smooth)
    c.dollyTo(distance, smooth)
  }, [cx, cy, cz, xMin, xMax, yMin, yMax, zMin, zMax, size.width, size.height, cinema, raised, azimuth])

  return (
    <>
      {/* Posição inicial afastada: se a câmara nascer no alvo, os controlos não conseguem calcular a órbita. */}
      <PerspectiveCamera makeDefault position={[9, 4, 10]} fov={fov} near={0.5} far={250} />
      <CameraControls
        ref={controls}
        makeDefault
        enabled={!cinema}
        smoothTime={0.45}
        minDistance={3}
        maxDistance={90}
        minPolarAngle={0}
        maxPolarAngle={Math.PI}
        mouseButtons={{ left: ACTION.ROTATE, middle: ACTION.DOLLY, right: ACTION.NONE, wheel: ACTION.DOLLY }}
        touches={{ one: ACTION.TOUCH_ROTATE, two: ACTION.TOUCH_DOLLY, three: ACTION.NONE }}
      />
    </>
  )
}

export default function CameraDirector({ view, bounds, cinema, raised, rear, vertical, inset }: DirectorProps) {
  const effective: CameraView = cinema ? '3d' : view
  if (effective === '3d') return <PerspectiveRig bounds={bounds} cinema={cinema} raised={raised} rear={rear} />
  return <OrthoRig view={effective} bounds={bounds} vertical={vertical} inset={inset} />
}
