import type { ArchiveBrandMap, ArchivePageRow, ArchiveSectionMap, ArchiveVehicleMap } from './archiveMap.ts'
import type { BrandProfile } from './brandProfiles.ts'

export interface CanonicalVehicle {
  key: string
  standvirtual: string[]
  note?: string
  inTree: boolean
  pages: ArchivePageRow[]
  sources: {
    specifications: ArchivePageRow[]
    overview: ArchivePageRow[]
    versions: ArchivePageRow[]
    other: ArchivePageRow[]
  }
  aliasesSeen: string[]
}

export interface BrandPilotModel {
  brand: string
  section: string
  vehicles: CanonicalVehicle[]
  ignored: ArchiveVehicleMap[]
}

function normUrl(url: string): string {
  try {
    const u = new URL(url)
    u.hash = ''
    return u.toString().replace(/\/$/, '')
  } catch {
    return url.replace(/#.*$/, '').replace(/\/$/, '')
  }
}

function dedupePages(pages: ArchivePageRow[]): ArchivePageRow[] {
  const seen = new Set<string>()
  const out: ArchivePageRow[] = []
  for (const page of pages) {
    const key = normUrl(page.url)
    if (seen.has(key)) continue
    seen.add(key)
    out.push(page)
  }
  return out
}

function isIgnoredUrl(url: string, profile: BrandProfile): boolean {
  return profile.ignoreAsModel.some((rule) => {
    if (rule.startsWith('/')) return normUrl(url).includes(rule)
    if (rule.includes('/')) return normUrl(url).includes(rule)
    return false
  })
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function slugifyBrand(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function isIgnoredVehicleKey(vehicleKey: string, profile: BrandProfile): boolean {
  return profile.ignoreAsModel.includes(vehicleKey)
}

export function applyBrandProfile(brand: ArchiveBrandMap, profile: BrandProfile): BrandPilotModel[] {
  const out: BrandPilotModel[] = []
  for (const section of brand.sections) {
    if (!profile.modelSections.includes(section.section)) continue
    out.push(applyToSection(section, profile, brand.brand))
  }
  return out
}

function applyToSection(section: ArchiveSectionMap, profile: BrandProfile, brand: string): BrandPilotModel {
  const byCanonical = new Map<string, CanonicalVehicle>()
  const ignored: ArchiveVehicleMap[] = []

  const aliasToCanonical = new Map<string, string>()
  for (const a of profile.aliases) {
    aliasToCanonical.set(a.canonical, a.canonical)
    for (const al of a.aliases) aliasToCanonical.set(al, a.canonical)
  }

  const ensure = (canonical: string): CanonicalVehicle => {
    let v = byCanonical.get(canonical)
    if (!v) {
      const def = profile.aliases.find((a) => a.canonical === canonical)
      v = {
        key: canonical,
        standvirtual: def?.standvirtual ?? [],
        note: def?.note,
        inTree: false,
        pages: [],
        sources: { specifications: [], overview: [], versions: [], other: [] },
        aliasesSeen: [],
      }
      byCanonical.set(canonical, v)
    }
    return v
  }

  for (const vehicle of section.vehicles) {
    if (isIgnoredVehicleKey(vehicle.key, profile)) {
      ignored.push(vehicle)
      continue
    }
    const keptPages = vehicle.pages.filter((p) => !isIgnoredUrl(p.url, profile))
    const droppedPages = vehicle.pages.filter((p) => isIgnoredUrl(p.url, profile))
    if (keptPages.length === 0 && droppedPages.length > 0) {
      ignored.push(vehicle)
      continue
    }
    const canonical = aliasToCanonical.get(vehicle.key) ?? vehicle.key
    const target = ensure(canonical)
    if (!target.aliasesSeen.includes(vehicle.key)) target.aliasesSeen.push(vehicle.key)
    if (vehicle.inTree) target.inTree = true
    target.pages.push(...keptPages)
  }

  // incluir órfãs que pertençam a aliases conhecidas
  const brandSlug = slugifyBrand(profile.brand)
  const sectionPattern = [...new Set(profile.modelSections.filter(Boolean))]
    .map((s) => escapeRegExp(s))
    .join('|')
  const brandPrefix = brandSlug ? `(?:${escapeRegExp(brandSlug)}-)?` : ''
  const orphanRe = sectionPattern
    ? new RegExp(
        `/(?:${sectionPattern})/${brandPrefix}([^/?#]+?)(?:/(?:especificacoes|especificacoes-tecnicas|specifications|dados-tecnicos|ficha-tecnica))?(?:\\.html?)?(?:/|\\?|#|$)`,
        'i',
      )
    : null

  for (const orphan of section.orphanPages) {
    if (isIgnoredUrl(orphan.url, profile)) continue
    if (!orphanRe) continue
    // tentar extrair chave pelo url (já vem agrupada pelo mapa, mas órfão pode ser um veículo conhecido)
    const m = orphan.url.match(orphanRe)
    if (!m) continue
    const raw = m[1].toLowerCase().replace(/\.html?$/i, '')
    const canonical =
      aliasToCanonical.get(raw) ??
      (brandSlug ? aliasToCanonical.get(`${brandSlug}-${raw}`) : undefined)
    if (!canonical) continue
    const target = ensure(canonical)
    const existing = target.pages.some((p) => normUrl(p.url) === normUrl(orphan.url))
    if (!existing) target.pages.push(orphan)
  }

  const vehicles = [...byCanonical.values()].map((v) => {
    const pages = dedupePages(v.pages)
    const specs = pages.filter((p) => p.type === 'specifications')
    const overview = pages.filter((p) => p.type === 'overview')
    const versions = pages.filter((p) => p.type === 'versions')
    const other = pages.filter((p) => !['specifications', 'overview', 'versions'].includes(p.type))
    return {
      ...v,
      pages,
      sources: { specifications: specs, overview, versions, other },
      aliasesSeen: [...v.aliasesSeen].sort(),
    }
  }).sort((a, b) => a.key.localeCompare(b.key))

  return { brand, section: section.section, vehicles, ignored }
}
