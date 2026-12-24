import { MEASURE_STATUS_META, type MeasureStatus } from '../../lib/measureStatus'

interface MeasureBadgeProps {
  status: MeasureStatus
  prefix?: string
  compact?: boolean
}

/** Selo visual do estado de validação de uma medida (verificada, a confirmar, estimada ou em falta). */
export default function MeasureBadge({ status, prefix, compact = false }: MeasureBadgeProps) {
  const meta = MEASURE_STATUS_META[status]
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border font-medium whitespace-nowrap ${
        compact ? 'px-1.5 py-0 text-[9px] leading-4' : 'px-2 py-0.5 text-[10px]'
      } ${meta.classes}`}
    >
      {prefix ? <span className="opacity-75">{prefix}:</span> : null}
      {meta.label}
    </span>
  )
}
