/** Carros importados em localStorage; ficheiros .glb (demasiado grandes para isso) em IndexedDB. */
import type { Car } from '../data/cars'

const CARS_KEY = 'comparador3d.carros.v1'

export function isCar(value: unknown): value is Car {
  const car = value as Car
  const d = car?.dimensoes_mm
  return (
    typeof car?.id === 'string' &&
    typeof car.marca === 'string' &&
    typeof car.modelo === 'string' &&
    ['SUV', 'Sedan', 'Citadino'].includes(car.segmento) &&
    [d?.comprimento, d?.largura, d?.altura].every((n) => typeof n === 'number' && n > 0)
  )
}

export function readJson<T>(key: string, fallback: T): T {
  try {
    return (JSON.parse(localStorage.getItem(key) ?? 'null') as T) ?? fallback
  } catch {
    return fallback
  }
}

/** Devolve false se o browser recusar guardar (modo privado, quota cheia). */
export function writeJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

export const loadCustomCars = (): Car[] => {
  const stored = readJson<unknown>(CARS_KEY, [])
  return Array.isArray(stored) ? stored.filter(isCar) : []
}

export const saveCustomCars = (cars: Car[]) => writeJson(CARS_KEY, cars)

/* ---------------- IndexedDB ---------------- */

export interface StoredModel {
  name: string
  blob: Blob
}

const STORE = 'modelos'

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('comparador3d', 1)
    request.onupgradeneeded = () => request.result.createObjectStore(STORE)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function run(mode: IDBTransactionMode, work: (store: IDBObjectStore) => void) {
  const db = await open()
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, mode)
      work(tx.objectStore(STORE))
      tx.oncomplete = () => resolve()
      tx.onerror = tx.onabort = () => reject(tx.error)
    })
  } finally {
    db.close()
  }
}

export const saveModel = (carId: string, model: StoredModel) => run('readwrite', (s) => s.put(model, carId))
export const deleteModel = (carId: string) => run('readwrite', (s) => s.delete(carId))

export async function loadModels(): Promise<Record<string, StoredModel>> {
  const result: Record<string, StoredModel> = {}
  await run('readonly', (store) => {
    store.openCursor().onsuccess = (event) => {
      const cursor = (event.target as IDBRequest<IDBCursorWithValue | null>).result
      if (!cursor) return
      result[cursor.key as string] = cursor.value as StoredModel
      cursor.continue()
    }
  })
  return result
}
