import { useEffect, useLayoutEffect, useMemo } from 'react'
import { Edges } from '@react-three/drei'
import * as THREE from 'three'
import type { FitMode } from '../lib/normalize'
import { createClayMaterial, createHologramMaterial } from '../three/materials'
import { buildSilhouette } from '../three/silhouette'
import type { Car } from '../data/cars'

/** original: maquete mate na cor do carro | clay: argila | hologram: sobreposição de medidas */
export type Look = 'original' | 'clay' | 'hologram' | 'outline'

export interface ModelReport {
  status: 'loading' | 'ready' | 'missing' | 'error'
  /** O que está em cena: sempre a silhueta paramétrica (não há réplicas de modelos reais). */
  origem?: 'silhueta'
}

interface CarModelProps {
  car: Car
  fit?: FitMode
  color: string
  look: Look
  lightBackground: boolean
  wireframe: boolean
  showBox: boolean
  /** Opacidade do holograma na sobreposição (1 = normal). */
  opacity?: number
  onReport: (carId: string, report: ModelReport) => void
}

type LookProps = Pick<CarModelProps, 'color' | 'look' | 'lightBackground' | 'wireframe' | 'opacity'>

/** Troca os materiais sem destruir os originais (repostos na limpeza do efeito). */
function useLook(root: THREE.Object3D, { color, look, lightBackground, wireframe, opacity = 1 }: LookProps) {
  useLayoutEffect(() => {
    if (look === 'original') return
    if (look === 'outline') {
      const hidden: THREE.Object3D[] = []
      const contour = root.getObjectByName('contorno') as THREE.LineSegments
      const ghost = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: opacity * 0.12, depthWrite: false })
      const originals = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>()
      root.traverse((obj) => {
        const mesh = obj as THREE.Mesh
        if (!mesh.isMesh) return
        if (mesh.name === 'sombra') {
          hidden.push(mesh)
          mesh.visible = false
          return
        }
        originals.set(mesh, mesh.material)
        mesh.material = ghost
      })
      contour.visible = true
      ;(contour.material as THREE.LineBasicMaterial).opacity = Math.min(1, opacity + 0.3)
      return () => {
        originals.forEach((material, mesh) => (mesh.material = material))
        hidden.forEach((obj) => (obj.visible = true))
        contour.visible = false
        ghost.dispose()
      }
    }
    const override =
      look === 'clay' ? createClayMaterial() : createHologramMaterial(color, wireframe, lightBackground, opacity)
    const originals = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>()
    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh
      if (!mesh.isMesh) return
      originals.set(mesh, mesh.material)
      mesh.material = override
    })
    return () => {
      originals.forEach((material, mesh) => (mesh.material = material))
      override.dispose()
    }
  }, [root, color, look, lightBackground, wireframe, opacity])
}

/** Contorno das dimensões reais. */
function RealBox({ car, color, lightBackground }: { car: Car; color: string; lightBackground: boolean }) {
  const stroke = useMemo(() => new THREE.Color(color).multiplyScalar(lightBackground ? 0.4 : 1), [color, lightBackground])
  const { comprimento, largura, altura } = car.dimensoes_mm
  return (
    <mesh position={[0, altura / 2000, 0]}>
      <boxGeometry args={[largura / 1000, altura / 1000, comprimento / 1000]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      <Edges color={stroke} />
    </mesh>
  )
}

/** Silhueta paramétrica do tipo de carroçaria, nas medidas do catálogo. */
export default function CarModel(props: CarModelProps) {
  const { car, color, showBox, lightBackground, onReport } = props
  const { comprimento, largura, altura, distancia_eixos } = car.dimensoes_mm
  const root = useMemo(
    () => buildSilhouette(car, color),
    // Só as medidas e o tipo de carroçaria alteram a forma.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [car.id, car.bodyStyle, car.segmento, comprimento, largura, altura, distancia_eixos, color],
  )

  useEffect(
    () => () =>
      root.traverse((obj) => {
        const mesh = obj as THREE.Mesh
        if (!mesh.geometry) return
        mesh.geometry.dispose()
        ;[mesh.material].flat().forEach((material) => material.dispose())
      }),
    [root],
  )
  useLook(root, props)

  useEffect(() => {
    onReport(car.id, { status: 'ready', origem: 'silhueta' })
  }, [car.id, onReport])

  return (
    <group>
      <primitive object={root} />
      {showBox && <RealBox car={car} color={color} lightBackground={lightBackground} />}
    </group>
  )
}
