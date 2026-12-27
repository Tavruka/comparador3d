export interface ModelAsset {
  url: string
  /** Fração da largura do ficheiro que é carroçaria, sem os espelhos. Nariz em +Z. */
  larguraCorpo: number
}

const IX3: ModelAsset = { url: '/models/bmw/ix3_real_car.glb', larguraCorpo: 0.919 }

/**
 * Por carro. O GLB do iX3 foi gerado a partir de uma foto do carro real:
 * só aparece em desenvolvimento (npm run dev), não na versão publicada.
 */
export const MODEL_ASSETS: Record<string, ModelAsset> = import.meta.env?.DEV
  ? { 'cat-bmw-ix3': IX3, 'cat-bmw-ix3-50-xdrive': IX3 }
  : {}

/** Modelos genéricos (sem marca) por tipo de silhueta. */
export const GENERIC_ASSETS: Partial<Record<string, ModelAsset>> = {
  suv: { url: '/models/generic/suv_concept_45.glb', larguraCorpo: 0.81 },
}
