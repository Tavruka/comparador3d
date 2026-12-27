import type { BodyStyle } from '../services/vehicle/types'
import type { DataConfidence } from '../lib/dataQuality'

/**
 * Catálogo de veículos.
 * As marcas e os valores são FICTÍCIOS, só para demonstração: substitui-os por
 * dados das fichas técnicas oficiais.
 */

export interface Dimensoes {
  comprimento: number
  /** Sem espelhos retrovisores, como na maioria das fichas técnicas. */
  largura: number
  altura: number
  largura_com_espelhos?: number
  distancia_eixos?: number
  bagageira_litros?: number
}

export type Segmento = 'SUV' | 'Sedan' | 'Citadino'

export type Eficiencia =
  | { tipo: 'consumo'; valor: number; unidade: 'l/100 km' | 'kWh/100 km' }
  | { tipo: 'autonomia'; valor: number; unidade: 'km' }

export type MeasureKey = 'comprimento' | 'largura' | 'altura' | 'distancia_eixos'

export type MeasureVerification = 'verified' | 'to_confirm'

export interface Car {
  id: string
  marca: string
  modelo: string
  segmento: Segmento
  ano?: number
  motorizacao?: string
  potencia_cv?: number
  binario_nm?: number
  aceleracao_0_100_s?: number
  velocidade_maxima_kmh?: number
  peso_kg?: number
  peso_vazio_kg?: number
  peso_bruto_kg?: number
  portas?: number
  lugares?: number
  bateria_kwh?: number
  autonomia_ou_consumo?: Eficiencia
  consumo_wltp?: { valor: number; unidade: 'l/100 km' | 'kWh/100 km' }
  /** Potência de carregamento AC/DC em kW. */
  carregamento_ac_kw?: number
  carregamento_dc_kw?: number
  /** Tempo de carregamento rápido 10–80%, em minutos. */
  carregamento_10_80_min?: number
  co2_g_km?: number
  /** Bagageira dianteira (frunk), em litros. */
  frunk_litros?: number
  dimensoes_mm: Dimensoes
  /** Código de homologação europeia (ex.: e9*2018/858*...), chave de cruzamento. */
  homologacao_eu?: string
  /** IDs canónicos de equipamento/features (ver src/lib/extractFeatures.ts). */
  features?: string[]
  /** Caminho servido a partir de /public (vazio nos carros importados). */
  modelPath: string
  /** Modelo ajustado pelo pipeline offline, servido a partir de /public. */
  modelUrl?: string
  /** Segmento detalhado usado para escolher o molde 3D de fallback. */
  bodyStyle?: BodyStyle
  /** Adicionado pelo utilizador através do importador. */
  importado?: boolean
  /** Medidas estimadas pela fonte, apresentadas como aproximações. */
  estimados?: string[]
  /** Estado de validação cruzada por medida, quando registado no catálogo. */
  verificacao?: Partial<Record<MeasureKey, MeasureVerification>>
  /** Página de onde vieram os dados. */
  fonte?: { url: string; data?: string }
  /** Ficha de demonstração (não oficial), usada enquanto faltam dados reais. */
  demo?: boolean
  /** Confiança do cruzamento com a homologação (só carros do catálogo aberto). */
  dataConfidence?: DataConfidence
  /** Nota local da versão: intervalos WLTP e outros valores sem escalar único. */
  notaVersao?: string
}

export const cars: Car[] = [
  {
    id: 'aurora-terra',
    marca: 'Aurora',
    modelo: 'Terra',
    segmento: 'SUV',
    ano: 2026,
    motorizacao: 'Híbrido 1.6 turbo',
    potencia_cv: 215,
    peso_kg: 1780,
    autonomia_ou_consumo: { tipo: 'consumo', valor: 5.8, unidade: 'l/100 km' },
    dimensoes_mm: { comprimento: 4620, largura: 1880, distancia_eixos: 2750, altura: 1680, bagageira_litros: 560 },
    modelPath: '/models/carro1.glb',
  },
  {
    id: 'vela-s',
    marca: 'Vela',
    modelo: 'S',
    segmento: 'Sedan',
    ano: 2026,
    motorizacao: 'Elétrico, tração traseira',
    potencia_cv: 283,
    peso_kg: 1850,
    autonomia_ou_consumo: { tipo: 'autonomia', valor: 560, unidade: 'km' },
    dimensoes_mm: { comprimento: 4780, largura: 1850, distancia_eixos: 2880, altura: 1440, bagageira_litros: 480 },
    modelPath: '/models/carro2.glb',
  },
  {
    id: 'lumo-go',
    marca: 'Lumo',
    modelo: 'Go',
    segmento: 'Citadino',
    ano: 2025,
    motorizacao: 'Gasolina 1.0',
    potencia_cv: 92,
    peso_kg: 1050,
    autonomia_ou_consumo: { tipo: 'consumo', valor: 4.9, unidade: 'l/100 km' },
    dimensoes_mm: { comprimento: 3690, largura: 1740, distancia_eixos: 2520, altura: 1520, bagageira_litros: 300 },
    modelPath: '/models/carro3.glb',
  },
]
