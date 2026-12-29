/**
 * Versões e fichas lidas no texto já arquivado das páginas oficiais.
 * Sem browser e sem portais de terceiros. Intervalos WLTP ficam intervalos:
 * nunca se escolhe um extremo como valor único.
 */

import { parseNumber, parseSpecs } from '../../lib/parseSpecs.ts'
import { isTrueInterval, type WltpInterval } from '../../lib/pageWltp.ts'

export type VersionOrigin = 'compareModels' | 'mini-columns' | 'bmw-selected' | 'kia-pdf'

export interface VersionMeasure {
  raw: string
  value?: number
  interval?: WltpInterval
  unit?: string
}

export interface ArchivedVersionSpecs {
  versionName: string
  modelCode?: string
  origin: VersionOrigin
  fuelType?: string
  driveType?: string
  powerKw?: number
  powerHp?: number
  torqueNm?: number
  accel0to100S?: number
  topSpeedKmh?: number
  co2Gkm?: number
  lengthMm?: number
  widthMm?: number
  heightMm?: number
  widthWithMirrorsMm?: number
  wheelbaseMm?: number
  weightKg?: number
  maxPermissibleKg?: number
  boot?: VersionMeasure
  batteryKwh?: number
  rangeWltpKm?: VersionMeasure
  consumption?: VersionMeasure
  chargeAcKw?: number
  chargeDcKw?: number
  seats?: number
}

const JUNK_VERSION =
  /^(berlina|touring|tourer|coupe|coupé|cabrio|xdrive|sdrive|edrive|label|mild hybrid|dados tecnicos|modelos)$/i

function fold(value: unknown): string {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

export function isPlausibleVersionName(name: string): boolean {
  const value = name.replace(/\s+/g, ' ').trim()
  if (!value || value.length > 80) return false
  if (JUNK_VERSION.test(fold(value))) return false
  if (/^selecionar /i.test(value)) return false
  if (/\b(digital key|financial services|carregador|ofertas|retoma|simulador)\b/i.test(fold(value))) return false
  if (/[.]$/.test(value) && value.split(/\s+/).length <= 3) return false
  return /[a-z0-9]/i.test(value)
}

export function normalizeVersionName(name: string, brand?: string): string {
  let value = name.replace(/\s+/g, ' ').trim()
  if (brand) value = value.replace(new RegExp(`^${brand}\\s+`, 'i'), '').trim()
  value = value.replace(/^mini\s+/i, '').trim()
  return value || name.trim()
}

function parseLooseNumber(raw: string): number | undefined {
  const cleaned = raw.replace(/\u00a0/g, ' ').trim()
  if (!cleaned || cleaned === '-' || cleaned === '—') return undefined
  const value = parseNumber(cleaned)
  return Number.isFinite(value) ? value : undefined
}

function parseInterval(raw: string): WltpInterval | undefined {
  const match = raw.replace(/\u00a0/g, ' ').match(/(\d+(?:[.,]\d+)?)\s*[-–−]\s*(\d+(?:[.,]\d+)?)/)
  if (!match) return undefined
  const min = Number(match[1].replace(',', '.'))
  const max = Number(match[2].replace(',', '.'))
  if (!Number.isFinite(min) || !Number.isFinite(max)) return undefined
  return { min, max }
}

export function parseVersionMeasure(raw: string, unit?: string): VersionMeasure | undefined {
  const value = raw.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim()
  if (!value || value === '-' || value === '—') return undefined
  if (!/\d/.test(value)) return undefined
  const interval = parseInterval(value)
  if (interval && isTrueInterval(interval)) return { raw: value, interval, unit }
  if (interval && interval.min === interval.max) return { raw: value, value: interval.min, unit }
  const first = value.split('/')[0]?.trim() ?? value
  const numeric = parseLooseNumber(first.replace(/[^\d.,\s]/g, ' ').trim() || first)
  if (numeric == null) return undefined
  return { raw: value, value: numeric, unit }
}

function parsePower(raw: string): { powerKw?: number; powerHp?: number } {
  const match = raw.match(/(\d+(?:[.,]\d+)?)\s*\(\s*(\d+(?:[.,]\d+)?)\s*\)/)
  if (match) {
    return {
      powerKw: Number(match[1].replace(',', '.')),
      powerHp: Math.round(Number(match[2].replace(',', '.'))),
    }
  }
  const only = parseLooseNumber(raw)
  return only != null ? { powerKw: only } : {}
}

function assignMeasure(
  target: ArchivedVersionSpecs,
  key: 'boot' | 'rangeWltpKm' | 'consumption',
  raw: string,
  unit?: string,
): void {
  const measure = parseVersionMeasure(raw, unit)
  if (measure) target[key] = measure
}

function assignScalar(raw: string): number | undefined {
  const measure = parseVersionMeasure(raw)
  if (!measure || measure.interval) return undefined
  return measure.value
}

interface CompareItem {
  id?: string
  label?: string
  value?: string
}

interface CompareModel {
  modelCode?: string
  modelName?: string
  technicalDataGroupList?: Array<{ items?: CompareItem[] | null } | null> | null
}

function extractJsonObjects(text: string): unknown[] {
  const objects: unknown[] = []
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed.startsWith('{') || !trimmed.includes('compareModels')) continue
    try {
      objects.push(JSON.parse(trimmed))
    } catch {
      // JSON truncado: ignora.
    }
  }
  return objects
}

