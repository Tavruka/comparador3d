/** Cabeçalho editorial de um dos carros: letra, marca, modelo, motorização e potência. */
import { num, motorizacaoLabel } from '../../lib/format'
import { assessGarage, GARAGE_COLORS } from '../../lib/garage'
import { SLOT_COLORS, type Slot } from '../../lib/theme'
import type { Car } from '../../data/cars'
import { Pencil } from 'lucide-react'
import CoverageMeter from '../infographics/CoverageMeter'
import { brandLabel, energyKpi, splitFamilyVersion } from '../../lib/catalogPresentation'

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
  const color = SLOT_COLORS[slot]
  const family = splitFamilyVersion(car.modelo)
  const energy = energyKpi(car)

  return (
    <section
      aria-label={`Veículo ${slot}`}
      className={`pointer-events-auto flex min-w-0 max-w-full flex-col gap-1.5 ${
        right ? 'items-end text-right' : 'items-start'
      }`}
    >
      <span className="flex flex-wrap items-center gap-1.5">
        <span
          aria-hidden="true"
          className="num grid size-6 shrink-0 place-items-center rounded-md border text-[12px] font-bold"
          style={{ borderColor: color, color }}
        >
          {slot}
        </span>
        <span
          className="chip !px-2 !py-0.5 text-[10px] font-semibold tracking-[0.18em] uppercase"
          style={{ color }}
        >
          {brandLabel(car.marca)}
        </span>
      </span>

      <button
        type="button"
        onClick={onOpenCatalog}
        aria-haspopup="dialog"
        aria-label={`Veículo ${slot}: ${car.marca} ${car.modelo}. Abrir catálogo`}
        title={`Abrir catálogo para o veículo ${slot}`}
        className="title max-w-full cursor-pointer text-balance break-words rounded-sm hover:opacity-80"
      >
        {family.familia}
        {family.versao && <span className="mt-0.5 block text-sm font-normal text-white/60">{family.versao}</span>}
      </button>

      <dl className={`flex flex-wrap gap-x-4 gap-y-1 text-xs tabular-nums opacity-85 ${right ? 'justify-end' : ''}`}>
        {car.motorizacao && (
          <div className="flex min-w-0 items-baseline gap-1.5">
            <dt className="text-[10px] tracking-[0.1em] text-white/45 uppercase">Motor</dt>
            <dd className="break-words">{motorizacaoLabel(car.motorizacao)}</dd>
          </div>
        )}
        <div className="flex items-baseline gap-1.5">
          <dt className="text-[10px] tracking-[0.1em] text-white/45 uppercase">Potência</dt>
          <dd>{car.potencia_cv != null ? `${num(car.potencia_cv)} cv` : 'sem dados'}</dd>
        </div>
        <div className="flex items-baseline gap-1.5">
          <dt className="text-[10px] tracking-[0.1em] text-white/45 uppercase">{energy.label}</dt>
          <dd title={energy.note}>{energy.value}</dd>
        </div>
      </dl>
      <div className="hidden sm:block"><CoverageMeter car={car} /></div>
      {car.fonte && (
        <a className="pill !hidden !px-2 !py-1 text-[10px] sm:!inline-flex" href={car.fonte.url} target="_blank" rel="noreferrer">
          Verificar na página ↗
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
