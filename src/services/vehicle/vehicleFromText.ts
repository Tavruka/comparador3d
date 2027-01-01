/**
 * Extração de `VehicleData` a partir do texto de uma página, sem browser nem
 * LLM. Módulo puro (só imports com extensão e sem dependências de Node) para
 * poder ser testado diretamente e reutilizado pelo reprocessador do arquivo.
 */

import { parseSpecs } from '../../lib/parseSpecs.ts'
import { parseBrandText } from './brandParsers.ts'
import { foldText, inferFuelType, normalizeVehicleData } from './normalizer.ts'
import type { FuelType, VehicleData } from './types.ts'

export const MULTI_WORD_BRANDS = [
  'alfa romeo',
  'aston martin',
  'land rover',
  'mercedes-benz',
  'range rover',
  'rolls-royce',
]

/** Separa "BMW i4 eDrive40" em marca e modelo. */
export function splitBrandModel(query: string): { brand: string; model: string } {
  const text = query.replace(/\s+/g, ' ').trim()
  const folded = foldText(text)
  const brand = [...MULTI_WORD_BRANDS]
    .sort((a, b) => b.length - a.length)
    .find((candidate) => folded === candidate || folded.startsWith(`${candidate} `))

  if (brand) {
    return { brand: text.slice(0, brand.length), model: text.slice(brand.length).trim() || text }
  }

  const [first, ...rest] = text.split(' ')
  return { brand: first, model: rest.join(' ') || first }
}

/** Aceita pistas da versão pedida ou um campo de combustível inequívoco. */
export function fuelFromContext(query: string, title: string, text: string): FuelType {
  const identityFuel = (identity: string): FuelType | undefined => {
    const folded = foldText(identity)
    if (/\b(?:phev|plug[ -]?in)\b/.test(folded)) return 'PHEV'
    if (/\b(?:mhev|mild[ -]hybrid|hibrido ligeiro)\b/.test(folded)) return 'Petrol'
    if (/\b(?:hev|full[ -]hybrid|hibrido completo)\b/.test(folded) || /\bhybrid$/.test(folded)) return 'HEV'
    if (/\b(?:ev|bev|eletric[oa]|electric)\b/.test(folded)
      || /^kia ev[2-9]\b/.test(folded)
      || /^bmw (?:ix[1-5]?|i[34578])\b/.test(folded)) return 'EV'
    if (/\b(?:diesel|gasoleo|tdi|hdi|dci|cdi|bluehdi)\b/.test(folded)) return 'Diesel'
    if (/\b(?:gasolina|petrol)\b/.test(folded)) return 'Petrol'
  }

  const direct = identityFuel(query) ?? identityFuel(title.split(/\||\s+[-–—]\s+/)[0])
  if (direct) return direct

  const fuels = new Set<FuelType>()
  const lines = text.split(/\r?\n/).map(foldText).join('\n')
  for (const match of lines.matchAll(/^(?:tipo de )?combustivel *(?:: *|\n)([^\n]+)$/gm)) {
    const label = match[1].trim()
    if (!/^(?:gasolina|petrol|gasoleo|diesel|eletricidade|eletrico|electric|ev|hev|phev|hibrido completo|hibrido plug[ -]?in|mhev)$/.test(label)) continue
    const fuel = label === 'eletricidade' ? 'EV' : identityFuel(label)
    if (fuel) fuels.add(fuel)
  }
  return fuels.size === 1 ? [...fuels][0] : 'Petrol'
}

export interface VehicleTextOptions {
  /** Marca já conhecida (ex.: reprocessamento do arquivo). */
  brand?: string
  /** Modelo/versão já conhecido; ajuda a escolher o preço certo. */
  model?: string
  /** Ano modelo já conhecido (o texto arquivado não guarda o título). */
  year?: number
  /** URL da página de origem; permite ao parser da marca filtrar por rota. */
  url?: string
  /** Campos já marcados como estimados (ex.: ano quando não há título). */
  estimated?: string[]
}

const GENERIC_MODEL_CTA_RE =
  /^(descubra|descubra aqui|saiba mais|saber mais|hybrid|hibrido|hibridos|eletrico|100%\s*eletrico|pedir proposta|pedir uma proposta|pedido de proposta|peca uma proposta|ser contactado|contacte-nos|marque uma visita|marque um test|marcar um test|book an appointment|configurar|ofertas)$/i

/**
 * Extrai o veículo do texto da página, sem LLM, reutilizando o `parseSpecs`.
 * `complete` indica se as três medidas críticas para a cena foram encontradas.
 */
export function vehicleFromText(
  query: string,
  text: string,
  title = '',
  options: VehicleTextOptions = {},
): { vehicle: VehicleData; complete: boolean; issues: string[] } {
  const split = splitBrandModel(query)
  const brandHint = options.brand?.trim() || split.brand
  const modelHint = options.model?.trim() || undefined
  const modelIsCta = Boolean(
    modelHint && GENERIC_MODEL_CTA_RE.test(foldText(modelHint).replace(/[!?:.,]+$/g, '').trim()),
  )
  const brandParsed = parseBrandText({ brand: brandHint, url: options.url, text, title })
  const brand = brandParsed?.brand ?? brandHint
  const allowParsedModel = !modelHint || Boolean(options.url) || modelIsCta
  const model = (allowParsedModel ? brandParsed?.model : undefined) ?? modelHint ?? split.model
  const { specs, warnings } = parseSpecs(text, { model })
  const issues = [...warnings]
  const year = options.year ?? (Number(/(20\d{2})/.exec(title)?.[1]) || undefined)
  const contextFuel = fuelFromContext(query, title, text)
  const fuelType = brandParsed?.fuelType ?? contextFuel
  const estimated = [...new Set([...(options.estimated ?? []), 'fuelType'])]

  const vehicle = normalizeVehicleData(
    {
      brand,
      model,
      year,
      priceEur: specs.preco_eur ?? null,
      powerHp: specs.potencia_cv ?? null,
      fuelType,
      // Combustível inferido do contexto/parser da marca; marcado como estimado.
      estimated,
      weightKg: specs.peso_kg ?? null,
      bootLitres: specs.bagageira_litros ?? null,
      torqueNm: specs.torque_nm ?? null,
      co2Gkm: specs.co2_g_km ?? null,
      batteryKwh: specs.bateria_kwh ?? null,
      rangeWltpKm: specs.autonomia_km ?? null,
      dimensions: {
        lengthMm: specs.comprimento,
        widthMm: specs.largura,
        heightMm: specs.altura,
        wheelbaseMm: specs.distancia_eixos,
      },
      source: 'stagehand',
    },
    issues,
  )

  const complete = specs.comprimento != null && specs.largura != null && specs.altura != null
  return { vehicle, complete, issues }
}
