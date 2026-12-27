/** Etiqueta compacta de um carro sobre a cena: letra, nome e três valores. */
import { Pencil } from 'lucide-react'
import { num } from '../../lib/format'
import { assessGarage, GARAGE_COLORS } from '../../lib/garage'
import { brandLabel, energyKpi, splitFamilyVersion } from '../../lib/catalogPresentation'
import { SLOT_COLORS, type Slot } from '../../lib/theme'
import type { Car } from '../../data/cars'

interface Props {
  slot: Slot
  car: Car
  /** O outro carro; sem ele não há "melhor". */
  other?: Car
  onOpenCatalog: () => void
  onEdit: () => void
  garage: boolean
  /** Desenha a linha guia até ao carro. */
  leader?: boolean
  /** Versão estreita, para a faixa do telemóvel. */
  compact?: boolean
}

export default function CarTag({ slot, car, other, onOpenCatalog, onEdit, garage, leader, compact }: Props) {
  const color = SLOT_COLORS[slot]
  const family = splitFamilyVersion(car.modelo)
  const energy = energyKpi(car)
  const extra = (mine?: number | null, theirs?: number | null) => (mine != null && theirs != null && mine > theirs ? mine - theirs : 0)
  const values = [
    { id: 'cv', text: car.potencia_cv != null ? `${num(car.potencia_cv)} cv` : 'Potência sem dados', better: extra(car.potencia_cv, other?.potencia_cv), unit: 'cv' },
    { id: 'energia', text: energy.kind === 'missing' ? 'Autonomia sem dados' : energy.kind === 'range' ? `${energy.value} ${energy.label}` : `${energy.label} ${energy.value}`, better: 0, unit: '', note: energy.note },
    { id: 'mala', text: car.dimensoes_mm.bagageira_litros != null ? `${num(car.dimensoes_mm.bagageira_litros)} L` : 'Bagageira sem dados', better: extra(car.dimensoes_mm.bagageira_litros, other?.dimensoes_mm.bagageira_litros), unit: 'L' },
  ]
  const clearance = garage ? assessGarage(car) : null

  return (
    <div className="pointer-events-auto flex flex-col items-center">
      <section
        aria-label={`Veículo ${slot}`}
        className={`rounded-xl border bg-[#0b0f14]/95 text-left text-white shadow-xl ${compact ? 'w-full px-2 py-1.5' : 'w-max max-w-64 px-3 py-2'}`}
        style={{ borderColor: `color-mix(in srgb, ${color} 45%, transparent)` }}
      >
        <div className="flex items-start gap-2">
          <span aria-hidden="true" className="num text-sm font-bold" style={{ color }}>{slot}</span>
          <button
            type="button"
            onClick={onOpenCatalog}
            aria-haspopup="dialog"
            aria-label={`Veículo ${slot}: ${car.marca} ${car.modelo}. Abrir catálogo`}
            title={`Abrir catálogo para o veículo ${slot}`}
            className="min-w-0 flex-1 cursor-pointer rounded-sm text-left text-sm leading-tight font-semibold hover:opacity-80"
          >
            {brandLabel(car.marca)} {family.familia}
            {family.versao && <span className="block text-[11px] font-normal text-white/60">{family.versao}</span>}
          </button>
          {car.importado && (
            <button type="button" onClick={onEdit} aria-label={`Editar ${car.marca} ${car.modelo}`} className="cursor-pointer text-white/60 hover:text-white">
              <Pencil size={12} />
            </button>
          )}
        </div>
        <ul className="mt-1 space-y-0.5 text-xs tabular-nums">
          {values.map((v) => (
            <li key={v.id} title={v.note} className="flex flex-wrap items-center gap-1.5">
              {v.text}
              {v.better > 0 && (
                <span className="rounded-full bg-emerald-500/15 px-1.5 text-[10px] text-emerald-300">+{num(v.better)} {v.unit} melhor</span>
              )}
            </li>
          ))}
        </ul>
        {clearance && (
          <p className="mt-1 text-[10px] tabular-nums" style={{ color: GARAGE_COLORS[clearance.status] }}>
            {clearance.side < 0 ? `${-clearance.side} cm a mais por lado` : `${clearance.side} cm de folga por lado`} · {clearance.message}
          </p>
        )}
        {car.fonte && !compact && (
          <a className="mt-1 block text-[10px] text-white/50 underline hover:text-white" href={car.fonte.url} target="_blank" rel="noreferrer">
            Verificar na página ↗
          </a>
        )}
      </section>
      {leader && (
        <span aria-hidden="true" className="flex flex-col items-center">
          <span className="h-6 w-px" style={{ background: color }} />
          <span className="size-1.5 rounded-full" style={{ background: color, boxShadow: `0 0 8px ${color}` }} />
        </span>
      )}
    </div>
  )
}
