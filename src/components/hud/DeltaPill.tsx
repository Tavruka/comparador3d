/** Micro-painel central com as 3 diferenças principais entre A e B. */
import type { Car } from '../../data/cars'
import { eur, num } from '../../lib/format'
import { SLOT_COLORS } from '../../lib/theme'
import { rangeKm } from '../../utils/chatRouter'

interface Metric {
  label: string
  unit: string
  a?: number | null
  b?: number | null
  higherIsBetter: boolean
  format: (value: number) => string
}

const shortName = (car: Car): string => car.modelo.split(' ')[0]

export default function DeltaPill({ a, b }: { a: Car; b: Car }) {
  const metrics: Metric[] = [
    { label: 'potência', unit: 'cv', a: a.potencia_cv, b: b.potencia_cv, higherIsBetter: true, format: num },
    { label: 'autonomia', unit: 'km', a: rangeKm(a), b: rangeKm(b), higherIsBetter: true, format: num },
    { label: 'preço', unit: '€', a: a.preco_eur, b: b.preco_eur, higherIsBetter: false, format: eur },
    { label: 'peso', unit: 'kg', a: a.peso_kg, b: b.peso_kg, higherIsBetter: false, format: num },
    {
      label: 'bagageira',
      unit: 'l',
      a: a.dimensoes_mm.bagageira_litros,
      b: b.dimensoes_mm.bagageira_litros,
      higherIsBetter: true,
      format: num,
    },
  ]

  const deltas = metrics
    .filter((metric): metric is Metric & { a: number; b: number } => {
      return metric.a != null && metric.b != null && metric.a !== metric.b
    })
    .map((metric) => ({
      ...metric,
      diff: Math.abs(metric.a - metric.b),
      // Diferença relativa: destaca o que mais muda entre os dois carros.
      score: Math.abs(metric.a - metric.b) / Math.max(metric.a, metric.b, 1),
    }))
    .sort((x, y) => y.score - x.score)
    .slice(0, 3)

  if (!deltas.length) return null

  return (
    <div
      className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-full border border-white/10 bg-zinc-900/70 px-3 py-1.5 text-[11px] backdrop-blur-xl"
      aria-label="Principais diferenças entre os dois carros"
    >
      {deltas.map((metric) => {
        const winner = metric.higherIsBetter
          ? metric.a > metric.b
            ? a
            : b
          : metric.a < metric.b
            ? a
            : b
        const isA = winner.id === a.id
        const sign = metric.higherIsBetter ? '+' : '−'

        return (
          <span
            key={metric.label}
            className="tabular-nums font-medium"
            style={{ color: isA ? SLOT_COLORS.A : SLOT_COLORS.B }}
            title={metric.label}
          >
            {sign}
            {metric.format(metric.diff)} {metric.unit === '€' ? '' : metric.unit} {shortName(winner)}
          </span>
        )
      })}
    </div>
  )
}
