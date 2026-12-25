import type { Car, MeasureKey } from '../data/cars'
import { measureStatus } from './measureStatus.ts'

/**
 * Cálculos e formatação comparativos, num só sítio.
 * Todos os valores crus usam B − A. O arredondamento só acontece ao formatar.
 * A formatação usa Intl.NumberFormat em pt-PT.
 */

export type FuelKind = 'electric' | 'hybrid' | 'petrol' | 'diesel' | 'other'
export type ValueState = 'ok' | 'verified' | 'to_confirm' | 'estimated' | 'missing' | 'na'
export type ValueOrigin = 'catalogue' | 'estimate' | 'demo' | 'missing' | 'na'

export const STATE_LABELS: Record<ValueState, string> = {
  ok: '',
  verified: 'Verificada',
  to_confirm: 'A confirmar',
  estimated: 'Estimado',
  missing: 'Sem dados',
  na: 'Não aplicável',
}

// useGrouping: true agrupa também os milhares de 4 dígitos (2 050), igual em todos os motores.
const NF0 = new Intl.NumberFormat('pt-PT', { maximumFractionDigits: 0, useGrouping: true })
const NF1 = new Intl.NumberFormat('pt-PT', { maximumFractionDigits: 1, useGrouping: true })
const S0 = new Intl.NumberFormat('pt-PT', { maximumFractionDigits: 0, useGrouping: true, signDisplay: 'exceptZero' })
const S1 = new Intl.NumberFormat('pt-PT', { maximumFractionDigits: 1, useGrouping: true, signDisplay: 'exceptZero' })
const EUR0 = new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0, useGrouping: true })
const EUR_SIGNED = new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0, useGrouping: true, signDisplay: 'exceptZero' })
const EUR2 = new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: true })
const EUR2_SIGNED = new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: true, signDisplay: 'exceptZero' })

/** Evita "-0" quando o valor arredonda para zero. */
const dropZero = (value: number, digits: number) => (Math.abs(value) < 0.5 * 10 ** -digits ? 0 : value)

export const formatNum = (value: number, digits = 0) => (digits > 0 ? NF1 : NF0).format(dropZero(value, digits))
export const formatSigned = (value: number, digits = 0) => (digits > 0 ? S1 : S0).format(dropZero(value, digits))
export const formatEur = (value: number) => EUR0.format(dropZero(value, 0))
export const formatEurDelta = (value: number) => EUR_SIGNED.format(dropZero(value, 0))
export const formatEur2 = (value: number) => EUR2.format(dropZero(value, 2))
export const formatEur2Delta = (value: number) => EUR2_SIGNED.format(dropZero(value, 2))

/** B − A, sem arredondar. Devolve undefined se faltar um dos valores. */
export const diffBA = (a?: number | null, b?: number | null): number | undefined =>
  a != null && b != null && Number.isFinite(a) && Number.isFinite(b) ? b - a : undefined

export const ratioBA = (a?: number | null, b?: number | null): number | undefined => {
  const d = diffBA(a, b)
  return d !== undefined && a ? b! / a! : undefined
}

export function fuelKind(car: Pick<Car, 'motorizacao'>): FuelKind {
  const m = car.motorizacao ?? ''
  if (/\bev\b|el[eé]tric/i.test(m)) return 'electric'
  if (/h[ií]brid|hybrid|\bhev\b|\bphev\b/i.test(m)) return 'hybrid'
  if (/diesel|gas[oó]leo/i.test(m)) return 'diesel'
  if (/petrol|gasolina/i.test(m)) return 'petrol'
  return 'other'
}

export const isElectric = (car: Pick<Car, 'motorizacao'>) => fuelKind(car) === 'electric'

/** Nome completo; nunca fica vazio, mesmo sem marca ou modelo. */
export function carName(car: Pick<Car, 'marca' | 'modelo'>): string {
  const name = [car.marca, car.modelo].map((part) => part?.trim()).filter(Boolean).join(' ')
  return name || 'Modelo sem nome'
}

export interface Consumption {
  value: number
  unit: 'l/100 km' | 'kWh/100 km'
}

