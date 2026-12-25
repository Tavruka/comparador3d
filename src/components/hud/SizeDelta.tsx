/** Diferenças de tamanho entre B e A, em centímetros (ex.: "+12 cm de comprimento"). */
import type { Car, MeasureKey } from '../../data/cars'
import { measureStatus } from '../../lib/measureStatus'
import { STATE_LABELS, diffBA, formatSigned } from '../../lib/compare'

const ROWS: { key: MeasureKey; label: string }[] = [
  { key: 'comprimento', label: 'de comprimento' },
  { key: 'largura', label: 'de largura' },
  { key: 'altura', label: 'de altura' },
  { key: 'distancia_eixos', label: 'entre eixos' },
]

export default function SizeDelta({ a, b }: { a: Car; b: Car }) {
  const rows = ROWS.map(({ key, label }) => {
    const sa = measureStatus(a, key)
    const sb = measureStatus(b, key)
    const raw = diffBA(a.dimensoes_mm[key], b.dimensoes_mm[key])
    if (sa === 'missing' || sb === 'missing' || raw === undefined) {
      return { key, text: `${STATE_LABELS.missing} ${label}`, note: '', missing: true }
    }
    // Converte para cm só depois de calcular B − A em mm.
    const base = raw === 0 ? `igual ${label}` : `${formatSigned(raw / 10, 1)} cm ${label}`
    const note = sa === 'estimated' || sb === 'estimated' ? STATE_LABELS.estimated : sa === 'to_confirm' || sb === 'to_confirm' ? STATE_LABELS.to_confirm : ''
    return { key, text: base, note, missing: false }
  })
  const anyEstimated = rows.some((row) => row.note === STATE_LABELS.estimated)
  const anyToConfirm = rows.some((row) => row.note === STATE_LABELS.to_confirm)

  return (
    <div
      className="pointer-events-auto rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-center text-[11px] tabular-nums backdrop-blur"
      aria-label="Diferenças de tamanho do carro B face ao A"
    >
      <p className="mb-1 text-[10px] tracking-[0.16em] uppercase opacity-60">B face a A</p>
      <ul className="space-y-0.5">
        {rows.map((row) => (
          <li key={row.key} className={row.missing ? 'opacity-50' : undefined}>
            {row.text}
            {!row.missing && row.note ? ` · ${row.note}` : ''}
          </li>
        ))}
      </ul>
      {(anyEstimated || anyToConfirm) && (
        <p className="mt-1 text-[10px] opacity-60">
          {[anyEstimated ? `${STATE_LABELS.estimated}*` : '', anyToConfirm ? `· ${STATE_LABELS.to_confirm}` : ''].filter(Boolean).join('  ')}
        </p>
      )}
    </div>
  )
}
