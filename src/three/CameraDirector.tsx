import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { CameraControls, CameraControlsImpl } from '@react-three/drei'
import * as THREE from 'three'
import type { CameraView } from '../lib/theme'

/** Volume que tem de caber no enquadramento (metros). */
export interface Framing {
  length: number
  width: number
  height: number
}

interface Preset {
  azimuth: number
  polar: number
  fov: number
}

// Teleobjetiva (fov baixo) nas vistas técnicas: quase sem distorção de perspetiva.
const PRESETS: Record<CameraView, Preset> = {
  '3d': { azimuth: 0.72, polar: 1.33, fov: 30 },
  lateral: { azimuth: Math.PI / 2, polar: Math.PI / 2 - 0.005, fov: 11 },
  frente: { azimuth: 0, polar: Math.PI / 2 - 0.005, fov: 11 },
  topo: { azimuth: Math.PI / 2, polar: 0.001, fov: 14 },
}

const { ACTION } = CameraControlsImpl

interface DirectorProps {
  view: CameraView
  framing: Framing
  cinema: boolean
  /** Sobe a câmara 3D para se ver o chão entre os carros (cotas lado a lado). */
  raised: boolean
}

export default function CameraDirector({ view, framing, cinema, raised }: DirectorProps) {
  const controls = useRef<CameraControlsImpl>(null)
  const size = useThree((s) => s.size)
  const base = useRef({ distance: 14, polar: 1.3, clock: 0 })
  const first = useRef(true)
  const { length, width, height } = framing
  const preset = PRESETS[cinema ? '3d' : view]

  useEffect(() => {
    const c = controls.current
    if (!c) return
    const aspect = size.width / size.height
    const tan = Math.tan(THREE.MathUtils.degToRad(preset.fov / 2))
    // Largura e altura aparentes em cada vista.
    const [across, up] = {
      '3d': [Math.hypot(length, width) * 0.93, height * 1.9],
      lateral: [length, height * 2],
      frente: [width * 1.2, height * 2],
      topo: [length * 1.25, width * 0.7],
    }[cinema ? '3d' : view]
    // Com a câmara subida, o chão ocupa mais ecrã: recua e sobe a cena para a doca não tapar cotas.
    const lifted = raised && view === '3d' && !cinema
    const distance = (lifted ? 1.34 : 1.22) * Math.max((across * 0.57) / (tan * aspect), (up * 0.8) / tan)
    const polar = lifted ? 1.14 : preset.polar
    base.current = { distance, polar, clock: 0 }

    const smooth = !first.current
    first.current = false
    c.normalizeRotations()
    // O alvo ligeiramente alto deixa o carro abaixo dos títulos.
    const drop = lifted ? distance * tan * 0.2 : 0
    c.moveTo(0, view === 'topo' && !cinema ? 0 : height * 0.55 - drop, 0, smooth)
    c.rotateTo(preset.azimuth, polar, smooth)
    c.dollyTo(distance, smooth)
  }, [view, cinema, raised, length, width, height, size.width, size.height, preset])

  useFrame(({ camera }, delta) => {
    const cam = camera as THREE.PerspectiveCamera
    if (Math.abs(cam.fov - preset.fov) > 0.01) {
      cam.fov = THREE.MathUtils.damp(cam.fov, preset.fov, 5, delta)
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

  return (
    <CameraControls
      ref={controls}
      makeDefault
      enabled={!cinema}
      smoothTime={0.45}
      minDistance={4}
      maxDistance={90}
      maxPolarAngle={Math.PI / 2 - 0.005}
      mouseButtons={{ left: ACTION.ROTATE, middle: ACTION.DOLLY, right: ACTION.NONE, wheel: ACTION.DOLLY }}
      touches={{ one: ACTION.TOUCH_ROTATE, two: ACTION.TOUCH_DOLLY, three: ACTION.NONE }}
    />
  )
}
