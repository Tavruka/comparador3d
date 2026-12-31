import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import { ArrowLeftRight, ChevronDown } from 'lucide-react'
import Scene3D, { type SceneSettings } from '../components/Scene3D'
import CarTag from '../components/hud/CarTag'
import { resumoTroca } from '../lib/resumoTroca'
import SeletorCarroModal from '../components/SeletorCarroModal'
import ChatAssistant from '../components/hud/ChatAssistant'
import DeltaPill from '../components/hud/DeltaPill'
import Disclaimer from '../components/hud/Disclaimer'
import SizeDelta from '../components/hud/SizeDelta'
import KpiStrip from '../components/infographics/KpiStrip'
import { GarageControls, GarageVerdict } from '../components/infographics/GarageSchematic'
import { GARAGE_COLORS, assessGarage, loadGarageBay, saveGarageBay, type GarageBay } from '../lib/garage'
import Dock from '../components/hud/Dock'
import ImportModal from '../components/hud/ImportModal'
import SearchModal from '../components/hud/SearchModal'
import SpecsDrawer from '../components/hud/SpecsDrawer'
import type { useCatalog } from '../hooks/useCatalog'
import type { Picks } from '../lib/axis'
import { toCar } from '../lib/catalog'
import { fuel } from '../lib/axis'
import { brandLabel, energyKpi } from '../lib/catalogPresentation'
import { VEHICLE_TYPE_LABELS, vehicleType } from '../lib/vehicleType'
import type { VehicleData } from '../services/vehicle/types'
import type { ModelReport } from '../components/CarModel'
import { ATMOSPHERES, SLOT_COLORS, type Slot } from '../lib/theme'
import { resolvePair } from '../lib/axisRules'
import type { UIAction } from '../utils/chatRouter'
import type { Car } from '../data/cars'
import { nextSceneSettings, sceneCaption } from '../lib/sceneSettings'