export function consumptionOf(car: Car): Consumption | undefined {
  if (car.consumo_wltp && Number.isFinite(car.consumo_wltp.valor) && car.consumo_wltp.valor > 0) {
    return { value: car.consumo_wltp.valor, unit: car.consumo_wltp.unidade }
  }
  const e = car.autonomia_ou_consumo
  return e?.tipo === 'consumo' && Number.isFinite(e.valor) && e.valor > 0 ? { value: e.valor, unit: e.unidade } : undefined
}

export function rangeOf(car: Car): number | undefined {
  const e = car.autonomia_ou_consumo
  return e?.tipo === 'autonomia' && Number.isFinite(e.valor) && e.valor > 0 ? e.valor : undefined
}

export interface SummaryCell {
  state: ValueState
  origin: ValueOrigin
  raw?: number
  unit?: string
  text: string
}

export interface SummaryRow {
  key: string
  label: string
  note?: string
  unit?: string
  a: SummaryCell
  b: SummaryCell
  /** Diferença B − A já formatada (só quando os valores são comparáveis). */
  deltaText?: string
  /** Critério com direção inequívoca; comprimento e largura ficam sem direção. */
  direction?: 'higher' | 'lower'
  better?: 'A' | 'B' | null
}

const missingCell = (): SummaryCell => ({ state: 'missing', origin: 'missing', text: STATE_LABELS.missing })
const naCell = (): SummaryCell => ({ state: 'na', origin: 'na', text: STATE_LABELS.na })

const fmtKm = (v: number) => `${NF0.format(v)} km`
const fmtMm = (v: number) => `${NF0.format(v)} mm`
const fmtKg = (v: number) => `${NF0.format(v)} kg`
const fmtL = (v: number) => `${NF0.format(v)} L`
const fmtCv = (v: number) => `${NF0.format(v)} cv`
const fmtKw = (v: number) => `${NF0.format(v)} kW`
const fmtMin = (v: number) => `${NF0.format(v)} min`
const fmtKwh = (v: number) => `${NF1.format(v)} kWh`
const fmtKwh100 = (v: number, unit: string) => `${NF1.format(v)} ${unit}`
const fmtM = (v: number) => `${NF1.format(v)} m`

function scalarCell(
  car: Car,
  value: number | null | undefined,
  field: string,
  unit: string | undefined,
  format: (v: number) => string,
  estimatedFields: string[] = [field],
): SummaryCell {
  if (value == null || !Number.isFinite(value)) return missingCell()
  const estimated = Boolean(car.demo || car.estimados?.some((f) => estimatedFields.includes(f)))
  return {
    state: estimated ? 'estimated' : 'ok',
    origin: estimated ? (car.demo ? 'demo' : 'estimate') : 'catalogue',
    raw: value,
    unit,
    text: format(value),
  }
}

function measureCell(car: Car, key: MeasureKey, format: (v: number) => string): SummaryCell {
  const state = measureStatus(car, key)
  if (state === 'missing') return missingCell()
  const raw = car.dimensoes_mm[key]!
  const mapped: ValueState = state === 'verified' ? 'verified' : state === 'to_confirm' ? 'to_confirm' : 'estimated'
  const origin: ValueOrigin = mapped === 'estimated' ? (car.demo ? 'demo' : 'estimate') : 'catalogue'
  return { state: mapped, origin, raw, unit: 'mm', text: format(raw) }
}

function buildRow(
  base: Omit<SummaryRow, 'deltaText' | 'better'>,
  delta: (diff: number) => string,
): SummaryRow {
  const diff = base.a.raw != null && base.b.raw != null ? base.b.raw - base.a.raw : undefined
  const deltaText = diff !== undefined ? delta(diff) : undefined
  const better: 'A' | 'B' | null =
    diff !== undefined && diff !== 0 && base.direction
      ? base.direction === 'higher'
        ? diff > 0 ? 'B' : 'A'
        : diff < 0 ? 'B' : 'A'
      : null
  return { ...base, deltaText, better }
}

function consumptionCell(car: Car, c: Consumption): SummaryCell {
  return scalarCell(car, c.value, 'consumo_wltp', c.unit, (v) => fmtKwh100(v, c.unit), ['consumo_wltp', 'autonomia_ou_consumo'])
}

const mmAndCm = (diff: number) => `${formatSigned(diff)} mm (${formatSigned(diff / 10, 1)} cm)`