function itemsOf(model: CompareModel): CompareItem[] {
  const items: CompareItem[] = []
  for (const group of model.technicalDataGroupList ?? []) {
    for (const item of group?.items ?? []) items.push(item)
  }
  return items
}

function applyCompareItem(target: ArchivedVersionSpecs, item: CompareItem): void {
  const id = item.id ?? ''
  const raw = String(item.value ?? '').trim()
  if (!raw || raw === '-') return
  if (id === 'POWER_TRAIN_SYSTEM_POWER_ID' || (id === 'SYSTEM_POWER_ID' && target.powerHp == null)) {
    const power = parsePower(raw)
    if (power.powerKw != null) target.powerKw = power.powerKw
    if (power.powerHp != null) target.powerHp = power.powerHp
    return
  }
  if (id === 'POWER_TRAIN_SYSTEM_MAX_TORQUEID') target.torqueNm = assignScalar(raw)
  else if (id === 'FUELTYPE_ID') target.fuelType = raw
  else if (id === 'DRIVE_TYPE_ID') target.driveType = raw
  else if (id === 'ACCELERATION_ID') target.accel0to100S = assignScalar(raw)
  else if (id === 'ELECTRIC_TOPSPEED_ID' || id === 'TOP_SPEED_ID') {
    if (target.topSpeedKmh == null) target.topSpeedKmh = assignScalar(raw)
  } else if (id === 'CO_2_EMISSIONS_ID') target.co2Gkm = assignScalar(raw)
  else if (id === 'ELECTRIC_CONSUMPTION_ID') assignMeasure(target, 'consumption', raw, 'kWh/100 km')
  else if (id === 'FUEL_CONSUMPTION_COMBINED_ID') {
    if (!target.consumption) assignMeasure(target, 'consumption', raw, 'l/100 km')
  } else if (id === 'ELECTRIC_RANGE_COMBINED_ID') assignMeasure(target, 'rangeWltpKm', raw, 'km')
  else if (id === 'BATTERY_CAPACITY_ID') target.batteryKwh = assignScalar(raw)
  else if (id === 'CHARGE_AC_ID') target.chargeAcKw = assignScalar(raw)
  else if (id === 'CHARGE_DC_ID') target.chargeDcKw = assignScalar(raw)
  else if (id === 'LENGTH_ID') target.lengthMm = assignScalar(raw)
  else if (id === 'WIDTH_ID') target.widthMm = assignScalar(raw)
  else if (id === 'HEIGHT_ID') target.heightMm = assignScalar(raw)
  else if (id === 'WIDTH_MIRRORS_ID') target.widthWithMirrorsMm = assignScalar(raw)
  else if (id === 'WHEEL_TURN_ID') target.wheelbaseMm = assignScalar(raw)
  else if (id === 'WEIGHT_NOT_LOADED') target.weightKg = assignScalar(raw)
  else if (id === 'WEIGHT_MAX_ID') target.maxPermissibleKg = assignScalar(raw)
  else if (id === 'TRUNK_CAPACITY_ID') assignMeasure(target, 'boot', raw, 'l')
}

