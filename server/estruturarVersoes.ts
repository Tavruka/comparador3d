/**
 * Estrutura as versões a partir do texto oficial já arquivado.
 *
 *   npm run dados:versoes
 *
 * Não abre sites e não publica no catálogo. Intervalos WLTP ficam intervalos.
 */
import { readFile, writeFile } from 'node:fs/promises'
import {
  formatVersionMeasure,
  parseArchivedVersionSpecs,
  type ArchivedVersionSpecs,
} from '../src/services/vehicle/versionSpecs.ts'
import type { SiteTreeFile } from '../src/services/vehicle/siteTree.ts'

const TREE = '.cache/site-tree.json'
const TEXT_INDEX = '.cache/vehicle-text/index.ndjson'
const OUT = '.cache/version-specs.json'
const OUT_MD = '.cache/version-specs.md'

interface VersionRow extends ArchivedVersionSpecs {
  brand: string
  modelKey: string
  sourceUrl: string
}

async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    return JSON.parse(await readFile(file, 'utf8')) as T
  } catch {
    return fallback
  }
}

async function readArchives(): Promise<Array<{ url: string; text: string }>> {
  let raw = ''
  try {
    raw = await readFile(TEXT_INDEX, 'utf8')
  } catch {
    return []
  }
  const latest = new Map<string, string>()
  for (const line of raw.split('\n')) {
    if (!line.trim()) continue
    try {
      const entry = JSON.parse(line) as { url?: string; file?: string }
      if (entry.url && entry.file) latest.set(entry.url, entry.file)
    } catch {
      // Linha truncada: ignora.
    }
  }
  const archives: Array<{ url: string; text: string }> = []
  for (const [url, file] of latest) {
    try {
      archives.push({ url, text: await readFile(file, 'utf8') })
    } catch {
      // Texto já apagado: ignora.
    }
  }
  return archives
}

function urlsMatch(a: string, b: string): boolean {
  const left = a.replace(/\/$/, '').toLowerCase()
  const right = b.replace(/\/$/, '').toLowerCase()
  return left === right || left.startsWith(`${right}/`) || right.startsWith(`${left}/`)
}

const tree = await readJson<SiteTreeFile>(TREE, { schemaVersion: 1, generatedAt: '', brands: [] })
const archives = await readArchives()
const rows: VersionRow[] = []
const seen = new Set<string>()

for (const archive of archives) {
  for (const brand of tree.brands) {
    for (const model of brand.models) {
      const specPages = [
        model.specificationsUrl,
        ...model.pages.filter((page) => page.role === 'specifications').map((page) => page.url),
      ].filter((url): url is string => Boolean(url))
      const belongs = specPages.some((url) => urlsMatch(archive.url, url))
      if (!belongs) continue
      for (const specs of parseArchivedVersionSpecs(archive.text, { brand: brand.brand })) {
        const family = model.key.replace(/-/g, ' ')
        if (specs.versionName.toLowerCase() === family || specs.versionName.toLowerCase() === model.name.toLowerCase()) continue
        if (specs.powerHp == null && specs.lengthMm == null) continue
        const key = `${brand.brand}|${model.key}|${specs.versionName}`.toLowerCase()
        if (seen.has(key)) continue
        seen.add(key)
        rows.push({
          ...specs,
          brand: brand.brand,
          modelKey: model.key,
          sourceUrl: archive.url,
        })
      }
    }
  }
}

rows.sort((a, b) => `${a.brand} ${a.modelKey} ${a.versionName}`.localeCompare(`${b.brand} ${b.modelKey} ${b.versionName}`, 'pt'))

const summary = {
  generatedAt: new Date().toISOString(),
  versions: rows.length,
  withPower: rows.filter((row) => row.powerHp != null).length,
  withDims: rows.filter((row) => row.lengthMm != null && row.widthMm != null && row.heightMm != null).length,
  rangeIntervals: rows.filter((row) => row.rangeWltpKm?.interval).length,
  byBrand: Object.fromEntries(
    [...new Set(rows.map((row) => row.brand))].map((brand) => [brand, rows.filter((row) => row.brand === brand).length]),
  ),
}

await writeFile(OUT, JSON.stringify({ schemaVersion: 1, summary, versions: rows }, null, 2) + '\n', 'utf8')

const lines = [
  '# Versões lidas no texto oficial arquivado',
  '',
  'Uso interno. Não entra no catálogo público.',
  '',
  `- Versões: ${summary.versions}`,
  `- Com potência: ${summary.withPower}`,
  `- Com comprimento/largura/altura: ${summary.withDims}`,
  `- Autonomia WLTP em intervalo: ${summary.rangeIntervals}`,
  '',
]
for (const row of rows) {
  const bits = [
    row.powerHp != null ? `${row.powerHp} cv` : null,
    row.lengthMm != null ? `${row.lengthMm} mm` : null,
    formatVersionMeasure(row.rangeWltpKm),
    formatVersionMeasure(row.consumption),
  ].filter(Boolean)
  lines.push(`- ${row.brand} ${row.modelKey} · ${row.versionName}${bits.length ? ` · ${bits.join(' · ')}` : ''}`)
}
await writeFile(OUT_MD, `${lines.join('\n')}\n`, 'utf8')

console.log(
  `${OUT}: ${summary.versions} versões · ${summary.withPower} com potência · ${summary.withDims} com medidas · ${summary.rangeIntervals} com autonomia em intervalo`,
)
