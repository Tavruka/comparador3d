import type { Car, MeasureKey } from '../data/cars'

export type MeasureStatus = 'verified' | 'to_confirm' | 'estimated' | 'missing'

export const MEASURE_KEYS: readonly MeasureKey[] = ['comprimento', 'largura', 'altura', 'distancia_eixos']

export const MEASURE_STATUS_META: Record<MeasureStatus, { label: string; tag: string; cotaSuffix: string; classes: string }> = {
  verified: {
    label: 'Verificada',
    tag: 'verificada',
    cotaSuffix: '',
    classes: 'border-emerald-400/35 bg-emerald-400/10 text-emerald-200',
  },
  to_confirm: {
    label: 'A confirmar',
    tag: 'a confirmar',
    cotaSuffix: ' (a confirmar)',
    classes: 'border-sky-300/30 bg-sky-300/10 text-sky-200',
  },
  estimated: {
    label: 'Estimada',
    tag: 'estimada',
    cotaSuffix: ' (estimada)',
    classes: 'border-amber-300/35 bg-amber-300/15 text-amber-200',
  },
  missing: {
    label: 'Em falta',
    tag: 'em falta',
    cotaSuffix: ' (em falta)',
    classes: 'border-rose-400/35 bg-rose-400/15 text-rose-200',
  },
}

/** Determina o estado de validação de uma medida sem nunca disfarçar valores estimados ou em falta. */
export function measureStatus(
  car: Pick<Car, 'dimensoes_mm' | 'estimados' | 'verificacao' | 'demo'>,
  key: MeasureKey,
): MeasureStatus {
  const value = car.dimensoes_mm[key]
  if (value === undefined || value === null || !Number.isFinite(value) || value <= 0) return 'missing'
  if (car.estimados?.includes(key) || car.demo) return 'estimated'
  return car.verificacao?.[key] ?? 'to_confirm'
}

export interface MeasureSummary {
  verified: number
  to_confirm: number
  estimated: number
  missing: number
}

/** Resume o estado das quatro medidas principais para mostrar num cartão. */
export function summarizeMeasures(car: Pick<Car, 'dimensoes_mm' | 'estimados' | 'verificacao' | 'demo'>): MeasureSummary {
  const summary: MeasureSummary = { verified: 0, to_confirm: 0, estimated: 0, missing: 0 }
  for (const key of MEASURE_KEYS) summary[measureStatus(car, key)]++
  return summary
}
