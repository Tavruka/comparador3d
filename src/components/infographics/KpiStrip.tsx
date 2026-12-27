import type { Car } from '../../data/cars'
import { num } from '../../lib/format'
import { energyKpi } from '../../lib/catalogPresentation'
import { diffBA, formatSigned, rangeOf } from '../../lib/compare'
import { SLOT_COLORS } from '../../lib/theme'
import { silhouetteType } from '../../three/silhouette'

interface KpiItem {
  label: string
  value: string
  unit?: string
  accent?: string
}

/**
 * Faixa de KPIs contextuais:
 * - modo unitário: comprimento, peso, autonomia WLTP e potência;
 * - modo comparação:
 *   - mesma família/carroçaria -> destaca comprimento, entre eixos, peso e WLTP;
 *   - famílias diferentes -> destaca WLTP, potência e peso (evita focar só no óbvio de tamanho).
 * Todas as diferenças são B − A, calculadas antes de arredondar (ver lib/compare).
 */
export default function KpiStrip({ a, b, single = false }: { a: Car; b?: Car; single?: boolean }) {
  if (single || !b) {
    const energy = energyKpi(a)
    const items: KpiItem[] = [
      { label: 'Comprimento', value: num(a.dimensoes_mm.comprimento / 10, 1), unit: 'cm', accent: SLOT_COLORS.A },
      { label: 'Peso', value: a.peso_kg != null ? num(a.peso_kg) : '—', unit: a.peso_kg != null ? 'kg' : undefined },
      { label: energy.label, value: energy.value },
      { label: 'Potência', value: a.potencia_cv != null ? num(a.potencia_cv) : '—', unit: a.potencia_cv != null ? 'cv' : undefined },
    ]
    return (
      <div
        className="pointer-events-auto grid grid-cols-2 gap-1.5 sm:grid-cols-4"
        aria-label={`Resumo técnico de ${a.marca} ${a.modelo}`}
      >
        {items.map((item) => (
          <div key={item.label} className="rounded-xl border border-white/10 bg-[#0a0c12]/70 px-3 py-1.5 backdrop-blur-xl">
            <p className="text-[9px] tracking-[0.14em] text-white/50 uppercase">{item.label}</p>
            <p className="mt-0.5 text-sm font-semibold tabular-nums" style={item.accent ? { color: item.accent } : undefined}>
              {item.value}
              {item.unit && <span className="ml-1 text-[10px] font-normal text-white/55">{item.unit}</span>}
            </p>
          </div>
        ))}
      </div>
    )
  }

  const sameFamily = silhouetteType(a) === silhouetteType(b)
  const diffs: KpiItem[] = []
  const accentFor = (diff: number, higherIsB: boolean) => {
    if (diff === 0) return undefined
    const bSide = higherIsB ? diff > 0 : diff < 0
    return bSide ? SLOT_COLORS.B : SLOT_COLORS.A
  }

  const pushDelta = (
    label: string,
    raw: number | undefined,
    higherIsB: boolean,
    format: (diff: number) => { value: string; unit?: string },
  ) => {
    if (raw === undefined) return
    const shown = format(raw)
    diffs.push({ label, value: shown.value, unit: shown.unit, accent: accentFor(raw, higherIsB) })
  }

  const pushLength = () =>
    pushDelta('Comp. (B−A)', diffBA(a.dimensoes_mm.comprimento, b.dimensoes_mm.comprimento), true, (diff) => ({
      value: Math.abs(diff) < 0.5 ? 'igual' : formatSigned(diff / 10, 1),
      unit: Math.abs(diff) < 0.5 ? undefined : 'cm',
    }))

  const pushWheelbase = () =>
    pushDelta('Entre eixos (B−A)', diffBA(a.dimensoes_mm.distancia_eixos, b.dimensoes_mm.distancia_eixos), true, (diff) => ({
      value: Math.abs(diff) < 0.5 ? 'igual' : formatSigned(diff / 10, 1),
      unit: Math.abs(diff) < 0.5 ? undefined : 'cm',
    }))

  const pushWeight = () =>
    pushDelta('Peso (B−A)', diffBA(a.peso_kg, b.peso_kg), false, (diff) => ({
      value: diff === 0 ? 'igual' : formatSigned(diff),
      unit: diff === 0 ? undefined : 'kg',
    }))

  const pushRange = () =>
    pushDelta('WLTP (B−A)', diffBA(rangeOf(a), rangeOf(b)), true, (diff) => ({
      value: diff === 0 ? 'igual' : formatSigned(diff),
      unit: diff === 0 ? undefined : 'km',
    }))

  const pushPower = () =>
    pushDelta('Potência (B−A)', diffBA(a.potencia_cv, b.potencia_cv), true, (diff) => ({
      value: diff === 0 ? 'igual' : formatSigned(diff),
      unit: diff === 0 ? undefined : 'cv',
    }))

  if (sameFamily) {
    pushLength()
    pushWheelbase()
    pushRange()
    pushWeight()
    pushPower()
  } else {
    pushRange()
    pushPower()
    pushWeight()
    pushLength()
  }

  if (!diffs.some((item) => item.label.startsWith('WLTP'))) {
    const energyA = energyKpi(a)
    const energyB = energyKpi(b)
    if (energyA.kind !== 'missing' || energyB.kind !== 'missing') {
      diffs.unshift({ label: 'Energia', value: `${energyA.value} · ${energyB.value}` })
    }
  }

  return (
    <div
      className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5"
      aria-label="Resumo comparativo B face a A"
    >
      {diffs.slice(0, 4).map((item) => (
        <div
          key={item.label}
          className="rounded-lg border border-white/10 bg-[#0a0c12]/70 px-2.5 py-1 text-center backdrop-blur-xl"
        >
          <span className="block text-[9px] tracking-[0.12em] text-white/45 uppercase">{item.label}</span>
          <span className="text-xs font-semibold tabular-nums" style={item.accent ? { color: item.accent } : undefined}>
            {item.value}
            {item.unit && <span className="ml-0.5 text-[10px] font-normal text-white/55">{item.unit}</span>}
          </span>
        </div>
      ))}
    </div>
  )
}
