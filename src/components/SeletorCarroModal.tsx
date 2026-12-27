import { useEffect, useRef, useState } from 'react'
import { Plus, Search, X } from 'lucide-react'
import Silhueta from './Silhueta'
import type { VehicleType } from '../lib/vehicleType'

export interface CarroOpcao {
  id: string
  marca: string
  modelo: string
  segmento: string
  motor: string // "Elétrico", "Híbrido", "Híbrido plug-in", "Combustão", "Gasolina"…
  cv?: number | null
  energia?: string
  /** Tipo de carroçaria: com ele, a lista mostra o sprite do modelo quando existe. */
  tipo?: VehicleType
  /** Carroçaria (Car.bodyStyle), para os modelos genéricos de cabrio/van. */
  carroceria?: string
}

interface Props {
  carros: CarroOpcao[]
  slot: 'A' | 'B'
  onEscolher: (id: string, slot: 'A' | 'B') => void
  onFechar: () => void
}

const FILTROS = [
  { id: 'todos', nome: 'Todos', cor: 'border-[#38BDF8]/30 bg-[#38BDF8]/10 text-[#38BDF8]' },
  { id: 'eletrico', nome: 'Elétricos', cor: 'border-[#38BDF8]/30 bg-[#38BDF8]/10 text-[#38BDF8]' },
  { id: 'hibrido', nome: 'Híbridos', cor: 'border-amber-400/30 bg-amber-400/10 text-amber-300' },
  { id: 'combustao', nome: 'Combustão', cor: 'border-white/15 bg-white/5 text-zinc-300' },
] as const

type Filtro = (typeof FILTROS)[number]['id']

const TOM = { eletrico: '', hibrido: '[filter:hue-rotate(202deg)_saturate(1.6)]', combustao: 'grayscale' }

const limpar = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

function tipoMotor(motor: string): keyof typeof TOM {
  const m = limpar(motor)
  if (m.includes('hibrid') || m.includes('hybrid')) return 'hibrido'
  return m.startsWith('eletric') ? 'eletrico' : 'combustao'
}

/** Montar só quando aberto: {aberto && <SeletorCarroModal … />} */
export default function SeletorCarroModal({ carros, slot, onEscolher, onFechar }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const [texto, setTexto] = useState('')
  const [filtro, setFiltro] = useState<Filtro>('todos')
  const [slotAtivo, setSlotAtivo] = useState<'A' | 'B'>(slot)

  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal()
    ref.current?.querySelector('input')?.focus()
  }, [])

  const visiveis = carros.filter(
    (c) =>
      (filtro === 'todos' || tipoMotor(c.motor) === filtro) &&
      limpar(`${c.marca} ${c.modelo}`).includes(limpar(texto.trim())),
  )

  return (
    <dialog
      ref={ref}
      aria-labelledby="seletor-titulo"
      onClose={onFechar}
      onClick={(e) => e.target === e.currentTarget && onFechar()}
      className="m-auto w-[min(35rem,calc(100%-2rem))] rounded-2xl border border-white/10 bg-[#11141A] p-0 text-zinc-100 shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-sm"
    >
      <div className="flex max-h-[min(32rem,85dvh)] flex-col gap-3 p-4">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.2em] text-[#38BDF8]">CATÁLOGO</p>
            <h2 id="seletor-titulo" className="font-title text-base font-semibold">Escolher para o Carro {slotAtivo}</h2>
            <div className="mt-2 flex gap-2">
              {(['A', 'B'] as const).map((s) => (
                <button key={s} type="button" aria-pressed={slotAtivo === s} onClick={() => setSlotAtivo(s)}
                  className={`rounded-full border px-3 py-1 text-xs ${slotAtivo === s ? 'border-[#38BDF8] bg-[#38BDF8] font-semibold text-[#082F49]' : 'border-white/15 text-zinc-300'}`}>
                  Carro {s}
                </button>
              ))}
            </div>
          </div>
          <button type="button" aria-label="Fechar" onClick={onFechar} className="rounded-lg p-1.5 text-zinc-400 hover:text-white">
            <X className="size-4" />
          </button>
        </div>

        <label className="flex items-center gap-2 rounded-full border border-white/15 px-3 py-2 focus-within:border-[#38BDF8]">
          <Search aria-hidden="true" className="size-4 text-zinc-500" />
          <input
            type="search"
            aria-label="Pesquisar marca ou modelo"
            placeholder="Pesquisar marca ou modelo..."
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            className="min-w-0 flex-1 bg-transparent text-sm outline-none"
          />
          <kbd className="rounded bg-white/10 px-1.5 text-[10px] text-zinc-400">ESC</kbd>
        </label>

        <div className="flex flex-wrap gap-2">
          {FILTROS.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={filtro === f.id}
              onClick={() => setFiltro(f.id)}
              className={`rounded-full border px-3 py-1 text-xs ${filtro === f.id ? 'border-[#38BDF8] bg-[#38BDF8] font-semibold text-[#082F49]' : f.cor}`}
            >
              {f.nome}
            </button>
          ))}
        </div>

        <ul className="grid min-h-0 content-start gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
          {visiveis.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => onEscolher(c.id, slotAtivo)}
                className="flex w-full items-center gap-2 rounded-xl border border-white/[0.08] bg-[#161A22] px-3 py-2 text-left hover:border-[#38BDF8]/40"
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-[10px] text-zinc-500 uppercase">{c.marca}</span>
                  <span className="block truncate text-sm font-semibold">{c.modelo}</span>
                  <span className="block text-xs text-zinc-400">{[c.cv != null ? `${c.cv} cv` : null, c.energia, c.motor].filter(Boolean).join(' · ')}</span>
                </span>
                <Silhueta tipo={c.segmento} carro={c.tipo ? { id: c.id, tipo: c.tipo, carroceria: c.carroceria } : undefined} className={`w-20 shrink-0 ${TOM[tipoMotor(c.motor)]}`} />
                <Plus aria-hidden="true" className="size-4 shrink-0 text-zinc-400" />
              </button>
            </li>
          ))}
        </ul>
        {!visiveis.length && <p className="py-6 text-center text-sm text-zinc-400">Nenhum carro encontrado. Muda a pesquisa ou o filtro.</p>}
      </div>
    </dialog>
  )
}
