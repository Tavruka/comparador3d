import { useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, CircleCheck, Repeat2, Rotate3d, Trash2, TriangleAlert, Upload, X } from 'lucide-react'
import type { ModelReport } from '../CarModel'
import type { LocalFile } from '../../hooks/useCarFiles'
import { eur, num } from '../../lib/format'
import { GARAGE_COLORS, assessGarage } from '../../lib/garage'
import { SLOT_COLORS, type Slot } from '../../lib/theme'
import type { Car } from '../../data/cars'

interface CarTitleProps {
  slot: Slot
  car: Car
  cars: Car[]
  garage: boolean
  onRemove: () => void
  file?: LocalFile
  report?: ModelReport
  onSelect: (id: string) => void
  onFile: (file?: File) => void
  onToggle: (key: 'flip' | 'zUp') => void
}

/** Nome do modelo em tipografia editorial, com os controlos do ficheiro 3D. */
export default function CarTitle({ slot, car, cars, garage, onRemove, file, report, onSelect, onFile, onToggle }: CarTitleProps) {
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)
  const right = slot === 'B'
  const ready = report?.status === 'ready'
  const status = {
    loading: 'A carregar o modelo…',
    ready: file?.name ?? '',
    missing: 'Silhueta genérica. Carrega o teu .glb.',
    error: 'Este ficheiro não abriu. Carrega outro .glb.',
  }[report?.status ?? 'loading']

  const parking = garage ? assessGarage(car) : undefined

  const step = (direction: 1 | -1) => {
    const index = cars.findIndex((c) => c.id === car.id)
    onSelect(cars[(index + direction + cars.length) % cars.length].id)
  }

  return (
    <section
      aria-label={`Veículo ${slot}`}
      onDragOver={(e) => {
        e.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setOver(false)
        const dropped = e.dataTransfer.files[0]
        if (dropped?.name.toLowerCase().endsWith('.glb')) onFile(dropped)
      }}
      className={`pointer-events-auto flex min-w-0 flex-col gap-1.5 rounded-2xl ${right ? 'items-end text-right' : 'items-start'} ${over ? 'outline outline-1 outline-current' : ''}`}
    >
      <div className={`flex items-center gap-2 text-sm ${right ? 'flex-row-reverse' : ''}`}>
        <span className="h-px w-7" style={{ background: SLOT_COLORS[slot], boxShadow: `0 0 8px ${SLOT_COLORS[slot]}` }} />
        <span className="opacity-70">
          {car.ano ?? `Veículo ${slot}`}
        </span>
      </div>

      {/* O <select> transparente torna o próprio nome no seletor. */}
      <h2 className="title relative max-w-full text-balance break-words">
        <span className="opacity-60">{car.marca}</span> {car.modelo}
        <select
          aria-label={`Escolher veículo ${slot}`}
          value={car.id}
          onChange={(e) => onSelect(e.target.value)}
          className="absolute inset-0 w-full cursor-pointer text-base opacity-0"
        >
          {cars.map((c) => (
            <option key={c.id} value={c.id} className="bg-[#12151f] text-[#f4f2ee]">
              {c.marca} {c.modelo} ({c.segmento})
            </option>
          ))}
        </select>
      </h2>

      <dl className={`flex flex-wrap gap-x-4 text-sm tabular-nums ${right ? 'justify-end' : ''}`}>
        <div>
          <dt className="sr-only">Potência</dt>
          <dd>{car.potencia_cv ? `${num(car.potencia_cv)} cv` : '— cv'}</dd>
        </div>
        <div>
          <dt className="sr-only">Preço</dt>
          <dd>{car.preco_eur ? eur(car.preco_eur) : '— €'}</dd>
        </div>
      </dl>

      {parking && (
        <p className={`flex max-w-full items-center gap-1.5 text-sm ${right ? 'flex-row-reverse' : ''}`} role="status">
          {parking.status === 'ok' ? (
            <CircleCheck size={15} className="shrink-0" style={{ color: GARAGE_COLORS.ok }} />
          ) : (
            <TriangleAlert size={15} className="shrink-0" style={{ color: GARAGE_COLORS[parking.status] }} />
          )}
          <span className="tabular-nums">
            {parking.side < 0 ? `${-parking.side} cm a mais por lado` : `${parking.side} cm por lado`}. {parking.message}.
          </span>
        </p>
      )}

      <div className={`chip flex w-max items-center ${right ? 'flex-row-reverse' : ''}`}>
        <button type="button" className="icon" title="Carro anterior" onClick={() => step(-1)}>
          <ChevronLeft size={15} />
        </button>
        <button type="button" className="icon" title="Carro seguinte" onClick={() => step(1)}>
          <ChevronRight size={15} />
        </button>
        <button type="button" className="icon" title="Carregar .glb" onClick={() => input.current?.click()}>
          <Upload size={15} />
        </button>
        {ready && (
          <>
            <button type="button" className="icon" title="Inverter frente/traseira" onClick={() => onToggle('flip')}>
              <Repeat2 size={15} />
            </button>
            <button type="button" className="icon" title="Corrigir eixo vertical (Z-up)" onClick={() => onToggle('zUp')}>
              <Rotate3d size={15} />
            </button>
          </>
        )}
        {file && (
          <button type="button" className="icon" title="Remover ficheiro" onClick={() => onFile()}>
            <X size={15} />
          </button>
        )}
        {car.importado && (
          <button type="button" className="icon" title="Apagar este carro" onClick={onRemove}>
            <Trash2 size={15} />
          </button>
        )}
        <input
          ref={input}
          type="file"
          accept=".glb,model/gltf-binary"
          className="hidden"
          onChange={(e) => {
            const picked = e.target.files?.[0]
            if (picked) onFile(picked)
            e.target.value = '' // permite escolher o mesmo ficheiro outra vez
          }}
        />
      </div>
      <p className="max-w-full truncate text-xs opacity-55" aria-live="polite">
        {status}
      </p>
    </section>
  )
}
