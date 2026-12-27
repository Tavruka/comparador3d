import rawManifest from '../../data/models.json'
import { parseModelManifest, resolveModelAsset, type ModelAsset } from '../lib/modelManifest'
import type { VehicleType } from '../lib/vehicleType'

export type { ModelAsset } from '../lib/modelManifest'

/**
 * Modelos 3D registados em data/models.json (ver docs/3d-pipeline.md).
 * Entradas inválidas ficam de fora com um aviso; os carros respetivos usam a silhueta.
 */
const { models, errors } = parseModelManifest(rawManifest)
if (errors.length) console.warn('[models.json]', errors.join('; '))

export const MODEL_MANIFEST = models

/** GLB do próprio carro ou o genérico do tipo; `devOnly` só em `npm run dev`. */
export function modelAssetFor(carId: string, type: VehicleType): ModelAsset | undefined {
  return resolveModelAsset(models, carId, type, { dev: Boolean(import.meta.env?.DEV), baseUrl: import.meta.env?.BASE_URL ?? '/' })
}
