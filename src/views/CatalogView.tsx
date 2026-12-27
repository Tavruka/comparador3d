import { useMemo, useState, type ReactNode } from 'react'
import { ArrowUpRight, Box, Check, ChevronDown, Heart, Plus, Search, X } from 'lucide-react'
import { fold, fuel, name, range, type Shared } from '../lib/axis'
import { num } from '../lib/format'
import { VEHICLE_TYPE_LABELS, filterByType, vehicleType } from '../lib/vehicleType'
import TypeFilter from '../components/TypeFilter'
import Silhueta from '../components/Silhueta'
import type { Car } from '../data/cars'
import { DATA_CONFIDENCE, TOM_CLASSE, estadoDados } from '../lib/dataQuality'

const CAMPO = 'w-full rounded-xl border border-white/10 bg-[#0B0D10] px-3 py-2.5 text-sm text-zinc-200 outline-none focus-visible:border-[#38BDF8]'
const FOCO = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8]'
const mm = (n?: number) => (n == null ? '—' : String(n).replace(/(\d)(?=(\d{3})+$)/, '$1\u00a0'))



function Seletor({ label, value, onChange, children }: { label: string; value: string; onChange: (v: string) => void; children: ReactNode }) {
  return (
    <span className="relative block">
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className={`${CAMPO} appearance-none pr-9`}>{children}</select>
      <ChevronDown aria-hidden="true" className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-zinc-400" />
    </span>
  )
}

const SORTS: Record<string, (car: Car) => number | undefined> = {
  'Ordenar: Autonomia': (car) => {
    const value = range(car)
    return value === undefined ? undefined : -value
  },
  'Ordenar: Potência': (car) => (car.potencia_cv === undefined ? undefined : -car.potencia_cv),
  'Ordenar: Comprimento': (car) => car.dimensoes_mm.comprimento,
}

