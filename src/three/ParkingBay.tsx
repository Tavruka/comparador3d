import { Html, Line } from '@react-three/drei'
import * as THREE from 'three'
import { BAY, GARAGE_COLORS, assessGarage, type GarageBay, type GarageStatus } from '../lib/garage'
import type { Car } from '../data/cars'
import type { CameraView } from '../lib/theme'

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

/** Zona livre de cada lado do carro, pintada no chão. */
export function Clearance({ car, light, bay = BAY }: { car: Car; light: boolean; bay?: GarageBay }) {
  const W = bay.largura / 1000
  const { side, gaps } = assessGarage(car, bay)
  const half = car.dimensoes_mm.largura / 2000
  const gap = Math.abs(W / 2 - half)
  const color = tint(side < 0 ? 'critico' : gaps.side, light, 1.2)
  return (
    <group>
      {[-1, 1].map((s) => (
        /* Quando o carro é mais largo que o lugar, a faixa mostra o excesso. */
        <Strip key={s} x={s * ((half + W / 2) / 2)} z={0} w={gap} l={car.dimensoes_mm.comprimento / 1000} color={color} opacity={0.3} y={0.008} />
      ))}
    </group>
  )
}

type Point = [number, number, number]

/** Régua de um vão: linha com topos e a medida ao meio. */
function Ruler3D({ from, to, tick, status, text }: { from: Point; to: Point; tick: Point; status: GarageStatus; text: string }) {
  const end = (p: Point, s: number): Point => [p[0] + s * tick[0], p[1] + s * tick[1], p[2] + s * tick[2]]
  const mid: Point = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2]
  return (
    <group>
      <Line
        points={[from, to, end(from, -1), end(from, 1), end(to, -1), end(to, 1)]}
        segments
        color={GARAGE_COLORS[status]}
        lineWidth={1.5}
        depthTest={false}
        toneMapped={false}
      />
      <Html position={mid} center zIndexRange={[12, 0]} style={{ pointerEvents: 'none' }}>
        <div className="cota" style={{ borderLeftColor: GARAGE_COLORS[status] }}>
          <strong className="!ml-0">{text}</strong>
        </div>
      </Html>
    </group>
  )
}

/** Réguas nos vãos livres (e não por cima do carro), conforme o que a vista deixa ver. */
export function GarageRulers({ car, view, bay = BAY }: { car: Car; view: CameraView; bay?: GarageBay }) {
  const { side, end, roof, gaps } = assessGarage(car, bay)
  const d = car.dimensoes_mm
  const halfW = d.largura / 2000
  const halfL = d.comprimento / 2000
  const W = bay.largura / 2000
  const L = bay.comprimento / 2000
  const H = bay.altura / 1000
  const h = d.altura / 1000
  const y = 0.45
  return (
    <group>
      {view !== 'frente' && (
        <>
          <Ruler3D from={[0, y, halfL]} to={[0, y, L]} tick={[0.08, 0, 0]} status={gaps.length} text={`${end} cm`} />
          <Ruler3D from={[0, y, -L]} to={[0, y, -halfL]} tick={[0.08, 0, 0]} status={gaps.length} text={`${end} cm`} />
        </>
      )}
      {view !== 'lateral' &&
        [-1, 1].map((s) => (
          <Ruler3D key={s} from={[s * halfW, y, 0]} to={[s * W, y, 0]} tick={[0, 0, 0.08]} status={gaps.side} text={`${side} cm`} />
        ))}
      {view !== 'topo' && (
        <Ruler3D from={[0, h, 0]} to={[0, H, 0]} tick={view === 'lateral' ? [0, 0, 0.08] : [0.08, 0, 0]} status={gaps.roof} text={`${roof} cm até ao teto`} />
      )}
    </group>
  )
}

/** Paredes, portão e vigas em linhas finas, com as medidas do utilizador. */
export function GarageRoom({ bay, light, ceiling }: { bay: GarageBay; light: boolean; ceiling: boolean }) {
  const W = bay.largura / 1000
  const L = bay.comprimento / 1000
  const H = bay.altura / 1000
  const gw = Math.min(bay.portaoLargura / 1000, W)
  const gh = Math.min(bay.portaoAltura / 1000, H)
  const x = W / 2
  const z = L / 2
  const pts: [number, number, number][] = []
  const line = (a: [number, number, number], b: [number, number, number]) => pts.push(a, b)

  // Cantos e rodapé.
  for (const sx of [-x, x]) for (const sz of [-z, z]) line([sx, 0, sz], [sx, H, sz])
  line([-x, 0, -z], [-x, 0, z])
  line([x, 0, -z], [x, 0, z])
  line([-x, 0, -z], [x, 0, -z])
  // Prumos da parede do fundo e das laterais, de metro a metro.
  for (let p = -x + 1; p < x - 0.2; p += 1) line([p, 0, -z], [p, H, -z])
  for (let p = -z + 1; p < z - 0.2; p += 1) for (const sx of [-x, x]) line([sx, 0, p], [sx, H, p])
  // Vão do portão.
  line([-gw / 2, 0, z], [-gw / 2, gh, z])
  line([gw / 2, 0, z], [gw / 2, gh, z])
  line([-gw / 2, gh, z], [gw / 2, gh, z])
  if (ceiling) {
    for (const sz of [-z, z]) line([-x, H, sz], [x, H, sz])
    for (const sx of [-x, x]) line([sx, H, -z], [sx, H, z])
    for (let p = -z + 1; p < z - 0.2; p += 1) line([-x, H, p], [x, H, p])
  }

  return <Line points={pts} segments color={light ? '#2b6f86' : '#35c4e8'} lineWidth={1} transparent opacity={0.55} toneMapped={false} />
}
