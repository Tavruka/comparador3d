import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react'
import { Heart, Search, X } from 'lucide-react'
import BrandLogo from './components/BrandLogo'
import SeletorCarroModal from './components/SeletorCarroModal'
import { fuel } from './lib/axis'
import { brandLabel, energyKpi } from './lib/catalogPresentation'
import { VEHICLE_TYPE_LABELS, vehicleType } from './lib/vehicleType'
import { useCatalog } from './hooks/useCatalog'
import { useFocusTrap } from './hooks/useFocusTrap'
import { SHOWCASE_CARS } from './data/showcase'
import { load, name, realCars, type Picks, type Shared, type View } from './lib/axis'
import { applyPick, buildQuery, parseQuery, prunePicks, samePicks, swapPicks } from './lib/axisRules'
import type { Slot } from './lib/theme'
import type { VehicleType } from './lib/vehicleType'
import HomeView from './views/HomeView'
import CatalogView from './views/CatalogView'
import RankingsView from './views/RankingsView'

const ComparatorView = lazy(() => import('./views/ComparatorView'))

const LINKS: [View, string, string][] = [
  ['home', 'Início', 'Início'],
  ['catalog', 'Explorar Catálogo', 'Catálogo'],
  ['compare', 'Comparador 3D', '3D'],
  ['rankings', 'Rankings', 'Rankings'],
]

const IS_MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/i.test(navigator.platform || '')
const SHORTCUT = IS_MAC ? '⌘K' : 'Ctrl K'

const readUrl = () => parseQuery(location.search)
const urlFor = (view: View, picks: Picks) => `${location.pathname}${buildQuery(view, picks)}`