/** Versões MINI/BMW Group presentes no JSON `compareModels` da página arquivada. */
export function extractCompareModelVersions(text: string, brand = 'MINI'): ArchivedVersionSpecs[] {
  const versions: ArchivedVersionSpecs[] = []
  const seen = new Set<string>()
  for (const payload of extractJsonObjects(text)) {
    const models = (payload as { compareModels?: CompareModel[] }).compareModels
    if (!Array.isArray(models)) continue
    for (const model of models) {
      const versionName = normalizeVersionName(String(model.modelName ?? ''), brand)
      if (!isPlausibleVersionName(versionName)) continue
      const key = fold(versionName)
      if (seen.has(key)) continue
      seen.add(key)
      const specs: ArchivedVersionSpecs = {
        versionName,
        modelCode: model.modelCode,
        origin: 'compareModels',
      }
      for (const item of itemsOf(model)) applyCompareItem(specs, item)
      versions.push(specs)
    }
  }
  return versions
}

const MINI_LABELS: Array<{
  match: RegExp
  apply: (specs: ArchivedVersionSpecs, raw: string) => void
}> = [
  {
    match: /^pot[eê]ncia em kw \(cv\)$/i,
    apply: (specs, raw) => {
      const power = parsePower(raw)
      specs.powerKw = power.powerKw
      specs.powerHp = power.powerHp
    },
  },
  { match: /^bin[aá]rio em nm$/i, apply: (specs, raw) => { specs.torqueNm = assignScalar(raw) } },
  { match: /^motoriza[cç][aã]o$/i, apply: (specs, raw) => { specs.driveType = raw } },
  { match: /^tipo de motor$/i, apply: (specs, raw) => { specs.fuelType = raw } },
  { match: /^acelera[cç][aã]o 0-100/i, apply: (specs, raw) => { specs.accel0to100S = assignScalar(raw) } },
  { match: /^velocidade m[aá]xima/i, apply: (specs, raw) => { specs.topSpeedKmh = assignScalar(raw) } },
  { match: /^emiss[oõ]es de co2/i, apply: (specs, raw) => { specs.co2Gkm = assignScalar(raw) } },
  {
    match: /^consumo de energia.*kwh/i,
    apply: (specs, raw) => assignMeasure(specs, 'consumption', raw, 'kWh/100 km'),
  },
  {
    match: /^consumo de combust[ií]vel.*l\/100/i,
    apply: (specs, raw) => assignMeasure(specs, 'consumption', raw, 'l/100 km'),
  },
  {
    match: /^(electric range|autonomia).*km/i,
    apply: (specs, raw) => assignMeasure(specs, 'rangeWltpKm', raw, 'km'),
  },
  { match: /^capacidade da bateria/i, apply: (specs, raw) => { specs.batteryKwh = assignScalar(raw) } },
  { match: /^pot[eê]ncia m[aá]xima de carregamento em ac/i, apply: (specs, raw) => { specs.chargeAcKw = assignScalar(raw) } },
  { match: /^pot[eê]ncia m[aá]xima de carregamento em dc/i, apply: (specs, raw) => { specs.chargeDcKw = assignScalar(raw) } },
  { match: /^comprimento em mm$/i, apply: (specs, raw) => { specs.lengthMm = assignScalar(raw) } },
  { match: /^largura em mm$/i, apply: (specs, raw) => { specs.widthMm = assignScalar(raw) } },
  { match: /^altura em mm$/i, apply: (specs, raw) => { specs.heightMm = assignScalar(raw) } },
  { match: /^largura com espelhos/i, apply: (specs, raw) => { specs.widthWithMirrorsMm = assignScalar(raw) } },
  { match: /^dist[aâ]ncia entre eixos/i, apply: (specs, raw) => { specs.wheelbaseMm = assignScalar(raw) } },
  { match: /^peso em ordem de marcha/i, apply: (specs, raw) => { specs.weightKg = assignScalar(raw) } },
  { match: /^peso bruto permitido/i, apply: (specs, raw) => { specs.maxPermissibleKg = assignScalar(raw) } },
  { match: /^capacidade da bagageira/i, apply: (specs, raw) => assignMeasure(specs, 'boot', raw, 'l') },
]

