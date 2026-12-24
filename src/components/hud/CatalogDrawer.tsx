/** Catálogo pesquisável com filtros rápidos, aberto pelo nome do modelo. */
import { useMemo, useState } from 'react'
import { Search, X } from 'lucide-react'
import type { Car } from '../../data/cars'
import { eur, num } from '../../lib/format'
import type { Slot } from '../../lib/theme'
import { rangeKm } from '../../utils/chatRouter'

type FilterId = 'todos' | 'eletricos' | 'hibridos' | 'combustao' | 'ate-45000'

const FILTERS: Array<{ id: FilterId; label: string }> = [
  { id: 'todos', label: 'Todos' },
  { id: 'eletricos', label: 'Elétricos' },
  { id: 'hibridos', label: 'Híbridos' },
  { id: 'combustao', label: 'Combustão' },
  { id: 'ate-45000', label: 'Até 45.000€' },
]

const isElectric = (car: Car): boolean =>
  /\bev\b|el[eé]tric|electric|bev/i.test(car.motorizacao ?? '')

const isHybrid = (car: Car): boolean =>
  /phev|hev|mhev|h[ií]brid|hybrid/i.test(car.motorizacao ?? '')

interface CatalogDrawerProps {
  slot: Slot
  cars: Car[]
  selectedId: string
  onSelect: (slot: Slot, carId: string) => void
  onClose: () => void
}

export default function CatalogDrawer({
  slot,
  cars,
  selectedId,
  onSelect,
  onClose,
}: CatalogDrawerProps) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<FilterId>('todos')

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase()

    return cars.filter((car) => {
      if (term && !`${car.marca} ${car.modelo}`.toLowerCase().includes(term)) return false
      if (filter === 'eletricos') return isElectric(car)
      if (filter === 'hibridos') return isHybrid(car)
      if (filter === 'combustao') return !isElectric(car) && !isHybrid(car)
      if (filter === 'ate-45000') return car.preco_eur != null && car.preco_eur <= 45000
      return true
    })
  }, [cars, filter, query])

  return (
    <div
      className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`Catálogo para o carro ${slot}`}
      onClick={onClose}
    >
      <div
        className="chip flex max-h-[82vh] w-[min(94vw,680px)] flex-col gap-3 !p-4"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[10px] tracking-[0.2em] uppercase opacity-60">Catálogo</p>
            <h2 className="title text-lg">Escolher para o Carro {slot}</h2>
          </div>
          <button type="button" className="pill" onClick={onClose} aria-label="Fechar catálogo">
            <X size={14} />
          </button>
        </header>

        <label className="flex items-center gap-2 rounded-full border border-white/10 px-3 py-1.5">
          <Search size={14} className="opacity-60" />
          <input
            className="w-full bg-transparent text-sm outline-none"
            placeholder="Pesquisar marca ou modelo…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label="Pesquisar no catálogo"
          />
        </label>

        <div className="flex flex-wrap gap-1">
          {FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`pill ${filter === item.id ? 'pill-on' : ''}`}
              onClick={() => setFilter(item.id)}
              aria-pressed={filter === item.id}
            >
              {item.label}
            </button>
          ))}
        </div>

        <ul className="grid max-h-[48vh] gap-1 overflow-y-auto pr-1 sm:grid-cols-2">
          {visible.map((car) => {
            const range = rangeKm(car)
            return (
              <li key={car.id}>
                <button
                  type="button"
                  onClick={() => {
                    onSelect(slot, car.id)
                    onClose()
                  }}
                  className={`flex w-full flex-col gap-0.5 rounded-xl border px-3 py-2 text-left text-xs transition ${
                    car.id === selectedId
                      ? 'border-white/40 bg-white/10'
                      : 'border-white/10 bg-white/5 hover:bg-white/10'
                  }`}
                >
                  <span className="text-[10px] tracking-wider uppercase opacity-60">{car.marca}</span>
                  <span className="text-sm font-medium">{car.modelo}</span>
                  <span className="tabular-nums opacity-70">
                    {car.potencia_cv ? `${num(car.potencia_cv)} cv` : '— cv'} ·{' '}
                    {range != null ? `${num(range)} km` : '— km'} ·{' '}
                    {car.preco_eur ? eur(car.preco_eur) : '— €'}
                  </span>
                  {car.estimados?.length ? <span className="text-[10px] text-amber-200/75">Inclui dados estimados</span> : null}
                </button>
              </li>
            )
          })}
          {!visible.length && (
            <li className="col-span-full p-4 text-center text-xs opacity-60">Sem resultados.</li>
          )}
        </ul>
      </div>
    </div>
  )
}
