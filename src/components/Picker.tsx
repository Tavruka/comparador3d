import { useMemo, useState } from 'react'
import type { Car } from '../data/cars'
import { useFocusTrap } from '../hooks/useFocusTrap'
import { fmt, fold, name } from '../lib/axis'
import { filterByType, type VehicleType } from '../lib/vehicleType'
import TypeFilter from './TypeFilter'

interface SpotlightProps {
  cars: Car[]
  types: VehicleType[]
  onTypes: (types: VehicleType[]) => void
  onPick: (id: string, slot: 'A' | 'B') => void
  onClose: () => void
}

/** Pesquisa rápida (Ctrl/⌘ + K): lista filtrável que carrega o carro em A ou B. */
export default function Spotlight({ cars, types, onTypes, onPick, onClose }: SpotlightProps) {
  const [q, setQ] = useState('')
  const dialogRef = useFocusTrap<HTMLDivElement>(true)
  const found = useMemo(() => {
    const term = fold(q)
    return filterByType(cars, types)
      .filter((car) => !term || fold(name(car)).includes(term))
      .slice(0, 8)
  }, [cars, q, types])

  return (
    <div className="fixed inset-0 z-50 bg-black/60 p-4 pt-24 backdrop-blur-sm" onClick={onClose}>
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="spotlight-title"
        className="glass mx-auto max-w-xl p-2"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="spotlight-title" className="sr-only">
          Pesquisa rápida
        </h2>
        <input
          autoFocus
          value={q}
          onChange={(event) => setQ(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && found[0]) {
              event.preventDefault()
              onPick(found[0].id, 'A')
            }
          }}
          placeholder="Marca ou modelo… (Enter adiciona o primeiro a A)"
          aria-label="Marca ou modelo"
          className="field w-full"
        />
        <TypeFilter cars={cars} selected={types} onChange={onTypes} className="mt-2 px-1 text-xs" />
        <ul className="mt-1">
          {found.map((car) => (
            <li key={car.id} className="flex items-center gap-2 px-2 py-2">
              <span className="min-w-0 flex-1 truncate">
                {name(car)}
                {car.demo && <span className="ml-2 text-[10px] text-zinc-500">demo</span>}
              </span>
              <span className="num text-xs text-zinc-400">{fmt(car.potencia_cv, 'cv')}</span>
              <button type="button" className="btn border-a" aria-label={`Carregar ${name(car)} como veículo A`} onClick={() => onPick(car.id, 'A')}>
                A
              </button>
              <button type="button" className="btn border-b-accent" aria-label={`Carregar ${name(car)} como veículo B`} onClick={() => onPick(car.id, 'B')}>
                B
              </button>
            </li>
          ))}
        </ul>
        {!found.length && <p className="p-3 text-zinc-400">Sem resultados no catálogo.</p>}
        <p className="px-2 pt-1 pb-2 text-[11px] text-zinc-500">
          {found.length ? `${found.length} de ${cars.length} carros` : `${cars.length} carros no catálogo`} · Esc fecha
        </p>
      </div>
    </div>
  )
}
