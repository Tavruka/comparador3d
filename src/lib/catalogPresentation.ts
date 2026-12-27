/**
 * Apresentação do catálogo: família/versão, energia e marcas.
 * Não inventa valores. Um intervalo da nota de versão nunca vira escalar.
 */
import type { Car } from '../data/cars'
import { foldText, rangeOf } from './axisRules.ts'
import { num } from './format.ts'
import { findWltpConsumptionIntervals, findWltpRangeIntervals, isTrueInterval } from './pageWltp.ts'

const ACRONYMS = new Set(['BMW', 'MINI', 'CUPRA', 'SEAT', 'MG', 'DS', 'KGM', 'XPENG', 'BYD', 'VW'])

const VERSION_TAIL =
  /\s+((?:M\d+\w*(?:\s+XDRIVE)?)|(?:\d{2,3}(?:\s+XDRIVE)?)|(?:XDRIVE)|(?:PHEV)|(?:ELETRICO)|(?:E)|(?:SE)|(?:JCW)|(?:QUADRIFOGLIO)|(?:M60I)|(?:M MODELS))$/i

export interface FamilyVersion {
  familia: string
  versao: string | null
}

export interface EnergyKpi {
  label: string
  value: string
  note?: string
  kind: 'range' | 'consumption' | 'interval' | 'note' | 'missing'
}

export function brandLabel(brand: string | undefined): string {
  const value = (brand ?? '').trim()
  if (!value) return ''
  const upper = value.toLocaleUpperCase('pt-PT')
  if (ACRONYMS.has(upper)) return upper
  return value
    .toLocaleLowerCase('pt-PT')
    .replace(/(^|[\s-])(\p{L})/gu, (_, sep: string, letter: string) => `${sep}${letter.toLocaleUpperCase('pt-PT')}`)
}

export function splitFamilyVersion(modelo: string): FamilyVersion {
  const value = modelo.trim()
  const match = value.match(VERSION_TAIL)
  if (!match || match.index == null || match.index < 2) return { familia: value, versao: null }
  const familia = value.slice(0, match.index).trim()
  const versao = match[1]?.trim() ?? null
  if (!familia || !versao) return { familia: value, versao: null }
  // Um número solto só é versão em famílias curtas (iX3 40). Land Cruiser 250 fica inteiro.
  if (/^\d{2,3}$/.test(versao) && familia.split(/\s+/).length > 1) return { familia: value, versao: null }
  return { familia, versao }
}

export function versionChipLabel(modelo: string): string {
  return splitFamilyVersion(modelo).versao ?? 'Base'
}

export function familyKey(car: Pick<Car, 'marca' | 'modelo'>): string {
  return `${foldText(brandLabel(car.marca))}|${foldText(splitFamilyVersion(car.modelo).familia)}`
}

export function siblingCars(car: Car, cars: Car[]): Car[] {
  const key = familyKey(car)
  return cars.filter((other) => other.id !== car.id && familyKey(other) === key)
}

function formatInterval(min: number, max: number, unit: string, digits = 0): string {
  const lo = Math.min(min, max)
  const hi = Math.max(min, max)
  return `${num(lo, digits)}–${num(hi, digits)} ${unit}`
}

export function energyKpi(car: Car): EnergyKpi {
  const range = rangeOf(car)
  if (range != null) return { label: 'WLTP', value: `${num(range)} km`, kind: 'range' }

  const consumption = car.consumo_wltp ?? (car.autonomia_ou_consumo?.tipo === 'consumo' ? car.autonomia_ou_consumo : undefined)
  if (consumption) {
    return {
      label: 'Consumo',
      value: `${num(consumption.valor, 1)} ${consumption.unidade}`,
      kind: 'consumption',
    }
  }

  const note = car.notaVersao ?? ''
  const rangeInterval = findWltpRangeIntervals(note).find(isTrueInterval)
  if (rangeInterval) {
    return {
      label: 'WLTP',
      value: formatInterval(rangeInterval.min, rangeInterval.max, 'km'),
      note: 'intervalo, sem valor único',
      kind: 'interval',
    }
  }
  const consumptionInterval = findWltpConsumptionIntervals(note).find(isTrueInterval)
  if (consumptionInterval) {
    const unit = /kwh/i.test(note) ? 'kWh/100 km' : 'l/100 km'
    return {
      label: 'Consumo',
      value: formatInterval(consumptionInterval.min, consumptionInterval.max, unit, 1),
      note: 'intervalo, sem valor único',
      kind: 'interval',
    }
  }
  if (note) {
    return { label: 'Energia', value: 'ver nota', note: note, kind: 'note' }
  }
  return { label: 'Energia', value: 'por confirmar', kind: 'missing' }
}

export function thirdKpi(car: Car): { label: string; value: string } {
  const wheelbase = car.dimensoes_mm.distancia_eixos
  if (wheelbase != null) return { label: 'Entre-eixos', value: `${num(wheelbase)} mm` }
  const boot = car.dimensoes_mm.bagageira_litros
  if (boot != null) return { label: 'Bagageira', value: `${num(boot)} L` }
  return { label: 'Comprimento', value: `${num(car.dimensoes_mm.comprimento)} mm` }
}

export function consumptionIntervalKpi(car: Car): EnergyKpi | null {
  if (car.consumo_wltp || car.autonomia_ou_consumo?.tipo === 'consumo') return null
  const note = car.notaVersao ?? ''
  const interval = findWltpConsumptionIntervals(note).find(isTrueInterval)
  if (!interval) return null
  const unit = /kwh/i.test(note) ? 'kWh/100 km' : 'l/100 km'
  return {
    label: 'Consumo',
    value: formatInterval(interval.min, interval.max, unit, 1),
    note: 'intervalo, sem valor único',
    kind: 'interval',
  }
}

export function hasEnergyFact(car: Car): boolean {
  return energyKpi(car).kind !== 'missing'
}

/** Autonomia para filtro e ordenação. No intervalo usa o mínimo, sem o publicar como valor único. */
export function energyRangeKm(car: Car): number | undefined {
  const scalar = rangeOf(car)
  if (scalar != null) return scalar
  const interval = findWltpRangeIntervals(car.notaVersao ?? '').find(isTrueInterval)
  return interval ? Math.min(interval.min, interval.max) : undefined
}

export function uniqueBrandOptions(cars: Array<Pick<Car, 'marca'>>): string[] {
  const seen = new Map<string, string>()
  for (const car of cars) {
    const label = brandLabel(car.marca)
    if (!label) continue
    const key = foldText(label)
    if (!seen.has(key)) seen.set(key, label)
  }
  return [...seen.values()].sort((a, b) => a.localeCompare(b, 'pt'))
}

export function carMatchesBrand(car: Pick<Car, 'marca'>, brand: string): boolean {
  if (!brand) return true
  return foldText(brandLabel(car.marca)) === foldText(brand)
}

export function popularBrands(cars: Array<Pick<Car, 'marca'>>, limit = 8): string[] {
  const counts = new Map<string, number>()
  for (const car of cars) {
    const label = brandLabel(car.marca)
    if (!label) continue
    counts.set(label, (counts.get(label) ?? 0) + 1)
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'pt'))
    .slice(0, limit)
    .map(([label]) => label)
}
