import { Component, Suspense, useEffect, useLayoutEffect, useMemo, type ReactNode } from 'react'
import { Edges, useGLTF } from '@react-three/drei'
import { useLoader } from '@react-three/fiber'
import * as THREE from 'three'
import type { FitMode } from '../lib/normalize'
import { createClayMaterial, createHologramMaterial } from '../three/materials'
import { buildSilhouette, silhouetteType } from '../three/silhouette'
import { applyHologram } from '../three/holograma'
import { fittedSceneClone, modelFitKey } from '../three/modelCache'
import { modelAssetFor, type ModelAsset } from '../data/modelAssets'
import type { Car } from '../data/cars'

/** original: maquete mate na cor do carro | clay: argila | hologram: sobreposição de medidas */
export type Look = 'original' | 'clay' | 'hologram' | 'outline'

export interface ModelReport {
  status: 'loading' | 'ready' | 'missing' | 'error'
  /** O que está em cena. */
  origem?: 'silhueta' | 'glb'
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
  overlay?: boolean
  onReport: (carId: string, report: ModelReport) => void
}

type LookProps = Pick<CarModelProps, 'color' | 'look' | 'lightBackground' | 'wireframe' | 'opacity'>


/** Troca os materiais sem destruir os originais (repostos na limpeza do efeito). */
function useLook(root: THREE.Object3D, { color, look, lightBackground, wireframe, opacity = 1 }: LookProps) {
  useLayoutEffect(() => {
    if (look === 'original') return
    if (look === 'outline') {
      const hidden: THREE.Object3D[] = []
      const contour = root.getObjectByName('contorno') as THREE.LineSegments | null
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
      if (contour) {
        contour.visible = true
        ;(contour.material as THREE.LineBasicMaterial).opacity = Math.min(1, opacity + 0.3)
      }
      return () => {
        originals.forEach((material, mesh) => (mesh.material = material))
        hidden.forEach((obj) => (obj.visible = true))
        if (contour) contour.visible = false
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

/** `status`: 'ready' quando é a escolha final; 'loading'/'error' quando substitui um GLB. */
function SilhouetteCar({ status = 'ready', ...props }: CarModelProps & { status?: ModelReport['status'] }) {
  const { car, color, showBox, lightBackground, onReport } = props
  const { comprimento, largura, altura, distancia_eixos } = car.dimensoes_mm
  const root = useMemo(
    () => buildSilhouette(car, color),
    // Só as medidas e o tipo de carroçaria alteram a forma.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [car.id, car.bodyStyle, car.segmento, comprimento, largura, altura, distancia_eixos, color],
  )

  // não dispose do root aqui: em StrictMode o cleanup corre e invalida a geometria no remount
  useLook(root, props)

  useEffect(() => {
    onReport(car.id, { status, origem: 'silhueta' })
  }, [car.id, onReport, status])

  return (
    <group>
      <primitive object={root} />
      {showBox && <RealBox car={car} color={color} lightBackground={lightBackground} />}
    </group>
  )
}

/**
 * GLB com tratamento holograma (fresnel + occluder de profundidade), como no demo.
 * Escala sempre às medidas reais (comprimento, largura sem espelhos via `larguraCorpo`, altura)
 * e, quando o catálogo tem entre-eixos, reposiciona os eixos. O `fit` não se aplica aqui,
 * tal como na silhueta paramétrica.
 */
// 1x1 transparente: o hook corre sempre, mesmo em modelos sem textura.
const SEM_LINHAS = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'

function GltfCar(props: CarModelProps & ModelAsset) {
  const { car, color, look, showBox, lightBackground, onReport, url, larguraCorpo, linhas, opacity = 1, overlay = false, wireframe } = props
  // Decoder Draco servido localmente (public/draco) em vez do CDN.
  const gltf = useGLTF(url, `${import.meta.env.BASE_URL}draco/`)
  const { comprimento, largura, altura, distancia_eixos } = car.dimensoes_mm

  const texture = useLoader(THREE.TextureLoader, linhas ?? SEM_LINHAS)
  const lineMap = useMemo(() => {
    if (!linhas) return null
    // Convenção dos UVs do glTF: sem inverter na vertical. São dados, não cor.
    texture.flipY = false
    texture.colorSpace = THREE.NoColorSpace
    texture.anisotropy = 4
    texture.needsUpdate = true
    return texture
  }, [texture, linhas])

  const dims = { comprimento, largura, altura, distancia_eixos }
  const fitKey = modelFitKey(url, dims, larguraCorpo)
  const root = useMemo(
    () => fittedSceneClone(gltf.scene, fitKey, dims, larguraCorpo),
    [gltf.scene, fitKey, comprimento, largura, altura, distancia_eixos, larguraCorpo],
  )

  useLayoutEffect(() => {
    if (look === 'clay') {
      const clay = createClayMaterial()
      const originals = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>()
      root.traverse((obj) => {
        const mesh = obj as THREE.Mesh
        if (!mesh.isMesh) return
        originals.set(mesh, mesh.material)
        mesh.material = clay
      })
      return () => {
        originals.forEach((material, mesh) => (mesh.material = material))
        clay.dispose()
      }
    }
    // 'outline' e opacidade < 1 só acontecem na sobreposição: sem máscara de profundidade.
    return applyHologram(root, color, { opacity, occlude: !overlay, ghost: look === 'outline', wireframe, cacheKey: fitKey, lineMap })
  }, [root, color, look, opacity, overlay, wireframe, fitKey, lineMap])

  useEffect(() => {
    onReport(car.id, { status: 'ready', origem: 'glb' })
  }, [car.id, onReport])

  return (
    <group>
      <primitive object={root} />
      {showBox && <RealBox car={car} color={color} lightBackground={lightBackground} />}
    </group>
  )
}

/** Repõe-se ao mudar de carro/modelo porque o `key` em CarModel muda (nova instância). */
class GlbErrorBoundary extends Component<{ fallback: ReactNode; onError?: () => void; children: ReactNode }, { err: boolean }> {
  state = { err: false }
  static getDerivedStateFromError() { return { err: true } }
  componentDidCatch(e: unknown) { console.error('[GLB]', e); this.props.onError?.() }
  render() { return this.state.err ? this.props.fallback : this.props.children }
}

/** Silhueta paramétrica ou GLB (quando existe asset mapeado). */
export default function CarModel(props: CarModelProps) {
  const asset = modelAssetFor(props.car.id, silhouetteType(props.car), props.car.bodyStyle)
  if (asset) {
    return (
      // A silhueta fica em cena enquanto o GLB carrega e se falhar (reporta 'loading'/'error').
      <GlbErrorBoundary key={`${props.car.id}|${asset.url}`} fallback={<SilhouetteCar {...props} status="error" />}>
        <Suspense fallback={<SilhouetteCar {...props} status="loading" />}>
          <GltfCar {...props} {...asset} />
        </Suspense>
      </GlbErrorBoundary>
    )
  }
  return <SilhouetteCar {...props} />
}

