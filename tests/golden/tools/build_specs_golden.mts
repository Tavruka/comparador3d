/**
 * Regenera o golden de fichas reais (`tests/golden/specs/`) a partir do arquivo local.
 *
 *   npx tsx tests/golden/tools/build_specs_golden.mts
 *
 * Requer `.cache/text-analysis.json` e `.cache/vehicle-text/*.txt` (arquivo do
 * crawler, ignorado pelo git). Só é preciso voltar a correr se as fixtures
 * mudarem; o resultado esperado é o `parseSpecs` atual e os testes comparam-no
 * com o `manifest.json`. Se uma página já não estiver na análise, mantém o
 * texto atual da fixture.
 */
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseSpecs } from '../../../src/lib/parseSpecs.ts'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../..')
const CACHE = join(ROOT, '.cache')
const OUT_DIR = join(ROOT, 'tests', 'golden', 'specs')
const MANIFEST = join(OUT_DIR, 'manifest.json')

interface AnalysisRow {
  url: string
  file: string
  specs: Record<string, unknown>
  warnings: string[]
}

interface Fixture {
  slug: string
  file: string
  url: string
  note: string
  archivedAt: string
}

const previous = JSON.parse(readFileSync(MANIFEST, 'utf8')) as {
  description: string
  fixtures: Fixture[]
}
const analysis: AnalysisRow[] = JSON.parse(readFileSync(join(CACHE, 'text-analysis.json'), 'utf8'))
mkdirSync(OUT_DIR, { recursive: true })

const manifest = {
  description: previous.description,
  generatedAt: new Date().toISOString(),
  fixtures: [] as Array<Record<string, unknown>>,
}

for (const item of previous.fixtures) {
  const row = analysis.find((entry) => entry.url === item.url)
  const destination = join(OUT_DIR, item.file || `${item.slug}.txt`)
  const source = row?.file && row.file !== destination ? row.file : destination
  const raw = readFileSync(source)
  if (resolve(source) !== resolve(destination)) writeFileSync(destination, raw)
  const text = raw.toString('utf8')
  const archivedAt = row
    ? new Date(statSync(row.file).mtimeMs).toISOString()
    : (item.archivedAt ?? new Date().toISOString())
  const { specs, warnings } = parseSpecs(text)
  manifest.fixtures.push({
    slug: item.slug,
    file: basename(destination),
    url: item.url,
    note: item.note,
    bytes: statSync(destination).size,
    archivedAt,
    sha256: createHash('sha256').update(raw).digest('hex'),
    expected: { specs, warnings },
  })
}

writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + '\n', 'utf8')
for (const fixture of manifest.fixtures) {
  console.log(String(fixture.bytes).padStart(6), String(fixture.slug).padEnd(22), JSON.stringify(fixture.expected))
}
