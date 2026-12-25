import { SLOT_COLORS } from '../../lib/theme'
import { num } from '../../lib/format'
import { measureStatus } from '../../lib/measureStatus'
import { STATE_LABELS, diffBA, formatSigned } from '../../lib/compare'
import type { Car, MeasureKey } from '../../data/cars'
import MeasureBadge from '../hud/MeasureBadge'

export interface ComparisonBarProps {
  label: string
  description?: string
  note?: string
  unit?: string
  measureKey?: MeasureKey
  direction?: 'higher' | 'lower'
  aCar: Car
  bCar?: Car
  va?: number
  vb?: number
  /** Quando definido, escala as barras em relação a este máximo (ex.: em rankings). */
  maxOverride?: number
  format: (value: number) => string
}

/** Barra comparativa horizontal com destaque discreto do vencedor e respeito por "menor é melhor". */
export default function ComparisonBar({
  label,
  description,
  note,
  unit,
  measureKey,
  direction = 'higher',
  aCar,
  bCar,
  va,
  vb,
  maxOverride,
  format,
}: ComparisonBarProps) {
  const single = bCar === undefined
  const values = single ? [va] : [va, vb]
  const finite = values.filter((v): v is number => v !== undefined && Number.isFinite(v))
  const max = Math.max(maxOverride ?? 0, ...finite, 1)

  const hasBoth = !single && va !== undefined && vb !== undefined && Number.isFinite(va) && Number.isFinite(vb)
  const isTie = hasBoth && Math.abs(va - vb) < 1e-9
  const aWins = hasBoth && !isTie && (direction === 'higher' ? va > vb : va < vb)
  const bWins = hasBoth && !isTie && (direction === 'higher' ? vb > va : vb < va)

  const deltaLabel = (() => {
    const diff = hasBoth ? diffBA(va, vb) : undefined
    if (diff === undefined) return null
    if (isTie) return 'igual'
    const digits = Math.abs(diff) < 10 && !Number.isInteger(diff) ? 1 : 0
    const pct = va !== undefined && va !== 0 ? ` (${formatSigned((diff / va) * 100, 1)} %)` : ''
    const suffix = unit ? ` ${unit}` : ''
    return `B ${formatSigned(diff, digits)}${suffix}${pct}`
  })()

  return (
    <div className="space-y-1.5 rounded-xl border border-white/[0.08] bg-white/[0.025] px-3 py-2.5">
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span className="min-w-0">
          <span className="text-white/90">{label}</span>
          {(note || direction === 'lower') && (
            <span className="ml-1.5 text-[10px] text-white/45">
              ({[note, direction === 'lower' && !note?.includes('menor') ? 'menor é melhor' : ''].filter(Boolean).join(', ')})
            </span>
          )}
          {description && (
            <span className="block text-[10px] leading-snug text-white/45">{description}</span>
          )}
        </span>
        {deltaLabel && (
          <span
            className="shrink-0 text-[11px] tabular-nums"
            style={{ color: bWins ? SLOT_COLORS.B : aWins ? SLOT_COLORS.A : 'rgb(255 255 255 / 0.55)' }}
          >
            {deltaLabel}
          </span>
        )}
      </div>

      {(single ? (['A'] as const) : (['A', 'B'] as const)).map((slot, i) => {
        const car = i === 0 ? aCar : bCar!
        const value = values[i]
        const missing = value === undefined || !Number.isFinite(value)
        const wins = i === 0 ? aWins : bWins
        const loses = hasBoth && !isTie && !wins
        const status = measureKey ? measureStatus(car, measureKey) : undefined
        const pct = missing ? 0 : Math.max(2, Math.min(100, (value / max) * 100))

        return (
          <div key={slot} className={`flex items-center gap-2 ${loses ? 'opacity-65' : ''}`}>
            {!single && (
              <span
                className="w-3 shrink-0 text-[10px] font-semibold"
                style={{ color: SLOT_COLORS[slot] }}
                aria-hidden="true"
              >
                {slot}
              </span>
            )}
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
              {!missing && (
                <div
                  className="h-full rounded-full transition-[width] duration-500"
                  style={{
                    width: `${pct}%`,
                    background: SLOT_COLORS[slot],
                    opacity: wins || single || isTie ? 1 : 0.45,
                  }}
                />
              )}
            </div>
            {status && <MeasureBadge status={status} compact />}
            <span className="w-20 shrink-0 text-right text-xs tabular-nums">
              <span className="sr-only">{slot}: </span>
              {missing ? (
                <span className="text-white/40">{STATE_LABELS.missing}</span>
              ) : (
                <span className={wins ? 'font-semibold text-white' : 'text-white/85'}>
                  {format(value)}
                </span>
              )}
            </span>
          </div>
        )
      })}
      {hasBoth && Math.abs(va) < 1e-9 && Math.abs(vb) < 1e-9 && (
        <p className="text-[10px] text-white/40 tabular-nums">{num(0)} em ambos</p>
      )}
    </div>
  )
}
