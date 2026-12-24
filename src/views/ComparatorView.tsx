import { useCallback, useEffect, useState } from 'react'
import { ArrowLeftRight } from 'lucide-react'
import Scene3D, { type SceneSettings } from '../components/Scene3D'
import CarSummary from '../components/hud/CarSummary'
import CatalogDrawer from '../components/hud/CatalogDrawer'
import ChatAssistant from '../components/hud/ChatAssistant'
import DeltaPill from '../components/hud/DeltaPill'
import Disclaimer from '../components/hud/Disclaimer'
import SizeDelta from '../components/hud/SizeDelta'
import KpiStrip from '../components/infographics/KpiStrip'
import GarageSchematic, { GarageControls } from '../components/infographics/GarageSchematic'
import { loadGarageBay, saveGarageBay, type GarageBay } from '../lib/garage'
import Dock from '../components/hud/Dock'
import ImportModal from '../components/hud/ImportModal'
import SearchModal from '../components/hud/SearchModal'
import SpecsDrawer from '../components/hud/SpecsDrawer'
import type { useCatalog } from '../hooks/useCatalog'
import type { Picks } from '../lib/axis'
import { toCar } from '../lib/catalog'
import type { VehicleData } from '../services/vehicle/types'
import type { ModelReport } from '../components/CarModel'
import { DEFAULT_ORIENTATION, useCarFiles } from '../hooks/useCarFiles'
import { ATMOSPHERES, SLOT_COLORS, type Slot } from '../lib/theme'
import { resolvePair } from '../lib/axisRules'
import type { UIAction } from '../utils/chatRouter'
import type { Car } from '../data/cars'

const INITIAL: SceneSettings = {
  mode: 'overlay',
  view: '3d',
  atmosphere: 'obsidian',
  fit: 'uniform',
  wireframe: false,
  showDimensions: true,
  dimensions: null,
  overlayAlign: 'center',
  overlayOpacity: 0.55,
  turntable: false,
  cinema: false,
  garage: false,
}

/** Preferências da cena guardadas no browser (vista, disposição, cotas, sobreposição). */
const PREF_KEY = 'comparador3d.cena.v1'
type SavedPrefs = Pick<SceneSettings, 'mode' | 'view' | 'showDimensions' | 'dimensions' | 'overlayAlign' | 'overlayOpacity'> & { specsOpen?: boolean }

function loadPrefs(): Partial<SavedPrefs> | null {
  try {
    const raw = localStorage.getItem(PREF_KEY)
    return raw ? (JSON.parse(raw) as Partial<SavedPrefs>) : null
  } catch {
    return null
  }
}

interface Props {
  catalog: ReturnType<typeof useCatalog>
  cars: Car[]
  picks: Picks
  pick: (slot: Slot, id: string) => void
}

