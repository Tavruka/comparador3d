import type { Car } from '../data/cars'
import { BRAND_CONFIG } from '../config/brand'
import { ACCENT, fuel, name, range, type Shared } from '../lib/axis'
import { num, signed } from '../lib/format'
import TypeFilter from '../components/TypeFilter'
import { filterByType, vehicleType } from '../lib/vehicleType'
import BlueprintOverlay from '../components/infographics/BlueprintOverlay'

interface Duel {
  title: string
  subtitle: string
  a: Car
  b: Car
}

function pairSummary(a: Car, b: Car) {
  const items: { label: string; value: string }[] = []
  const ra = range(a)
  const rb = range(b)
  if (ra != null && rb != null && ra !== rb) {
    items.push({ label: 'WLTP', value: `${signed(rb - ra)} km` })
  }
  if (a.potencia_cv != null && b.potencia_cv != null && a.potencia_cv !== b.potencia_cv) {
    items.push({ label: 'Potência', value: `${signed(b.potencia_cv - a.potencia_cv)} cv` })
  }
  const dLen = (b.dimensoes_mm.comprimento - a.dimensoes_mm.comprimento) / 10
  if (Math.abs(dLen) >= 0.05) {
    items.push({ label: 'Comp.', value: `${signed(dLen, 1)} cm` })
  }
  return items.slice(0, 3)
}

export default function HomeView({ cars, picks, pick, duel, types, setTypes }: Shared) {
  const pool = filterByType(cars, types)
  const byName = (pattern: RegExp) => cars.find((car) => pattern.test(name(car)))
  const electricSuv = cars.filter((car) => car.segmento === 'SUV' && fuel(car) === 'Elétrico')
  const city = cars
    .filter((car) => vehicleType(car) === 'citadino')
    .sort((a, b) => a.dimensoes_mm.comprimento - b.dimensoes_mm.comprimento)

  const duels = [
    {
      title: 'Berlinas Elétricas',
      subtitle: 'Mesma família: espaço, WLTP e potência',
      a: byName(/CLA 250|i5/),
      b: byName(/i4 eDrive40|ES/),
    },
    {
      title: 'SUVs Elétricos',
      subtitle: 'Mesma família: autonomia, porte e garagem',
      a: electricSuv[0],
      b: electricSuv[1],
    },
    {
      title: 'Citadinos',
      subtitle: 'Mesma família: agilidade, peso e consumo',
      a: city[0],
      b: city[1],
    },
  ].filter((item): item is Duel => Boolean(item.a && item.b && item.a.id !== item.b.id))

  const same = Boolean(picks.A && picks.B && picks.A === picks.B)
  const canDuel = Boolean(picks.A && picks.B && !same)

  return (
    <div
      className="px-4 py-16 md:py-24"
      style={{
        background:
          'radial-gradient(60% 45% at 25% 0, color-mix(in srgb, var(--accent-a) 16%, transparent), transparent), radial-gradient(60% 45% at 75% 0, color-mix(in srgb, var(--accent-b) 16%, transparent), transparent)',
      }}
    >
      <div className="mx-auto max-w-4xl text-center">
        <p className="text-[11px] font-medium tracking-[0.28em] text-zinc-400 uppercase">{BRAND_CONFIG.tagline}</p>
        <h1 className="mt-4 font-title text-4xl font-semibold tracking-tight md:text-6xl">
          Compara carros novos lado a lado.
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-sm text-zinc-400 md:text-base">
          Autonomia, consumos, potência, equipamento, garagem e proporções em 3D num só sítio.
        </p>
        <p className="mx-auto mt-2 text-[11px] text-zinc-500">
          Silhuetas ilustrativas à escala real · Dados abertos e fichas de referência por confirmar · Sem ligação às marcas
        </p>

        <TypeFilter cars={cars} selected={types} onChange={setTypes} className="mt-10 justify-center" />

        <div className="mt-4 grid gap-4 text-left md:grid-cols-2">
          {(['A', 'B'] as const).map((slot) => (
            <label key={slot} className="flex flex-col gap-2">
              <span className="pl-1 text-[11px] tracking-[0.2em] text-zinc-400 uppercase">Veículo {slot}</span>
              <select
                aria-label={`Escolher Veículo ${slot}`}
                value={picks[slot] ?? ''}
                onChange={(event) => {
                  if (event.target.value) pick(slot, event.target.value)
                }}
                className="field"
                style={{ borderColor: ACCENT[slot] }}
              >
                <option value="" disabled>
                  Escolher Veículo {slot}
                </option>
                {/* O carro já escolhido fica sempre na lista, mesmo fora do filtro. */}
                {cars.filter((car) => car.id === picks[slot] || pool.includes(car)).map((car) => (
                  <option key={car.id} value={car.id}>
                    {name(car)}
                    {car.demo ? ' · demonstração' : ''}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
        <button
          type="button"
          disabled={!canDuel}
          onClick={() => picks.A && picks.B && duel(picks.A, picks.B)}
          className="mt-6 rounded-full bg-white px-8 py-3 font-semibold text-black transition hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Comparar em 3D
        </button>
        {same && <p className="mt-3 text-xs text-amber-200/80">Escolhe dois carros diferentes para iniciar a comparação.</p>}

        <h2 className="mt-20 mb-1 text-left font-title text-2xl">Duelos da mesma família</h2>
        <p className="mb-4 text-left text-xs text-zinc-500">
          Comparar dentro do mesmo segmento destaca melhor autonomia, potência, peso e diferenças reais de porte.
        </p>
        <div className="grid gap-4 text-left md:grid-cols-3">
          {duels.map(({ title, subtitle, a, b }) => {
            const metrics = pairSummary(a, b)
            return (
              <button
                key={title}
                type="button"
                onClick={() => duel(a.id, b.id)}
                className="glass flex flex-col gap-3 p-5 text-left transition hover:-translate-y-1 focus-visible:-translate-y-1"
              >
                <div>
                  <b className="font-title text-lg">{title}</b>
                  <p className="mt-0.5 text-[11px] text-zinc-400">{subtitle}</p>
                </div>
                <BlueprintOverlay a={a} b={b} compact />
                <div className="space-y-0.5 text-sm">
                  <p className="flex items-center gap-2" style={{ color: ACCENT.A }}>
                    <span className="w-4 border-t-2" style={{ borderColor: ACCENT.A }} aria-hidden="true" />
                    <span className="truncate">{name(a)}</span>
                  </p>
                  <p className="flex items-center gap-2" style={{ color: ACCENT.B }}>
                    <span className="w-4 border-t-2 border-dashed" style={{ borderColor: ACCENT.B }} aria-hidden="true" />
                    <span className="truncate">{name(b)}</span>
                  </p>
                </div>
                {metrics.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 border-t border-white/[0.07] pt-2.5">
                    {metrics.map((m) => (
                      <span
                        key={m.label}
                        className="num rounded-md bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-zinc-300"
                      >
                        <span className="text-zinc-500">{m.label}</span> B {m.value}
                      </span>
                    ))}
                  </div>
                )}
                {(a.demo || b.demo) && (
                  <p className="text-[10px] text-zinc-500">
                    Inclui ficha de demonstração · {num(a.dimensoes_mm.comprimento)} vs {num(b.dimensoes_mm.comprimento)} mm
                  </p>
                )}
              </button>
            )
          })}
        </div>
        {!duels.length && <p className="text-left text-sm text-zinc-400">Ainda não há carros suficientes para sugerir duelos.</p>}
      </div>
    </div>
  )
}