function miniHeaderNames(lines: string[]): { start: number; names: string[] } | null {
  const heading = lines.findIndex((line) => /dados t[eé]cnicos/i.test(line) && /mini/i.test(line))
  const from = heading >= 0 ? heading + 1 : 0
  const names: string[] = []
  let start = -1
  for (let i = from; i < lines.length; i++) {
    const line = lines[i]
    if (/^mini\s+/i.test(line) && !/dados t[eé]cnicos|de nome/i.test(line) && line.length < 80) {
      if (start < 0) start = i
      names.push(normalizeVersionName(line, 'MINI'))
      continue
    }
    if (names.length) break
  }
  return names.length >= 1 && start >= 0 ? { start, names } : null
}

/** Tabela MINI com uma coluna por versão, quando o JSON da página não veio. */
export function parseMiniColumnVersions(text: string): ArchivedVersionSpecs[] {
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
  const headers = miniHeaderNames(lines)
  if (!headers) return []
  const versions = headers.names.map((versionName) => ({
    versionName,
    origin: 'mini-columns' as const,
  }))
  const count = versions.length
  for (let i = headers.start + count; i < lines.length; i++) {
    const label = MINI_LABELS.find((entry) => entry.match.test(lines[i]))
    if (!label) continue
    const values = lines.slice(i + 1, i + 1 + count)
    if (values.length < count) break
    if (values.some((value) => MINI_LABELS.some((entry) => entry.match.test(value)))) continue
    values.forEach((raw, index) => label.apply(versions[index], raw))
    i += count
  }
  return versions.filter((version) => isPlausibleVersionName(version.versionName))
}

function selectedBmwBlock(text: string): { name: string; block: string } | null {
  const lines = text.split(/\r?\n/)
  const index = lines.findIndex((line) => /selecionar modelo/i.test(line))
  if (index < 0) return null
  const name = (lines[index + 1] ?? '').replace(/\s+/g, ' ').trim()
  if (!name || /^selecionar /i.test(name) || name.length > 80) return null
  return { name, block: lines.slice(index).join('\n') }
}

function labeledMeasure(block: string, label: RegExp, unit?: string): VersionMeasure | undefined {
  const lines = block.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
  const index = lines.findIndex((line) => label.test(line))
  if (index < 0) return undefined
  for (const line of lines.slice(index + 1, index + 5)) {
    if (!/\d/.test(line) || /^(pot[eê]ncia|bin[aá]rio|consumo|autonomia|comprimento|volume)/i.test(line)) continue
    if (/^\d{1,2}$/.test(line)) continue
    const measure = parseVersionMeasure(line, unit)
    if (measure?.interval) return measure
    if (measure?.value != null && (/[.,]/.test(line) || measure.value >= 3)) return measure
  }
  return undefined
}