export default function ComparatorView({ catalog, cars, picks, pick }: Props) {
  const { addCar, updateCar, exportJson, importJson } = catalog
  const [savedPrefs] = useState(loadPrefs)
  const [settings, setSettings] = useState<SceneSettings>(() =>
    // Sem preferência guardada: dois carros abrem em Lateral, em filas, com o resumo aberto.
    savedPrefs
      ? {
          ...INITIAL,
          view: savedPrefs.view ?? INITIAL.view,
          mode: savedPrefs.mode ?? INITIAL.mode,
          showDimensions: savedPrefs.showDimensions ?? INITIAL.showDimensions,
          dimensions: savedPrefs.dimensions ?? null,
          overlayAlign: savedPrefs.overlayAlign ?? INITIAL.overlayAlign,
          overlayOpacity: savedPrefs.overlayOpacity ?? INITIAL.overlayOpacity,
        }
      : { ...INITIAL, view: 'lateral', mode: 'side' },
  )
  const [specsOpen, setSpecsOpen] = useState(() => (savedPrefs ? Boolean(savedPrefs.specsOpen) : true))
  const [showDetailedDiff, setShowDetailedDiff] = useState(false)
  const [garageBay, setGarageBay] = useState<GarageBay>(loadGarageBay)

  const changeGarageBay = useCallback((next: GarageBay) => {
    setGarageBay(next)
    saveGarageBay(next)
  }, [])
  const [catalogSlot, setCatalogSlot] = useState<Slot | null>(null)
  const [chatOpen, setChatOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [editing, setEditing] = useState<Car>()
  const [editingSlot, setEditingSlot] = useState<Slot>('A')
  const [reports, setReports] = useState<Record<string, ModelReport>>({})
  const { files, orientations, setFile } = useCarFiles()

  // Se o carro selecionado desaparecer (ex.: duplicado demo substituído pelo
  // preset oficial), volta a um par válido sem nunca comparar um carro consigo próprio.
  const { a: carA, b: carB } = resolvePair(cars, picks)

  // Guarda as preferências para a próxima visita.
  useEffect(() => {
    try {
      localStorage.setItem(
        PREF_KEY,
        JSON.stringify({
          view: settings.view,
          mode: settings.mode,
          showDimensions: settings.showDimensions,
          dimensions: settings.dimensions,
          overlayAlign: settings.overlayAlign,
          overlayOpacity: settings.overlayOpacity,
          specsOpen,
        }),
      )
    } catch {
      /* armazenamento indisponível: as preferências duram só esta sessão */
    }
  }, [settings.view, settings.mode, settings.showDimensions, settings.dimensions, settings.overlayAlign, settings.overlayOpacity, specsOpen])

  const update = useCallback((patch: Partial<SceneSettings>) => {
    // A sobreposição é sobre medidas: liga as cotas ao entrar.
    setSettings((prev) => ({
      ...prev,
      ...(patch.mode === 'overlay' && prev.mode !== 'overlay' ? { showDimensions: true } : {}),
      ...patch,
    }))
  }, [])

  const onReport = useCallback((carId: string, report: ModelReport) => {
    setReports((prev) => ({ ...prev, [carId]: report }))
  }, [])

  // Ações pedidas pelo consultor (local ou IA) traduzidas para a cena 3D.
  const onChatAction = useCallback(
    (action: UIAction) => {
      switch (action) {
        case 'GARAGE_TOP_VIEW':
          update({ garage: true, view: 'topo' })
          break
        case 'HOLOGRAM':
          update({ mode: 'overlay' })
          break
        case 'SIDE_VIEW':
          update({ view: 'lateral' })
          break
        case 'TOP_VIEW':
          update({ view: 'topo' })
          break
        case 'REAR_VIEW':
          // Não há vista traseira dedicada: usa a órbita 3D.
          update({ view: '3d', turntable: true })
          break
      }
    },
    [update],
  )

  const onChatLoadCar = pick

  const onSearchPick = useCallback((vehicle: VehicleData, slot: Slot) => {
    const converted = toCar(vehicle)
    const fold = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase()
    const existing = cars.find((car) => fold(`${car.marca} ${car.modelo}`) === fold(`${converted.marca} ${converted.modelo}`))
    const selected = existing ?? converted
    if (!existing) addCar(converted)
    pick(slot, selected.id)
  }, [addCar, cars, pick])

  const saveEdited = useCallback((car: Car, file: File | undefined, slot: Slot) => {
    updateCar(car)
    if (file) setFile(car.id, file)
    pick(slot, car.id)
    setEditing(undefined)
  }, [pick, setFile, updateCar])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setSpecsOpen(false)
      setCatalogSlot(null)
      update({ cinema: false })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [update])

  const config = (car: Car) => ({
    car,
    url: files[car.id]?.url ?? car.modelPath,
    orientation: orientations[car.id] ?? DEFAULT_ORIENTATION,
  })

  const { cinema, mode } = settings
  const isSingle = mode === 'single'
  const swap = (
    <button
      type="button"
      title="Trocar A e B"
      aria-label="Trocar o veículo A com o veículo B"
      onClick={() => { pick('A', carB.id); pick('B', carA.id) }}
      className="chip icon pointer-events-auto"
    >
      <ArrowLeftRight size={14} />
    </button>
  )
  const diffControls = !specsOpen && !isSingle && (
    <>
      <KpiStrip a={carA} b={carB} />
      <button
        type="button"
        onClick={() => setShowDetailedDiff((v) => !v)}
        aria-pressed={showDetailedDiff}
        className="chip pill pointer-events-auto !py-1 text-[10px]"
      >
        {showDetailedDiff ? 'Ocultar medidas' : 'Ver medidas'}
      </button>
      {showDetailedDiff && (
        <div className="flex flex-col items-center gap-1.5">
          <DeltaPill a={carA} b={carB} />
          <SizeDelta a={carA} b={carB} />
        </div>
      )}
    </>
  )

  return (
    <div
      className={`relative flex min-h-[calc(100dvh-4rem)] w-full max-w-full min-w-0 flex-col overflow-x-clip lg:flex-row ${cinema ? 'h-[calc(100dvh-4rem)] overflow-hidden' : 'lg:h-[calc(100dvh-4rem)] lg:overflow-hidden'}`}
      style={{ background: ATMOSPHERES[settings.atmosphere].background }}
    >
      <h1 className="sr-only">Comparador de Carros 3D</h1>

      {/* Coluna esquerda: seletores, cena flexível e comandos. */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        {!cinema && (
          <header className={`shrink-0 px-3 pt-3 sm:px-7 sm:pt-6 ${isSingle ? 'flex flex-wrap items-start justify-between gap-3' : 'flex flex-col gap-2'}`}>
            {isSingle ? (
              <>
                <CarSummary slot="A" car={carA} align="left" garage={settings.garage} onOpenCatalog={() => setCatalogSlot('A')} onEdit={() => { setEditingSlot('A'); setEditing(carA) }} />
                <div className="flex min-w-0 flex-col items-end gap-2">
                  {!specsOpen && <KpiStrip a={carA} single />}
                  {settings.garage && (
                    <div className="pointer-events-auto w-72 max-w-full space-y-2">
                      <GarageControls bay={garageBay} onChange={changeGarageBay} />
                      <GarageSchematic car={carA} slot="A" bay={garageBay} />
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-2 sm:gap-5">
                  <CarSummary slot="A" car={carA} align="left" garage={settings.garage} onOpenCatalog={() => setCatalogSlot('A')} onEdit={() => { setEditingSlot('A'); setEditing(carA) }} />
                  <div className="flex min-w-0 flex-col items-center gap-1.5">
                    {/* Sem espaço no telemóvel: a troca fica só na linha de baixo. */}
                    <div className="hidden sm:block">{swap}</div>
                    {diffControls && <div className="hidden flex-col items-center gap-1.5 sm:flex">{diffControls}</div>}
                  </div>
                  <CarSummary slot="B" car={carB} align="right" garage={settings.garage} onOpenCatalog={() => setCatalogSlot('B')} onEdit={() => { setEditingSlot('B'); setEditing(carB) }} />
                </div>
                {/* Em ecrãs estreitos, indicadores e troca numa linha própria, sem sobrepor a cena. */}
                {!specsOpen && (
                  <div className="flex flex-col items-center gap-1.5 sm:hidden">
                    {swap}
                    {diffControls}
                  </div>
                )}
              </>
            )}
          </header>
        )}

        <div
          className={`relative w-full min-w-0 touch-none ${cinema ? 'min-h-0 flex-1' : 'h-[44dvh] min-h-[300px] shrink-0 lg:h-auto lg:min-h-0 lg:flex-1 lg:shrink'}`}
        >
          <Scene3D a={config(carA)} b={config(carB)} {...settings} garageBay={garageBay} reports={reports} onReport={onReport} />
          {!cinema && (
            <span className="pointer-events-none absolute bottom-2 left-3 z-10 rounded-full border border-white/10 bg-black/35 px-2.5 py-1 text-[10px] text-white/55 backdrop-blur-sm sm:left-7">
              Silhueta ilustrativa · aproximação pelas medidas
            </span>
          )}
        </div>

        {!cinema && (
          <footer className="flex shrink-0 flex-col items-center gap-1.5 px-3 pt-2 pb-3 sm:gap-2 sm:px-7 sm:pb-4">
            {mode === 'overlay' && !isSingle && (
              <div
                role="group"
                aria-label="Alinhamento e opacidade da sobreposição"
                className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px]"
              >
                <span className="text-[10px] tracking-[0.12em] uppercase opacity-55">Alinhar</span>
                <div className="chip flex">
                  {([['center', 'Centro'], ['front', 'Frente'], ['frontAxle', 'Eixo dianteiro']] as const).map(([id, label]) => {
                    const needsAxle = id === 'frontAxle'
                    const canAxle = carA.dimensoes_mm.distancia_eixos !== undefined && carB.dimensoes_mm.distancia_eixos !== undefined
                    return (
                      <button
                        key={id}
                        type="button"
                        title={needsAxle && !canAxle ? 'Entre eixos em falta num dos carros' : `Alinhar pela ${label.toLowerCase()}`}
                        aria-pressed={settings.overlayAlign === id}
                        disabled={needsAxle && !canAxle}
                        onClick={() => update({ overlayAlign: id })}
                        className={`pill ${settings.overlayAlign === id ? 'pill-on' : ''} disabled:cursor-not-allowed disabled:opacity-35`}
                      >
                        {label}
                      </button>
                    )
                  })}
                </div>
                <label className="flex items-center gap-2" title="Opacidade do veículo B (âmbar) por cima do A">
                  <span className="text-[10px] tracking-[0.12em] uppercase opacity-55">Opacidade B</span>
                  <input
                    type="range"
                    min={0.15}
                    max={0.9}
                    step={0.05}
                    value={settings.overlayOpacity}
                    aria-label="Opacidade do veículo B na sobreposição"
                    onChange={(event) => update({ overlayOpacity: Number(event.target.value) })}
                    className="h-1 w-24 cursor-pointer"
                    style={{ accentColor: SLOT_COLORS.B }}
                  />
                </label>
              </div>
            )}
            <Dock
              settings={settings}
              update={update}
              onOpenSpecs={() => setSpecsOpen((open) => !open)}
              specsOpen={specsOpen}
              onToggleChat={() => setChatOpen((open) => !open)}
              chatOpen={chatOpen}
              onOpenSearch={() => setSearchOpen(true)}
            />
            <Disclaimer />
          </footer>
        )}
      </div>

      {/* Painel direito: coluna fixa em ecrãs largos; abaixo da cena em ecrãs estreitos. */}
      {specsOpen && !cinema && (
        <SpecsDrawer
          cars={cars}
          open
          onClose={() => setSpecsOpen(false)}
          a={carA}
          b={carB}
          single={isSingle}
          garageBay={garageBay}
          onChangeGarageBay={changeGarageBay}
          reports={reports}
        />
      )}

      <ChatAssistant
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        cars={cars}
        carA={carA}
        carB={carB}
        specsOpen={specsOpen && !cinema}
        onAction={onChatAction}
        onLoadCar={onChatLoadCar}
      />

      {catalogSlot && (
        <CatalogDrawer
          slot={catalogSlot}
          cars={cars}
          selectedId={catalogSlot === 'A' ? carA.id : carB.id}
          onSelect={onChatLoadCar}
          onClose={() => setCatalogSlot(null)}
        />
      )}

      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} onPick={onSearchPick} />
      <ImportModal
        open={Boolean(editing)}
        editing={editing}
        editingSlot={editingSlot}
        onClose={() => setEditing(undefined)}
        onSave={saveEdited}
        onExport={exportJson}
        onImport={importJson}
      />

      {cinema && (
        <button
          type="button"
          autoFocus
          onClick={() => update({ cinema: false })}
          className="absolute inset-0 z-20 cursor-pointer"
        >
          <span className="cinema-hint">Clica ou prime Esc para sair</span>
        </button>
      )}
    </div>
  )
}
