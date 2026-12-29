/**
 * Parser das fichas de produto Kia (PDF) já convertidas para tabela de texto.
 *
 * Formato de entrada (gerado a partir da página 2 do PDF, com layout/OCR):
 *
 *   #TRIMS: TECH | GT-LINE
 *   Potência máxima (cv / rpm) || 115 / 6.000 || 115 / 6.000
 *   Compr. / Larg. / Alt. (mm) || 4.440 / 1.850 / 1.435 || 4.440 / 1.850 / 1.435
 *   ## Bateria
 *   Capacidade (kWh) || 58,3 || 81,4
 *
 * Os valores são lidos tal como estão; células únicas (centradas na tabela)
 * aplicam-se a todas as colunas. Nada é calculado nem estimado.
 */

import { parseNumber } from '../../lib/parseSpecs.ts'
import type { ArchivedVersionSpecs, VersionMeasure } from './versionSpecs.ts'

export interface KiaSheetParseResult {
  trims: string[]
  versions: ArchivedVersionSpecs[]
  warnings: string[]
}

interface ColumnState {
  specs: ArchivedVersionSpecs
  transmission?: string
  traction?: string
  seats?: number
  seatsRaw?: string
  fuelText?: string
  icePowerHp?: number
  icePowerKw?: number
  iceTorqueNm?: number
  evPowerHp?: number
  evPowerKw?: number
  evTorqueNm?: number
  systemPowerHp?: number
  systemPowerKw?: number
  systemTorqueNm?: number
  hasIce?: boolean
  hasEvMotor?: boolean
  hasCombined?: boolean
}

function fold(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
}

/** Esqueleto de consoantes + dígitos: tolera acentos perdidos e espaços. */
function labelKey(label: string): string {
  const folded = fold(label).replace(/\uFFFD/g, '')
  return folded.replace(/[^a-z0-9]+/g, '').replace(/[aeiou]/g, '')
}

function cleanText(value: string): string {
  return value.replace(/\uFFFD/g, '').replace(/\s+/g, ' ').trim()
}

const NUM_TOKEN = /\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:[.,]\d+)?/g

function numbersIn(raw: string): number[] {
  const out: number[] = []
  for (const match of raw.matchAll(NUM_TOKEN)) {
    const n = parseNumber(match[0])
    if (Number.isFinite(n)) out.push(n)
  }
  return out
}

function firstNumber(raw: string): number | undefined {
  return numbersIn(raw)[0]
}

function within(n: number | undefined, min: number, max: number): number | undefined {
  return n != null && Number.isFinite(n) && n >= min && n <= max ? n : undefined
}

function measureOf(raw: string, unit?: string): VersionMeasure | undefined {
  const value = cleanText(raw)
  if (!value || /^tbd$/i.test(value)) return undefined
  // ">350" ou "<..." são limites, não valores exatos: ficam de fora.
  if (/^[<>]/.test(value)) return undefined
  const interval = value.match(/(\d+(?:[.,]\d+)?)\s*[-–]\s*(\d+(?:[.,]\d+)?)/)
  if (interval) {
    const min = parseNumber(interval[1])
    const max = parseNumber(interval[2])
    if (Number.isFinite(min) && Number.isFinite(max) && max > min) {
      return { raw: value, interval: { min, max }, unit }
    }
  }
  const n = firstNumber(value)
  if (n == null) return undefined
  return { raw: value, value: n, unit }
}

function parsePower(label: string, raw: string): { powerKw?: number; powerHp?: number } {
  const nums = numbersIn(raw)
  if (nums.length === 0) return {}
  const key = labelKey(label)
  if (key.includes('rpm')) return { powerHp: nums[0] }
  if (key.includes('kw') && key.includes('cv')) {
    return nums.length >= 2 ? { powerKw: nums[0], powerHp: nums[1] } : { powerKw: nums[0] }
  }
  if (key.includes('kw')) return { powerKw: nums[0] }
  return { powerHp: nums[0] }
}

function cleanTrim(name: string): string {
  let value = cleanText(name)
  value = value.replace(/\bGT\s*-\s*LINE\b/gi, 'GT-Line')
  value = value.replace(/\bX\s*-\s*LINE\b/gi, 'X-Line')
  value = value.replace(/\bGT\s*AWD\b/gi, 'GT AWD')
  value = value.replace(/\bLong\s*-?\s*Range\b/gi, 'Long Range')
  value = value.replace(/\bMedium\s*-?\s*Range\b/gi, 'Medium Range')
  value = value.replace(/\s+-\s*|\s*-\s+/g, ' ')
  return value.replace(/\s+/g, ' ').trim()
}

