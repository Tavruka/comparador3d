/**
 * Manifesto dos modelos 3D (data/models.json): validação e resolução por carro.
 * Sem dependências do Vite, para correr diretamente em `node --test`.
 */
import { VEHICLE_TYPES, type VehicleType } from './vehicleType.ts'

/** Carroçarias do catálogo (BodyStyle em services/vehicle/types.ts). */
export const BODY_STYLES = ['Sedan', 'SUV', 'Hatchback', 'Estate', 'Coupe', 'Van', 'Cabrio'] as const
export type BodyStyleName = (typeof BODY_STYLES)[number]

export type ModelQuality = 'prototype' | 'reviewed' | 'final'
export type SpriteExt = 'webp' | 'png'

/**
 * Vistas pré-renderizadas (sprites) do modelo: <dir>/00.<ext> … <dir>/<count-1>.<ext>.
 * Convenção de exportSprites.ts e car_3d_sprites_blender.py: 00 = frente, roda 360/count
 * graus no sentido anti-horário visto de cima (com 16: 02 = 3/4 dianteiro, 04 = lateral, 08 = traseira).
 */
export interface SpriteConfig {
  /** Pasta relativa a public/ (ex.: "sprites/generic/suv_concept_45"). */
  dir: string
  count: number
  ext: SpriteExt
  /** Vista por omissão nos cartões (3/4 dianteiro). */
  defaultFrame: number
  width: number
  height: number
}

export interface SpriteSet {
  frames: string[]
  defaultFrame: number
  /** Perfil lateral com a frente à direita (count/4), como as silhuetas. */
  sideFrame: number
  width: number
  height: number
}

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
  /**
   * Modelo genérico para estas carroçarias (ex.: "Cabrio", "Van"). Tem prioridade sobre `fallbackFor`,
   * que agrupa carroçarias (Coupe+Cabrio = coupe, Estate+Van = carrinha).
   */
  bodyStyles?: BodyStyleName[]
  /** Só em desenvolvimento (npm run dev), ex.: modelos feitos a partir de fotos sem licença. */
  devOnly?: boolean
  sourceImage?: string
  dimsMm?: { length: number; width: number; height: number }
  generatedAt?: string
  quality?: ModelQuality
  /** Opcional: vistas pré-renderizadas para cartões e listas (ver SpriteConfig). */
  sprites?: SpriteConfig
  /** Textura de linhas cozida para os UVs do GLB, relativa a public/. */
  linhas?: string
}

export interface ModelAsset {
  linhas?: string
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
const SPRITE_EXTS: readonly SpriteExt[] = ['webp', 'png']
const isInt = (v: unknown, min: number, max: number): v is number => Number.isInteger(v) && (v as number) >= min && (v as number) <= max
const isPublicPath = (p: unknown): p is string => typeof p === 'string' && p.trim() !== '' && !/^[a-z]+:\/\//i.test(p) && !p.includes('..')

/** Valida `sprites` e preenche os valores por omissão (16 vistas webp 480×270, 3/4 = count/8). */
export function parseSprites(raw: unknown): { sprites?: SpriteConfig; error?: string } {
  if (!isRecord(raw)) return { error: 'sprites tem de ser um objeto' }
  const { dir, count = 16, ext = 'webp', defaultFrame, width = 480, height = 270 } = raw
  if (!isPublicPath(dir)) return { error: 'sprites.dir tem de ser uma pasta relativa a public/' }
  if (!isInt(count, 1, 72)) return { error: 'sprites.count tem de ser um inteiro entre 1 e 72' }
  if (!SPRITE_EXTS.includes(ext as SpriteExt)) return { error: `sprites.ext só aceita ${SPRITE_EXTS.join(', ')}` }
  const frame = defaultFrame ?? Math.round(count / 8) % count
  if (!isInt(frame, 0, count - 1)) return { error: 'sprites.defaultFrame fora do intervalo' }
  if (!isInt(width, 16, 4096) || !isInt(height, 16, 4096)) return { error: 'sprites.width/height inválidos' }
  return { sprites: { dir: dir.replace(/^\/+|\/+$/g, ''), count, ext: ext as SpriteExt, defaultFrame: frame, width, height } }
}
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
    const { id, path, larguraCorpo, carIds, fallbackFor, bodyStyles, devOnly, quality, dimsMm } = item
    if (typeof id !== 'string' || !id.trim()) return fail('sem id')
    if (ids.has(id)) return fail('id repetido')
    if (typeof path !== 'string' || !/\.glb$/i.test(path) || /^[a-z]+:\/\//i.test(path) || path.includes('..')) return fail('path tem de ser um .glb relativo a public/')
    if (!positive(larguraCorpo) || larguraCorpo > 1) return fail('larguraCorpo tem de estar entre 0 e 1')
    if (carIds !== undefined && !isStringList(carIds)) return fail('carIds inválido')
    if (fallbackFor !== undefined && !(Array.isArray(fallbackFor) && fallbackFor.every((t) => (VEHICLE_TYPES as readonly unknown[]).includes(t)))) {
      return fail(`fallbackFor só aceita ${VEHICLE_TYPES.join(', ')}`)
    }
    if (bodyStyles !== undefined && !(Array.isArray(bodyStyles) && bodyStyles.every((b) => (BODY_STYLES as readonly unknown[]).includes(b)))) {
      return fail(`bodyStyles só aceita ${BODY_STYLES.join(', ')}`)
    }
    if (!carIds?.length && !(fallbackFor as unknown[] | undefined)?.length && !(bodyStyles as unknown[] | undefined)?.length) {
      return fail('sem carIds, bodyStyles nem fallbackFor (nunca seria usado)')
    }
    if (devOnly !== undefined && typeof devOnly !== 'boolean') return fail('devOnly tem de ser true/false')
    if (quality !== undefined && !QUALITIES.includes(quality as ModelQuality)) return fail(`quality só aceita ${QUALITIES.join(', ')}`)
    if (dimsMm !== undefined && !(isRecord(dimsMm) && positive(dimsMm.length) && positive(dimsMm.width) && positive(dimsMm.height))) return fail('dimsMm inválido')
    if (item.linhas !== undefined && !(isPublicPath(item.linhas) && /\.(webp|png)$/i.test(item.linhas))) return fail('linhas tem de ser um .webp/.png relativo a public/')
    ids.add(id)
    const entry = { ...item } as unknown as ModelManifestEntry
    // Sprites inválidos não invalidam o modelo: fica sem sprites (a app usa a silhueta) e regista-se o motivo.
    if (item.sprites !== undefined) {
      const parsed = parseSprites(item.sprites)
      if (parsed.sprites) entry.sprites = parsed.sprites
      else {
        delete entry.sprites
        errors.push(`modelo "${id}": ${parsed.error}`)
      }
    }
    models.push(entry)
  })
  return { models, errors }
}

