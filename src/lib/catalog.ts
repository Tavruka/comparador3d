import type { Car, MeasureKey, MeasureVerification } from '../data/cars'
import type { VehicleData } from '../services/vehicle/types'
import type { NullableDimensions } from '../services/vehicle/rawDimensions'
import { isDataConfidence, type DataConfidence } from './dataQuality.ts'

export type CatalogEntry = Omit<VehicleData, 'dimensions'> & {
  dimensions: Omit<NullableDimensions, 'lengthMm' | 'widthMm' | 'heightMm'>
    & Pick<VehicleData['dimensions'], 'lengthMm' | 'widthMm' | 'heightMm'>
  sourceUrl?: string
  updatedAt?: string
  modelUrl?: string
  images?: { side?: string; front?: string; rear?: string }
  /** URLs de imagens encontradas pelo crawler; ainda sem classificação de vista. */
  imageUrls?: string[]
  /** Resultado de validação cruzada por medida (quando registado). */
  verification?: Partial<Record<'lengthMm' | 'widthMm' | 'heightMm' | 'wheelbaseMm', MeasureVerification>>
  /** Chave de cruzamento de homologação europeia (carros novos). */
  typeApproval?: string | null
  /** Campos técnicos extra (homologação aberta, fichas oficiais ou feeds). */
  widthWithMirrorsMm?: number | null
  bootLitres?: number | null
  frunkLitres?: number | null
  doors?: number | null
  seats?: number | null
  emptyKg?: number | null
  maxPermissibleKg?: number | null
  topSpeedKmh?: number | null
  accel0to100S?: number | null
  torqueNm?: number | null
  batteryKwh?: number | null
  rangeWltpKm?: number | null
  consumptionValue?: number | null
  consumptionUnit?: 'l/100 km' | 'kWh/100 km' | null
  chargeAcKw?: number | null
  chargeDcKw?: number | null
  charge10to80Min?: number | null
  co2Gkm?: number | null
  /** IDs canónicos de equipamento/features. */
  features?: string[]
  /** Confiança do cruzamento com a homologação (catálogo aberto publicado). */
  dataConfidence?: DataConfidence | null
  /** Nota local da versão, incluindo intervalos que não viram escalar. */
  versionNote?: string | null
}

/** Arquivo bruto: as medidas que a fonte não forneceu são nulas. */
export type RawCatalogEntry = Omit<CatalogEntry, 'dimensions'> & { dimensions: NullableDimensions }

const mapVerification = (verification?: CatalogEntry['verification']): Partial<Record<MeasureKey, MeasureVerification>> | undefined => {
  if (!verification) return undefined
  const out: Partial<Record<MeasureKey, MeasureVerification>> = {}
  if (verification.lengthMm) out.comprimento = verification.lengthMm
  if (verification.widthMm) out.largura = verification.widthMm
  if (verification.heightMm) out.altura = verification.heightMm
  if (verification.wheelbaseMm) out.distancia_eixos = verification.wheelbaseMm
  return Object.keys(out).length ? out : undefined
}

/**
 * Carroçarias que a recolha classifica mal. A correção é feita aqui para não mexer na fonte.
 * O cupra-formentor já vem como SUV da curadoria (data/curation/catalog-overrides.json).
 */
const BODY_FIXES: Record<string, VehicleData['bodyStyle']> = {
  'toyota-c-hr': 'SUV',
}

/** Converte para o formato da cena e preserva quais campos vieram estimados. */
export function toCar(v: CatalogEntry): Car {
  const real = <T>(key: string, value: T) => (v.estimated?.includes(key) ? undefined : value)
  const d = v.dimensions
  const bodyStyle = BODY_FIXES[v.id] ?? v.bodyStyle
  const brand = v.brand === 'Marca desconhecida' ? '' : v.brand
  const model = v.model.toLocaleLowerCase().startsWith(`${brand.toLocaleLowerCase()} `) ? v.model.slice(brand.length + 1) : v.model
  return {
    id: `cat-${v.id}`,
    marca: brand,
    modelo: model,
    bodyStyle,
    ano: real('year', v.year),
    segmento: bodyStyle === 'SUV' ? 'SUV' : bodyStyle === 'Hatchback' ? 'Citadino' : 'Sedan',
    motorizacao: real('fuelType', v.fuelType),
    potencia_cv: v.powerHp ?? undefined,
    binario_nm: v.torqueNm ?? undefined,
    aceleracao_0_100_s: v.accel0to100S ?? undefined,
    velocidade_maxima_kmh: v.topSpeedKmh ?? undefined,
    peso_kg: v.weightKg ?? undefined,
    peso_vazio_kg: v.emptyKg ?? undefined,
    peso_bruto_kg: v.maxPermissibleKg ?? undefined,
    portas: v.doors ?? undefined,
    lugares: v.seats ?? undefined,
    bateria_kwh: v.batteryKwh ?? undefined,
    autonomia_ou_consumo: v.rangeWltpKm != null
      ? { tipo: 'autonomia', valor: v.rangeWltpKm, unidade: 'km' }
      : v.consumptionValue != null && v.consumptionUnit
        ? { tipo: 'consumo', valor: v.consumptionValue, unidade: v.consumptionUnit }
        : undefined,
    consumo_wltp: v.consumptionValue != null && v.consumptionUnit
      ? { valor: v.consumptionValue, unidade: v.consumptionUnit }
      : undefined,
    carregamento_ac_kw: v.chargeAcKw ?? undefined,
    carregamento_dc_kw: v.chargeDcKw ?? undefined,
    carregamento_10_80_min: v.charge10to80Min ?? undefined,
    co2_g_km: v.co2Gkm ?? undefined,
    frunk_litros: v.frunkLitres ?? undefined,
    homologacao_eu: v.typeApproval ?? undefined,
    features: v.features?.length ? v.features : undefined,
    dimensoes_mm: {
      comprimento: d.lengthMm,
      largura: d.widthMm,
      largura_com_espelhos: v.widthWithMirrorsMm ?? undefined,
      altura: d.heightMm,
      distancia_eixos: real('wheelbaseMm', d.wheelbaseMm ?? undefined),
      bagageira_litros: v.bootLitres ?? undefined,
    },
    modelPath: '',
    modelUrl: v.modelUrl,
    importado: v.source !== 'preset',
    estimados: v.estimated?.map((field) =>
      field === 'year' ? 'ano'
        : field === 'fuelType' ? 'motorizacao'
          : field === 'lengthMm' ? 'comprimento'
            : field === 'widthMm' ? 'largura'
              : field === 'heightMm' ? 'altura'
                : field === 'wheelbaseMm' ? 'distancia_eixos' : field,
    ),
    verificacao: mapVerification(v.verification),
    dataConfidence: isDataConfidence(v.dataConfidence) ? v.dataConfidence : undefined,
    fonte: v.sourceUrl ? { url: v.sourceUrl, data: v.updatedAt?.slice(0, 10) } : undefined,
    notaVersao: typeof v.versionNote === 'string' && v.versionNote.trim() ? v.versionNote.trim() : undefined,
  }
}

/** Sem as três medidas reais não há comparação possível. */
export const hasRealSize = (v: Pick<VehicleData, 'estimated'>) =>
  !['lengthMm', 'widthMm', 'heightMm'].some((k) => v.estimated?.includes(k))
