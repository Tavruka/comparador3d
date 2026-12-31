import { useEffect, useRef, useState, type ReactNode } from 'react'
import { BarChart3, CarFront, Columns2, Layers, MessageCircle, MoreHorizontal, RotateCw, Ruler, Search, Spline, Square, SunMedium } from 'lucide-react'
import type { SceneSettings } from '../Scene3D'
import type { CameraView } from '../../lib/theme'
import type { MeasureKey } from '../../data/cars'
import { DEFAULT_DIMENSIONS, MEASURE_LABELS, VIEW_DIMENSIONS } from '../../three/Dimensions'

interface DockProps {
  settings: SceneSettings
  update: (patch: Partial<SceneSettings>) => void
  onOpenSpecs: () => void
  specsOpen?: boolean
  onToggleChat: () => void
  chatOpen: boolean
  onOpenSearch: () => void
}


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
  // Na garagem vê-se um carro: o Dock mostra Unitário sem apagar o modo escolhido antes.
  const shownMode = s.garage ? 'single' : s.mode
  const chooseMode = (mode: SceneSettings['mode']) => {
    if (s.garage && mode === 'single') return
    update(s.garage ? { mode, garage: false } : { mode })
  }
  const dimView: CameraView = s.cinema ? '3d' : s.view
  const visibleKeys = VIEW_DIMENSIONS[dimView]
  const currentDims = (s.dimensions ?? DEFAULT_DIMENSIONS[dimView]).filter((key) => visibleKeys.includes(key))
  const toggleDim = (key: MeasureKey) => {
    const next = new Set(currentDims)
    if (next.has(key)) next.delete(key)
    else next.add(key)
    update({ dimensions: [...next] })
  }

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

  // Sem botão de escala: silhuetas e modelos 3D já são sempre ajustados às medidas reais.
  const secondary: { title: string; active?: boolean; onClick: () => void; icon: ReactNode; label: string }[] = [
    { title: 'Teste de garagem', active: s.garage, onClick: () => update({ garage: !s.garage }), icon: <CarFront size={14} />, label: 'Garagem' },
    // Rodar cada carro só funciona fora da sobreposição e do teste de garagem.
    ...(s.mode !== 'overlay' && !s.garage
      ? [{ title: 'Rodar cada carro (arrasta sobre o carro)', active: s.turntable, onClick: () => update({ turntable: !s.turntable }), icon: <RotateCw size={14} />, label: 'Rodar carros' }]
      : []),
    {
      title: 'Maquete argila',
      active: s.look === 'clay',
      onClick: () => update({ look: s.look === 'clay' ? 'original' : 'clay', wireframe: false }),
      icon: <SunMedium size={14} />,
      label: 'Argila',
    },
    {
      title: 'Wireframe',
      active: s.wireframe,
      onClick: () => update(s.wireframe ? { wireframe: false } : { wireframe: true, look: 'original' }),
      icon: <Spline size={14} />,
      label: 'Wireframe',
    },
    { title: 'Pesquisar veículos', onClick: onOpenSearch, icon: <Search size={14} />, label: 'Pesquisar' },
  ]
  // Topo só aparece quando faz sentido (garagem) ou quando o consultor o pediu.
  const views: CameraView[] = s.view === 'topo' || s.garage ? ['lateral', 'topo', '3d'] : ['lateral', '3d']
  const VIEW_LABELS: Partial<Record<CameraView, [string, string]>> = { lateral: ['Lateral', 'Vista Lateral'], topo: ['Topo', 'Vista de topo'], '3d': ['3D', 'Vista 3D'] }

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
          <div role="group" aria-label="Cotas visíveis" className="flex w-full flex-wrap items-center justify-center gap-1 border-t border-white/10 pt-1.5">
            <span className="px-1 text-[10px] tracking-[0.12em] uppercase opacity-55">Cotas</span>
            <Button title="Cotas automáticas por vista" active={s.dimensions === null} onClick={() => update({ dimensions: null })}>
              Auto
            </Button>
            {visibleKeys.map((key) => (
              <Button key={key} title={`Mostrar cota: ${MEASURE_LABELS[key]}`} active={currentDims.includes(key)} onClick={() => toggleDim(key)}>
                {MEASURE_LABELS[key]}
              </Button>
            ))}
          </div>
        </div>
      )}

      <div className="flex max-w-full flex-wrap items-center justify-center gap-1.5 sm:gap-2">
        <div role="group" aria-label="Disposição" className="chip flex">
          <Button title="Modo unitário (1 carro)" active={shownMode === 'single'} onClick={() => chooseMode('single')}>
            <Square size={15} /> Unitário
          </Button>
          <Button title="Lado a lado" active={shownMode === 'side'} onClick={() => chooseMode('side')}>
            <Columns2 size={15} /> Lado a lado
          </Button>
          <Button title="Sobreposição holográfica" active={shownMode === 'overlay'} onClick={() => chooseMode('overlay')}>
            <Layers size={15} /> Sobreposição
          </Button>
        </div>

        <div role="group" aria-label="Orientação" className="chip flex">
          {views.map((id) => (
            <Button key={id} title={VIEW_LABELS[id]?.[1] ?? id} active={s.view === id} onClick={() => update({ view: id })}>
              {VIEW_LABELS[id]?.[0] ?? id}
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
