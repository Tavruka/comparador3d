/**
 * Auditoria 100% offline e só-leitura dos perfis e parsers por marca.
 *
 * Lê `.cache/archive-map.json` e os textos em `.cache/vehicle-text/`, aplica
 * `applyBrandProfile`, corre `parseBrandText` + `vehicleFromText` +
 * `mergeVehicleData` pela ordem `specifications` -> `overview` -> `versions`,
 * e grava o relatório em `.cache/pilots/brand-parsers-audit.json`.
 *
 * NUNCA altera `data/sources/veiculos.json` nem `public/data/veiculos-abertos.json`.
 *
 * Uso:
 *   node --experimental-strip-types server/auditBrandParsers.ts
 *   node --experimental-strip-types server/auditBrandParsers.ts --brand="DS Automobiles"
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import type { ArchiveBrandMap, ArchivePageRow } from '../src/services/vehicle/archiveMap.ts'
import { applyBrandProfile, type CanonicalVehicle } from '../src/services/vehicle/brandProfileApply.ts'
import { parseBrandText, type BrandParseResult } from '../src/services/vehicle/brandParsers.ts'
import { BRAND_PROFILES, type BrandProfile } from '../src/services/vehicle/brandProfiles.ts'
import { mergeVehicleData } from '../src/services/vehicle/mergeVehicleData.ts'
import { foldText } from '../src/services/vehicle/normalizer.ts'
import type { VehicleData } from '../src/services/vehicle/types.ts'
import { vehicleFromText } from '../src/services/vehicle/vehicleFromText.ts'

const ARCHIVE_MAP_PATH = '.cache/archive-map.json'
const REPORT_PATH = '.cache/pilots/brand-parsers-audit.json'

interface ArchiveMapFile {
  brands: ArchiveBrandMap[]
}

interface AuditedModel {
  canonicalKey: string
  section: string
  parsedBrand: string | null
  parsedModel: string | null
  version: string | null
  fuelType: string | null
  fuelFromBrandParser: boolean
  hasRealLWH: boolean
  hasRealWheelbase: boolean
  dimensions: VehicleData['dimensions'] | null
  estimated: string[]
  pagesUsed: string[]
  issues: string[]
}

interface BrandAuditSummary {
  brand: string
  modelSections: string[]
  canonicalModels: number
  ignoredVehicles: number
  orphanPagesInSections: number
  withParsedIdentity: number
  withBrandFuel: number
  withRealLWH: number
  withRealWheelbase: number
  ctaCollisions: string[]
  warnings: string[]
  sampleModels: Array<{
    key: string
    model: string | null
    fuel: string | null
    realLWH: boolean
    realWB: boolean
    dims: VehicleData['dimensions'] | null
  }>
  models: AuditedModel[]
}

const CTA_COLLISION_RE = /\b(descubra|saiba mais|saber mais|pedir proposta|contacte-nos|marque uma visita|book an appointment)\b/i

function parseBrandArg(): string | null {
  const arg = process.argv.find((a) => a.startsWith('--brand='))
  if (!arg) return null
  return arg.slice('--brand='.length).replace(/^["']|["']$/g, '').trim() || null
}

async function readArchivedText(page: ArchivePageRow): Promise<string | null> {
  if (!page.file) return null
  try {
    return await readFile(page.file, 'utf8')
  } catch {
    return null
  }
}

function orderedPages(vehicle: CanonicalVehicle): ArchivePageRow[] {
  return [
    ...vehicle.sources.specifications,
    ...vehicle.sources.overview,
    ...vehicle.sources.versions,
  ]
}

function hasReal(vehicle: VehicleData, fields: Array<'lengthMm' | 'widthMm' | 'heightMm' | 'wheelbaseMm'>): boolean {
  const est = new Set(vehicle.estimated ?? [])
  return fields.every((f) => vehicle.dimensions[f] > 0 && !est.has(f))
}

async function auditVehicle(
  brand: string,
  section: string,
  canonical: CanonicalVehicle,
): Promise<AuditedModel> {
  const pages = orderedPages(canonical)
  const pagesUsed: string[] = []
  const issues: string[] = []
  let bestParsed: BrandParseResult | null = null
  let merged: VehicleData | null = null

  for (const page of pages.slice(0, 8)) {
    const text = await readArchivedText(page)
    if (!text) continue
    const title = text.split(/\r?\n/).map((l) => l.trim()).find(Boolean) ?? ''
    const brandParsed = parseBrandText({ brand, url: page.url, text, title })
    const query = brandParsed?.model
      ? `${brandParsed.brand ?? brand} ${brandParsed.model}`
      : `${brand} ${canonical.key.replace(/-/g, ' ')}`

    const extracted = vehicleFromText(query, text, title, {
      brand: brandParsed?.brand ?? brand,
      model: brandParsed?.model ?? canonical.key.replace(/-/g, ' '),
    })

    // Garantir identidade e combustível do parser por marca (mesmo sem `url` em VehicleTextOptions).
    const candidate: VehicleData = brandParsed
      ? {
          ...extracted.vehicle,
          brand: brandParsed.brand ?? extracted.vehicle.brand,
          model: brandParsed.model ?? extracted.vehicle.model,
          fuelType: brandParsed.fuelType ?? extracted.vehicle.fuelType,
        }
      : extracted.vehicle

    if (!bestParsed && brandParsed) bestParsed = brandParsed
    else if (bestParsed && brandParsed) {
      const prev: BrandParseResult = bestParsed
      bestParsed = {
        ...prev,
        model: prev.model ?? brandParsed.model,
        version: prev.version ?? brandParsed.version,
        fuelType: prev.fuelType ?? brandParsed.fuelType,
      }
    }

    if (!merged) {
      merged = candidate
    } else {
      // `mergeVehicleData(overview, detailed)` dá prioridade ao 2º argumento quando ambos estão no mesmo estado.
      merged = mergeVehicleData(candidate, merged)
    }

    pagesUsed.push(page.url)
    for (const issue of extracted.issues) {
      if (!issues.includes(issue)) issues.push(issue)
    }
  }

  return {
    canonicalKey: canonical.key,
    section,
    parsedBrand: bestParsed?.brand ?? null,
    parsedModel: bestParsed?.model ?? null,
    version: bestParsed?.version ?? null,
    fuelType: bestParsed?.fuelType ?? merged?.fuelType ?? null,
    fuelFromBrandParser: Boolean(bestParsed?.fuelType),
    hasRealLWH: merged ? hasReal(merged, ['lengthMm', 'widthMm', 'heightMm']) : false,
    hasRealWheelbase: merged ? hasReal(merged, ['wheelbaseMm']) : false,
    dimensions: merged?.dimensions ?? null,
    estimated: merged?.estimated ?? [],
    pagesUsed,
    issues: issues.slice(0, 6),
  }
}

async function auditBrand(archiveBrand: ArchiveBrandMap, profile: BrandProfile): Promise<BrandAuditSummary> {
  const pilots = applyBrandProfile(archiveBrand, profile)
  const models: AuditedModel[] = []
  let ignoredVehicles = 0
  let orphanPagesInSections = 0
  const warnings: string[] = []

  for (const sectionName of profile.modelSections) {
    const rawSec = archiveBrand.sections.find((s) => s.section === sectionName)
    if (!rawSec) {
      warnings.push(`Secção configurada não encontrada no arquivo: ${sectionName}`)
      continue
    }
    orphanPagesInSections += rawSec.orphanPages.length
  }

  for (const pilot of pilots) {
    ignoredVehicles += pilot.ignored.length
    for (const canonical of pilot.vehicles) {
      models.push(await auditVehicle(profile.brand, pilot.section, canonical))
    }
  }

  const ctaCollisions = models
    .filter((m) => m.parsedModel && CTA_COLLISION_RE.test(m.parsedModel))
    .map((m) => `${m.canonicalKey}->${m.parsedModel}`)

  if (orphanPagesInSections > 0) {
    const orphanOnlyNote = models.length === 0
      ? `Nenhum veículo agrupado em ${profile.modelSections.join(', ')} (${orphanPagesInSections} páginas órfãs).`
      : `${orphanPagesInSections} páginas órfãs nas secções de modelo.`
    warnings.push(orphanOnlyNote)
  }

  const withParsedIdentity = models.filter((m) => m.parsedModel != null).length
  const withBrandFuel = models.filter((m) => m.fuelFromBrandParser).length
  const withRealLWH = models.filter((m) => m.hasRealLWH).length
  const withRealWheelbase = models.filter((m) => m.hasRealWheelbase).length

  if (withRealLWH === 0 && models.length > 0) {
    warnings.push('Sem dimensões reais C/L/A extraídas do texto arquivado (provável tabela em PDF/JS).')
  }

  return {
    brand: profile.brand,
    modelSections: profile.modelSections,
    canonicalModels: models.length,
    ignoredVehicles,
    orphanPagesInSections,
    withParsedIdentity,
    withBrandFuel,
    withRealLWH,
    withRealWheelbase,
    ctaCollisions,
    warnings,
    sampleModels: models.slice(0, 8).map((m) => ({
      key: m.canonicalKey,
      model: m.parsedModel,
      fuel: m.fuelType,
      realLWH: m.hasRealLWH,
      realWB: m.hasRealWheelbase,
      dims: m.hasRealLWH ? m.dimensions : null,
    })),
    models,
  }
}

async function main(): Promise<void> {
  const brandFilter = parseBrandArg()
  const rawMap = await readFile(ARCHIVE_MAP_PATH, 'utf8')
  const archiveMap = JSON.parse(rawMap) as ArchiveMapFile

  const selectedProfiles = brandFilter
    ? BRAND_PROFILES.filter((p) => foldText(p.brand) === foldText(brandFilter))
    : BRAND_PROFILES

  if (selectedProfiles.length === 0) {
    console.error(`Nenhum perfil encontrado para --brand=${brandFilter}`)
    process.exitCode = 1
    return
  }

  const results: BrandAuditSummary[] = []
  for (const profile of selectedProfiles) {
    const archiveBrand = archiveMap.brands.find((b) => foldText(b.brand) === foldText(profile.brand))
    if (!archiveBrand) {
      results.push({
        brand: profile.brand,
        modelSections: profile.modelSections,
        canonicalModels: 0,
        ignoredVehicles: 0,
        orphanPagesInSections: 0,
        withParsedIdentity: 0,
        withBrandFuel: 0,
        withRealLWH: 0,
        withRealWheelbase: 0,
        ctaCollisions: [],
        warnings: ['Marca não encontrada em .cache/archive-map.json'],
        sampleModels: [],
        models: [],
      })
      continue
    }
    results.push(await auditBrand(archiveBrand, profile))
  }

  await mkdir(dirname(REPORT_PATH), { recursive: true })
  await writeFile(
    REPORT_PATH,
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        filter: brandFilter,
        totals: {
          brands: results.length,
          canonicalModels: results.reduce((sum, r) => sum + r.canonicalModels, 0),
          withParsedIdentity: results.reduce((sum, r) => sum + r.withParsedIdentity, 0),
          withBrandFuel: results.reduce((sum, r) => sum + r.withBrandFuel, 0),
          withRealLWH: results.reduce((sum, r) => sum + r.withRealLWH, 0),
          withRealWheelbase: results.reduce((sum, r) => sum + r.withRealWheelbase, 0),
          ctaCollisions: results.reduce((sum, r) => sum + r.ctaCollisions.length, 0),
        },
        brands: results,
      },
      null,
      2,
    ),
    'utf8',
  )

  console.log('Marca              | Modelos | Ident | Fuel | C/L/A |  EE | Ign | Orfas | CTA')
  console.log('-------------------+---------+-------+------+-------+-----+-----+-------+----')
  for (const r of results) {
    const line = [
      r.brand.padEnd(18),
      String(r.canonicalModels).padStart(7),
      String(r.withParsedIdentity).padStart(5),
      String(r.withBrandFuel).padStart(4),
      String(r.withRealLWH).padStart(5),
      String(r.withRealWheelbase).padStart(3),
      String(r.ignoredVehicles).padStart(3),
      String(r.orphanPagesInSections).padStart(5),
      String(r.ctaCollisions.length).padStart(3),
    ].join(' | ')
    console.log(line)
  }
  console.log(`\nRelatório gravado em ${REPORT_PATH}`)
}

main().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
