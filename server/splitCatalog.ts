/**
 * Divide o catálogo plano em ficheiros organizados por
 * marca -> família -> modelo específico -> variantes.
 *
 *   npm run dividir
 *
 * Saída: public/data/catalogo/
 *   index.json                         marcas
 *   bmw/index.json                     famílias da marca
 *   bmw/i4/index.json                  modelos da família
 *   bmw/i4/edrive40.json               carro específico + variantes
 */
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { CatalogEntry } from '../src/lib/catalog'
import { slugify } from '../src/services/vehicle/normalizer'

const INPUT = process.env.INPUT ?? 'public/data/veiculos.json'
const OUT = process.env.OUT ?? 'public/data/catalogo'
const ANALYSIS = process.env.ANALYSIS ?? '.cache/text-analysis.json'

const entries: CatalogEntry[] = JSON.parse(await readFile(INPUT, 'utf8'))

interface TextSpecs {
  potencias_cv?: number[]
  precos_eur?: number[]
  equipamento?: string[]
}
const analysis: Array<{ url: string; specs: TextSpecs }> = await readFile(ANALYSIS, 'utf8')
  .then(JSON.parse)
  .catch(() => [])
// Uma página pode descrever várias versões: junta-as pelo URL do veículo.
const specsByUrl = new Map(analysis.map((item) => [item.url, item.specs]))

/**
 * "Tesla Model 3" -> família "Model 3";
 * "BMW i4 eDrive40" -> família "i4", versão "eDrive40";
 * "Peugeot 208 Hybrid 100" -> família "208", versão "Hybrid 100".
 */
function splitModel(model: string): { family: string; version: string } {
  const words = model.replace(/\s+/g, ' ').trim().split(' ')
  const familyWords = words.length > 1 && /^\d+$/.test(words[1]) ? 2 : 1
  return {
    family: words.slice(0, familyWords).join(' '),
    version: words.slice(familyWords).join(' '),
  }
}

const GENERIC_SEGMENTS = new Set([
  'pt', 'pt-pt', 'pt_pt', 'en', 'gb', 'www', 'all-models', 'modelos', 'models',
  'gama', 'range', 'showroom', 'carros', 'cars', 'veiculos', 'vehicles', 'novo',
  'new', 'catalogo', 'catalog',
])

/**
 * Hierarquia tal como o fabricante a publica no URL:
 * /pt/all-models/bmw-i/i4/bmw-i4-gran-coupe.html -> ["bmw-i", "i4", "bmw-i4-gran-coupe"].
 */
function hierarchyFromUrl(sourceUrl?: string): string[] {
  if (!sourceUrl) return []
  try {
    return new URL(sourceUrl).pathname
      .split('/')
      .filter(Boolean)
      .map((segment) =>
        decodeURIComponent(segment)
          .replace(/\.(html?|php|aspx?)$/i, '')
          .replace(/-\d+$/, ''),
      )
      .filter((segment) => segment && !GENERIC_SEGMENTS.has(segment.toLowerCase()))
  } catch {
    return []
  }
}

type Variant = CatalogEntry & { sourcePath: string[] }
type Tree = Map<string, Map<string, Map<string, Variant[]>>>
const tree: Tree = new Map()

for (const entry of entries) {
  const path = hierarchyFromUrl(entry.sourceUrl)
  const { family: textFamily, version } = splitModel(entry.model)

  // Nome do modelo como o fabricante o escreve; o caminho oficial fica
  // guardado em sourcePath para rastrear a estrutura do site.
  const family = textFamily
  const specific = version || 'base'

  const families = tree.get(entry.brand) ?? new Map<string, Map<string, Variant[]>>()
  tree.set(entry.brand, families)
  const models = families.get(family) ?? new Map<string, Variant[]>()
  families.set(family, models)
  models.set(specific, [...(models.get(specific) ?? []), { ...entry, sourcePath: path }])
}

await rm(OUT, { recursive: true, force: true })
await mkdir(OUT, { recursive: true })

const brandIndex: Array<{ brand: string; slug: string; file: string; families: number }> = []

for (const [brand, families] of tree) {
  const brandSlug = slugify(brand)
  const brandDir = join(OUT, brandSlug)
  await mkdir(brandDir, { recursive: true })
  const familyIndex: Array<{ family: string; slug: string; file: string; models: number }> = []

  for (const [family, models] of families) {
    const familySlug = slugify(family)
    const familyDir = join(brandDir, familySlug)
    await mkdir(familyDir, { recursive: true })
    const modelIndex: Array<{ model: string; slug: string; file: string; variants: number }> = []

    for (const [model, variants] of models) {
      const modelSlug = slugify(model) || 'base'
      await writeFile(
        join(familyDir, `${modelSlug}.json`),
        JSON.stringify(
          {
            brand,
            family,
            model,
            variants: variants.map((variant) => {
              const specs = specsByUrl.get(variant.sourceUrl ?? '')
              const powers = specs?.potencias_cv ?? (variant.powerHp != null ? [variant.powerHp] : [])
              const prices = specs?.precos_eur ?? (variant.priceEur != null ? [variant.priceEur] : [])
              // Cada versão mantém a sua potência/preço, sem inventar combinações.
              const versions = Array.from(
                { length: Math.max(powers.length, prices.length) },
                (_, index) => ({ powerHp: powers[index] ?? null, priceEur: prices[index] ?? null }),
              )

              return {
                id: variant.id,
                year: variant.year,
                priceEur: variant.priceEur,
                powerHp: variant.powerHp,
                fuelType: variant.fuelType,
                bodyStyle: variant.bodyStyle,
                weightKg: variant.weightKg ?? null,
                dimensions: variant.dimensions,
                estimated: variant.estimated ?? [],
                versions,
                equipment: specs?.equipamento ?? [],
                sourceUrl: variant.sourceUrl,
                sourcePath: variant.sourcePath,
                updatedAt: variant.updatedAt,
              }
            }),
          },
          null,
          2,
        ),
        'utf8',
      )
      modelIndex.push({ model, slug: modelSlug, file: `${familySlug}/${modelSlug}.json`, variants: variants.length })
    }

    await writeFile(
      join(familyDir, 'index.json'),
      JSON.stringify({ brand, family, models: modelIndex }, null, 2),
      'utf8',
    )
    familyIndex.push({ family, slug: familySlug, file: `${familySlug}/index.json`, models: modelIndex.length })
  }

  await writeFile(
    join(brandDir, 'index.json'),
    JSON.stringify({ brand, families: familyIndex }, null, 2),
    'utf8',
  )
  brandIndex.push({ brand, slug: brandSlug, file: `${brandSlug}/index.json`, families: familyIndex.length })
}

await writeFile(
  join(OUT, 'index.json'),
  JSON.stringify({ generatedAt: new Date().toISOString(), brands: brandIndex }, null, 2),
  'utf8',
)

console.log(`${entries.length} variantes em ${brandIndex.length} marcas -> ${OUT}`)