/** Normaliza textos de caixa/transmissão para desambiguar trims repetidos. */
function cleanTransmission(value: string): string {
  return cleanText(value)
    .replace(/(\d)\s*(MT|DCT|AT|CVT)/gi, '$1 $2')
    .replace(/(MT|DCT|AT|CVT)\s*(FWD|AWD|RWD)/gi, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim()
}

function sectionKind(key: string): 'ice' | 'electric' | 'battery' | 'combined' | 'transmission' | 'other' {
  if (key.startsWith('mtrc')) return 'ice'
  if (key.startsWith('mtr') && (key.includes('ltrc') || key.includes('lctrc'))) return 'electric'
  if (key.startsWith('btr')) return 'battery'
  if (key.startsWith('prfrmnc') || (key.includes('cmbnd') && key.includes('hbrd'))) return 'combined'
  if (key.startsWith('trnsm')) return 'transmission'
  return 'other'
}

function emptySpecs(versionName: string): ArchivedVersionSpecs {
  return { versionName, origin: 'kia-pdf' }
}

export function parseKiaSheet(table: string): KiaSheetParseResult {
  const warnings: string[] = []
  const lines = table.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
  const headerLine = lines.find((line) => /^#TRIMS:/i.test(line))
  if (!headerLine) return { trims: [], versions: [], warnings: ['sem cabeçalho #TRIMS'] }
  const trims = headerLine
    .replace(/^#TRIMS:/i, '')
    .split('|')
    .map((trim) => cleanTrim(trim))
    .filter(Boolean)
  if (trims.length === 0) return { trims: [], versions: [], warnings: ['cabeçalho sem versões'] }

  const cols: ColumnState[] = trims.map((trim) => ({ specs: emptySpecs(trim) }))
  let section = ''

  for (const line of lines) {
    if (/^#TRIMS:/i.test(line)) continue
    if (line.startsWith('##')) {
      section = labelKey(line.replace(/^##\s*/, ''))
      const kind = sectionKind(section)
      for (const col of cols) {
        if (kind === 'ice') col.hasIce = true
        if (kind === 'electric') col.hasEvMotor = true
        if (kind === 'combined') col.hasCombined = true
      }
      continue
    }
    const parts = line.split('||').map((part) => part.trim())
    const label = parts[0] ?? ''
    if (!label) continue
    const key = labelKey(label)
    if (!key) continue
    const rawValues = parts.slice(1)
    const values = cols.map((_, index) => (rawValues[index] ?? '').trim())
    // Célula única ou repetida igual em todas as colunas (merged): aplica-se a todas.
    const nonEmpty = values.filter((value) => value && !/^tbd$/i.test(value))
    const normalized = nonEmpty.map((value) => value.replace(/\s+/g, ' ').toLowerCase())
    const shared =
      nonEmpty.length > 0 && normalized.every((value) => value === normalized[0]) ? nonEmpty[0] : undefined

    const valueAt = (index: number): string => (shared ?? values[index] ?? '').trim()
    const rawAt = (index: number): string => (values[index] ?? '').trim()
    const sectionK = sectionKind(section)

    const applyAll = (fn: (col: ColumnState, value: string, index: number) => void, useShared = true) => {
      cols.forEach((col, index) => {
        const value = useShared ? valueAt(index) : rawAt(index)
        if (!value || /^tbd$/i.test(value)) return
        fn(col, value, index)
      })
    }

    // Potência máxima
    if (key.startsWith('ptncmxm')) {
      applyAll((col, value) => {
        const power = parsePower(label, value)
        if (power.powerHp == null && power.powerKw == null) return
        if (sectionK === 'combined') {
          if (power.powerHp != null) col.systemPowerHp = power.powerHp
          if (power.powerKw != null) col.systemPowerKw = power.powerKw
        } else if (sectionK === 'electric') {
          if (power.powerHp != null) col.evPowerHp = power.powerHp
          if (power.powerKw != null) col.evPowerKw = power.powerKw
        } else if (sectionK === 'ice') {
          if (power.powerHp != null) col.icePowerHp = power.powerHp
          if (power.powerKw != null) col.icePowerKw = power.powerKw
        } else {
          // Fichas sem secções (não acontece nas atuais): assume potência principal.
          if (power.powerHp != null) col.icePowerHp = power.powerHp
          if (power.powerKw != null) col.icePowerKw = power.powerKw
        }
      })
      continue
    }

    // Binário máximo
    if (key.startsWith('bnrmxm')) {
      applyAll((col, value) => {
        const torque = firstNumber(value)
        if (torque == null) return
        if (sectionK === 'combined') col.systemTorqueNm = torque
        else if (sectionK === 'electric') col.evTorqueNm = torque
        else if (sectionK === 'ice') col.iceTorqueNm = torque
        else col.iceTorqueNm = torque
      })
      continue
    }

    // Capacidade da bateria (kWh)
    if (key.startsWith('cpcdd') && key.includes('kwh')) {
      applyAll((col, value) => {
        const kwh = within(firstNumber(value), 0.5, 250)
        if (kwh != null) col.specs.batteryKwh = kwh
      })
      continue
    }

    // Autonomia combinada WLTP
    if (key.startsWith('tnm') && key.includes('clcmbnd')) {
      applyAll((col, value) => {
        const measure = measureOf(value, 'km')
        if (measure) col.specs.rangeWltpKm = measure
      })
      continue
    }

    // Consumo combinado WLTP
    if (key.startsWith('cnsm') && key.includes('clcmbnd')) {
      const unit = key.includes('kwh') ? 'kWh/100 km' : 'l/100 km'
      applyAll((col, value) => {
        const measure = measureOf(value, unit)
        if (measure) col.specs.consumption = measure
      })
      continue
    }

    // Emissões CO2 combinado
    if (key.startsWith('mss') && key.includes('clcmbnd') && key.includes('2')) {
      applyAll((col, value) => {
        const co2 = within(firstNumber(value), 0, 500)
        if (co2 != null) col.specs.co2Gkm = co2
      })
      continue
    }

    // Comprimento / largura / altura
    if (key.startsWith('cmpr') && key.includes('lrg') && key.includes('lt')) {
      applyAll((col, value) => {
        const nums = numbersIn(value)
        if (nums.length < 3) return
        const lengthMm = within(nums[0], 2500, 6500)
        const widthMm = within(nums[1], 1400, 2400)
        const heightMm = within(nums[2], 1200, 3000)
        if (lengthMm != null) col.specs.lengthMm = lengthMm
        if (widthMm != null) col.specs.widthMm = widthMm
        if (heightMm != null) col.specs.heightMm = heightMm
      })
      continue
    }

    // Distância entre eixos
    if (key.startsWith('dstnc') && key.includes('xs')) {
      applyAll((col, value) => {
        const wheelbase = within(firstNumber(value), 1800, 4500)
        if (wheelbase != null) col.specs.wheelbaseMm = wheelbase
      })
      continue
    }

    // Tara
    if (key.startsWith('tr') && key.includes('kg') && !key.startsWith('trv')) {
      applyAll((col, value) => {
        const weight = within(firstNumber(value), 400, 4500)
        if (weight != null) col.specs.weightKg = weight
      })
      continue
    }

    // Peso bruto
    if (key.startsWith('ps') && key.includes('brt') && key.includes('kg')) {
      applyAll((col, value) => {
        const gross = within(firstNumber(value), 500, 6000)
        if (gross != null) col.specs.maxPermissibleKg = gross
      })
      continue
    }

    // Capacidade da bagageira
    if (key.startsWith('cpcdddbggr')) {
      applyAll((col, value) => {
        const measure = measureOf(value, 'l')
        if (measure) col.specs.boot = measure
      })
      continue
    }

    // Aceleração 0-100 km/h
    if (key.startsWith('clr') && (key.includes('100') || key.includes('0100'))) {
      applyAll((col, value) => {
        const accel = within(firstNumber(value), 1, 40)
        if (accel != null) col.specs.accel0to100S = accel
      })
      continue
    }

    // Velocidade máxima
    if (key.startsWith('vlcdd')) {
      applyAll((col, value) => {
        const speed = within(firstNumber(value), 50, 400)
        if (speed != null) col.specs.topSpeedKmh = speed
      })
      continue
    }

    // Carregamento rápido (DC)
    if (key.startsWith('crgrpd') && (key.includes('ptncmxm') || key.includes('cpcdd'))) {
      applyAll((col, value) => {
        const kw = within(firstNumber(value), 1, 1000)
        if (kw != null) col.specs.chargeDcKw = kw
      })
      continue
    }

    // Carregamento normal (AC) via Cabo Combo
    if (key.startsWith('crgnrml') && key.includes('cmb')) {
      applyAll((col, value) => {
        const kw = within(firstNumber(value), 1, 100)
        if (kw != null) col.specs.chargeAcKw = kw
      })
      continue
    }

    // Transmissão / tração
    if (sectionK === 'transmission' && key === 'tp') {
      applyAll((col, value) => {
        col.transmission = cleanTransmission(value)
      }, false)
      continue
    }
    if (sectionK === 'transmission' && key === 'trc') {
      applyAll((col, value) => {
        col.traction = cleanText(value)
      }, false)
      continue
    }

    // Lugares
    if (key.startsWith('ndlgrs')) {
      applyAll((col, value) => {
        col.seatsRaw = cleanText(value)
        const seats = within(firstNumber(value), 1, 9)
        if (seats != null) {
          col.seats = seats
          col.specs.seats = seats
        }
      })
      continue
    }

    // Combustível
    if (key.startsWith('cmbstv')) {
      applyAll((col, value) => {
        col.fuelText = cleanText(value)
      })
    }
  }

  // Fechar potência/binário e combustível
  for (const col of cols) {
    const s = col.specs
    if (col.hasCombined) {
      if (col.systemPowerHp != null) s.powerHp = col.systemPowerHp
      if (col.systemPowerKw != null) s.powerKw = col.systemPowerKw
      if (col.systemTorqueNm != null) s.torqueNm = col.systemTorqueNm
    } else if (col.hasEvMotor && !col.hasIce) {
      if (col.evPowerHp != null) s.powerHp = col.evPowerHp
      if (col.evPowerKw != null) s.powerKw = col.evPowerKw
      if (col.evTorqueNm != null) s.torqueNm = col.evTorqueNm
    } else {
      const powerHp = col.icePowerHp ?? col.evPowerHp
      const powerKw = col.icePowerKw ?? col.evPowerKw
      const torqueNm = col.iceTorqueNm ?? col.evTorqueNm
      if (powerHp != null) s.powerHp = powerHp
      if (powerKw != null) s.powerKw = powerKw
      if (torqueNm != null) s.torqueNm = torqueNm
    }

    if (col.hasCombined || (col.hasIce && col.hasEvMotor)) {
      const battery = s.batteryKwh ?? 0
      s.fuelType = battery >= 8 ? 'Híbrido Plug-in' : 'Híbrido'
    } else if (col.hasEvMotor && !col.hasIce) {
      s.fuelType = 'Elétrico'
    } else if (col.fuelText) {
      s.fuelType = col.fuelText
    }

    if (col.traction) s.driveType = cleanText(col.traction)
    else if (col.transmission) s.driveType = col.transmission
  }

  // Desambiguar nomes de versão repetidos (ex.: TECH 6MT vs TECH DCT)
  const groups = new Map<string, number[]>()
  cols.forEach((col, index) => {
    const key = col.specs.versionName.toLowerCase()
    const list = groups.get(key) ?? []
    list.push(index)
    groups.set(key, list)
  })
  for (const indices of groups.values()) {
    if (indices.length < 2) continue
    const qualifiers: Array<(col: ColumnState) => string | undefined> = [
      (col) => (col.transmission ? col.transmission : undefined),
      (col) => (col.specs.batteryKwh != null ? `${String(col.specs.batteryKwh).replace('.', ',')} kWh` : undefined),
      (col) => (col.seatsRaw ? `${col.seatsRaw} lugares` : col.seats != null ? `${col.seats} lugares` : undefined),
      (col) => (col.specs.weightKg != null ? `${col.specs.weightKg} kg` : undefined),
      (col) => (col.specs.powerHp != null ? `${col.specs.powerHp} cv` : undefined),
    ]
    for (const qualifier of qualifiers) {
      const values = indices.map((index) => qualifier(cols[index]))
      const allPresent = values.every((value): value is string => Boolean(value))
      const distinct = new Set(values).size === indices.length
      if (allPresent && distinct) {
        indices.forEach((index, position) => {
          cols[index].specs.versionName = `${cols[index].specs.versionName} (${values[position]})`
        })
        break
      }
    }
  }

  const versions = cols
    .map((col) => col.specs)
    .filter((specs) =>
      specs.powerHp != null ||
      specs.powerKw != null ||
      specs.lengthMm != null ||
      specs.batteryKwh != null ||
      specs.weightKg != null,
    )

  if (versions.length !== cols.length) {
    warnings.push(`${cols.length - versions.length} coluna(s) sem dados aproveitáveis`)
  }

  return { trims, versions, warnings }
}
