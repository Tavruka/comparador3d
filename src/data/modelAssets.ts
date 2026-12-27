import rawManifest from '../../data/models.json'
import { parseModelManifest, resolveModelAsset, resolveSprites, type ModelAsset, type SpriteSet } from '../lib/modelManifest'
import type { VehicleType } from '../lib/vehicleType'

export type { ModelAsset, SpriteSet } from '../lib/modelManifest'

/**
 * Modelos 3D registados em data/models.json (ver docs/3d-pipeline.md).
 * Entradas inválidas ficam de fora com um aviso; os carros respetivos usam a silhueta.
 */
const { models, errors } = parseModelManifest(rawManifest)
if (errors.length) console.warn('[models.json]', errors.join('; '))

export const MODEL_MANIFEST = models

const env = () => ({ dev: Boolean(import.meta.env?.DEV), baseUrl: import.meta.env?.BASE_URL ?? '/' })

/** GLB do próprio carro ou o genérico do tipo; `devOnly` só em `npm run dev`. */
export function modelAssetFor(carId: string, type: VehicleType, bodyStyle?: string): ModelAsset | undefined {
  return resolveModelAsset(models, carId, type, { ...env(), bodyStyle })
}

/** Vistas pré-renderizadas do carro (ou do genérico do tipo), quando registadas no manifesto. */
export function spritesFor(carId: string, type: VehicleType, bodyStyle?: string): SpriteSet | undefined {
  return resolveSprites(models, carId, type, { ...env(), bodyStyle })
}
