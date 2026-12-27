import { useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { Award, Box, SearchX } from 'lucide-react'
import { fmt, name, range, type Shared } from '../lib/axis'
import { filterByType, vehicleType } from '../lib/vehicleType'
import { VEHICLE_TYPE_LABELS } from '../lib/vehicleType'
import TypeFilter from '../components/TypeFilter'
import Silhueta from '../components/Silhueta'
import type { Car } from '../data/cars'
import { brandLabel, splitFamilyVersion } from '../lib/catalogPresentation'

interface Ranking {
  id: string
  label: string
  metric: string
  unit: string
  lower?: boolean
  decimals?: number
  value: (car: Car) => number | undefined
  show: (car: Car) => string
}

const RANKINGS: Ranking[] = [
  { id: 'autonomia', label: 'Maior Autonomia WLTP', metric: 'autonomia WLTP', unit: 'km', value: (car) => range(car), show: (car) => fmt(range(car), 'km') },
  { id: 'consumo-ev', label: 'Menor Consumo Elétrico', metric: 'consumo elétrico', unit: 'kWh/100 km', lower: true, decimals: 1, value: (car) => (car.consumo_wltp?.unidade === 'kWh/100 km' ? car.consumo_wltp.valor : undefined), show: (car) => (car.consumo_wltp?.unidade === 'kWh/100 km' ? `${car.consumo_wltp.valor.toLocaleString('pt-PT', { maximumFractionDigits: 1 })} kWh/100 km` : '—') },
  { id: 'consumo-comb', label: 'Menor Consumo Combustível', metric: 'consumo de combustível', unit: 'l/100 km', lower: true, decimals: 1, value: (car) => {
      const v = car.consumo_wltp?.unidade === 'l/100 km' ? car.consumo_wltp.valor : car.autonomia_ou_consumo?.tipo === 'consumo' && car.autonomia_ou_consumo.unidade === 'l/100 km' ? car.autonomia_ou_consumo.valor : undefined
      return v
    }, show: (car) => {
      const v = car.consumo_wltp?.unidade === 'l/100 km' ? car.consumo_wltp.valor : car.autonomia_ou_consumo?.tipo === 'consumo' && car.autonomia_ou_consumo.unidade === 'l/100 km' ? car.autonomia_ou_consumo.valor : undefined
      return v !== undefined ? `${v.toLocaleString('pt-PT', { maximumFractionDigits: 1 })} l/100 km` : '—'
    } },
  { id: 'co2', label: 'Menores Emissões CO₂', metric: 'emissões CO₂', unit: 'g/km', lower: true, value: (car) => car.co2_g_km, show: (car) => (car.co2_g_km !== undefined ? fmt(car.co2_g_km, 'g/km') : '—') },
  { id: 'compactos', label: 'Mais Compactos', metric: 'comprimento', unit: 'mm', lower: true, value: (car) => car.dimensoes_mm.comprimento, show: (car) => fmt(car.dimensoes_mm.comprimento, 'mm') },
  { id: 'entre-eixos', label: 'Maior Entre-Eixos', metric: 'entre-eixos', unit: 'mm', value: (car) => car.dimensoes_mm.distancia_eixos, show: (car) => fmt(car.dimensoes_mm.distancia_eixos, 'mm') },
  { id: 'leves', label: 'Mais Leves', metric: 'peso', unit: 'kg', lower: true, value: (car) => car.peso_kg, show: (car) => fmt(car.peso_kg, 'kg') },
  { id: 'bagageira', label: 'Maior Bagageira', metric: 'bagageira', unit: 'L', value: (car) => { const b = car.dimensoes_mm.bagageira_litros; return b === undefined ? undefined : b + (car.frunk_litros ?? 0) }, show: (car) => { const b = car.dimensoes_mm.bagageira_litros; return b !== undefined ? fmt(b + (car.frunk_litros ?? 0), 'L') : '—' } },
  { id: 'potencia', label: 'Maior Potência', metric: 'potência', unit: 'cv', value: (car) => car.potencia_cv, show: (car) => fmt(car.potencia_cv, 'cv') },
  { id: 'peso-potencia', label: 'Melhor Peso / Potência', metric: 'peso e potência', unit: 'kg/cv', lower: true, decimals: 1, value: (car) => (car.peso_kg && car.potencia_cv ? car.peso_kg / car.potencia_cv : undefined), show: (car) => (car.peso_kg && car.potencia_cv ? `${(car.peso_kg / car.potencia_cv).toLocaleString('pt-PT', { maximumFractionDigits: 1 })} kg/cv` : '—') },
  { id: 'velocidade', label: 'Maior Vel. Máxima', metric: 'velocidade máxima', unit: 'km/h', value: (car) => car.velocidade_maxima_kmh, show: (car) => fmt(car.velocidade_maxima_kmh, 'km/h') },
  { id: 'carga-dc', label: 'Carregamento Rápido DC', metric: 'potência DC', unit: 'kW', value: (car) => car.carregamento_dc_kw, show: (car) => fmt(car.carregamento_dc_kw, 'kW') },
]

const PODIO = ['text-[#FBBF24] drop-shadow-[0_0_8px_rgba(251,191,36,0.6)]', 'text-[#94A3B8]', 'text-[#D97706]']
const FOCO = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8]'

