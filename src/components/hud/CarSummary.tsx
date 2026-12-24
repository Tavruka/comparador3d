/** Cabeçalho editorial de um dos carros: marca, modelo grande e resumo. */
import { num } from '../../lib/format'
import { assessGarage, GARAGE_COLORS } from '../../lib/garage'
import { SLOT_COLORS, type Slot } from '../../lib/theme'
import type { Car } from '../../data/cars'
import { rangeKm } from '../../utils/chatRouter'
import { Pencil } from 'lucide-react'
import CoverageMeter from '../infographics/CoverageMeter'

interface CarSummaryProps {
  slot: Slot
  car: Car
  align: 'left' | 'right'
  onOpenCatalog: () => void
  onEdit: () => void
  garage: boolean
}

export default function CarSummary({ slot, car, align, onOpenCatalog, onEdit, garage }: CarSummaryProps) {
  const right = align === 'right'
  const range = rangeKm(car)
  const color = SLOT_COLORS[slot]

  return (
    <section
      aria-label={`Veículo ${slot}`}
      className={`pointer-events-auto flex min-w-0 flex-col gap-1.5 ${
        right ? 'items-end text-right' : 'items-start'
      }`}
    >
      <span
        className="chip !px-2 !py-0.5 text-[10px] font-semibold tracking-[0.18em] uppercase"
        style={{ color }}
      >
        {car.marca}
      </span>

      <button
        type="button"
        onClick={onOpenCatalog}
        title={`Abrir catálogo para o carro ${slot}`}
        className="title max-w-full cursor-pointer text-balance break-words hover:opacity-80"
      >
        {car.modelo}
      </button>

      <dl
        className={`flex flex-wrap gap-x-4 gap-y-1 text-xs tabular-nums opacity-80 ${
          right ? 'justify-end' : ''
        }`}
      >
        <div>
          <dt className="sr-only">Potência</dt>
          <dd>{car.potencia_cv ? `${num(car.potencia_cv)} cv` : '— cv'}</dd>
        </div>
        <div>
          <dt className="sr-only">Autonomia</dt>
          <dd>{range != null ? `${num(range)} km` : '— km'}</dd>
        </div>
        <div>
          <dt className="sr-only">Comprimento</dt>
          <dd>{num(car.dimensoes_mm.comprimento)} mm</dd>
        </div>
      </dl>
      <CoverageMeter car={car} />
      {car.fonte && (
        <a className="pill !px-2 !py-1 text-[10px]" href={car.fonte.url} target="_blank" rel="noreferrer">
          Ver o carro real na página oficial ↗
        </a>
      )}
      {garage && (() => {
        const clearance = assessGarage(car)
        return <span className="text-[10px] tabular-nums" style={{ color: GARAGE_COLORS[clearance.status] }}>{clearance.side < 0 ? `${-clearance.side} cm a mais por lado` : `${clearance.side} cm de folga por lado`} · {clearance.message}</span>
      })()}
      {car.importado && <button type="button" className="pill !px-2 !py-1 text-[10px]" onClick={onEdit} aria-label={`Editar ${car.marca} ${car.modelo}`}><Pencil size={12} /> Editar ficha</button>}
    </section>
  )
}
