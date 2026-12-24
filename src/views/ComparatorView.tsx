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
import { ATMOSPHERES, type Slot } from '../lib/theme'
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
  turntable: false,
  cinema: false,
  garage: false,
}

interface Props {
  catalog: ReturnType<typeof useCatalog>
  cars: Car[]
  picks: Picks
  pick: (slot: Slot, id: string) => void
}

export default function ComparatorView({ catalog, cars, picks, pick }: Props) {
  const { addCar, updateCar, exportJson, importJson } = catalog
  const [settings, setSettings] = useState(INITIAL)
  const [specsOpen, setSpecsOpen] = useState(false)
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
  const light = ATMOSPHERES[settings.atmosphere].light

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

  return (
    <div
      className="relative h-[calc(100dvh-4rem)] w-full overflow-hidden"
      style={{ background: ATMOSPHERES[settings.atmosphere].background }}
    >
      <h1 className="sr-only">Comparador de Carros 3D</h1>
      <div className="absolute inset-0 touch-none">
        <Scene3D a={config(carA)} b={config(carB)} {...settings} garageBay={garageBay} reports={reports} onReport={onReport} />
      </div>

      <div
        inert={cinema}
        className={`hud pointer-events-none absolute inset-0 flex flex-col justify-between gap-3 p-4 transition-[opacity,padding-right] duration-500 sm:p-7 ${specsOpen && !cinema ? 'md:pr-[29rem]' : ''} ${light ? 'hud-light' : ''} ${cinema ? 'opacity-0' : 'opacity-100'}`}
      >
        <header className={isSingle ? 'flex flex-wrap items-start justify-between gap-3' : 'grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-2 sm:gap-5'}>
          <CarSummary slot="A" car={carA} align="left" garage={settings.garage} onOpenCatalog={() => setCatalogSlot('A')} onEdit={() => { setEditingSlot('A'); setEditing(carA) }} />

          {isSingle ? (
            <div className="flex flex-col items-end gap-2">
              <KpiStrip a={carA} single />
              {settings.garage && (
                <div className="pointer-events-auto w-72 space-y-2">
                  <GarageControls bay={garageBay} onChange={changeGarageBay} />
                  <GarageSchematic car={carA} slot="A" bay={garageBay} />
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="pointer-events-none hidden flex-col items-center gap-1.5 md:flex">
                <KpiStrip a={carA} b={carB} />
                <div className="pointer-events-auto flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowDetailedDiff((v) => !v)}
                    aria-pressed={showDetailedDiff}
                    className="chip pill !py-1 text-[10px]"
                  >
                    {showDetailedDiff ? 'Ocultar medidas' : 'Ver medidas'}
                  </button>
                  <button
                    type="button"
                    title="Trocar A e B"
                    onClick={() => { pick('A', carB.id); pick('B', carA.id) }}
                    className="chip icon"
                  >
                    <ArrowLeftRight size={14} />
                  </button>
                </div>
                {showDetailedDiff && (
                  <div className="flex flex-col items-center gap-1.5">
                    <DeltaPill a={carA} b={carB} />
                    <SizeDelta a={carA} b={carB} />
                  </div>
                )}
              </div>

              <CarSummary slot="B" car={carB} align="right" garage={settings.garage} onOpenCatalog={() => setCatalogSlot('B')} onEdit={() => { setEditingSlot('B'); setEditing(carB) }} />
            </>
          )}
        </header>

        <footer className="flex flex-col items-center gap-2">
          <Dock
            settings={settings}
            update={update}
            onOpenSpecs={() => setSpecsOpen(true)}
            onToggleChat={() => setChatOpen((open) => !open)}
            chatOpen={chatOpen}
            onOpenSearch={() => setSearchOpen(true)}
          />
          <Disclaimer />
        </footer>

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
      </div>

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

      <SpecsDrawer
        cars={cars}
        open={specsOpen && !cinema}
        onClose={() => setSpecsOpen(false)}
        a={carA}
        b={carB}
        single={isSingle}
        garageBay={garageBay}
        onChangeGarageBay={changeGarageBay}
        reports={reports}
      />
    </div>
  )
}