const INITIAL: SceneSettings = {
  mode: 'overlay',
  view: 'lateral',
  atmosphere: 'obsidian',
  fit: 'uniform',
  wireframe: false,
  look: 'original',
  showDimensions: true,
  dimensions: null,
  overlayAlign: 'center',
  overlayOpacity: 0.55,
  turntable: false,
  rear: false,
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

/** Ecrã estreito: as etiquetas passam a uma faixa fixa por cima da cena. */
const NARROW = '(max-width: 639px)'
/** Abaixo disto, as etiquetas presas aos carros colidem: ficam nos cantos. */
const ROOMY = '(min-width: 1280px)'
/** Telemóvel: a garagem vista de cima fica com o carro ao alto. */
const PORTRAIT = '(max-width: 767px)'
function useMedia(media: string) {
  return useSyncExternalStore(
    (notify) => {
      const query = window.matchMedia(media)
      query.addEventListener('change', notify)
      return () => query.removeEventListener('change', notify)
    },
    () => window.matchMedia(media).matches,
  )
}

interface Props {
  catalog: ReturnType<typeof useCatalog>
  cars: Car[]
  picks: Picks
  pick: (slot: Slot, id: string) => void
  swap: () => void
}

export default function ComparatorView({ catalog, cars, picks, pick, swap: swapCars }: Props) {
  const { addCar, updateCar, exportJson, importJson } = catalog
  const [savedPrefs] = useState(loadPrefs)
  const [settings, setSettings] = useState<SceneSettings>(() =>
    // Sem preferência guardada: dois carros abrem em Lateral, em filas, com o resumo fechado.
    savedPrefs
      ? {
          ...INITIAL,
          mode: savedPrefs.mode ?? INITIAL.mode,
          view: savedPrefs.view ?? INITIAL.view,
          showDimensions: savedPrefs.showDimensions ?? INITIAL.showDimensions,
          dimensions: savedPrefs.dimensions ?? null,
          overlayAlign: savedPrefs.overlayAlign ?? INITIAL.overlayAlign,
          overlayOpacity: savedPrefs.overlayOpacity ?? INITIAL.overlayOpacity,
        }
      : { ...INITIAL, mode: 'side' },
  )
  const [specsOpen, setSpecsOpen] = useState(() => Boolean(savedPrefs?.specsOpen))
  const [showDetailedDiff, setShowDetailedDiff] = useState(false)
  const [garageBay, setGarageBay] = useState<GarageBay>(loadGarageBay)
  const [garageSlot, setGarageSlot] = useState<'A' | 'B'>('A')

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

  // Regras (cotas na sobreposição, vista pedida, rodar/traseira) em lib/sceneSettings.
  const update = useCallback((patch: Partial<SceneSettings>) => {
    setSettings((prev) => nextSceneSettings(prev, patch))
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
          // Vista 3D a partir da traseira (bagageira); arrastar o carro continua a rodá-lo.
          update({ view: '3d', rear: true, turntable: true })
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

  const saveEdited = useCallback((car: Car, slot: Slot) => {
    updateCar(car)
    pick(slot, car.id)
    setEditing(undefined)
  }, [pick, updateCar])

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

  const config = (car: Car) => ({ car })

  const { cinema, mode } = settings
  const isSingle = mode === 'single'
  const narrow = useMedia(NARROW)
  const roomy = useMedia(ROOMY)
  const portrait = useMedia(PORTRAIT)
  const caption = sceneCaption(isSingle ? [['A', reports[carA.id]]] : [['A', reports[carA.id]], ['B', reports[carB.id]]])
  const swap = (
    <button
      type="button"
      title="Trocar A e B"
      aria-label="Trocar o veículo A com o veículo B"
      onClick={swapCars}
      className="chip icon pointer-events-auto"
    >
      <ArrowLeftRight size={14} />
    </button>
  )
  const diffControls = !specsOpen && !isSingle && !settings.garage && (
    <>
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

  const tag = (slot: Slot, leader = false) => (
    <CarTag
      slot={slot}
      car={slot === 'A' ? carA : carB}
      other={isSingle ? undefined : slot === 'A' ? carB : carA}
      leader={leader}
      compact={narrow}
      onOpenCatalog={() => setCatalogSlot(slot)}
      onEdit={() => { setEditingSlot(slot); setEditing(slot === 'A' ? carA : carB) }}
    />
  )
  // Na vista 3D lado a lado as etiquetas seguem os carros; nas outras ficam nos cantos.
  const follow = roomy && !specsOpen && !cinema && !settings.garage && mode !== 'overlay' && settings.view === '3d'
  const summary = isSingle || settings.garage ? null : resumoTroca(carA, carB)
  const shownSlot = isSingle ? 'A' : garageSlot
  const garageSwitcher = !isSingle && (
        <div role="group" aria-label="Carro na garagem" className="flex rounded-lg border border-white/15 bg-black/40 p-0.5">
          {(['A', 'B'] as const).map((slot) => {
            const on = shownSlot === slot
            return (
              <button
                key={slot}
                type="button"
                aria-pressed={on}
                onClick={() => setGarageSlot(slot)}
                className="flex min-h-9 min-w-0 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md px-2 text-[11px] font-semibold"
                style={on ? { background: SLOT_COLORS[slot], color: '#05070a' } : { color: SLOT_COLORS[slot] }}
              >
                <span className="num">[{slot}]</span>
                <span className="truncate">{(slot === 'A' ? carA : carB).modelo}</span>
              </button>
            )
          })}
        </div>
  )
  const garageDetails = (
    <>
      <GarageVerdict car={shownSlot === 'A' ? carA : carB} slot={shownSlot} bay={garageBay} />
      {/* No telemóvel as medidas começam fechadas, para a cena não ficar escondida. */}
      <details key={narrow ? 'narrow' : 'wide'} open={!narrow} className="group">
        <summary className="flex min-h-9 cursor-pointer list-none items-center justify-between rounded-lg border border-white/15 px-3 text-[11px] text-white/80 group-open:mb-2 [&::-webkit-details-marker]:hidden">
          Medidas da minha garagem
          <ChevronDown size={14} className="transition-transform group-open:rotate-180" />
        </summary>
        <GarageControls bay={garageBay} onChange={changeGarageBay} />
      </details>
    </>
  )
  const garageBox = 'pointer-events-auto w-72 max-w-full space-y-2 rounded-xl border border-white/10 bg-[#0a0c12]/85 p-2 backdrop-blur'
  const garagePanel = (
    <div className={garageBox}>
      {garageSwitcher}
      {garageDetails}
    </div>
  )
  const garageStatus = assessGarage(shownSlot === 'A' ? carA : carB, garageBay)

  return (
    <div
      className={`relative flex min-h-[calc(100dvh-4rem)] w-full max-w-full min-w-0 flex-col overflow-x-clip lg:flex-row ${cinema ? 'h-[calc(100dvh-4rem)] overflow-hidden' : 'lg:h-[calc(100dvh-4rem)] lg:overflow-hidden'}`}
      style={{ background: ATMOSPHERES[settings.atmosphere].background }}
    >
      <h1 className="sr-only">Comparador de Carros 3D</h1>

      {/* Coluna esquerda: cena a toda a altura e comandos. */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        {!cinema && narrow && !settings.garage && (
          <div className={`grid shrink-0 items-stretch gap-2 px-2 pt-2 ${isSingle ? '' : 'grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]'}`}>
            {tag('A')}
            {!isSingle && <div className="self-center">{swap}</div>}
            {!isSingle && tag('B')}
          </div>
        )}
        {/* No telemóvel só a escolha e o veredito ficam por cima, para o carro caber no ecrã. */}
        {!cinema && portrait && settings.garage && !specsOpen && (
          <div className="flex shrink-0 flex-col items-center gap-1 px-2 pt-2">
            <div className="w-72 max-w-full">{garageSwitcher}</div>
            <b className="text-xs" style={{ color: GARAGE_COLORS[garageStatus.status] }}>{garageStatus.message}</b>
          </div>
        )}
        {!cinema && narrow && !specsOpen && (
          <div className="flex shrink-0 flex-col items-center gap-1.5 px-2 pt-1.5">
            {diffControls}
            {isSingle && <KpiStrip a={carA} single />}
          </div>
        )}

        <div
          className={`relative w-full min-w-0 touch-none ${cinema ? 'min-h-0 flex-1' : settings.garage && portrait ? 'h-[calc(100dvh-21rem)] min-h-[380px] shrink-0' : 'h-[50dvh] min-h-[320px] shrink-0 lg:h-auto lg:min-h-0 lg:flex-1 lg:shrink'} ${!cinema && !narrow && !(settings.garage && portrait) ? 'sm:h-[64dvh]' : ''}`}
        >
          <Scene3D a={config(carA)} b={config(carB)} {...settings} garageBay={garageBay} garageSlot={garageSlot} portrait={portrait} reports={reports} onReport={onReport} tags={follow ? { A: tag('A', true), B: tag('B', true) } : undefined} />

          {!cinema && !narrow && (
            <>
              {!follow && !settings.garage && <div className="pointer-events-none absolute top-3 left-3 z-10">{tag('A')}</div>}
              <div className="pointer-events-none absolute top-3 right-3 z-10 flex flex-col items-end gap-2">
                {!follow && !isSingle && !settings.garage && tag('B')}
                {isSingle && !specsOpen && !settings.garage && <KpiStrip a={carA} single />}
                {settings.garage && !portrait && garagePanel}
              </div>
              {!isSingle && (
                <div className="pointer-events-none absolute inset-x-0 top-3 z-10 flex flex-col items-center gap-1.5">
                  {swap}
                  {diffControls}
                </div>
              )}
            </>
          )}

          {!cinema && summary && !specsOpen && (
            <p className="pointer-events-none absolute inset-x-0 bottom-8 z-10 mx-auto w-fit max-w-[92%] rounded-full border border-white/10 bg-[#0b0f14]/90 px-4 py-1.5 text-center text-xs text-white sm:bottom-2 sm:text-sm">
              {summary}
            </p>
          )}
          {!cinema && (
            <span className="pointer-events-none absolute bottom-2 left-3 z-10 max-w-[60%] truncate rounded-full border border-white/10 bg-black/35 px-2.5 py-1 text-[10px] text-white/55 backdrop-blur-sm sm:max-w-[22%]">
              {caption}
            </span>
          )}
        </div>

        {!cinema && portrait && settings.garage && !specsOpen && (
          <div className="flex shrink-0 justify-center px-2 py-2">
            <div className={garageBox}>{garageDetails}</div>
          </div>
        )}

        {!cinema && (
          <footer className="sticky bottom-0 z-20 flex shrink-0 flex-col items-center gap-1.5 bg-[#0B0D10]/90 px-3 pt-2 pb-3 backdrop-blur-md sm:gap-2 sm:px-7 sm:pb-4 lg:static lg:bg-transparent lg:backdrop-blur-none">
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
          onClose={() => setSpecsOpen(false)}
          a={carA}
          b={carB}
          single={isSingle}
          garageBay={garageBay}
          onChangeGarageBay={changeGarageBay}
          onPickSibling={pick}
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
        <SeletorCarroModal
          carros={cars.map((car) => ({
            id: car.id,
            marca: brandLabel(car.marca),
            modelo: car.modelo,
            segmento: VEHICLE_TYPE_LABELS[vehicleType(car)],
            tipo: vehicleType(car),
            carroceria: car.bodyStyle,
            motor: fuel(car) ?? '',
            cv: car.potencia_cv ?? null,
            energia: `${energyKpi(car).label} ${energyKpi(car).value}`,
          }))}
          slot={catalogSlot}
          onEscolher={(id, slot) => { onChatLoadCar(slot, id); setCatalogSlot(null) }}
          onFechar={() => setCatalogSlot(null)}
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
