import type { Car } from '../../data/cars'
import { consumptionOf, rangeOf } from '../../lib/compare'
import { linhasComDados, resumoDestaque, temValor, type LinhaDestaque } from '../../lib/destaques'

const num = (v: number) => v.toLocaleString('pt-PT', { maximumFractionDigits: 1 })

/** Diferenças principais, sempre à vista. Só entram linhas com pelo menos um valor. */
export default function Destaques({ a, b }: { a: Car; b: Car }) {
  const ca = consumptionOf(a)
  const cb = consumptionOf(b)
  const mesmaUnidade = !ca || !cb || ca.unit === cb.unit
  const linhas: LinhaDestaque[] = [
    { nome: 'Autonomia WLTP', un: 'km', a: rangeOf(a), b: rangeOf(b), melhor: 'maior' },
    { nome: 'Potência', un: 'cv', a: a.potencia_cv, b: b.potencia_cv, melhor: 'maior' },
    { nome: 'Consumo', un: (ca ?? cb)?.unit ?? '', a: mesmaUnidade ? ca?.value : undefined, b: mesmaUnidade ? cb?.value : undefined, melhor: 'menor' },
    { nome: 'Comprimento', un: 'mm', a: a.dimensoes_mm.comprimento, b: b.dimensoes_mm.comprimento },
  ]

  return (
    <ul aria-label="Diferenças principais" className="grid grid-cols-2 gap-2 px-4 pb-2 lg:grid-cols-4">
      {linhasComDados(linhas).map((l) => {
          const max = Math.max(l.a ?? 0, l.b ?? 0)
          const { dif, ganha, maior } = resumoDestaque(l)
          return (
            <li key={l.nome} className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2">
              <p className="flex items-baseline justify-between gap-2 text-[11px] text-zinc-400">
                {l.nome}
                {dif === null ? null : dif === 0 ? (
                  <span className="font-semibold text-zinc-100 tabular-nums">iguais</span>
                ) : ganha ? (
                  <span className="font-semibold text-zinc-100 tabular-nums">{`${ganha}: ${l.melhor === 'menor' ? '−' : '+'}${num(dif)} ${l.un}`}</span>
                ) : (
                  // Sem critério de "melhor" (ex.: comprimento): diferença neutra, sem vencedor.
                  <span className="tabular-nums text-zinc-300" title={`${maior} tem mais ${num(dif)} ${l.un}`}>{`Δ ${num(dif)} ${l.un}`}</span>
                )}
              </p>
              {(['a', 'b'] as const).map((k) => {
                const v = l[k]
                return (
                  <div key={k} className="mt-1 flex items-center gap-2 text-xs">
                    <span className="w-2.5 font-semibold" style={{ color: k === 'a' ? 'var(--accent-a)' : 'var(--accent-b)' }}>{k.toUpperCase()}</span>
                    <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                      {temValor(v) && max > 0 ? <span className="block h-full rounded-full" style={{ width: `${(100 * v) / max}%`, background: k === 'a' ? 'var(--accent-a)' : 'var(--accent-b)' }} /> : null}
                    </span>
                    <span className="shrink-0 text-right whitespace-nowrap tabular-nums">{temValor(v) ? `${num(v)} ${l.un}` : 'sem dados'}</span>
                  </div>
                )
              })}
            </li>
          )
      })}
    </ul>
  )
}