/** Linhas do Resumo, pela ordem pedida: preço, consumo ou autonomia, bagageira, potência, comprimento, largura. */
export function summaryRows(a: Car, b: Car): SummaryRow[] {
  const rows: SummaryRow[] = []

  rows.push(
    buildRow(
      {
        key: 'preco',
        label: 'Preço',
        unit: '€',
        a: scalarCell(a, a.preco_eur, 'preco_eur', '€', formatEur),
        b: scalarCell(b, b.preco_eur, 'preco_eur', '€', formatEur),
        direction: 'lower',
      },
      formatEurDelta,
    ),
  )

  const ca = consumptionOf(a)
  const cb = consumptionOf(b)
  const ra = rangeOf(a)
  const rb = rangeOf(b)
  if (ca && cb && ca.unit === cb.unit) {
    rows.push(
      buildRow(
        {
          key: 'energia',
          label: 'Consumo (WLTP)',
          unit: ca.unit,
          a: consumptionCell(a, ca),
          b: consumptionCell(b, cb),
          direction: 'lower',
        },
        (d) => `${formatSigned(d, 1)} ${ca.unit}`,
      ),
    )
  } else if (ra != null && rb != null) {
    rows.push(
      buildRow(
        {
          key: 'energia',
          label: 'Autonomia (WLTP)',
          unit: 'km',
          a: scalarCell(a, ra, 'autonomia_ou_consumo', 'km', fmtKm),
          b: scalarCell(b, rb, 'autonomia_ou_consumo', 'km', fmtKm),
          direction: 'higher',
        },
        (d) => `${formatSigned(d)} km`,
      ),
    )
  } else {
    // Valores de natureza diferente (km e l/100 km): mostra cada um com a sua unidade, sem diferença.
    const energy = (car: Car): SummaryCell => {
      const range = rangeOf(car)
      if (range != null) return scalarCell(car, range, 'autonomia_ou_consumo', 'km', fmtKm)
      const c = consumptionOf(car)
      return c ? consumptionCell(car, c) : missingCell()
    }
    rows.push({ key: 'energia', label: 'Consumo ou autonomia', a: energy(a), b: energy(b) })
  }

  rows.push(
    buildRow(
      {
        key: 'bagageira',
        label: 'Bagageira',
        unit: 'L',
        a: scalarCell(a, a.dimensoes_mm.bagageira_litros, 'bagageira_litros', 'L', fmtL),
        b: scalarCell(b, b.dimensoes_mm.bagageira_litros, 'bagageira_litros', 'L', fmtL),
        direction: 'higher',
      },
      (d) => `${formatSigned(d)} L`,
    ),
  )

  rows.push(
    buildRow(
      {
        key: 'potencia',
        label: 'Potência',
        unit: 'cv',
        a: scalarCell(a, a.potencia_cv, 'potencia_cv', 'cv', fmtCv),
        b: scalarCell(b, b.potencia_cv, 'potencia_cv', 'cv', fmtCv),
        direction: 'higher',
      },
      (d) => `${formatSigned(d)} cv`,
    ),
  )

  // Comprimento e largura são medidas de tamanho: sem "melhor" nem "pior".
  rows.push(
    buildRow(
      {
        key: 'comprimento',
        label: 'Comprimento',
        unit: 'mm',
        a: measureCell(a, 'comprimento', fmtMm),
        b: measureCell(b, 'comprimento', fmtMm),
      },
      mmAndCm,
    ),
  )

  rows.push(
    buildRow(
      {
        key: 'largura',
        label: 'Largura (sem espelhos)',
        note: 'Sem espelhos retrovisores.',
        unit: 'mm',
        a: measureCell(a, 'largura', fmtMm),
        b: measureCell(b, 'largura', fmtMm),
      },
      mmAndCm,
    ),
  )

  // Largura com espelhos é outra medida: linha própria, nunca somada nem comparada com a sem espelhos.
  if (a.dimensoes_mm.largura_com_espelhos != null || b.dimensoes_mm.largura_com_espelhos != null) {
    rows.push(
      buildRow(
        {
          key: 'largura_com_espelhos',
          label: 'Largura com espelhos',
          note: 'Medida diferente da largura sem espelhos.',
          unit: 'mm',
          a: scalarCell(a, a.dimensoes_mm.largura_com_espelhos, 'largura_com_espelhos', 'mm', fmtMm),
          b: scalarCell(b, b.dimensoes_mm.largura_com_espelhos, 'largura_com_espelhos', 'mm', fmtMm),
        },
        mmAndCm,
      ),
    )
  }

  return rows
}

