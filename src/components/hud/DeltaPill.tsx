/** Micro-painel central com as 3 diferenças principais, sempre B − A. */
import type { Car } from '../../data/cars'
import { diffBA, formatEurDelta, formatSigned, rangeOf } from '../../lib/compare'
import { SLOT_COLORS } from '../../lib/theme'

interface Metric {
  label: string
  unit: string
  a?: number | null
  b?: number | null
  digits: number
  /** Critérios com direção inequívoca. Peso e tamanho ficam de fora. */
  format: (diff: number) => string
}

export default function DeltaPill({ a, b }: { a: Car; b: Car }) {
  const metrics: Metric[] = [
    { label: 'potência', unit: 'cv', a: a.potencia_cv, b: b.potencia_cv, digits: 0, format: (d) => `${formatSigned(d)} cv` },
    { label: 'autonomia', unit: 'km', a: rangeOf(a), b: rangeOf(b), digits: 0, format: (d) => `${formatSigned(d)} km` },
    { label: 'preço', unit: '€', a: a.preco_eur, b: b.preco_eur, digits: 0, format: formatEurDelta },
    {
      label: 'bagageira',
      unit: 'L',
      a: a.dimensoes_mm.bagageira_litros,
      b: b.dimensoes_mm.bagageira_litros,
      digits: 0,
      format: (d) => `${formatSigned(d)} L`,
    },
  ]

  const deltas = metrics
    .map((metric) => {
      const diff = diffBA(metric.a, metric.b)
      if (diff === undefined || diff === 0) return null
      return {
        ...metric,
        diff,
        // Diferença relativa: destaca o que mais muda entre os dois carros.
        score: Math.abs(diff) / Math.max(Math.abs(metric.a ?? 0), Math.abs(metric.b ?? 0), 1),
      }
    })
    .filter((item): item is Metric & { diff: number; score: number } => item !== null)
    .sort((x, y) => y.score - x.score)
    .slice(0, 3)

  if (!deltas.length) return null

  return (
    <div
      className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-full border border-white/10 bg-zinc-900/70 px-3 py-1.5 text-[11px] backdrop-blur-xl"
      aria-label="Principais diferenças entre os dois carros, B menos A"
    >
      {deltas.map((metric) => (
        <span
          key={metric.label}
          className="font-medium tabular-nums"
          style={{ color: metric.diff > 0 ? SLOT_COLORS.B : SLOT_COLORS.A }}
          title={`${metric.label}: B − A`}
        >
          <span className="opacity-60">{metric.label} </span>
          <span className="sr-only">B menos A: </span>
          {metric.format(metric.diff)}
        </span>
      ))}
    </div>
  )
}
