/**
 * Inventário local do crawler: que modelos o site mostrou e que informação
 * a cache já tem. Sem browser e sem cruzar ASTRA.
 */

import { modelKeyFromUrl, type SiteTreeFile, type SiteTreeModel } from './siteTree.ts'

export type InventoryStatus =
  | 'ficha_com_medidas'
  | 'texto_com_medidas'
  | 'pagina_arquivada'
  | 'so_link'
  | 'sem_catalogo'

export interface InventoryVehicle {
  id: string
  brand: string
  model: string
  sourceUrl?: string
  junkCandidate?: boolean
  estimated?: string[]
  dimensions?: {
    lengthMm?: number | null
    widthMm?: number | null
    heightMm?: number | null
    wheelbaseMm?: number | null
  }
}

export interface InventoryArchive {
  url: string
  specs?: {
    comprimento?: number
    largura?: number
    altura?: number
    distancia_eixos?: number
    potencia_cv?: number
  }
}

export interface InventoryModelRow {
  brand: string
  key: string
  name: string
  overviewUrl: string | null
  specificationsUrl: string | null
  versions: number
  overviewArchived: boolean
  specsArchived: boolean
  archiveHasMeasures: boolean
  fichaId: string | null
  fichaHasMeasures: boolean
  status: InventoryStatus
}

export interface InventoryBrandRow {
  brand: string
  catalogLinks: number
  models: number
  overviewArchived: number
  specsArchived: number
  archiveHasMeasures: number
  fichas: number
  fichasComMedidas: number
  modelsSemPagina: number
}

export interface CrawlerInventory {
  schemaVersion: 1
  generatedAt: string
  summary: {
    brands: number
    brandsSemLinks: string[]
    catalogLinks: number
    models: number
    modelsComPaginaArquivada: number
    modelsComFichaMedidas: number
    modelsComTextoMedidas: number
    modelsSoLink: number
    vehicles: number
    vehiclesComMedidas: number
    archivedUrls: number
  }
  brands: InventoryBrandRow[]
  models: InventoryModelRow[]
}

const DEFAULT_DIMS = { lengthMm: 4050, widthMm: 1800, heightMm: 1450, wheelbaseMm: 2430 }

export function foldBrand(value: string): string {
  const key = value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[^a-z0-9]+/gi, '')
    .toLowerCase()
  return key === 'dsautomobiles' ? 'ds' : key
}

export function normalizeInventoryUrl(url: string | null | undefined): string {
  if (!url) return ''
  return url.split('#')[0].replace(/\/$/, '')
}

export function vehicleHasRealMeasures(vehicle: InventoryVehicle): boolean {
  const d = vehicle.dimensions
  if (!d) return false
  const length = d.lengthMm
  const width = d.widthMm
  const height = d.heightMm
  const wheelbase = d.wheelbaseMm
  if (![length, width, height, wheelbase].every((value) => typeof value === 'number' && value > 0)) return false
  if (
    length === DEFAULT_DIMS.lengthMm &&
    width === DEFAULT_DIMS.widthMm &&
    height === DEFAULT_DIMS.heightMm &&
    wheelbase === DEFAULT_DIMS.wheelbaseMm
  ) {
    return false
  }
  const estimated = vehicle.estimated ?? []
  return !['lengthMm', 'widthMm', 'heightMm', 'wheelbaseMm'].some((key) => estimated.includes(key))
}

export function archiveHasMeasures(archive: InventoryArchive | undefined): boolean {
  const specs = archive?.specs
  return Boolean(specs?.comprimento && specs?.largura && specs?.altura)
}

function urlBelongsToModel(url: string, model: SiteTreeModel): boolean {
  const normalized = normalizeInventoryUrl(url)
  const pages = [model.overviewUrl, model.specificationsUrl, ...model.pages.map((page) => page.url)]
  return pages.some((page) => {
    const base = normalizeInventoryUrl(page)
    return Boolean(base) && (normalized === base || normalized.startsWith(`${base}/`))
  })
}

function findArchive(archives: readonly InventoryArchive[], url: string | null): InventoryArchive | undefined {
  const base = normalizeInventoryUrl(url)
  if (!base) return undefined
  return archives.find((archive) => {
    const archived = normalizeInventoryUrl(archive.url)
    return archived === base || archived.startsWith(`${base}/`)
  })
}