/** Secção do elétrico: só aparece se pelo menos um carro for 100% elétrico. */
export function electricRows(a: Car, b: Car): SummaryRow[] | null {
  if (!isElectric(a) && !isElectric(b)) return null
  const cell = (car: Car, value: number | null | undefined, field: string, unit: string, format: (v: number) => string): SummaryCell =>
    isElectric(car) ? scalarCell(car, value, field, unit, format) : naCell()

  const rows: SummaryRow[] = []
  rows.push(
    buildRow(
      {
        key: 'ev-autonomia',
        label: 'Autonomia elétrica (WLTP)',
        unit: 'km',
        a: cell(a, rangeOf(a), 'autonomia_ou_consumo', 'km', fmtKm),
        b: cell(b, rangeOf(b), 'autonomia_ou_consumo', 'km', fmtKm),
        direction: 'higher',
      },
      (d) => `${formatSigned(d)} km`,
    ),
  )
  const ca = isElectric(a) ? consumptionOf(a) : undefined
  const cb = isElectric(b) ? consumptionOf(b) : undefined
  const kwhUnit = 'kWh/100 km' as const
  rows.push(
    buildRow(
      {
        key: 'ev-consumo',
        label: 'Consumo elétrico (WLTP)',
        unit: kwhUnit,
        a: isElectric(a) ? (ca && ca.unit === kwhUnit ? consumptionCell(a, ca) : missingCell()) : naCell(),
        b: isElectric(b) ? (cb && cb.unit === kwhUnit ? consumptionCell(b, cb) : missingCell()) : naCell(),
        direction: 'lower',
      },
      (d) => `${formatSigned(d, 1)} ${kwhUnit}`,
    ),
  )
  // Bateria: capacidade não é automaticamente vantagem (pesa mais); sem direção.
  rows.push(
    buildRow(
      {
        key: 'ev-bateria',
        label: 'Bateria',
        unit: 'kWh',
        a: cell(a, a.bateria_kwh, 'bateria_kwh', 'kWh', fmtKwh),
        b: cell(b, b.bateria_kwh, 'bateria_kwh', 'kWh', fmtKwh),
      },
      (d) => `${formatSigned(d, 1)} kWh`,
    ),
  )
  rows.push(
    buildRow(
      {
        key: 'ev-ac',
        label: 'Carregamento AC',
        unit: 'kW',
        a: cell(a, a.carregamento_ac_kw, 'carregamento_ac_kw', 'kW', fmtKw),
        b: cell(b, b.carregamento_ac_kw, 'carregamento_ac_kw', 'kW', fmtKw),
        direction: 'higher',
      },
      (d) => `${formatSigned(d)} kW`,
    ),
  )
  rows.push(
    buildRow(
      {
        key: 'ev-dc',
        label: 'Carregamento DC',
        unit: 'kW',
        a: cell(a, a.carregamento_dc_kw, 'carregamento_dc_kw', 'kW', fmtKw),
        b: cell(b, b.carregamento_dc_kw, 'carregamento_dc_kw', 'kW', fmtKw),
        direction: 'higher',
      },
      (d) => `${formatSigned(d)} kW`,
    ),
  )
  rows.push(
    buildRow(
      {
        key: 'ev-carga',
        label: 'Carga 10–80%',
        unit: 'min',
        a: cell(a, a.carregamento_10_80_min, 'carregamento_10_80_min', 'min', fmtMin),
        b: cell(b, b.carregamento_10_80_min, 'carregamento_10_80_min', 'min', fmtMin),
        direction: 'lower',
      },
      (d) => `${formatSigned(d)} min`,
    ),
  )
  return rows
}

export interface Conclusion {
  kind: 'price' | 'fallback' | 'none'
  headline: string
  note?: string
  estimated: boolean
}

