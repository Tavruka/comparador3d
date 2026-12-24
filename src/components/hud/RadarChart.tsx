import { SLOT_COLORS } from '../../lib/theme'

export interface RadarAxis {
  label: string
  /** Valores de A e B, já formatados em `text`. */
  values: [number, number]
  text: [string, string]
  max: number
}

const R = 88

export default function RadarChart({ axes, names }: { axes: RadarAxis[]; names: [string, string] }) {
  const point = (i: number, ratio: number) => {
    const angle = (i / axes.length) * Math.PI * 2 - Math.PI / 2
    return [Math.cos(angle) * R * ratio, Math.sin(angle) * R * ratio] as const
  }
  const polygon = (ratios: number[]) => ratios.map((r, i) => point(i, r).join(',')).join(' ')

  return (
    <figure>
      <svg viewBox="-160 -115 320 230" className="w-full" role="img" aria-label={`Comparação radial entre ${names[0]} e ${names[1]}`}>
        {[0.25, 0.5, 0.75, 1].map((ring) => (
          <polygon key={ring} points={polygon(axes.map(() => ring))} fill="none" stroke="white" strokeOpacity={0.09} />
        ))}
        {axes.map((axis, i) => {
          const [x, y] = point(i, 1)
          const [tx, ty] = point(i, 1.19)
          return (
            <g key={axis.label}>
              <line x2={x} y2={y} stroke="white" strokeOpacity={0.09} />
              <text x={tx} y={ty} dominantBaseline="middle" textAnchor={Math.abs(tx) < 5 ? 'middle' : tx > 0 ? 'start' : 'end'} className="fill-white/60 text-[9.5px]">
                {axis.label}
              </text>
            </g>
          )
        })}
        {(['A', 'B'] as const).map((slot, s) => (
          <g key={slot}>
            <polygon
              points={polygon(axes.map((a) => a.values[s] / a.max))}
              fill={SLOT_COLORS[slot]}
              fillOpacity={0.1}
              stroke={SLOT_COLORS[slot]}
              strokeWidth={2}
              strokeLinejoin="round"
              strokeDasharray={slot === 'B' ? '5 3' : undefined}
            />
            {axes.map((a, i) => {
              const [x, y] = point(i, a.values[s] / a.max)
              const tip = `${names[s]}, ${a.label}: ${a.text[s]}`
              return (
                <circle
                  key={a.label}
                  cx={x}
                  cy={y}
                  r={3.5}
                  fill={SLOT_COLORS[slot]}
                  stroke="#0a0c12"
                  strokeWidth={1.5}
                  tabIndex={0}
                  aria-label={tip}
                >
                  <title>{tip}</title>
                </circle>
              )
            })}
          </g>
        ))}
      </svg>
      <figcaption className="flex justify-center gap-5 text-xs text-white/75">
        {names.map((name, i) => (
          <span key={i} className="flex items-center gap-2">
            <span className={`w-5 border-t-2 ${i ? 'border-dashed' : ''}`} style={{ borderColor: SLOT_COLORS[i ? 'B' : 'A'] }} />
            {name}
          </span>
        ))}
      </figcaption>
    </figure>
  )
}
