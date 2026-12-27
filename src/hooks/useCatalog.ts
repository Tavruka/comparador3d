import { useCallback, useEffect, useMemo, useState } from 'react'
import { cars as builtIn, type Car } from '../data/cars'
import { hasRealSize, toCar, type CatalogEntry } from '../lib/catalog'
import { isCar, loadCustomCars, saveCustomCars } from '../lib/storage'
import { PRESET_VEHICLES } from '../services/vehicle/presetVehicles'

/** Base local curada (15 modelos PT), no formato da cena. */
const PRESET_CARS: Car[] = PRESET_VEHICLES.map((vehicle) => ({
  ...toCar(vehicle),
  id: `preset-${vehicle.id}`,
}))

/** Catálogo = carros de origem + base local + recolhidos + importados. */
export function useCatalog() {
  const [custom, setCustom] = useState<Car[]>(loadCustomCars)
  const [saveFailed, setSaveFailed] = useState(false)
  const [collected, setCollected] = useState<Car[]>([])
  /** `true` depois da primeira tentativa de ler o catálogo recolhido (mesmo que falhe). */
  const [ready, setReady] = useState(false)
  const cars = useMemo(
    () => [...builtIn, ...PRESET_CARS, ...collected, ...custom],
    [collected, custom],
  )

  useEffect(() => {
    let cancelled = false

    // Por omissão lê o catálogo aberto CC0 (gerado por `npm run dados:publicar`).
    // Com `LOCAL_CATALOG=1` em dev, o Vite expõe `merged-local.json` em `/__local/catalog`.
    const catalogUrl = `${import.meta.env.BASE_URL}data/veiculos-abertos.json`
    const useLocal = import.meta.env.DEV && import.meta.env.VITE_LOCAL_CATALOG === true
    // Lê uma vez ao montar. 'no-cache' revalida no servidor (ETag → 304), sem descarregar
    // de novo um ficheiro igual; em dev local o merged-local muda muito, por isso sem cache.
    let loadedAt = 0
    const load = () => {
      fetch(useLocal ? '/__local/catalog' : catalogUrl, { cache: useLocal ? 'no-store' : 'no-cache' })
        .then((r) => (r.ok ? r.json() : []))
        .then((list: CatalogEntry[]) => {
          loadedAt = Date.now()
          if (!cancelled) setCollected(list.filter(hasRealSize).map(toCar))
        })
        .catch((error) => console.warn('Catálogo indisponível', error))
        .finally(() => {
          if (!cancelled) setReady(true)
        })
    }

    // Ao voltar ao separador, só volta a ler se a última leitura tiver mais de 30 min
    // (o catálogo é publicado no máximo uma vez por dia); nada de pedidos a cada alt-tab.
    const STALE_MS = 30 * 60 * 1000
    const onVisibility = () => {
      if (document.visibilityState === 'visible' && loadedAt > 0 && Date.now() - loadedAt > STALE_MS) load()
    }

    load()
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  const commit = useCallback((change: (prev: Car[]) => Car[]) => {
    setCustom((prev) => {
      const next = change(prev)
      setSaveFailed(!saveCustomCars(next))
      return next
    })
  }, [])

  const addCar = useCallback((car: Car) => commit((prev) => (prev.some((item) => item.id === car.id) ? prev : [...prev, car])), [commit])
  const updateCar = useCallback((car: Car) => commit((prev) => (prev.some((item) => item.id === car.id) ? prev.map((item) => item.id === car.id ? car : item) : [...prev, car])), [commit])
  const removeCar = useCallback((id: string) => commit((prev) => prev.filter((c) => c.id !== id)), [commit])

  const exportJson = useCallback(() => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(cars, null, 2)], { type: 'application/json' }))
    const link = Object.assign(document.createElement('a'), { href: url, download: 'catalogo-carros.json' })
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }, [cars])

  /** Junta os carros de um JSON exportado; ignora os que já existem. Devolve quantos entraram. */
  const importJson = useCallback(
    async (file: File) => {
      const data: unknown = JSON.parse(await file.text())
      if (!Array.isArray(data)) throw new Error('O ficheiro não é uma lista de carros.')
      const known = new Set(cars.map((c) => c.id))
      const fresh = data.filter(isCar).filter((c) => !known.has(c.id))
      commit((prev) => [...prev, ...fresh.map((c) => ({ ...c, modelPath: '', importado: true }))])
      return fresh.length
    },
    [cars, commit],
  )

  return { cars, addCar, updateCar, removeCar, exportJson, importJson, saveFailed, ready }
}
