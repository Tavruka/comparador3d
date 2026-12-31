import { Component, Suspense, useEffect, useLayoutEffect, useMemo, type ReactNode } from 'react'
import { Edges, useGLTF } from '@react-three/drei'
import { useLoader } from '@react-three/fiber'
import * as THREE from 'three'
import type { FitMode } from '../lib/normalize'
import { applyStudioAppearance, createClayMaterial } from '../three/materials'
import { silhouetteType } from '../three/silhouette'
import { applyHologram } from '../three/holograma'
import { fittedSceneClone, modelFitKey } from '../three/modelCache'
import { modelAssetFor, type ModelAsset } from '../data/modelAssets'
import type { Car } from '../data/cars'

/** original: maquete mate na cor do carro | clay: argila | hologram: sobreposição de medidas */
export type Look = 'original' | 'clay' | 'hologram' | 'outline'

export interface ModelReport {
  status: 'loading' | 'ready' | 'missing' | 'error'
  /** O que está em cena. */
  origem?: 'caixa' | 'glb'
}

interface CarModelProps {
  car: Car
  slot?: 'A' | 'B'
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

/** Sem modelo 3D (a carregar, erro ou carro sem asset): só a caixa com as medidas reais. */
function BoxCar({ status = 'ready', car, color, lightBackground, onReport }: CarModelProps & { status?: ModelReport['status'] }) {
  useEffect(() => {
    onReport(car.id, { status, origem: 'caixa' })
  }, [car.id, onReport, status])

  return <RealBox car={car} color={color} lightBackground={lightBackground} />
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
  const { car, slot = 'A', color, look, showBox, lightBackground, onReport, url, larguraCorpo, linhas, opacity = 1, overlay = false, wireframe } = props
  // Decoder Draco servido localmente (public/draco) em vez do CDN.
  const gltf = useGLTF(url, `${import.meta.env.BASE_URL}draco/`)
  const { comprimento, largura, altura, distancia_eixos } = car.dimensoes_mm

  const activeLinhas = wireframe || look === 'hologram' ? (linhas ?? SEM_LINHAS) : SEM_LINHAS
  const texture = useLoader(THREE.TextureLoader, activeLinhas)
  const lineMap = useMemo(() => {
    if (!linhas || !(wireframe || look === 'hologram')) return null
    // Convenção dos UVs do glTF: sem inverter na vertical. São dados, não cor.
    texture.flipY = false
    texture.colorSpace = THREE.NoColorSpace
    texture.anisotropy = 4
    texture.needsUpdate = true
    return texture
  }, [texture, linhas, wireframe, look])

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
    if (look === 'hologram') {
      // 'hologram' preserva o modo Wireframe; na sobreposição desliga máscara de profundidade.
      return applyHologram(root, color, { opacity, occlude: !overlay, ghost: false, wireframe, cacheKey: fitKey, lineMap })
    }
    if (look === 'outline') {
      return applyStudioAppearance(root, { slot, overlayGhost: true, opacity })
    }
    return applyStudioAppearance(root, { slot, overlayGhost: false, opacity: 1 })
  }, [root, slot, color, look, opacity, overlay, wireframe, fitKey, lineMap])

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

/** GLB do carro ou do genérico do tipo; sem ele, a caixa das medidas. */
export default function CarModel(props: CarModelProps) {
  const asset = modelAssetFor(props.car.id, silhouetteType(props.car), props.car.bodyStyle)
  if (asset) {
    return (
      // A caixa fica em cena enquanto o GLB carrega e se falhar (reporta 'loading'/'error').
      <GlbErrorBoundary key={`${props.car.id}|${asset.url}`} fallback={<BoxCar {...props} status="error" />}>
        <Suspense fallback={<BoxCar {...props} status="loading" />}>
          <GltfCar {...props} {...asset} />
        </Suspense>
      </GlbErrorBoundary>
    )
  }
  return <BoxCar {...props} />
}

