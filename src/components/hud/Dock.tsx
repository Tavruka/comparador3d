import { useState, type ReactNode } from 'react'
import { BarChart3, CarFront, Columns2, Disc3, Layers, MessageCircle, Ruler, Scaling, Search, SlidersHorizontal, Spline, Square } from 'lucide-react'
import type { SceneSettings } from '../Scene3D'
import type { CameraView } from '../../lib/theme'

interface DockProps {
  settings: SceneSettings
  update: (patch: Partial<SceneSettings>) => void
  onOpenSpecs: () => void
  onToggleChat: () => void
  chatOpen: boolean
  onOpenSearch: () => void
}

const VIEWS: [CameraView, string][] = [
  ['3d', '3D'],
  ['lateral', 'Lateral'],
  ['frente', 'Frente'],
  ['topo', 'Topo'],
]

function Button({ active, onClick, title, children }: { active?: boolean; onClick: () => void; title: string; children: ReactNode }) {
  return (
    <button type="button" title={title} aria-label={title} aria-pressed={active} onClick={onClick} className={`pill ${active ? 'pill-on' : ''}`}>
      {children}
    </button>
  )
}

export default function Dock({ settings: s, update, onOpenSpecs, onToggleChat, chatOpen, onOpenSearch }: DockProps) {
  const [optionsOpen, setOptionsOpen] = useState(false)

  return (
    <div className="pointer-events-auto relative flex max-w-full flex-col items-center gap-2">
      {optionsOpen && (
        <div
          role="group"
          aria-label="Opções avançadas de visualização"
          className="chip mb-1 flex flex-wrap items-center justify-center gap-1 !rounded-2xl !bg-[#0b0e15]/95 !px-2 !py-1.5 shadow-xl"
        >
          <Button title="Cotas em mm" active={s.showDimensions} onClick={() => update({ showDimensions: !s.showDimensions })}>
            <Ruler size={14} /> Cotas
          </Button>
          <Button title="Medidas exatas (ajusta largura e altura do modelo)" active={s.fit === 'exact'} onClick={() => update({ fit: s.fit === 'exact' ? 'uniform' : 'exact' })}>
            <Scaling size={14} /> Escala exata
          </Button>
          <Button title="Wireframe" active={s.wireframe} onClick={() => update({ wireframe: !s.wireframe })}>
            <Spline size={14} /> Wireframe
          </Button>
          {s.mode !== 'overlay' && (
            <Button title="Rodar cada carro separadamente" active={s.turntable} onClick={() => update({ turntable: !s.turntable })}>
              <Disc3 size={14} /> Rodar individual
            </Button>
          )}
        </div>
      )}

      <div className="flex max-w-full flex-wrap justify-center gap-2">
        <div className="chip flex">
          <Button title="Modo unitário (1 carro)" active={s.mode === 'single'} onClick={() => update({ mode: 'single' })}>
            <Square size={15} /> Unitário
          </Button>
          <Button title="Lado a lado" active={s.mode === 'side'} onClick={() => update({ mode: 'side' })}>
            <Columns2 size={15} /> Lado a lado
          </Button>
          <Button title="Sobreposição holográfica" active={s.mode === 'overlay'} onClick={() => update({ mode: 'overlay' })}>
            <Layers size={15} /> Sobreposição
          </Button>
        </div>

        <div className="chip flex">
          {VIEWS.map(([id, label]) => (
            <Button key={id} title={`Vista ${label}`} active={s.view === id} onClick={() => update({ view: id })}>
              {label}
            </Button>
          ))}
        </div>

        <div className="chip flex">
          <Button title="Teste de garagem" active={s.garage} onClick={() => update({ garage: !s.garage })}>
            <CarFront size={15} /> Garagem
          </Button>
          <Button title="Opções avançadas" active={optionsOpen} onClick={() => setOptionsOpen((v) => !v)}>
            <SlidersHorizontal size={15} /> Opções
          </Button>
          <Button title="Pesquisar veículos" onClick={onOpenSearch}>
            <Search size={15} />
          </Button>
        </div>

        <div className="chip flex">
          <Button title="Especificações e comparação" onClick={onOpenSpecs}>
            <BarChart3 size={15} /> Dados
          </Button>
          <Button title="Consultor IA" active={chatOpen} onClick={onToggleChat}>
            <MessageCircle size={15} /> Consultor IA
          </Button>
        </div>
      </div>
    </div>
  )
}
