/**
 * Tipo de veículo usado nos filtros. É mais fino que a silhueta 3D: separa citadinos de
 * compactos (pelo comprimento) e não junta coupés com berlinas.
 * Só `import type`, para correr diretamente em `node --test`.
 */
import type { Car } from '../data/cars'

export const VEHICLE_TYPES = ['citadino', 'compacto', 'berlina', 'carrinha', 'suv', 'coupe'] as const
export type VehicleType = (typeof VEHICLE_TYPES)[number]

export const VEHICLE_TYPE_LABELS: Record<VehicleType, string> = {
  citadino: 'Citadino',
  compacto: 'Compacto',
  berlina: 'Berlina',
  carrinha: 'Carrinha',
  suv: 'SUV / Crossover',
  coupe: 'Coupé',
}

/** Um hatchback abaixo deste comprimento é citadino; a partir daqui é compacto. */
export const CITY_MAX_LENGTH_MM = 4200

type TypedCar = Pick<Car, 'bodyStyle' | 'segmento'> & { dimensoes_mm: Pick<Car['dimensoes_mm'], 'comprimento'> }

export function vehicleType(car: TypedCar): VehicleType {
  switch (car.bodyStyle) {
    case 'SUV': return 'suv'
    case 'Estate': return 'carrinha'
    case 'Van': return 'carrinha'
    case 'Coupe': return 'coupe'
    case 'Cabrio': return 'coupe'
    case 'Sedan': return 'berlina'
  }
  if (car.bodyStyle !== 'Hatchback') {
    if (car.segmento === 'SUV') return 'suv'
    if (car.segmento !== 'Citadino') return 'berlina'
  }
  return car.dimensoes_mm.comprimento < CITY_MAX_LENGTH_MM ? 'citadino' : 'compacto'
}

/** Sem tipos escolhidos, passam todos. */
export function filterByType<T extends TypedCar>(cars: T[], selected: readonly VehicleType[]): T[] {
  return selected.length ? cars.filter((car) => selected.includes(vehicleType(car))) : cars
}
