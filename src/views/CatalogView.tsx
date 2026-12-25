import { useMemo, useState } from 'react'
import { Heart } from 'lucide-react'
import { ACCENT, fmt, fold, fuel, name, range, type Shared } from '../lib/axis'
import { num } from '../lib/format'
import { VEHICLE_TYPE_LABELS, filterByType, vehicleType } from '../lib/vehicleType'
import TypeFilter from '../components/TypeFilter'
import BlueprintOverlay from '../components/infographics/BlueprintOverlay'
import CoverageMeter from '../components/infographics/CoverageMeter'
import type { Car } from '../data/cars'

const SORTS: Record<string, (car: Car) => number | undefined> = {
  Autonomia: (car) => {
    const value = range(car)
    return value === undefined ? undefined : -value
  },
  Potência: (car) => (car.potencia_cv === undefined ? undefined : -car.potencia_cv),
  Comprimento: (car) => car.dimensoes_mm.comprimento,
  Peso: (car) => car.peso_kg,
  Preço: (car) => car.preco_eur,
}

const FUEL_TYPES = ['Elétrico', 'Híbrido', 'Combustão']

export default function CatalogView({ cars, picks, pick, duel, favs, toggleFav, types, setTypes }: Shared) {
  const [q, setQ] = useState('')
  const [brand, setBrand] = useState('')
  const [type, setType] = useState('')
  const [minRange, setMinRange] = useState(0)
  const [minBoot, setMinBoot] = useState(0)
  const [maxPrice, setMaxPrice] = useState(0)
  const [sort, setSort] = useState('Autonomia')

  const brands = useMemo(
    () => [...new Set(cars.map((car) => car.marca).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt')),
    [cars],
  )

  const maxLengthMm = useMemo(() => Math.max(...cars.map((c) => c.dimensoes_mm.comprimento), 4800), [cars])
  const maxHeightMm = useMemo(() => Math.max(...cars.map((c) => c.dimensoes_mm.altura), 1700), [cars])

  const list = useMemo(() => {
    const term = fold(q)
    const metric = SORTS[sort] ?? SORTS.Autonomia
    return filterByType(cars, types)
      .filter((car) => {
        if (term && !fold(name(car)).includes(term)) return false
        if (brand && car.marca !== brand) return false
        if (type && fuel(car) !== type) return false
        // Carros sem o dado ficam de fora quando o filtro está ativo.
        if (minRange && !((range(car) ?? 0) >= minRange)) return false
        if (minBoot && !((car.dimensoes_mm.bagageira_litros ?? 0) >= minBoot)) return false
        if (maxPrice && !(car.preco_eur != null && car.preco_eur <= maxPrice)) return false
        return true
      })
      .sort((a, b) => (metric(a) ?? Infinity) - (metric(b) ?? Infinity) || name(a).localeCompare(name(b), 'pt'))
  }, [brand, cars, maxPrice, minBoot, minRange, q, sort, type, types])

  const byId = (id?: string) => cars.find((car) => car.id === id)
  const filtered = Boolean(q || brand || type || types.length || minRange || minBoot || maxPrice)
  const canCompare = Boolean(picks.A && picks.B && picks.A !== picks.B)
  const sameCar = Boolean(picks.A && picks.B && picks.A === picks.B)

  const clearFilters = () => {
    setQ('')
    setBrand('')
    setType('')
    setTypes([])
    setMinRange(0)
    setMinBoot(0)
    setMaxPrice(0)
  }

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

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 pb-40">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="font-title text-3xl">Explorar Catálogo</h1>
          <p className="mt-1 text-sm text-zinc-400">
            {list.length} de {cars.length} carros novos · energia, potência, peso e dimensões
          </p>
        </div>
      </div>

      <TypeFilter cars={cars} selected={types} onChange={setTypes} className="mb-3" />

      <div className="mb-6 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <input
          aria-label="Pesquisar no catálogo"
          placeholder="Pesquisar marca ou modelo…"
          value={q}
          onChange={(event) => setQ(event.target.value)}
          className="field"
        />
        <select aria-label="Marca" value={brand} onChange={(event) => setBrand(event.target.value)} className="field">
          <option value="">Todas as marcas</option>
          {brands.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <select aria-label="Motorização" value={type} onChange={(event) => setType(event.target.value)} className="field">
          <option value="">Todas as motorizações</option>
          {FUEL_TYPES.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <select aria-label="Ordenar por" value={sort} onChange={(event) => setSort(event.target.value)} className="field">
          {Object.keys(SORTS).map((item) => (
            <option key={item} value={item}>
              Ordenar: {item}
            </option>
          ))}
        </select>
      </div>

      <div className="-mt-4 mb-6 flex flex-wrap items-center gap-2">
        {(
          [
            ['Autonomia mínima', minRange, setMinRange, [300, 400, 500, 600], (v: number) => `≥ ${v} km`, cars.filter((c) => range(c) != null).length],
            ['Bagageira mínima', minBoot, setMinBoot, [300, 400, 500], (v: number) => `≥ ${v} L`, cars.filter((c) => c.dimensoes_mm.bagageira_litros != null).length],
            ['Preço máximo', maxPrice, setMaxPrice, [25000, 35000, 50000, 70000], (v: number) => `até ${num(v)} €`, cars.filter((c) => c.preco_eur != null).length],
          ] as const
        ).map(([label, value, set, options, text, withData]) =>
          withData ? (
            <select key={label} aria-label={label} value={value} onChange={(event) => set(Number(event.target.value))} className="field">
              <option value={0}>{label}</option>
              {options.map((item) => (
                <option key={item} value={item}>
                  {text(item)}
                </option>
              ))}
            </select>
          ) : null,
        )}
        <span className="text-xs text-zinc-500">
          Com estes filtros, os carros sem o dado ficam de fora (bagageira conhecida em {cars.filter((c) => c.dimensoes_mm.bagageira_litros != null).length} de {cars.length}).
        </span>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {list.map((car) => {
          const isFav = favs.includes(car.id)
          const selected = picks.A === car.id || picks.B === car.id
          const fuelLabel = fuel(car)
          const wltp = range(car)
          // Mostra apenas métricas com dados reais (evita encher o cartão com "— €").
          const chips: { label: string; value: string }[] = []
          if (car.potencia_cv != null) chips.push({ label: 'Potência', value: fmt(car.potencia_cv, 'cv') })
          if (wltp != null) chips.push({ label: 'WLTP', value: fmt(wltp, 'km') })
          if (car.consumo_wltp != null) {
            chips.push({
              label: 'Consumo',
              value: `${car.consumo_wltp.valor.toLocaleString('pt-PT', { maximumFractionDigits: 1 })} ${car.consumo_wltp.unidade === 'kWh/100 km' ? 'kWh' : 'L'}`,
            })
          }
          if (car.preco_eur != null) chips.push({ label: 'Preço', value: fmt(car.preco_eur, '€') })
          else if (car.peso_kg != null && chips.length < 3) chips.push({ label: 'Peso', value: fmt(car.peso_kg, 'kg') })

          return (
            <article key={car.id} className="glass flex flex-col gap-3 p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="truncate text-xs font-medium tracking-wider text-zinc-400 uppercase">{car.marca}</span>
                  <span className="shrink-0 rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] text-zinc-300">
                    {fuelLabel}
                  </span>
                  {car.demo && (
                    <span className="shrink-0 rounded-full border border-amber-300/25 bg-amber-300/10 px-1.5 py-0 text-[9px] text-amber-200">
                      Demo
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  className="icon"
                  onClick={() => toggleFav(car.id)}
                  aria-pressed={isFav}
                  aria-label={isFav ? `Remover ${name(car)} da garagem` : `Guardar ${name(car)} na garagem`}
                >
                  <Heart size={16} fill={isFav ? ACCENT.B : 'none'} />
                </button>
              </div>

              <h2 className="font-title text-xl leading-tight">{car.modelo}</h2>

              {chips.length > 0 && (
                <dl className="grid grid-cols-3 gap-2 text-center text-xs tabular-nums">
                  {chips.slice(0, 3).map((chip) => (
                    <div key={chip.label} className="rounded-lg bg-white/[0.04] py-1.5">
                      <dt className="text-[9px] text-zinc-500 uppercase">{chip.label}</dt>
                      <dd className="mt-0.5 font-medium text-zinc-100">{chip.value}</dd>
                    </div>
                  ))}
                </dl>
              )}

              <div className="flex items-center gap-3 rounded-xl border border-white/[0.05] bg-black/20 px-2.5 py-1.5">
                <div className="w-28 shrink-0">
                  <BlueprintOverlay a={car} refLengthMm={maxLengthMm} refHeightMm={maxHeightMm} compact />
                </div>
                <div className="min-w-0 flex-1 text-right text-[11px] text-zinc-400 tabular-nums">
                  <p className="text-zinc-200">{num(car.dimensoes_mm.comprimento)} mm</p>
                  <p className="text-[10px] text-zinc-500">{VEHICLE_TYPE_LABELS[vehicleType(car)]}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <CoverageMeter car={car} />
                {car.fonte && (
                  <a
                    className="text-[10px] text-zinc-400 underline underline-offset-2 hover:text-white"
                    href={car.fonte.url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Página oficial ↗
                  </a>
                )}
              </div>

              <div className="mt-auto flex flex-wrap gap-2 pt-1">
                <button type="button" className="btn border-a" aria-label={`Ver ${name(car)} em 3D`} onClick={() => viewIn3D(car)}>
                  Ver em 3D
                </button>
                <button
                  type="button"
                  className={`btn ${selected ? 'bg-white/15' : ''}`}
                  aria-pressed={selected}
                  aria-label={selected ? `Retirar ${name(car)} da comparação` : `Adicionar ${name(car)} à comparação`}
                  onClick={() => toggleCompare(car)}
                >
                  {selected ? 'Em comparação' : '+ Comparar'}
                </button>
              </div>
            </article>
          )
        })}
      </div>

      {!list.length && (
        <div className="glass p-8 text-center">
          <p className="text-zinc-400">Nenhum carro corresponde a estes filtros.</p>
          {filtered && (
            <button type="button" className="btn mt-4" onClick={clearFilters}>
              Limpar filtros
            </button>
          )}
        </div>
      )}

      {(picks.A || picks.B) && (
        <div className="fixed inset-x-4 bottom-4 z-30 mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/15 bg-zinc-950/90 px-4 py-3 backdrop-blur-xl">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span style={{ color: ACCENT.A }}>
              A: {byId(picks.A) ? name(byId(picks.A)!) : 'por escolher'}
            </span>
            <span style={{ color: ACCENT.B }}>
              B: {byId(picks.B) ? name(byId(picks.B)!) : 'por escolher'}
            </span>
          </div>
          <button
            type="button"
            disabled={!canCompare}
            onClick={() => picks.A && picks.B && duel(picks.A, picks.B)}
            className="btn btn-primary"
          >
            {sameCar ? 'Escolhe carros diferentes' : 'Comparar em 3D'}
          </button>
        </div>
      )}
    </div>
  )
}