function statusOf(row: Omit<InventoryModelRow, 'status'>): InventoryStatus {
  if (row.fichaHasMeasures) return 'ficha_com_medidas'
  if (row.archiveHasMeasures) return 'texto_com_medidas'
  if (row.overviewArchived || row.specsArchived) return 'pagina_arquivada'
  if (row.overviewUrl || row.specificationsUrl) return 'so_link'
  return 'sem_catalogo'
}

export function buildCrawlerInventory(input: {
  tree: SiteTreeFile
  catalog: ReadonlyArray<{ brand: string; links?: ReadonlyArray<unknown> }>
  vehicles: readonly InventoryVehicle[]
  archives: readonly InventoryArchive[]
  generatedAt?: string
}): CrawlerInventory {
  const vehiclesByBrand = new Map<string, InventoryVehicle[]>()
  for (const vehicle of input.vehicles) {
    const key = foldBrand(vehicle.brand)
    const list = vehiclesByBrand.get(key) ?? []
    list.push(vehicle)
    vehiclesByBrand.set(key, list)
  }

  const models: InventoryModelRow[] = []
  const brands: InventoryBrandRow[] = []
  const brandsSemLinks: string[] = []

  for (const brand of input.tree.brands) {
    const catalog = input.catalog.find((entry) => foldBrand(entry.brand) === foldBrand(brand.brand))
    const catalogLinks = catalog?.links?.length ?? 0
    if (!catalogLinks) brandsSemLinks.push(brand.brand)
    const brandVehicles = vehiclesByBrand.get(foldBrand(brand.brand)) ?? []

    let overviewArchived = 0
    let specsArchived = 0
    let archiveMeasures = 0
    let modelsSemPagina = 0

    for (const model of brand.models) {
      const overview = findArchive(input.archives, model.overviewUrl)
      const specs = findArchive(input.archives, model.specificationsUrl)
      const ficha =
        brandVehicles.find((vehicle) => vehicle.sourceUrl && urlBelongsToModel(vehicle.sourceUrl, model)) ??
        brandVehicles.find((vehicle) => modelKeyFromUrl(vehicle.sourceUrl ?? '', brand.brand) === model.key) ??
        null
      const rowBase = {
        brand: brand.brand,
        key: model.key,
        name: model.name,
        overviewUrl: model.overviewUrl,
        specificationsUrl: model.specificationsUrl,
        versions: model.versions.length,
        overviewArchived: Boolean(overview),
        specsArchived: Boolean(specs),
        archiveHasMeasures: archiveHasMeasures(overview) || archiveHasMeasures(specs),
        fichaId: ficha?.id ?? null,
        fichaHasMeasures: Boolean(ficha && vehicleHasRealMeasures(ficha)),
      }
      const status = statusOf(rowBase)
      models.push({ ...rowBase, status })
      if (rowBase.overviewArchived) overviewArchived += 1
      if (rowBase.specsArchived) specsArchived += 1
      if (rowBase.archiveHasMeasures) archiveMeasures += 1
      if (status === 'so_link' || status === 'sem_catalogo') modelsSemPagina += 1
    }

    brands.push({
      brand: brand.brand,
      catalogLinks,
      models: brand.models.length,
      overviewArchived,
      specsArchived,
      archiveHasMeasures: archiveMeasures,
      fichas: brandVehicles.length,
      fichasComMedidas: brandVehicles.filter(vehicleHasRealMeasures).length,
      modelsSemPagina,
    })
  }

  return {
    schemaVersion: 1,
    generatedAt: input.generatedAt ?? new Date().toISOString(),
    summary: {
      brands: brands.length,
      brandsSemLinks,
      catalogLinks: input.catalog.reduce((total, entry) => total + (entry.links?.length ?? 0), 0),
      models: models.length,
      modelsComPaginaArquivada: models.filter((row) => row.overviewArchived || row.specsArchived).length,
      modelsComFichaMedidas: models.filter((row) => row.fichaHasMeasures).length,
      modelsComTextoMedidas: models.filter((row) => row.archiveHasMeasures).length,
      modelsSoLink: models.filter((row) => row.status === 'so_link').length,
      vehicles: input.vehicles.length,
      vehiclesComMedidas: input.vehicles.filter(vehicleHasRealMeasures).length,
      archivedUrls: new Set(input.archives.map((archive) => normalizeInventoryUrl(archive.url))).size,
    },
    brands,
    models,
  }
}
