/**
 * API pública da camada de dados de veículos (browser/React).
 * O extrator Node com Stagehand fica de fora: importa-o diretamente de
 * `./stagehandScraper` num contexto de servidor.
 */

export * from './types'
export * from './normalizer'
export * from './presetVehicles'
export * from './wikidataProvider'
export * from './vehicleService'
export * from './advancedSearchClient'
