import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { BAY, GARAGE_COLORS, assessGarage, type GarageBay, type GarageStatus } from '../lib/garage'
import type { Car } from '../data/cars'

const LINE = 0.05

const tint = (status: GarageStatus, light: boolean, boost: number) =>
  new THREE.Color(GARAGE_COLORS[status]).multiplyScalar(light ? 0.55 : boost)

function Strip({ x, z, w, l, color, opacity = 1, y = 0.006 }: { x: number; z: number; w: number; l: number; color: THREE.Color; opacity?: number; y?: number }) {
  return (
    <mesh position={[x, y, z]} rotation-x={-Math.PI / 2}>
      <planeGeometry args={[w, l]} />
      <meshBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} toneMapped={false} />
    </mesh>
  )
}

/** Linhas luminosas do lugar configurável (medidas exteriores). */
export function BayLines({ status, light, bay = BAY }: { status: GarageStatus; light: boolean; bay?: GarageBay }) {
  const W = bay.largura / 1000
  const L = bay.comprimento / 1000
  const color = tint(status, light, 1.25)
  return (
    <group>
      {[-1, 1].map((s) => (
        <Strip key={s} x={s * (W / 2 - LINE / 2)} z={0} w={LINE} l={L} color={color} />
      ))}
      <Strip x={0} z={-L / 2 + LINE / 2} w={W} l={LINE} color={color} />
      <Strip x={0} z={L / 2 - LINE / 2} w={W} l={LINE} color={color} opacity={0.35} />
      <Strip x={0} z={0} w={W} l={L} color={color} opacity={0.05} y={0.003} />
    </group>
  )
}

/** Zona livre de cada lado do carro, com o valor em cm. */
export function Clearance({ car, light, labelZ, showLabels, bay = BAY }: { car: Car; light: boolean; labelZ: number; showLabels: boolean; bay?: GarageBay }) {
  const W = bay.largura / 1000
  const { side, status } = assessGarage(car, bay)
  const half = car.dimensoes_mm.largura / 2000
  const gap = Math.abs(W / 2 - half)
  const color = tint(status, light, 1.2)
  return (
    <group>
      {[-1, 1].map((s) => {
        const x = s * ((half + W / 2) / 2)
        return (
          <group key={s}>
            {/* Quando o carro é mais largo que o lugar, a faixa mostra o excesso. */}
            <Strip x={x} z={0} w={gap} l={car.dimensoes_mm.comprimento / 1000} color={color} opacity={0.3} y={0.008} />
            {showLabels && (
              <Html position={[x, 0.05, labelZ]} center zIndexRange={[12, 0]} style={{ pointerEvents: 'none' }}>
                <div className="cota" style={{ borderLeftColor: GARAGE_COLORS[status] }}>
                  <strong className="!ml-0">{side} cm</strong>
                </div>
              </Html>
            )}
          </group>
        )
      })}
    </group>
  )
}
