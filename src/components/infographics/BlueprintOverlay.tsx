import type { Car } from '../../data/cars'
import { SLOT_COLORS } from '../../lib/theme'
import { DEFAULT_WHEELBASE_RATIO, silhouetteType, type SilhouetteType } from '../../three/silhouette'
import { num } from '../../lib/format'

/** Mesmos perfis normalizados de `src/three/silhouette.ts` (u: 0=traseira, 1=frente; v: 0=chão, 1=topo). */
const PROFILES: Record<SilhouetteType, [number, number][]> = {
  suv: [[0, 0.58], [0.05, 0.9], [0.14, 0.99], [0.34, 1], [0.55, 0.97], [0.71, 0.68], [0.95, 0.55], [1, 0.42]],
  berlina: [[0.01, 0.64], [0.14, 0.69], [0.33, 0.94], [0.47, 1], [0.61, 0.95], [0.75, 0.68], [0.95, 0.53], [1, 0.38]],
  citadino: [[0.01, 0.62], [0.07, 0.92], [0.18, 1], [0.52, 0.98], [0.73, 0.66], [0.96, 0.52], [1, 0.4]],
  carrinha: [[0, 0.6], [0.03, 0.93], [0.1, 0.99], [0.34, 1], [0.58, 0.97], [0.73, 0.68], [0.95, 0.54], [1, 0.4]],
}

function sidePath(car: Car, cx: number, groundY: number, scale: number) {
  const L = car.dimensoes_mm.comprimento * scale
  const H = car.dimensoes_mm.altura * scale
  const r = Math.min(car.dimensoes_mm.altura * 0.22, 360) * scale
  const sill = r * 0.62
  const wb = (car.dimensoes_mm.distancia_eixos ?? car.dimensoes_mm.comprimento * DEFAULT_WHEELBASE_RATIO) * scale
  const pts = PROFILES[silhouetteType(car)]
  const x0 = cx - L / 2
  const upper = pts.map(([u, v], i) => `${i === 0 ? 'M' : 'L'} ${(x0 + u * L).toFixed(1)} ${(groundY - v * H).toFixed(1)}`).join(' ')
  const bottom = `L ${(x0 + L).toFixed(1)} ${(groundY - sill).toFixed(1)} L ${x0.toFixed(1)} ${(groundY - sill).toFixed(1)} Z`
  return { d: `${upper} ${bottom}`, wx1: cx - wb / 2, wx2: cx + wb / 2, wy: groundY - r, r }
}

interface BlueprintOverlayProps {
  a: Car
  b?: Car
  /** Largura máxima de referência (mm) para alinhar escalas entre cartões (ex.: no catálogo). */
  refLengthMm?: number
  refHeightMm?: number
  showTop?: boolean
  compact?: boolean
}

/**
 * Silhueta 2D genérica à escala real (perfil lateral e opcionalmente planta).
 * A = traço sólido; B = traço tracejado (acessível para daltonismo).
 */
export default function BlueprintOverlay({
  a,
  b,
  refLengthMm,
  refHeightMm,
  showTop = false,
  compact = false,
}: BlueprintOverlayProps) {
  const cars = b ? [a, b] : [a]
  const maxL = Math.max(refLengthMm ?? 0, ...cars.map((c) => c.dimensoes_mm.comprimento))
  const maxH = Math.max(refHeightMm ?? 0, ...cars.map((c) => c.dimensoes_mm.altura))
  const maxW = Math.max(...cars.map((c) => c.dimensoes_mm.largura))

  const vbW = 320
  const sideH = compact ? 76 : 108
  const padX = 24
  const padTop = 10
  const scale = Math.min((vbW - padX * 2) / maxL, (sideH - padTop - 16) / maxH)
  const groundY = sideH - 12
  const cx = vbW / 2

  const topGap = showTop ? 16 : 0
  const topBoxH = showTop ? maxW * scale + 22 : 0
  const vbH = sideH + topGap + topBoxH
  const topCy = sideH + topGap + topBoxH / 2

  const aria = b
    ? `Perfil comparativo à escala: ${a.marca} ${a.modelo} (${num(a.dimensoes_mm.comprimento)} mm, sólido) e ${b.marca} ${b.modelo} (${num(b.dimensoes_mm.comprimento)} mm, tracejado).`
    : `Perfil à escala de ${a.marca} ${a.modelo}: ${num(a.dimensoes_mm.comprimento)} mm de comprimento por ${num(a.dimensoes_mm.altura)} mm de altura.`

  return (
    <svg
      viewBox={`0 0 ${vbW} ${vbH}`}
      className="w-full overflow-visible"
      role="img"
      aria-label={aria}
    >
      {/* Linha de chão */}
      <line x1={padX / 2} y1={groundY} x2={vbW - padX / 2} y2={groundY} stroke="white" strokeOpacity={0.14} strokeWidth={1} />

      {cars.map((car, i) => {
        const slot = i === 0 ? 'A' : 'B'
        const color = SLOT_COLORS[slot]
        const dashed = i === 1 ? '5 3' : undefined
        const s = sidePath(car, cx, groundY, scale)
        return (
          <g key={`${slot}-${car.id}`}>
            <path
              d={s.d}
              fill={color}
              fillOpacity={i === 0 ? 0.11 : 0.06}
              stroke={color}
              strokeWidth={compact ? 1.4 : 1.7}
              strokeLinejoin="round"
              strokeDasharray={dashed}
            />
            <circle cx={s.wx1} cy={s.wy} r={s.r} fill="#0a0c12" fillOpacity={0.75} stroke={color} strokeWidth={1.2} strokeDasharray={dashed} />
            <circle cx={s.wx2} cy={s.wy} r={s.r} fill="#0a0c12" fillOpacity={0.75} stroke={color} strokeWidth={1.2} strokeDasharray={dashed} />
          </g>
        )
      })}

      {showTop && (
        <g>
          <text x={padX / 2} y={sideH + 11} className="fill-white/40 text-[8.5px] uppercase tracking-wider">
            Planta (topo)
          </text>
          {cars.map((car, i) => {
            const slot = i === 0 ? 'A' : 'B'
            const color = SLOT_COLORS[slot]
            const dashed = i === 1 ? '5 3' : undefined
            const L = car.dimensoes_mm.comprimento * scale
            const W = car.dimensoes_mm.largura * scale
            return (
              <rect
                key={`top-${slot}-${car.id}`}
                x={cx - L / 2}
                y={topCy - W / 2}
                width={L}
                height={W}
                rx={Math.min(10, W * 0.22)}
                fill={color}
                fillOpacity={i === 0 ? 0.1 : 0.05}
                stroke={color}
                strokeWidth={1.5}
                strokeDasharray={dashed}
              />
            )
          })}
        </g>
      )}
    </svg>
  )
}
