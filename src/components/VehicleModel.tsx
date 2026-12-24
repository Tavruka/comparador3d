import { useEffect, useLayoutEffect, useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import type { Car } from '../data/cars'
import { assembleVehicle, type Medidas, type VehicleModelKind } from '../lib/assembleVehicle'

/** Descodificador Draco servido localmente (evita o CDN usado por omissão pelo drei). */
const DRACO_PATH = '/draco/'

/** Materiais PBR de estúdio, escolhidos pelo nome do material no .glb. */
function createStudioMaterials(): Record<string, THREE.Material> {
  const physical = (p: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial(p)
  const standard = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(p)
  return {
    BodyPaint: physical({ color: '#707b8d', metalness: 0.65, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08 }),
    Glass: physical({ color: '#080c14', roughness: 0.05, metalness: 0.9 }),
    Wheels: standard({ color: '#0b0c0f', roughness: 0.85, metalness: 0 }),
    Wheels_Rim: standard({ color: '#b4bcc8', roughness: 0.25, metalness: 0.85 }),
    Lights: standard({ color: '#dfe8f2', roughness: 0.2, emissive: '#dceeff', emissiveIntensity: 1.4 }),
    Lights_Rear: standard({ color: '#3a0000', roughness: 0.2, emissive: '#ff1a1a', emissiveIntensity: 1.5 }),
    Trim: standard({ color: '#121214', roughness: 0.8 }),
  }
}

interface VehicleModelProps {
  car: Car
  url: string
  kind: VehicleModelKind
  /** Recebe o grupo montado (para trocar o aspeto: maquete, holograma). */
  onObject: (object: THREE.Object3D, medidas: Medidas) => void
}

export default function VehicleModel({ car, url, kind, onObject }: VehicleModelProps) {
  const { scene } = useGLTF(url, DRACO_PATH)
  const materials = useMemo(createStudioMaterials, [])
  useEffect(() => () => Object.values(materials).forEach((m) => m.dispose()), [materials])

  const { object, medidas } = useMemo(() => {
    const built = assembleVehicle(scene, car, kind)
    built.object.traverse((node) => {
      const mesh = node as THREE.Mesh
      if (mesh.isMesh) mesh.material = materials[(mesh.material as THREE.Material).name] ?? mesh.material
    })
    return built
  }, [scene, car, kind, materials])

  useLayoutEffect(() => onObject(object, medidas), [object, medidas, onObject])

  return <primitive object={object} />
}