const FALLBACK_ORDER = ['potencia', 'energia', 'bagageira', 'comprimento', 'largura'] as const

/**
 * Conclusão principal do Resumo: a diferença de preço.
 * Se faltar o preço, usa a primeira métrica comparável (potência, consumo/autonomia, bagageira, comprimento, largura).
 */
export function conclusionFor(a: Car, b: Car): Conclusion {
  const rows = summaryRows(a, b)
  const price = rows.find((row) => row.key === 'preco')
  const nameA = carName(a)
  const nameB = carName(b)

  if (price && price.a.raw != null && price.b.raw != null) {
    const diff = price.b.raw - price.a.raw
    const headline =
      diff === 0
        ? `${nameA} e ${nameB} têm o mesmo preço: ${formatEur(price.a.raw)}.`
        : diff > 0
          ? `${nameB} custa mais ${formatEur(Math.abs(diff))} do que ${nameA}.`
          : `${nameB} custa menos ${formatEur(Math.abs(diff))} do que ${nameA}.`
    const estimated = price.a.state === 'estimated' || price.b.state === 'estimated'
    return {
      kind: 'price',
      headline,
      estimated,
      note: estimated ? 'Preço de demonstração, não oficial.' : `Diferença de preço: ${formatEurDelta(diff)} (B − A).`,
    }
  }

  const priceNote =
    price && price.a.raw == null && price.b.raw == null
      ? 'Preço sem dados nos dois carros.'
      : 'Preço sem dados num dos carros.'

  for (const key of FALLBACK_ORDER) {
    const row = rows.find((r) => r.key === key)
    if (!row || row.a.raw == null || row.b.raw == null || !row.deltaText) continue
    const diff = row.b.raw - row.a.raw
    const abs = Math.abs(diff)
    const estimated = row.a.state === 'estimated' || row.b.state === 'estimated'
    let headline: string
    if (key === 'potencia') {
      headline = diff === 0
        ? `${nameA} e ${nameB} têm a mesma potência: ${fmtCv(row.a.raw)}.`
        : `${nameB} tem ${diff > 0 ? 'mais' : 'menos'} ${fmtCv(abs)} de potência do que ${nameA}.`
    } else if (key === 'energia') {
      if (row.label.startsWith('Consumo')) {
        headline = diff === 0
          ? `${nameA} e ${nameB} têm o mesmo consumo: ${row.a.text}.`
          : `${nameB} consome ${diff > 0 ? 'mais' : 'menos'} ${formatNum(abs, 1)} ${row.unit} do que ${nameA}.`
      } else if (row.label.startsWith('Autonomia')) {
        headline = diff === 0
          ? `${nameA} e ${nameB} têm a mesma autonomia: ${fmtKm(row.a.raw)}.`
          : `${nameB} tem ${diff > 0 ? 'mais' : 'menos'} ${fmtKm(abs)} de autonomia do que ${nameA}.`
      } else {
        continue
      }
    } else if (key === 'bagageira') {
      headline = diff === 0
        ? `${nameA} e ${nameB} têm a mesma bagageira: ${fmtL(row.a.raw)}.`
        : `${nameB} tem ${diff > 0 ? 'mais' : 'menos'} ${fmtL(abs)} de bagageira do que ${nameA}.`
    } else {
      // comprimento ou largura: cm a partir dos mm crus, sem arredondar antes.
      const cm = formatNum(abs / 10, 1)
      if (diff === 0) {
        headline = `${nameA} e ${nameB} têm o mesmo ${key === 'comprimento' ? 'comprimento' : 'largura'}: ${row.a.text}.`
      } else {
        const adjective =
          key === 'comprimento'
            ? diff > 0 ? 'mais comprido' : 'mais curto'
            : diff > 0 ? 'mais largo' : 'mais estreito'
        headline = `${nameB} é ${cm} cm ${adjective} do que ${nameA} (${formatSigned(diff)} mm).`
      }
    }
    return {
      kind: 'fallback',
      headline,
      estimated,
      note: `${priceNote} Conclusão baseada em: ${row.label.toLowerCase()}.`,
    }
  }

  return { kind: 'none', headline: 'Sem dados suficientes para comparar estes dois carros.', estimated: false, note: priceNote }
}