/** Ficha BMW da versão atualmente selecionada. O bloco anterior ao selector fica de fora. */
export function parseBmwSelectedVersion(text: string): ArchivedVersionSpecs | null {
  const selected = selectedBmwBlock(text)
  if (!selected) return null
  const versionName = normalizeVersionName(selected.name, 'BMW')
  if (!isPlausibleVersionName(versionName)) return null
  const parsed = parseSpecs(selected.block).specs
  const specs: ArchivedVersionSpecs = {
    versionName,
    origin: 'bmw-selected',
    powerHp: parsed.potencia_cv,
    torqueNm: parsed.torque_nm,
    accel0to100S: parsed.aceleracao_0_100_s,
    topSpeedKmh: parsed.velocidade_maxima_kmh,
    co2Gkm: parsed.co2_g_km,
    lengthMm: parsed.comprimento,
    widthMm: parsed.largura,
    heightMm: parsed.altura,
    widthWithMirrorsMm: parsed.largura_com_espelhos,
    wheelbaseMm: parsed.distancia_eixos,
    weightKg: parsed.peso_kg,
    maxPermissibleKg: parsed.peso_bruto_kg,
    batteryKwh: parsed.bateria_kwh,
    chargeAcKw: parsed.carregamento_ac_kw,
    chargeDcKw: parsed.carregamento_dc_kw,
  }

  const fuelLine = selected.block.match(/tipo de combust[ií]vel\s*\n+\s*([^\n]+)/i)?.[1]
  if (fuelLine) specs.fuelType = fuelLine.trim()
  const range = labeledMeasure(selected.block, /autonomia el[eé]trica/i, 'km')
  if (range) specs.rangeWltpKm = range
  else if (parsed.autonomia_km != null) specs.rangeWltpKm = { raw: String(parsed.autonomia_km), value: parsed.autonomia_km, unit: 'km' }
  const electric = /el[eé]tric/i.test(specs.fuelType ?? '')
  const consumption = electric
    ? labeledMeasure(selected.block, /consumo de energia/i, 'kWh/100 km')
    : labeledMeasure(selected.block, /consumo de combust[ií]vel/i, 'l/100 km')
      ?? labeledMeasure(selected.block, /consumo de energia/i, 'kWh/100 km')
  if (consumption) specs.consumption = consumption
  else if (parsed.consumo != null) {
    specs.consumption = { raw: String(parsed.consumo), value: parsed.consumo, unit: parsed.consumo_unidade }
  }
  const boot = labeledMeasure(selected.block, /volume da bagageira/i, 'l')
  if (boot) specs.boot = boot
  else if (parsed.bagageira_litros != null) specs.boot = { raw: String(parsed.bagageira_litros), value: parsed.bagageira_litros, unit: 'l' }

  if (specs.rangeWltpKm?.interval) specs.rangeWltpKm.value = undefined
  if (specs.consumption?.interval) specs.consumption.value = undefined
  if (specs.boot?.interval) specs.boot.value = undefined
  return specs
}

export function parseArchivedVersionSpecs(
  text: string,
  options: { brand?: string } = {},
): ArchivedVersionSpecs[] {
  const fromJson = extractCompareModelVersions(text, options.brand ?? 'MINI')
  if (fromJson.length) return fromJson
  if (/mini/i.test(options.brand ?? '') || /dados t[eé]cnicos/i.test(text) && /^mini\s+/im.test(text)) {
    const columns = parseMiniColumnVersions(text)
    if (columns.length) return columns
  }
  const bmw = parseBmwSelectedVersion(text)
  return bmw ? [bmw] : []
}

export function versionNamesFromArchive(text: string, brand?: string): string[] {
  return parseArchivedVersionSpecs(text, { brand }).map((version) => version.versionName)
}

export function formatVersionMeasure(measure: VersionMeasure | undefined): string | null {
  if (!measure) return null
  if (measure.interval && isTrueInterval(measure.interval)) {
    const unit = measure.unit ? ` ${measure.unit}` : ''
    return `${measure.interval.min}–${measure.interval.max}${unit}`
  }
  if (measure.value != null) return `${measure.value}${measure.unit ? ` ${measure.unit}` : ''}`
  return measure.raw
}