function comparisonPair(car: Car, picks: Shared['picks']) {
  if (picks.B === car.id) return picks.A === car.id ? undefined : picks.A
  return picks.B
}

function defaultRankingTab(cars: Car[]): number {
  const withRange = cars.filter((car) => range(car) != null).length
  if (withRange >= Math.max(3, Math.ceil(cars.length * 0.25))) return 0
  const compact = RANKINGS.findIndex((item) => item.id === 'compactos')
  return compact >= 0 ? compact : 0
}

export default function RankingsView({ cars, picks, duel, types, setTypes }: Shared) {
  const [tab, setTab] = useState(() => defaultRankingTab(cars))
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])
  const m = RANKINGS[tab]

  const pool = useMemo(() => filterByType(cars, types), [cars, types])

  const ranked = useMemo(
    () =>
      pool
        .flatMap((car) => {
          const v = m.value(car)
          return v === undefined ? [] : [{ car, v }]
        })
        .sort((a, b) => (m.lower ? a.v - b.v : b.v - a.v) || name(a.car).localeCompare(name(b.car), 'pt')),
    [pool, m],
  )

  const rows = ranked.slice(0, 12)
  const melhor = rows[0]?.v ?? 0
  const largura = (v: number) => {
    if (melhor === 0) return 100
    if (v === melhor) return 100
    return (100 * (m.lower ? melhor : v)) / (m.lower ? v : melhor)
  }
  const numero = (v: number) => v.toLocaleString('pt-PT', { maximumFractionDigits: m.decimals ?? 0 })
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
    <div className="min-h-screen bg-[#0B0D10] px-4 py-10 text-zinc-100">
      <div className="mx-auto max-w-3xl">
        <p className="text-xs font-medium tracking-[0.2em] text-[#38BDF8]">CLASSIFICAÇÕES</p>
        <h1 className="mt-1 font-title text-3xl font-semibold tracking-tight">Rankings</h1>
        <p className="mt-1 text-sm text-zinc-400">Calculados automaticamente a partir dos dados disponíveis no catálogo. Carros sem o campo ficam de fora (nunca contam como 0).</p>

        <div className="mt-5 rounded-2xl border border-white/10 bg-[#11141A]/80 p-5 backdrop-blur-md">
          <TypeFilter cars={cars} selected={types} onChange={setTypes} className="mb-4" />

          <div className="my-4 border-t border-white/10" />
          <label className="mb-3 block md:hidden">
            <span className="mb-1 block text-xs text-zinc-400">Critério</span>
            <select
              aria-label="Critério do ranking"
              value={tab}
              onChange={(e) => setTab(Number(e.target.value))}
              className="w-full rounded-xl border border-white/10 bg-[#0B0D10] px-3 py-2.5 text-sm text-zinc-200"
            >
              {RANKINGS.map((x, n) => <option key={x.id} value={n}>{x.label}</option>)}
            </select>
          </label>
          <div role="group" aria-label="Critério" className="hidden flex-wrap gap-2 md:flex">
            {RANKINGS.map((x, n) => (
              <button
                key={x.id}
                ref={(el) => { tabRefs.current[n] = el }}
                type="button"
                aria-pressed={n === tab}
                onKeyDown={(e) => onTabKey(e, n)}
                onClick={() => setTab(n)}
                className={`rounded-full border px-3 py-1.5 text-xs ${FOCO} ${n === tab ? 'border-[#38BDF8] bg-[#38BDF8] font-semibold text-[#082F49] shadow-sm shadow-sky-400/20' : 'border-white/10 bg-[#161A22] text-slate-300 hover:border-white/25'}`}
              >
                {x.label}
              </button>
            ))}
          </div>
        </div>

        <p className="mt-5 flex items-center gap-2 text-sm text-zinc-400" aria-live="polite">
          <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-[#38BDF8]" />
          {m.label}: {ranked.length} de {pool.length} carros com {m.metric} · {missing} sem dados.
        </p>

        <ol className="mt-4 flex flex-col gap-3">
          {rows.map(({ car, v }, n) => (
            <li key={car.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/[0.08] border-t-white/[0.14] bg-[#11141A] p-4 sm:flex-nowrap">
              <span className="relative grid w-9 shrink-0 place-items-center">
                {n < 3 ? <Award aria-hidden="true" className={`size-9 ${PODIO[n]}`} /> : null}
                <span className={`tabular-nums ${n < 3 ? 'text-[10px] font-bold' : 'text-sm text-zinc-500'}`}>#{n + 1}</span>
              </span>
              <span className="grid h-12 w-24 shrink-0 place-items-center">
                <Silhueta tipo={VEHICLE_TYPE_LABELS[vehicleType(car)]} carro={{ id: car.id, tipo: vehicleType(car), carroceria: car.bodyStyle }} className="w-24" />
              </span>
              <div className="min-w-[8rem] flex-1 sm:w-40 sm:flex-none">
                <p className="text-[10px] text-zinc-500 uppercase">{brandLabel(car.marca)}</p>
                <p className="font-semibold break-words">{splitFamilyVersion(car.modelo).familia}</p>
                {splitFamilyVersion(car.modelo).versao && <p className="text-xs text-zinc-400">{splitFamilyVersion(car.modelo).versao}</p>}
                <span className="rounded-full bg-[#38BDF8]/10 px-2 py-0.5 text-[10px] text-[#38BDF8]">{car.segmento}{car.bodyStyle ? ` · ${car.bodyStyle}` : ''}</span>
              </div>
              <div className="order-last w-full sm:order-none sm:w-auto sm:flex-1">
                <p className="text-right text-2xl font-bold tabular-nums">{numero(v)} <span className="text-sm font-normal text-zinc-400">{m.unit}</span></p>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10">
                  <div className={`h-full rounded-full bg-gradient-to-r transition-[width] duration-500 motion-reduce:transition-none ${n === 0 ? 'from-amber-600 to-[#FBBF24]' : 'from-sky-600 to-[#38BDF8]'}`} style={{ width: `${largura(v)}%` }} />
                </div>
              </div>
              <button type="button" onClick={() => duel(car.id, comparisonPair(car, picks))} className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-sm hover:border-[#38BDF8] hover:text-[#38BDF8] ${FOCO}`}>
                <Box className="size-4" />Estúdio 3D
              </button>
            </li>
          ))}
        </ol>

        {!rows.length && (
          <div className="mt-4 rounded-2xl border border-dashed border-white/15 p-10 text-center">
            <SearchX aria-hidden="true" className="mx-auto size-8 text-zinc-500" />
            <p className="mt-3 font-semibold">Sem dados para este ranking</p>
            <p className="mt-1 text-sm text-zinc-400">Nenhum carro selecionado tem {m.metric}. Escolhe outro critério ou mais segmentos.</p>
          </div>
        )}
      </div>
    </div>
  )
}