export default function CatalogView({ cars, picks, pick, duel, favs, toggleFav, types, setTypes }: Shared) {
  const [q, setQ] = useState('')
  const [brand, setBrand] = useState('')
  const [motor, setMotor] = useState('')
  const [ordem, setOrdem] = useState('Ordenar: Autonomia')
  const [minKm, setMinKm] = useState(0)
  const [minL, setMinL] = useState(0)

  const brands = useMemo(
    () => [...new Set(cars.map((car) => car.marca).filter((m): m is string => Boolean(m)))].sort((a, b) => a.localeCompare(b, 'pt')),
    [cars],
  )
  const motors = useMemo(() => {
    const set = new Set<string>()
    for (const car of cars) { const f = fuel(car); if (f) set.add(f) }
    return [...set].sort((a, b) => a.localeCompare(b, 'pt'))
  }, [cars])

  const list = useMemo(() => {
    const term = fold(q)
    const metric = SORTS[ordem] ?? SORTS['Ordenar: Autonomia']
    return filterByType(cars, types)
      .filter((car) => {
        if (term && !fold(name(car)).includes(term)) return false
        if (brand && car.marca !== brand) return false
        if (motor && fuel(car) !== motor) return false
        // Carros sem o dado ficam de fora quando o filtro está ativo.
        if (minKm && !((range(car) ?? 0) >= minKm)) return false
        if (minL && !((car.dimensoes_mm.bagageira_litros ?? 0) >= minL)) return false
        return true
      })
      .sort((a, b) => (metric(a) ?? Infinity) - (metric(b) ?? Infinity) || name(a).localeCompare(name(b), 'pt'))
  }, [brand, cars, minKm, minL, motor, ordem, q, types])

  const byId = (id?: string) => cars.find((car) => car.id === id)
  const canCompare = Boolean(picks.A && picks.B && picks.A !== picks.B)
  const sameCar = Boolean(picks.A && picks.B && picks.A === picks.B)
  const selected = (id: string) => picks.A === id || picks.B === id

  const toggleCompare = (car: Car) => {
    if (picks.A === car.id) pick('A', '')
    else if (picks.B === car.id) pick('B', '')
    else if (!picks.A) pick('A', car.id)
    else if (!picks.B) pick('B', car.id)
    else pick('B', car.id)
  }

  const viewIn3D = (car: Car) => {
    const other = picks.B === car.id ? (picks.A === car.id ? undefined : picks.A) : picks.B
    duel(car.id, other)
  }

  const selCars = [picks.A, picks.B].map(byId).filter((c): c is Car => Boolean(c))

  return (
    <div className="min-h-screen px-4 py-10 text-zinc-100">
      <div className="mx-auto max-w-6xl">
        <p className="text-xs font-medium tracking-[0.2em] text-[#38BDF8]">CATÁLOGO</p>
        <h1 className="mt-1 font-title text-3xl font-semibold tracking-tight">Explorar Catálogo</h1>
        <p className="mt-1 text-sm text-zinc-400" aria-live="polite">{list.length} de {cars.length} carros novos · energia, potência, peso e dimensões</p>

        <div className="mt-5 space-y-3 rounded-2xl border border-white/10 bg-[#11141A]/80 p-4 backdrop-blur-md">
          <TypeFilter cars={cars} selected={types} onChange={setTypes} />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <span className="relative block">
              <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-zinc-500" />
              <input type="search" aria-label="Pesquisar marca ou modelo" placeholder="Pesquisar marca ou modelo..." value={q} onChange={(e) => setQ(e.target.value)} className={`${CAMPO} pl-9`} />
            </span>
            <Seletor label="Marca" value={brand} onChange={setBrand}>
              <option value="">Todas as marcas</option>
              {brands.map((m) => <option key={m} value={m}>{m}</option>)}
            </Seletor>
            <Seletor label="Motorização" value={motor} onChange={setMotor}>
              <option value="">Todas as motorizações</option>
              {motors.map((m) => <option key={m} value={m}>{m}</option>)}
            </Seletor>
            <Seletor label="Ordenar" value={ordem} onChange={setOrdem}>
              {Object.keys(SORTS).map((s) => <option key={s} value={s}>{s}</option>)}
            </Seletor>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="w-48">
              <Seletor label="Autonomia mínima" value={String(minKm)} onChange={(v) => setMinKm(Number(v))}>
                <option value="0">Autonomia mínima</option>
                {[300, 400, 500, 600].map((n) => <option key={n} value={n}>{n} km ou mais</option>)}
              </Seletor>
            </div>
            <div className="w-48">
              <Seletor label="Bagageira mínima" value={String(minL)} onChange={(v) => setMinL(Number(v))}>
                <option value="0">Bagageira mínima</option>
                {[300, 400, 500].map((n) => <option key={n} value={n}>{n} L ou mais</option>)}
              </Seletor>
            </div>
            <p className="text-xs text-zinc-500">Com estes filtros, os carros sem o dado ficam de fora (bagageira conhecida em {cars.filter((c) => c.dimensoes_mm.bagageira_litros != null).length} de {cars.length}).</p>
          </div>
        </div>

        <ul className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {list.map((car) => {
            const fav = favs.includes(car.id)
            const isSel = selected(car.id)
            const nome = name(car)
            const fuelLabel = fuel(car)
            const wltp = range(car)
            const extra: [string, string] =
              car.peso_kg != null ? ['Peso', `${num(car.peso_kg)} kg`] :
              car.consumo_wltp != null ? ['Consumo', `${car.consumo_wltp.valor.toLocaleString('pt-PT', { maximumFractionDigits: 1 })} ${car.consumo_wltp.unidade === 'kWh/100 km' ? 'kWh' : 'L'}`] :
              ['Comprimento', `${mm(car.dimensoes_mm.comprimento)} mm`]
            const estado = estadoDados(car)
            const confianca = car.dataConfidence ? DATA_CONFIDENCE[car.dataConfidence] : undefined
            return (
              <li key={car.id} className="flex flex-col gap-3 rounded-2xl border border-white/[0.08] border-t-white/[0.14] bg-[#11141A] p-4 transition hover:-translate-y-0.5 hover:border-[#38BDF8]/40 motion-reduce:transform-none">
                <div className="flex items-center gap-2">
                  <span className="text-xs tracking-wide text-zinc-400 uppercase">{car.marca}</span>
                  <span className="rounded-full border border-[#38BDF8]/25 bg-[#38BDF8]/[0.12] px-2 py-0.5 text-[10px] text-[#38BDF8]">{fuelLabel}</span>
                  {car.demo && <span className="rounded-full border border-amber-500/25 bg-amber-500/[0.12] px-2 py-0.5 text-[10px] text-amber-400">Demo</span>}
                  <button type="button" aria-label={`Favorito: ${nome}`} aria-pressed={fav} onClick={() => toggleFav(car.id)} className={`ml-auto rounded-lg p-1.5 ${FOCO}`}>
                    <Heart className={`size-4 ${fav ? 'fill-[#38BDF8] text-[#38BDF8]' : 'text-zinc-400'}`} />
                  </button>
                </div>
                <h2 className="font-title text-xl font-semibold">{car.modelo}</h2>
                <dl className="grid grid-cols-3 gap-2 text-center">
                  {([['Potência', car.potencia_cv != null ? `${num(car.potencia_cv)} cv` : '—'], ['WLTP', wltp != null ? `${num(wltp)} km` : '—'], extra] as [string, string][]).map(([k, v]) => (
                    <div key={k} className="rounded-lg border border-white/[0.06] bg-[#161A22] py-2">
                      <dt className="text-[10px] tracking-wider text-zinc-500 uppercase">{k}</dt>
                      <dd className="text-sm font-semibold tabular-nums">{v}</dd>
                    </div>
                  ))}
                </dl>
                <div className="flex items-end justify-between rounded-lg border border-white/[0.06] px-3 py-2">
                  <Silhueta tipo={VEHICLE_TYPE_LABELS[vehicleType(car)]} carro={{ id: car.id, tipo: vehicleType(car), carroceria: car.bodyStyle }} vista="tres-quartos" rodar />
                  <p className="text-right text-xs text-zinc-500"><b className="block text-sm text-zinc-100 tabular-nums">{mm(car.dimensoes_mm.comprimento)} mm</b>{VEHICLE_TYPE_LABELS[vehicleType(car)]}</p>
                </div>
                <div className="flex items-center gap-2 text-xs text-zinc-400">
                  <span title={estado.detalhe} className={`inline-flex items-center gap-1 ${TOM_CLASSE[estado.tom]}`}>{estado.label}</span>
                  {confianca && (
                    <span title={confianca.descricao} className={`inline-flex items-center gap-1 text-[11px] ${TOM_CLASSE[confianca.tom]}`}>
                      <span aria-hidden="true" className="size-1.5 rounded-full bg-current opacity-80" />
                      {confianca.label}
                    </span>
                  )}
                  {car.fonte?.url && (
                    <a href={car.fonte.url} target="_blank" rel="noreferrer" className={`ml-auto inline-flex items-center gap-0.5 underline underline-offset-2 hover:text-white ${FOCO}`}>
                      Página oficial<ArrowUpRight aria-hidden="true" className="size-3" />
                    </a>
                  )}
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => viewIn3D(car)} className={`inline-flex items-center gap-1.5 rounded-lg bg-[#38BDF8] px-4 py-2 text-sm font-bold text-[#082F49] hover:brightness-110 ${FOCO}`}><Box className="size-4" />Ver em 3D</button>
                  <button type="button" aria-pressed={isSel} onClick={() => toggleCompare(car)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-4 py-2 text-sm ${FOCO} ${isSel ? 'border-[#38BDF8] bg-[#38BDF8]/15 text-[#38BDF8]' : 'border-white/15 hover:border-white/30'}`}>
                    {isSel ? <Check className="size-4" /> : <Plus className="size-4" />}Comparar
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
        {!list.length && <p className="mt-10 text-center text-sm text-zinc-400">Nenhum carro com estes filtros. Alarga a pesquisa ou o segmento.</p>}

        {selCars.length > 0 && (
          <div className="sticky bottom-4 z-20 mx-auto mt-6 flex w-fit max-w-full flex-wrap items-center justify-center gap-2 rounded-2xl border border-white/15 bg-[#11141A]/95 p-3 shadow-2xl shadow-black/60 backdrop-blur-md">
            {selCars.map((c) => (
              <button key={c.id} type="button" aria-label={`Retirar ${c.modelo}`} onClick={() => toggleCompare(c)} className={`inline-flex items-center gap-1.5 rounded-lg bg-[#161A22] px-3 py-1.5 text-sm ${FOCO}`}>{c.modelo}<X className="size-3.5" /></button>
            ))}
            {selCars.length === 1 && <span className="text-xs text-zinc-400">Escolhe mais um carro</span>}
            <button type="button" disabled={!canCompare} onClick={() => picks.A && picks.B && duel(picks.A, picks.B)} className={`rounded-lg bg-[#38BDF8] px-4 py-2 text-sm font-bold text-[#082F49] disabled:opacity-40 ${FOCO}`}>
              {sameCar ? 'Escolhe carros diferentes' : 'Comparar em 3D'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
