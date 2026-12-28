import type { Car } from '../data/cars'
import { vehicleType } from '../lib/vehicleType'

/**
 * Tipo de carroçaria e perfil lateral 2D (usado no desenho técnico).
 * Perfil em coordenadas normalizadas: u = 0 (traseira) a 1 (frente), v = 0 (chão) a 1 (tejadilho).
 */
export type SilhouetteType = 'citadino' | 'compacto' | 'berlina' | 'carrinha' | 'suv' | 'coupe'

export const SILHOUETTE_LABELS: Record<SilhouetteType, string> = {
  citadino: 'Citadino',
  compacto: 'Compacto',
  coupe: 'Coupé',
  berlina: 'Berlina',
  suv: 'SUV',
  carrinha: 'Carrinha',
}

/** A silhueta segue o mesmo tipo usado nos filtros. */
export function silhouetteType(car: Pick<Car, 'bodyStyle' | 'segmento'> & { dimensoes_mm: Pick<Car['dimensoes_mm'], 'comprimento'> }): SilhouetteType {
  return vehicleType(car)
}

/**
 * Perfil lateral por tipo (u: 0 = traseira, 1 = frente; v: 0 = chão, 1 = tejadilho).
 * Segmentos direitos para distinguir capot, para-brisas, tejadilho e traseira.
 */
export const SIDE_PROFILES: Record<SilhouetteType, [number, number][]> = {
  citadino: [[0, 0.6], [0.055, 0.93], [0.13, 0.995], [0.56, 1], [0.72, 0.64], [0.93, 0.56], [1, 0.4]],
  compacto: [[0, 0.58], [0.05, 0.86], [0.16, 0.98], [0.4, 1], [0.54, 0.98], [0.73, 0.65], [0.93, 0.56], [1, 0.4]],
  coupe: [[0, 0.6], [0.05, 0.69], [0.14, 0.74], [0.4, 0.98], [0.55, 1], [0.73, 0.68], [0.95, 0.53], [1, 0.38]],
  berlina: [[0, 0.62], [0.04, 0.66], [0.18, 0.68], [0.36, 0.96], [0.58, 1], [0.75, 0.65], [0.94, 0.55], [1, 0.4]],
  suv: [[0, 0.62], [0.05, 0.95], [0.12, 0.995], [0.5, 1], [0.71, 0.68], [0.94, 0.6], [1, 0.44]],
  carrinha: [[0, 0.62], [0.035, 0.94], [0.09, 0.995], [0.6, 1], [0.74, 0.65], [0.94, 0.57], [1, 0.4]],
}

/** Entre eixos assumido (fração do comprimento) quando o catálogo não o tem. */
export const DEFAULT_WHEELBASE_RATIO = 0.6

/** Altura do perfil (v) num dado u, por interpolação linear entre os pontos. */
