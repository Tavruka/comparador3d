/**
 * Manifesto dos modelos 3D (data/models.json): validação e resolução por carro.
 * Sem dependências do Vite, para correr diretamente em `node --test`.
 */
import { VEHICLE_TYPES, type VehicleType } from './vehicleType.ts'

export type ModelQuality = 'prototype' | 'reviewed' | 'final'

export interface ModelManifestEntry {
  id: string
  /** Relativo a public/ (ex.: "models/bmw/ix3_real_car.glb"); a app junta o BASE_URL. */
  path: string
  /** Fração da largura do ficheiro que é carroçaria, sem os espelhos. Nariz em +Z. */
  larguraCorpo: number
  /** IDs de carros da app (ex.: "cat-bmw-ix3") que usam este modelo. */
  carIds?: string[]
  /** Modelo genérico (sem marca) para estes tipos de carroçaria, quando o carro não tem modelo próprio. */
  fallbackFor?: VehicleType[]
  /** Só em desenvolvimento (npm run dev), ex.: modelos feitos a partir de fotos sem licença. */
  devOnly?: boolean
  sourceImage?: string
  dimsMm?: { length: number; width: number; height: number }
  generatedAt?: string
  quality?: ModelQuality
}

export interface ModelAsset {
  url: string
  /** Fração da largura do ficheiro que é carroçaria, sem os espelhos. Nariz em +Z. */
  larguraCorpo: number
}

export interface ParsedManifest {
  models: ModelManifestEntry[]
  /** Entradas ignoradas e porquê (a app avisa na consola; os testes falham). */
  errors: string[]
}

const QUALITIES: readonly ModelQuality[] = ['prototype', 'reviewed', 'final']
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const isStringList = (v: unknown): v is string[] => Array.isArray(v) && v.every((s) => typeof s === 'string' && s.trim() !== '')
const positive = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0

/** Valida o JSON; entradas inválidas ficam de fora (com o motivo em `errors`), as válidas continuam a funcionar. */
export function parseModelManifest(raw: unknown): ParsedManifest {
  const errors: string[] = []
  const list = isRecord(raw) && Array.isArray(raw.models) ? raw.models : null
  if (!list) return { models: [], errors: ['manifesto sem lista "models"'] }
  const ids = new Set<string>()
  const models: ModelManifestEntry[] = []
  list.forEach((item, index) => {
    const where = isRecord(item) && typeof item.id === 'string' ? `"${item.id}"` : `#${index}`
    const fail = (reason: string) => errors.push(`modelo ${where}: ${reason}`)
    if (!isRecord(item)) return fail('não é um objeto')
    const { id, path, larguraCorpo, carIds, fallbackFor, devOnly, quality, dimsMm } = item
    if (typeof id !== 'string' || !id.trim()) return fail('sem id')
    if (ids.has(id)) return fail('id repetido')
    if (typeof path !== 'string' || !/\.glb$/i.test(path) || /^[a-z]+:\/\//i.test(path) || path.includes('..')) return fail('path tem de ser um .glb relativo a public/')
    if (!positive(larguraCorpo) || larguraCorpo > 1) return fail('larguraCorpo tem de estar entre 0 e 1')
    if (carIds !== undefined && !isStringList(carIds)) return fail('carIds inválido')
    if (fallbackFor !== undefined && !(Array.isArray(fallbackFor) && fallbackFor.every((t) => (VEHICLE_TYPES as readonly unknown[]).includes(t)))) {
      return fail(`fallbackFor só aceita ${VEHICLE_TYPES.join(', ')}`)
    }
    if (!carIds?.length && !(fallbackFor as unknown[] | undefined)?.length) return fail('sem carIds nem fallbackFor (nunca seria usado)')
    if (devOnly !== undefined && typeof devOnly !== 'boolean') return fail('devOnly tem de ser true/false')
    if (quality !== undefined && !QUALITIES.includes(quality as ModelQuality)) return fail(`quality só aceita ${QUALITIES.join(', ')}`)
    if (dimsMm !== undefined && !(isRecord(dimsMm) && positive(dimsMm.length) && positive(dimsMm.width) && positive(dimsMm.height))) return fail('dimsMm inválido')
    ids.add(id)
    models.push(item as unknown as ModelManifestEntry)
  })
  return { models, errors }
}

/** Junta o BASE_URL do Vite ao caminho relativo a public/ (aceita também "/models/..."). */
export const modelUrl = (path: string, baseUrl = '/') => `${baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`}${path.replace(/^\/+/, '')}`

export interface ResolveOptions {
  dev: boolean
  baseUrl?: string
}

/**
 * Modelo para um carro: primeiro o próprio (carIds), depois o genérico do tipo (fallbackFor).
 * Os `devOnly` só contam em desenvolvimento. Sem resultado, a app usa a silhueta paramétrica.
 */
export function resolveModelAsset(models: readonly ModelManifestEntry[], carId: string, type: VehicleType, { dev, baseUrl = '/' }: ResolveOptions): ModelAsset | undefined {
  const usable = models.filter((m) => dev || !m.devOnly)
  const entry = usable.find((m) => m.carIds?.includes(carId)) ?? usable.find((m) => m.fallbackFor?.includes(type))
  return entry ? { url: modelUrl(entry.path, baseUrl), larguraCorpo: entry.larguraCorpo } : undefined
}