/** Junta o BASE_URL do Vite ao caminho relativo a public/ (aceita também "/models/..."). */
export const modelUrl = (path: string, baseUrl = '/') => `${baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`}${path.replace(/^\/+/, '')}`

export interface ResolveOptions {
  dev: boolean
  baseUrl?: string
  /** Carroçaria do carro (Car.bodyStyle), para os genéricos por `bodyStyles`. */
  bodyStyle?: string
}

/** Primeira entrada aplicável: própria (carIds) → carroçaria (bodyStyles) → tipo (fallbackFor). */
function pick(usable: readonly ModelManifestEntry[], carId: string, type: VehicleType, bodyStyle: string | undefined) {
  return (
    usable.find((m) => m.carIds?.includes(carId)) ??
    (bodyStyle ? usable.find((m) => (m.bodyStyles as readonly string[] | undefined)?.includes(bodyStyle)) : undefined) ??
    usable.find((m) => m.fallbackFor?.includes(type))
  )
}

/** URLs das vistas de um SpriteConfig (00…count-1), com o BASE_URL. */
export function spriteFrames(sprites: SpriteConfig, baseUrl = '/'): string[] {
  return Array.from({ length: sprites.count }, (_, i) => modelUrl(`${sprites.dir}/${String(i).padStart(2, '0')}.${sprites.ext}`, baseUrl))
}

/**
 * Sprites para um carro, pela mesma ordem do modelo (próprio → carroçaria → tipo), saltando entradas sem sprites.
 * Sem sprites devolve undefined e a app usa a silhueta de public/silhuetas.
 */
export function resolveSprites(models: readonly ModelManifestEntry[], carId: string, type: VehicleType, { dev, baseUrl = '/', bodyStyle }: ResolveOptions): SpriteSet | undefined {
  const usable = models.filter((m) => (dev || !m.devOnly) && m.sprites)
  const sprites = pick(usable, carId, type, bodyStyle)?.sprites
  if (!sprites) return undefined
  return {
    frames: spriteFrames(sprites, baseUrl),
    defaultFrame: sprites.defaultFrame,
    sideFrame: Math.round(sprites.count / 4) % sprites.count,
    width: sprites.width,
    height: sprites.height,
  }
}

/**
 * Modelo para um carro: o próprio (carIds), depois o genérico da carroçaria (bodyStyles), depois o do tipo (fallbackFor).
 * Os `devOnly` só contam em desenvolvimento. Sem resultado, a app usa a silhueta paramétrica.
 */
export function resolveModelAsset(models: readonly ModelManifestEntry[], carId: string, type: VehicleType, { dev, baseUrl = '/', bodyStyle }: ResolveOptions): ModelAsset | undefined {
  const usable = models.filter((m) => dev || !m.devOnly)
  const entry = pick(usable, carId, type, bodyStyle)
  if (!entry) return undefined
  const asset: ModelAsset = { url: modelUrl(entry.path, baseUrl), larguraCorpo: entry.larguraCorpo }
  if (entry.linhas) asset.linhas = modelUrl(entry.linhas, baseUrl)
  return asset
}
