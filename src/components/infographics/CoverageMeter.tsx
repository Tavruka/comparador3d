import { MEASURE_KEYS, MEASURE_STATUS_META, measureStatus, type MeasureStatus } from '../../lib/measureStatus'
import type { Car } from '../../data/cars'

const SEGMENT_COLORS: Record<MeasureStatus, string> = {
  verified: '#34d399',
  to_confirm: '#7dd3fc',
  estimated: '#fbbf24',
  missing: '#fb7185',
}

const LABELS: Record<(typeof MEASURE_KEYS)[number], string> = {
  comprimento: 'Comprimento',
  largura: 'Largura',
  altura: 'Altura',
  distancia_eixos: 'Entre eixos',
}

/** Micro-indicador de 4 segmentos que resume a fiabilidade das 4 dimensões principais. */
export default function CoverageMeter({
  car,
  showText = true,
}: {
  car: Pick<Car, 'dimensoes_mm' | 'estimados' | 'verificacao' | 'demo'>
  showText?: boolean
}) {
  const states = MEASURE_KEYS.map((key) => ({ key, status: measureStatus(car, key) }))
  const verified = states.filter((s) => s.status === 'verified').length
  const estimated = states.filter((s) => s.status === 'estimated').length
  const missing = states.filter((s) => s.status === 'missing').length
  const tooltip = states
    .map((s) => `${LABELS[s.key]}: ${MEASURE_STATUS_META[s.status].label}`)
    .join(' · ')

  const summaryText =
    verified === 4
      ? '4/4 verificadas'
      : missing > 0
        ? `${missing} em falta`
        : estimated > 0
          ? `${estimated} estimada${estimated > 1 ? 's' : ''}`
          : `${states.length - verified} a confirmar`

  return (
    <span className="inline-flex items-center gap-1.5 text-[10px] text-white/60" title={tooltip} aria-label={`Qualidade das medidas: ${tooltip}`}>
      <span className="inline-flex items-center gap-0.5" aria-hidden="true">
        {states.map(({ key, status }) => (
          <span
            key={key}
            className="h-1.5 w-2.5 rounded-[2px]"
            style={{ background: SEGMENT_COLORS[status], opacity: status === 'missing' ? 0.45 : 0.9 }}
          />
        ))}
      </span>
      {showText && <span className="tabular-nums whitespace-nowrap">{summaryText}</span>}
    </span>
  )
}
