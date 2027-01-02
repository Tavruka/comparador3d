/**
 * Estrutura por marca e por veículo (Node-safe, sem browser).
 *
 * Junta três origens num único mapa:
 *  - `MANUFACTURER_SOURCES`: site oficial de cada marca (ponto de partida do
 *    crawler, reutilizável manualmente ou por automação);
 *  - catálogo descoberto (`catalog-all.json`): links de modelos de cada marca;
 *  - fichas finais (`veiculos.json`): cada veículo mantém `brand`, `model`,
 *    `sourceUrl` e `updatedAt`, para se saber sempre de quem é cada dado.
 *
 * Não altera nenhuma das origens; o resultado é gravado em
 * `data/sources/marcas.json` por `server/brandStructure.ts`.
 */

import type { RawCatalogEntry } from '../../lib/catalog'
import { modelNameFromLink } from './linkDiscovery.ts'
import {
  MANUFACTURER_SOURCES,
  type ManufacturerGroup,
  type ManufacturerSource,
} from './manufacturerSources.ts'
import { groupCatalogIntoTree, type SiteTreeModel } from './siteTree.ts'

export interface BrandCatalogEntry {
  brand: string
  startUrl?: string
  links?: ReadonlyArray<{ url: string; text?: string }>
}

export interface BrandCatalogLink {
  /** Nome do modelo extraído do texto/URL; null quando não é identificável. */
  model: string | null
  url: string
  text: string
}

export interface BrandStructure {
  brand: string
  slug: string
  group: ManufacturerGroup | null
  /** Página inicial oficial da marca (reutilizável manualmente ou pelo crawler). */
  sourceUrl: string | null
  /** Data ISO da ficha mais recente da marca; null se ainda não houver fichas. */
  updatedAt: string | null
  /** Fichas completas, cada uma com `sourceUrl` e `updatedAt` próprios. */
  vehicles: RawCatalogEntry[]
  /** Links de modelos descobertos no site da marca. */
  catalog: BrandCatalogLink[]
  /** Árvore marca → modelo → páginas (visão geral, ficha técnica, versões). */
  models: SiteTreeModel[]
}

export interface BrandStructureFile {
  schemaVersion: 1
  generatedAt: string
  brands: BrandStructure[]
}

export interface BrandStructureInput {
  vehicles?: readonly RawCatalogEntry[]
  catalog?: readonly BrandCatalogEntry[]
  sources?: readonly ManufacturerSource[]
  generatedAt?: string
}

/** Slug estável da marca (sem acentos, minúsculas, hífenes). */
export function brandSlug(brand: string): string {
  const slug = brand
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return slug || 'marca'
}

/**
 * Constrói o mapa por marca: primeiro as marcas de `MANUFACTURER_SOURCES`
 * (pela ordem da lista) e depois qualquer marca extra encontrada nas fichas
 * ou no catálogo, para nenhum dado ficar sem dono.
 */
export function buildBrandStructure(input: BrandStructureInput = {}): BrandStructureFile {
  const sources = input.sources ?? MANUFACTURER_SOURCES
  const byBrand = new Map<string, BrandStructure>()
  const order: string[] = []

  const ensure = (
    rawBrand: string,
    init: { group?: ManufacturerGroup | null; sourceUrl?: string | null } = {},
  ): BrandStructure => {
    const brand = rawBrand.trim() || 'Marca desconhecida'
    let entry = byBrand.get(brand)
    if (!entry) {
      entry = {
        brand,
        slug: brandSlug(brand),
        group: init.group ?? null,
        sourceUrl: init.sourceUrl ?? null,
        updatedAt: null,
        vehicles: [],
        catalog: [],
        models: [],
      }
      byBrand.set(brand, entry)
      order.push(brand)
    } else {
      if (!entry.group && init.group) entry.group = init.group
      if (!entry.sourceUrl && init.sourceUrl) entry.sourceUrl = init.sourceUrl
    }
    return entry
  }

  for (const source of sources) {
    ensure(source.brand, { group: source.group, sourceUrl: source.url })
  }

  for (const catalog of input.catalog ?? []) {
    const entry = ensure(catalog.brand, { sourceUrl: catalog.startUrl ?? null })
    const seen = new Set(entry.catalog.map((link) => link.url))
    for (const link of catalog.links ?? []) {
      const url = link.url?.trim()
      if (!url || seen.has(url)) continue
      seen.add(url)
      const text = (link.text ?? '').replace(/\s+/g, ' ').trim()
      let model: string | null = null
      try {
        model = modelNameFromLink(entry.brand, { url, text }) || null
      } catch {
        // URL inválido no catálogo: mantém-se o link, sem modelo identificado.
      }
      entry.catalog.push({ model, url, text })
    }
  }

  for (const vehicle of input.vehicles ?? []) {
    ensure(vehicle.brand).vehicles.push(vehicle)
  }

  const tree = groupCatalogIntoTree(input.catalog ?? [], { generatedAt: input.generatedAt })
  for (const brandTree of tree.brands) {
    const entry = byBrand.get(brandTree.brand)
    if (entry) entry.models = brandTree.models
  }

  for (const entry of byBrand.values()) {
    entry.vehicles.sort(
      (a, b) =>
        a.model.localeCompare(b.model, 'pt', { sensitivity: 'base' }) ||
        a.id.localeCompare(b.id),
    )
    entry.updatedAt = entry.vehicles.reduce<string | null>((latest, vehicle) => {
      const value = vehicle.updatedAt ?? null
      return value && (!latest || value > latest) ? value : latest
    }, null)
  }

  return {
    schemaVersion: 1,
    generatedAt: input.generatedAt ?? new Date().toISOString(),
    brands: order.map((brand) => byBrand.get(brand)!),
  }
}
