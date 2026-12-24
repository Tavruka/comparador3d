import { useEffect, useRef, useState, type ReactNode } from 'react'
import { BarChart3, CarFront, Columns2, Disc3, Layers, MessageCircle, MoreHorizontal, Ruler, Scaling, Search, Spline, Square } from 'lucide-react'
import type { SceneSettings } from '../Scene3D'
import type { CameraView } from '../../lib/theme'

interface DockProps {
  settings: SceneSettings
  update: (patch: Partial<SceneSettings>) => void
  onOpenSpecs: () => void
  specsOpen?: boolean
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

function Button({ active, onClick, title, children, ...rest }: {
  active?: boolean
  onClick: () => void
  title: string
  children: ReactNode
  'aria-expanded'?: boolean
  'aria-controls'?: string
}) {
  return (
    <button type="button" title={title} aria-label={title} aria-pressed={active} onClick={onClick} className={`pill ${active ? 'pill-on' : ''}`} {...rest}>
      {children}
    </button>
  )
}

export default function Dock({ settings: s, update, onOpenSpecs, specsOpen, onToggleChat, chatOpen, onOpenSearch }: DockProps) {
  const [moreOpen, setMoreOpen] = useState(false)
  const moreRef = useRef<HTMLDivElement>(null)

  // Fecha o menu "Mais" com Esc ou toque fora.
  useEffect(() => {
    if (!moreOpen) return
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setMoreOpen(false) }
    const onDown = (event: PointerEvent) => {
      if (moreRef.current && !moreRef.current.contains(event.target as Node)) setMoreOpen(false)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('pointerdown', onDown)
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('pointerdown', onDown) }
  }, [moreOpen])

  const secondary: { title: string; active?: boolean; onClick: () => void; icon: ReactNode; label: string }[] = [
    { title: 'Teste de garagem', active: s.garage, onClick: () => update({ garage: !s.garage }), icon: <CarFront size={14} />, label: 'Garagem' },
    ...(s.mode !== 'overlay'
      ? [{ title: 'Rodar cada carro separadamente', active: s.turntable, onClick: () => update({ turntable: !s.turntable }), icon: <Disc3 size={14} />, label: 'Rodar individual' }]
      : []),
    { title: 'Medidas exatas (ajusta largura e altura do modelo)', active: s.fit === 'exact', onClick: () => update({ fit: s.fit === 'exact' ? 'uniform' : 'exact' }), icon: <Scaling size={14} />, label: 'Escala exata' },
    { title: 'Wireframe', active: s.wireframe, onClick: () => update({ wireframe: !s.wireframe }), icon: <Spline size={14} />, label: 'Wireframe' },
    { title: 'Pesquisar veículos', onClick: onOpenSearch, icon: <Search size={14} />, label: 'Pesquisar' },
  ]

  return (
    <div ref={moreRef} className="pointer-events-auto relative flex max-w-full flex-col items-center gap-2">
      {moreOpen && (
        <div
          id="dock-more"
          role="group"
          aria-label="Mais ações"
          className="chip flex max-w-full flex-wrap items-center justify-center gap-1 !rounded-2xl !bg-[#0b0e15]/95 !px-2 !py-1.5 shadow-xl"
        >
          {secondary.map((item) => (
            <Button key={item.title} title={item.title} active={item.active} onClick={() => { item.onClick(); setMoreOpen(false) }}>
              {item.icon} {item.label}
            </Button>
          ))}
        </div>
      )}

      <div className="flex max-w-full flex-wrap items-center justify-center gap-1.5 sm:gap-2">
        <div role="group" aria-label="Disposição" className="chip flex">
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

        <div role="group" aria-label="Orientação" className="chip flex">
          {VIEWS.map(([id, label]) => (
            <Button key={id} title={`Vista ${label}`} active={s.view === id} onClick={() => update({ view: id })}>
              {label}
            </Button>
          ))}
        </div>

        <div role="group" aria-label="Cotas" className="chip flex">
          <Button title="Mostrar ou ocultar cotas" active={s.showDimensions} onClick={() => update({ showDimensions: !s.showDimensions })}>
            <Ruler size={15} /> Cotas
          </Button>
        </div>

        <div className="chip flex">
          <Button title="Especificações e comparação" active={specsOpen} onClick={onOpenSpecs}>
            <BarChart3 size={15} /> Dados
          </Button>
          <Button title="Consultor IA" active={chatOpen} onClick={onToggleChat}>
            <MessageCircle size={15} /> Consultor IA
          </Button>
          <Button title="Mais opções" active={moreOpen} onClick={() => setMoreOpen((v) => !v)} aria-expanded={moreOpen} aria-controls="dock-more">
            <MoreHorizontal size={15} /> Mais
          </Button>
        </div>
      </div>
    </div>
  )
}
