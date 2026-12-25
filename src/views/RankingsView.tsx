import { useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { fmt, name, range, type Shared } from '../lib/axis'
import { measureStatus } from '../lib/measureStatus'
import { SLOT_COLORS } from '../lib/theme'
import TypeFilter from '../components/TypeFilter'
import { filterByType } from '../lib/vehicleType'
import MeasureBadge from '../components/hud/MeasureBadge'
import type { Car, MeasureKey } from '../data/cars'

interface Ranking {
  id: string
  label: string
  metric: string
  measureKey?: MeasureKey
  /** Valor numérico a ordenar (menor fica primeiro). */
  sortValue: (car: Car) => number | undefined
  /** Valor bruto positivo para calcular o tamanho da barra. */
  barValue: (car: Car) => number | undefined
  /** Se true, uma barra mais curta representa melhor resultado (ex.: peso, consumo). */
  lowerIsBetter?: boolean
  show: (car: Car) => string
}

const RANKINGS: Ranking[] = [
  {
    id: 'autonomia',
    label: 'Maior Autonomia WLTP',
    metric: 'autonomia WLTP',
    sortValue: (car) => {
      const v = range(car)
      return v === undefined ? undefined : -v
    },
    barValue: (car) => range(car),
    show: (car) => fmt(range(car), 'km'),
  },
  {
    id: 'consumo-ev',
    label: 'Menor Consumo Elétrico',
    metric: 'consumo elétrico (kWh/100 km)',
    sortValue: (car) => (car.consumo_wltp?.unidade === 'kWh/100 km' ? car.consumo_wltp.valor : undefined),
    barValue: (car) => (car.consumo_wltp?.unidade === 'kWh/100 km' ? car.consumo_wltp.valor : undefined),
    lowerIsBetter: true,
    show: (car) => (car.consumo_wltp ? `${car.consumo_wltp.valor.toLocaleString('pt-PT', { maximumFractionDigits: 1 })} kWh/100 km` : '—'),
  },
  {
    id: 'consumo-comb',
    label: 'Menor Consumo Combustível',
    metric: 'consumo combustível (l/100 km)',
    sortValue: (car) => {
      const v = car.consumo_wltp?.unidade === 'l/100 km'
        ? car.consumo_wltp.valor
        : car.autonomia_ou_consumo?.tipo === 'consumo' && car.autonomia_ou_consumo.unidade === 'l/100 km'
          ? car.autonomia_ou_consumo.valor
          : undefined
      return v
    },
    barValue: (car) =>
      car.consumo_wltp?.unidade === 'l/100 km'
        ? car.consumo_wltp.valor
        : car.autonomia_ou_consumo?.tipo === 'consumo' && car.autonomia_ou_consumo.unidade === 'l/100 km'
          ? car.autonomia_ou_consumo.valor
          : undefined,
    lowerIsBetter: true,
    show: (car) => {
      const v = car.consumo_wltp?.unidade === 'l/100 km'
        ? car.consumo_wltp.valor
        : car.autonomia_ou_consumo?.tipo === 'consumo' && car.autonomia_ou_consumo.unidade === 'l/100 km'
          ? car.autonomia_ou_consumo.valor
          : undefined
      return v !== undefined ? `${v.toLocaleString('pt-PT', { maximumFractionDigits: 1 })} l/100 km` : '—'
    },
  },
  {
    id: 'co2',
    label: 'Menores Emissões CO₂',
    metric: 'emissões de CO₂ (g/km)',
    sortValue: (car) => car.co2_g_km,
    barValue: (car) => car.co2_g_km,
    lowerIsBetter: true,
    show: (car) => (car.co2_g_km !== undefined ? fmt(car.co2_g_km, 'g/km') : '—'),
  },
  {
    id: 'compactos',
    label: 'Mais Compactos',
    metric: 'comprimento',
    measureKey: 'comprimento',
    sortValue: (car) => car.dimensoes_mm.comprimento,
    barValue: (car) => car.dimensoes_mm.comprimento,
    lowerIsBetter: true,
    show: (car) => fmt(car.dimensoes_mm.comprimento, 'mm'),
  },
  {
    id: 'entre-eixos',
    label: 'Maior Entre Eixos',
    metric: 'distância entre eixos (espaço interior)',
    measureKey: 'distancia_eixos',
    sortValue: (car) => (car.dimensoes_mm.distancia_eixos === undefined ? undefined : -car.dimensoes_mm.distancia_eixos),
    barValue: (car) => car.dimensoes_mm.distancia_eixos,
    show: (car) => fmt(car.dimensoes_mm.distancia_eixos, 'mm'),
  },
  {
    id: 'leves',
    label: 'Mais Leves',
    metric: 'peso (ordem de marcha)',
    sortValue: (car) => car.peso_kg,
    barValue: (car) => car.peso_kg,
    lowerIsBetter: true,
    show: (car) => fmt(car.peso_kg, 'kg'),
  },
  {
    id: 'bagageira',
    label: 'Maior Bagageira',
    metric: 'capacidade de bagageira (+ frunk)',
    sortValue: (car) => {
      const b = car.dimensoes_mm.bagageira_litros
      return b === undefined ? undefined : -(b + (car.frunk_litros ?? 0))
    },
    barValue: (car) => {
      const b = car.dimensoes_mm.bagageira_litros
      return b === undefined ? undefined : b + (car.frunk_litros ?? 0)
    },
    show: (car) => {
      const b = car.dimensoes_mm.bagageira_litros
      return b !== undefined ? fmt(b + (car.frunk_litros ?? 0), 'L') : '—'
    },
  },
  {
    id: 'potencia',
    label: 'Maior Potência',
    metric: 'potência (cv)',
    sortValue: (car) => (car.potencia_cv === undefined ? undefined : -car.potencia_cv),
    barValue: (car) => car.potencia_cv,
    show: (car) => fmt(car.potencia_cv, 'cv'),
  },
  {
    id: 'peso-potencia',
    label: 'Melhor Peso / Potência',
    metric: 'kg por cavalo (agilidade)',
    sortValue: (car) => (car.peso_kg && car.potencia_cv ? car.peso_kg / car.potencia_cv : undefined),
    barValue: (car) => (car.peso_kg && car.potencia_cv ? car.peso_kg / car.potencia_cv : undefined),
    lowerIsBetter: true,
    show: (car) => (car.peso_kg && car.potencia_cv ? `${(car.peso_kg / car.potencia_cv).toLocaleString('pt-PT', { maximumFractionDigits: 1 })} kg/cv` : '—'),
  },
  {
    id: 'velocidade',
    label: 'Maior Vel. Máxima',
    metric: 'velocidade máxima',
    sortValue: (car) => (car.velocidade_maxima_kmh === undefined ? undefined : -car.velocidade_maxima_kmh),
    barValue: (car) => car.velocidade_maxima_kmh,
    show: (car) => fmt(car.velocidade_maxima_kmh, 'km/h'),
  },
  {
    id: 'carga-dc',
    label: 'Carregamento Rápido DC',
    metric: 'potência máxima DC (kW)',
    sortValue: (car) => (car.carregamento_dc_kw === undefined ? undefined : -car.carregamento_dc_kw),
    barValue: (car) => car.carregamento_dc_kw,
    show: (car) => fmt(car.carregamento_dc_kw, 'kW'),
  },
  {
    id: 'preco-potencia',
    label: 'Melhor Preço / Potência',
    metric: 'preço por cavalo',
    sortValue: (car) => (car.preco_eur && car.potencia_cv ? car.preco_eur / car.potencia_cv : undefined),
    barValue: (car) => (car.preco_eur && car.potencia_cv ? car.preco_eur / car.potencia_cv : undefined),
    lowerIsBetter: true,
    show: (car) => (car.preco_eur && car.potencia_cv ? fmt(Math.round(car.preco_eur / car.potencia_cv), '€/cv') : '—'),
  },
]

function comparisonPair(car: Car, picks: Shared['picks']) {
  if (picks.B === car.id) return picks.A === car.id ? undefined : picks.A
  return picks.B
}

export default function RankingsView({ cars, picks, duel, types, setTypes }: Shared) {
  const [tab, setTab] = useState(0)
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])
  const current = RANKINGS[tab]

  const pool = useMemo(() => filterByType(cars, types), [cars, types])

  const ranked = useMemo(
    () =>
      pool
        .flatMap((car) => {
          const value = current.sortValue(car)
          const raw = current.barValue(car)
          return value === undefined || raw === undefined ? [] : [{ car, value, raw }]
        })
        .sort((a, b) => a.value - b.value || name(a.car).localeCompare(name(b.car), 'pt')),
    [pool, current],
  )

  const rows = ranked.slice(0, 12)
  const maxRaw = Math.max(...rows.map((r) => r.raw), 1)
  const missing = pool.length - ranked.length

  const onTabKey = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let next = index
    if (event.key === 'ArrowRight') next = (index + 1) % RANKINGS.length
    else if (event.key === 'ArrowLeft') next = (index - 1 + RANKINGS.length) % RANKINGS.length
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = RANKINGS.length - 1
    else return
    event.preventDefault()
    setTab(next)
    tabRefs.current[next]?.focus()
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="mb-1 font-title text-3xl">Rankings</h1>
      <p className="mb-4 text-sm text-zinc-400">
        Calculados automaticamente a partir dos dados disponíveis no catálogo. Carros sem o campo ficam de fora (nunca
        contam como 0).
      </p>

      <TypeFilter cars={cars} selected={types} onChange={setTypes} className="mb-4 border-b border-white/10 pb-4" />

      <div role="tablist" aria-label="Rankings disponíveis" className="mb-5 flex flex-wrap gap-2">
        {RANKINGS.map((ranking, index) => {
          const active = index === tab
          return (
            <button
              key={ranking.id}
              ref={(node) => {
                tabRefs.current[index] = node
              }}
              id={`ranking-tab-${ranking.id}`}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls={`ranking-panel-${ranking.id}`}
              tabIndex={active ? 0 : -1}
              onClick={() => setTab(index)}
              onKeyDown={(event) => onTabKey(event, index)}
              className={`btn ${active ? 'bg-white text-black' : ''}`}
            >
              {ranking.label}
            </button>
          )
        })}
      </div>

      <div
        id={`ranking-panel-${current.id}`}
        role="tabpanel"
        aria-labelledby={`ranking-tab-${current.id}`}
        tabIndex={0}
        className="focus-visible:outline-none"
      >
        <p className="mb-4 text-sm text-zinc-400">
          {current.label}: <span className="text-zinc-200 tabular-nums">{ranked.length}</span> de {pool.length} carros com{' '}
          {current.metric}
          {current.lowerIsBetter ? ' (menor é melhor)' : ''}
          {missing > 0 ? ` · ${missing} sem dados` : ''}.
        </p>

        {rows.length ? (
          <ol className="space-y-2">
            {rows.map(({ car, raw }, index) => {
              const pct = Math.max(4, Math.min(100, (raw / maxRaw) * 100))
              const status = current.measureKey ? measureStatus(car, current.measureKey) : undefined
              return (
                <li
                  key={car.id}
                  className="glass flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:gap-4"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span className="num w-6 shrink-0 text-sm text-zinc-500">{index + 1}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate font-medium">{name(car)}</span>
                        {status && <MeasureBadge status={status} compact />}
                        {car.demo && <span className="text-[10px] text-amber-200/70">Demo</span>}
                      </div>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                        <div
                          className="h-full rounded-full transition-[width] duration-500"
                          style={{
                            width: `${pct}%`,
                            background: index === 0 ? SLOT_COLORS.B : SLOT_COLORS.A,
                            opacity: index === 0 ? 1 : 0.72,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
                    <span className="num text-sm font-semibold tabular-nums">{current.show(car)}</span>
                    <button
                      type="button"
                      className="btn border-a"
                      aria-label={`Comparar ${name(car)} no estúdio`}
                      onClick={() => duel(car.id, comparisonPair(car, picks))}
                    >
                      Estúdio 3D
                    </button>
                  </div>
                </li>
              )
            })}
          </ol>
        ) : (
          <p className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-sm text-zinc-400">
            Ainda não há carros com este dado registado nesta fonte.
          </p>
        )}
      </div>
    </div>
  )
}