export default function App() {
  const catalog = useCatalog()
  const all = useMemo(
    () => [...catalog.cars, ...SHOWCASE_CARS.filter((demo) => !catalog.cars.some((car) => car.id === demo.id))],
    [catalog.cars],
  )
  const cars = useMemo(() => realCars(all), [all])
  const [{ view, picks }, setRoute] = useState(readUrl)
  const [types, setTypes] = useState<VehicleType[]>([])
  const [favs, setFavs] = useState<string[]>(load)
  const [search, setSearch] = useState(false)
  const [searchSlot, setSearchSlot] = useState<Slot>('A')
  const [garage, setGarage] = useState(false)
  const garageRef = useFocusTrap<HTMLElement>(garage)

  // URL canónico: mudar de vista cria histórico; trocar de carro não.
  useEffect(() => {
    const url = urlFor(view, picks)
    if (url === `${location.pathname}${location.search}`) return
    const sameView = readUrl().view === view
    history[sameView ? 'replaceState' : 'pushState'](null, '', url)
  }, [view, picks])

  useEffect(() => {
    const back = () => setRoute(readUrl())
    const keys = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setGarage(false)
        setSearch((open) => {
          if (!open) setSearchSlot((s) => s) // slot decidido no openSearch/estado
          return !open
        })
      }
      if (event.key === 'Escape') {
        setSearch(false)
        setGarage(false)
      }
    }
    addEventListener('popstate', back)
    addEventListener('keydown', keys)
    return () => {
      removeEventListener('popstate', back)
      removeEventListener('keydown', keys)
    }
  }, [])

  // Quando o catálogo recolhido chega, corrige IDs antigos/inválidos vindos do URL.
  // (Ex.: `demo-bmw-i4-edrive40` passa para o preset oficial; IDs fictícios saem.)
  useEffect(() => {
    if (!catalog.ready) return
    const next = prunePicks(picks, all, cars)
    if (!samePicks(picks, next)) setRoute((route) => ({ ...route, picks: next }))
  }, [catalog.ready, picks, all, cars])

  // A garagem só guarda IDs que existem no catálogo público.
  useEffect(() => {
    if (!catalog.ready) return
    setFavs((current) => {
      const known = new Set(cars.map((car) => car.id))
      const next = current.filter((id) => known.has(id))
      return next.length === current.length ? current : next
    })
  }, [catalog.ready, cars])

  useEffect(() => {
    try {
      localStorage.setItem('axis:garage', JSON.stringify(favs))
    } catch {
      /* armazenamento indisponível: a garagem dura só esta sessão */
    }
  }, [favs])

  const go = useCallback((next: View) => setRoute((route) => ({ ...route, view: next })), [])
  const pick = useCallback((slot: Slot, id: string) => setRoute((route) => ({ ...route, picks: applyPick(route.picks, slot, id) })), [])
  const swap = useCallback(() => setRoute((route) => ({ ...route, picks: swapPicks(route.picks) })), [])
  const duel = useCallback((a?: string, b?: string) => {
    const next: Picks = {}
    if (a) next.A = a
    if (b && b !== a) next.B = b
    setRoute({ view: 'compare', picks: next })
  }, [])
  const toggleFav = useCallback(
    (id: string) => setFavs((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id])),
    [],
  )
  const openSearch = useCallback(() => {
    setGarage(false)
    setSearch(true)
  }, [])
  const openGarage = useCallback(() => {
    setSearch(false)
    setGarage(true)
  }, [])

  const shared: Shared = { types, setTypes, cars, picks, pick, swap, go, duel, favs, toggleFav }
  const saved = cars.filter((car) => favs.includes(car.id))

  return (
    <div className="min-h-dvh bg-[#09090b] text-zinc-100">
      <nav
        aria-label="Navegação principal"
        className="fixed inset-x-0 top-0 z-40 flex h-16 items-center gap-2 border-b border-white/10 bg-zinc-950/75 px-3 backdrop-blur-xl sm:gap-3 sm:px-4"
      >
        <button type="button" onClick={() => go('home')} aria-label="AXIS // 3D — voltar ao Início" className="shrink-0 rounded-lg">
          <BrandLogo />
        </button>
        <div className="flex min-w-0 flex-1 gap-0.5 overflow-x-auto sm:gap-1">
          {LINKS.map(([value, label, short]) => (
            <button
              key={value}
              type="button"
              onClick={() => go(value)}
              aria-current={value === view ? 'page' : undefined}
              className={`whitespace-nowrap rounded-full px-1.5 py-1.5 text-xs transition-colors sm:px-3 sm:text-sm ${
                value === view ? 'bg-white/10 text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <span className="sm:hidden">{short}</span>
              <span className="hidden sm:inline">{label}</span>
            </button>
          ))}
        </div>
        <button type="button" className="btn shrink-0" onClick={openSearch} aria-label={`Pesquisa rápida (${SHORTCUT})`} aria-keyshortcuts="Control+K Meta+K">
          <Search size={15} />
          <kbd className="num hidden text-xs text-zinc-400 lg:inline">{SHORTCUT}</kbd>
        </button>
        <button type="button" className="btn shrink-0" onClick={openGarage} aria-label={`Minha Garagem (${saved.length} guardados)`}>
          <Heart size={15} />
          <span className="hidden lg:inline">Minha Garagem</span>
          <span className="num" aria-hidden="true">{saved.length}</span>
        </button>
      </nav>

      <main className="pt-16">
        {view === 'home' && <HomeView {...shared} />}
        {view === 'catalog' && <CatalogView {...shared} />}
        {view === 'rankings' && <RankingsView {...shared} />}
        {view === 'compare' && (
          <Suspense fallback={<p className="p-8 text-zinc-400">A abrir o estúdio…</p>}>
            <ComparatorView catalog={catalog} cars={cars} picks={picks} pick={pick} swap={swap} />
          </Suspense>
        )}
      </main>

      {search && (
        <SeletorCarroModal
          carros={cars.map((car) => ({
            id: car.id,
            marca: brandLabel(car.marca),
            modelo: car.modelo,
            segmento: VEHICLE_TYPE_LABELS[vehicleType(car)],
            motor: fuel(car) ?? '',
            cv: car.potencia_cv ?? null,
            energia: `${energyKpi(car).label} ${energyKpi(car).value}`,
          }))}
          slot={searchSlot}
          onEscolher={(id, slot) => {
            pick(slot, id)
            go('compare')
            setSearch(false)
          }}
          onFechar={() => setSearch(false)}
        />
      )}

      {garage && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm" onClick={() => setGarage(false)}>
          <aside
            ref={garageRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="garage-title"
            className="glass ml-auto flex h-full w-full max-w-sm flex-col overflow-y-auto p-4"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 id="garage-title" className="font-title text-xl">
                Minha Garagem
              </h2>
              <button type="button" className="icon" onClick={() => setGarage(false)} aria-label="Fechar Minha Garagem">
                <X size={18} />
              </button>
            </div>
            {!saved.length && (
              <p className="text-sm text-zinc-400">
                Ainda não guardaste carros. Toca no coração de um cartão do catálogo para o guardares aqui.
              </p>
            )}
            <ul>
              {saved.map((car) => (
                <li key={car.id} className="flex items-center gap-2 border-t border-white/10 py-3">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-zinc-100">{name(car)}</span>
                    {car.demo && <span className="block text-[10px] text-zinc-500">Ficha de demonstração</span>}
                  </span>
                  <button
                    type="button"
                    className={`btn border-a ${picks.A === car.id ? 'bg-white/10' : ''}`}
                    aria-label={`Colocar ${name(car)} como veículo A`}
                    aria-pressed={picks.A === car.id}
                    onClick={() => {
                      duel(car.id, picks.B === car.id ? picks.A : picks.B)
                      setGarage(false)
                    }}
                  >
                    A
                  </button>
                  <button
                    type="button"
                    className={`btn border-b-accent ${picks.B === car.id ? 'bg-white/10' : ''}`}
                    aria-label={`Colocar ${name(car)} como veículo B`}
                    aria-pressed={picks.B === car.id}
                    onClick={() => {
                      duel(picks.A === car.id ? picks.B : picks.A, car.id)
                      setGarage(false)
                    }}
                  >
                    B
                  </button>
                  <button
                    type="button"
                    className="icon text-zinc-400 hover:text-white"
                    onClick={() => toggleFav(car.id)}
                    aria-label={`Remover ${name(car)} da garagem`}
                  >
                    <X size={14} />
                  </button>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      )}
    </div>
  )
}
