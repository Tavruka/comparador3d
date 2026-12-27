import type { Car } from '../data/cars'
import type { VehicleType } from './vehicleType'
import { cars as fictional } from '../data/cars'
import { BRAND_CONFIG } from '../config/brand'
import { dedupeCars, displayName, foldText, fuelOf, rangeOf, type AxisView, type PicksMap, type SlotName } from './axisRules'

export type View = AxisView
export type Picks = PicksMap

export interface Shared {
  types: VehicleType[]
  setTypes: (types: VehicleType[]) => void
  /** Só veículos de marcas reais, sem repetidos. */
  cars: Car[]
  picks: Picks
  pick: (slot: SlotName, id: string) => void
  swap: () => void
  duel: (a?: string, b?: string) => void
  favs: string[]
  toggleFav: (id: string) => void
  go: (view: View) => void
}

export const ACCENT = { A: BRAND_CONFIG.accentA, B: BRAND_CONFIG.accentB } as const

export const name = displayName
export const range = rangeOf
export const fuel = (car: Pick<Car, 'motorizacao'>) => fuelOf(car.motorizacao)
export const fold = foldText

export const fmt = (n: number | undefined, unit: string) => (n === undefined ? '—' : `${n.toLocaleString('pt-PT')} ${unit}`)

const FICTIONAL_IDS = fictional.map((car) => car.id)

/** Tira os carros fictícios e junta repetidos, dando prioridade a fichas reais sobre demonstrações. */
export function realCars(all: Car[]): Car[] {
  return dedupeCars(all, FICTIONAL_IDS)
}

export function load(): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem('axis:garage') ?? '[]')
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : []
  } catch {
    return []
  }
}
