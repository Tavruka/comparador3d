import { useState } from 'react'
import { searchVehicles } from '../../services/vehicle/vehicleService'
import type { VehicleData } from '../../services/vehicle/types'

export default function VehicleSearch({ onPick }: { onPick: (v: VehicleData) => void }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<VehicleData[]>([])
  const [note, setNote] = useState('')

  const search = async () => {
    if (!query.trim()) return
    setNote('A pesquisar…')
    const { vehicles, errors } = await searchVehicles(query, { limit: 8 })
    setResults(vehicles)
    setNote(errors[0] ?? (vehicles.length ? 'Confirma as medidas antes de guardar.' : 'Sem resultados.'))
  }

  return (
    <div className="space-y-2 text-sm">
      <div className="flex gap-2">
        <input className="field flex-1" aria-label="Pesquisar veículo" placeholder="Pesquisar marca e modelo" value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void search() } }} />
        <button type="button" className="pill pill-on" onClick={() => void search()}>Pesquisar</button>
      </div>
      {note && <p role="status" className="opacity-70">{note}</p>}
      <ul className="max-h-40 overflow-y-auto">
        {results.map((v) => (
          <li key={v.id}>
            <button type="button" className="pill w-full text-left" onClick={() => onPick(v)}>
              {v.brand} {v.model} ({v.year}) · {v.dimensions.lengthMm} × {v.dimensions.widthMm} × {v.dimensions.heightMm} mm · {v.source}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
