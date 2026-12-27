import { VEHICLE_TYPES, VEHICLE_TYPE_LABELS, vehicleType, type VehicleType } from '../lib/vehicleType'
import type { Car } from '../data/cars'

interface TypeFilterProps {
  cars: Car[]
  selected: VehicleType[]
  onChange: (types: VehicleType[]) => void
  className?: string
  /** Contagens do conjunto já filtrado pela pesquisa; por omissão usa `cars`. */
  countCars?: Car[]
}

/** Botões de tipo de veículo (seleção múltipla), com a contagem de carros de cada um. */
export default function TypeFilter({ cars, selected, onChange, className = '', countCars }: TypeFilterProps) {
  const pool = countCars ?? cars
  const counts = new Map<VehicleType, number>()
  for (const car of pool) {
    const type = vehicleType(car)
    counts.set(type, (counts.get(type) ?? 0) + 1)
  }
  const toggle = (type: VehicleType) =>
    onChange(selected.includes(type) ? selected.filter((item) => item !== type) : [...selected, type])
  const chip = (active: boolean) => `btn ${active ? '!bg-white !text-black' : ''}`

  return (
    <div role="group" aria-label="Tipo de veículo" className={`flex flex-wrap gap-2 ${className}`}>
      <button type="button" className={chip(!selected.length)} aria-pressed={!selected.length} onClick={() => onChange([])}>
        Todos <span className="num opacity-60">{pool.length}</span>
      </button>
      {VEHICLE_TYPES.filter((type) => counts.has(type) || selected.includes(type)).map((type) => (
        <button key={type} type="button" className={chip(selected.includes(type))} aria-pressed={selected.includes(type)} onClick={() => toggle(type)}>
          {VEHICLE_TYPE_LABELS[type]} <span className="num opacity-60">{counts.get(type) ?? 0}</span>
        </button>
      ))}
    </div>
  )
}
