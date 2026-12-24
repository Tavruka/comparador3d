import type { Car } from '../../data/cars'
import { eur, num, signed } from '../../lib/format'
import { SLOT_COLORS } from '../../lib/theme'
import { silhouetteType } from '../../three/silhouette'
import { rangeKm } from '../../utils/chatRouter'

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
 *   - famílias diferentes -> destaca WLTP, potência, peso e preço (evita focar só no óbvio de tamanho).
 */
export default function KpiStrip({ a, b, single = false }: { a: Car; b?: Car; single?: boolean }) {
  if (single || !b) {
    const r = rangeKm(a)
    const items: KpiItem[] = [
      { label: 'Comprimento', value: num(a.dimensoes_mm.comprimento / 10, 1), unit: 'cm', accent: SLOT_COLORS.A },
      { label: 'Peso', value: a.peso_kg != null ? num(a.peso_kg) : '—', unit: a.peso_kg != null ? 'kg' : undefined },
      { label: 'WLTP', value: r != null ? num(r) : '—', unit: r != null ? 'km' : undefined },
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

  const pushLength = () => {
    const dLen = (b.dimensoes_mm.comprimento - a.dimensoes_mm.comprimento) / 10
    diffs.push({
      label: 'Comp. (B−A)',
      value: Math.abs(dLen) < 0.05 ? 'igual' : signed(dLen, 1),
      unit: Math.abs(dLen) < 0.05 ? undefined : 'cm',
      accent: Math.abs(dLen) < 0.05 ? undefined : dLen > 0 ? SLOT_COLORS.B : SLOT_COLORS.A,
    })
  }

  const pushWheelbase = () => {
    if (a.dimensoes_mm.distancia_eixos != null && b.dimensoes_mm.distancia_eixos != null) {
      const dWb = (b.dimensoes_mm.distancia_eixos - a.dimensoes_mm.distancia_eixos) / 10
      diffs.push({
        label: 'Entre eixos',
        value: Math.abs(dWb) < 0.05 ? 'igual' : signed(dWb, 1),
        unit: Math.abs(dWb) < 0.05 ? undefined : 'cm',
        accent: Math.abs(dWb) < 0.05 ? undefined : dWb > 0 ? SLOT_COLORS.B : SLOT_COLORS.A,
      })
    }
  }

  const pushWeight = () => {
    if (a.peso_kg != null && b.peso_kg != null) {
      const dKg = b.peso_kg - a.peso_kg
      diffs.push({
        label: 'Peso (B−A)',
        value: dKg === 0 ? 'igual' : signed(dKg),
        unit: dKg === 0 ? undefined : 'kg',
        accent: dKg === 0 ? undefined : dKg < 0 ? SLOT_COLORS.B : SLOT_COLORS.A,
      })
    }
  }

  const pushRange = () => {
    const ra = rangeKm(a)
    const rb = rangeKm(b)
    if (ra != null && rb != null) {
      const dKm = rb - ra
      diffs.push({
        label: 'WLTP (B−A)',
        value: dKm === 0 ? 'igual' : signed(dKm),
        unit: dKm === 0 ? undefined : 'km',
        accent: dKm === 0 ? undefined : dKm > 0 ? SLOT_COLORS.B : SLOT_COLORS.A,
      })
    }
  }

  const pushPower = () => {
    if (a.potencia_cv != null && b.potencia_cv != null) {
      const dCv = b.potencia_cv - a.potencia_cv
      diffs.push({
        label: 'Potência (B−A)',
        value: dCv === 0 ? 'igual' : signed(dCv),
        unit: dCv === 0 ? undefined : 'cv',
        accent: dCv === 0 ? undefined : dCv > 0 ? SLOT_COLORS.B : SLOT_COLORS.A,
      })
    }
  }

  const pushPrice = () => {
    if (a.preco_eur != null && b.preco_eur != null) {
      const dEur = b.preco_eur - a.preco_eur
      diffs.push({
        label: 'Preço (B−A)',
        value: dEur === 0 ? 'igual' : `${dEur > 0 ? '+' : '−'}${eur(Math.abs(dEur))}`,
        accent: dEur === 0 ? undefined : dEur < 0 ? SLOT_COLORS.B : SLOT_COLORS.A,
      })
    }
  }

  if (sameFamily) {
    pushLength()
    pushWheelbase()
    pushRange()
    pushWeight()
    pushPower()
    pushPrice()
  } else {
    pushRange()
    pushPower()
    pushWeight()
    pushPrice()
    pushLength()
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