export interface Tariffs {
  electricity: number
  petrol: number
  diesel: number
}

/** Tarifas por omissão (€/kWh, €/L). O utilizador pode editá-las no painel. */
export const DEFAULT_TARIFFS: Tariffs = { electricity: 0.25, petrol: 1.75, diesel: 1.65 }

export interface CostEntry {
  slot: 'A' | 'B'
  car: Car
  consumption: number
  unit: Consumption['unit']
  tariffKind: keyof Tariffs
  tariffLabel: string
  tariffUnit: string
  tariff: number
  cost: number
}

export type CostPer100 =
  | { comparable: true; entries: [CostEntry, CostEntry]; diff: number; better: 'A' | 'B' | null }
  | { comparable: false; reason: string }

/** Custo por 100 km: só com consumos compatíveis (mesma unidade) e tarifas explícitas. */
export function costPer100Km(a: Car, b: Car, tariffs: Tariffs): CostPer100 {
  const ca = consumptionOf(a)
  const cb = consumptionOf(b)
  if (!ca && !cb) return { comparable: false, reason: 'Sem consumos WLTP nos dois carros.' }
  if (!ca || !cb) return { comparable: false, reason: 'Sem consumo WLTP num dos carros.' }
  if (ca.unit !== cb.unit) {
    return { comparable: false, reason: 'Os consumos não são compatíveis: um em l/100 km e outro em kWh/100 km.' }
  }

  const entry = (slot: 'A' | 'B', car: Car, c: Consumption): CostEntry => {
    const tariffKind: keyof Tariffs = c.unit === 'kWh/100 km' ? 'electricity' : fuelKind(car) === 'diesel' ? 'diesel' : 'petrol'
    const tariffLabel = tariffKind === 'electricity' ? 'Eletricidade' : tariffKind === 'diesel' ? 'Gasóleo' : 'Gasolina'
    const tariffUnit = tariffKind === 'electricity' ? '€/kWh' : '€/L'
    const tariff = tariffs[tariffKind]
    return { slot, car, consumption: c.value, unit: c.unit, tariffKind, tariffLabel, tariffUnit, tariff, cost: c.value * tariff }
  }

  const ea = entry('A', a, ca)
  const eb = entry('B', b, cb)
  if (![ea.tariff, eb.tariff].every((t) => Number.isFinite(t) && t > 0)) {
    return { comparable: false, reason: 'Define uma tarifa válida para calcular o custo.' }
  }
  const diff = eb.cost - ea.cost
  const better = Math.abs(diff) < 1e-9 ? null : diff < 0 ? 'B' : 'A'
  return { comparable: true, entries: [ea, eb], diff, better }
}

/** Texto curto de origem, para "Ver fontes". */
export function originLabel(car: Car, origin: ValueOrigin): string {
  switch (origin) {
    case 'demo':
      return 'Estimado (dados de demonstração)'
    case 'estimate':
      return 'Estimado pela fonte'
    case 'missing':
      return 'Sem dados'
    case 'na':
      return 'Não aplicável'
    case 'catalogue':
      return car.fonte?.url ? 'Catálogo' : 'Catálogo (sem fonte indicada)'
  }
}

/** Usado no modo unitário para o resumo de um carro. */
export function singleConclusion(car: Car): Conclusion {
  const name = carName(car)
  if (car.preco_eur != null && Number.isFinite(car.preco_eur)) {
    return {
      kind: 'price',
      headline: `${name}: ${formatEur(car.preco_eur)}.`,
      note: 'Preço de referência do catálogo.',
      estimated: Boolean(car.demo),
    }
  }
  const r = rangeOf(car)
  if (r != null) return { kind: 'fallback', headline: `${name}: ${fmtKm(r)} de autonomia WLTP.`, estimated: Boolean(car.demo) }
  const c = consumptionOf(car)
  if (c) return { kind: 'fallback', headline: `${name}: ${formatNum(c.value, 1)} ${c.unit}.`, estimated: Boolean(car.demo) }
  return { kind: 'none', headline: `${name}. Sem preço nem consumo nesta fonte.`, estimated: false }
}

// Reexportações usadas pelos indicadores da cena (para não repetirem contas).
export const mmToMetres = fmtM
export const kgLabel = fmtKg
