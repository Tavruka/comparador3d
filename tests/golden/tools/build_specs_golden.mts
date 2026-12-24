/**
 * Regenera o golden de fichas reais (`tests/golden/specs/`) a partir do arquivo local.
 *
 *   npx tsx tests/golden/tools/build_specs_golden.mts
 *
 * Requer `.cache/text-analysis.json` e `.cache/vehicle-text/*.txt` (arquivo do
 * crawler, ignorado pelo git). Só é preciso voltar a correr se as fixtures
 * mudarem; o resultado esperado é o `parseSpecs` atual e os testes comparam-no
 * com o `manifest.json`.
 */
import { copyFileSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseSpecs } from '../../../src/lib/parseSpecs.ts'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../..')
const CACHE = join(ROOT, '.cache')

interface AnalysisRow {
  url: string
  file: string
  specs: Record<string, unknown>
  warnings: string[]
}

const selected: Array<{ base: string; slug: string; note: string }> = [
  { base: 'b1e61506bdb6d700cda5cf4cb890bf4a7c398469.txt', slug: 'bmw-ix3', note: 'BMW iX3: medidas, potência, autonomia e bateria' },
  { base: '0a3262ce7dabcac9645b3ff214db361daebeacdd.txt', slug: 'bmw-ix2', note: 'BMW iX2: medidas e potência' },
  { base: '7470dad2c3d1b9658228999d0970041b34e43d7e.txt', slug: 'bmw-i7', note: 'BMW i7: berlina grande' },
  { base: '6c580bd031c7524310a626e66b4879a70f784d94.txt', slug: 'smart-hashtag-three', note: 'Smart #3: preço, potência, autonomia, bateria e aceleração' },
  { base: '518413eadea959c53670584824266813e287385e.txt', slug: 'bmw-i4-gran-coupe', note: 'BMW i4 Gran Coupé: medidas e potência' },
  { base: '192ce828abd9d8ff18fec84d21b9a276c15271f6.txt', slug: 'mercedes-cla-electric', note: 'Mercedes CLA Elétrica: preço, potência e autonomia' },
  { base: 'ba802cf106c5a8b9f29886a4e6f8ebfef30c8d37.txt', slug: 'mercedes-cla', note: 'Mercedes CLA: preço e potência' },
]

const analysis: AnalysisRow[] = JSON.parse(readFileSync(join(CACHE, 'text-analysis.json'), 'utf8'))
const outDir = join(ROOT, 'tests', 'golden', 'specs')
mkdirSync(outDir, { recursive: true })

const manifest = {
  description:
    'Textos reais arquivados pelo crawler (`.cache/vehicle-text/`) e resultado esperado de `parseSpecs`. ' +
    'Servem para detetar regressões no extrator sem rede nem browser. Proveniência: URL e SHA-256.',
  generatedAt: new Date().toISOString(),
  fixtures: [] as Array<Record<string, unknown>>,
}

for (const item of selected) {
  const row = analysis.find((entry) => basename(entry.file) === item.base)
  if (!row) throw new Error(`Análise não encontrada para ${item.base}`)
  const source = row.file
  const destination = join(outDir, `${item.slug}.txt`)
  copyFileSync(source, destination)
  const text = readFileSync(destination, 'utf8')
  const { specs, warnings } = parseSpecs(text)
  manifest.fixtures.push({
    slug: item.slug,
    file: `${item.slug}.txt`,
    url: row.url,
    note: item.note,
    bytes: statSync(destination).size,
    archivedAt: new Date(statSync(source).mtimeMs).toISOString(),
    sha256: createHash('sha256').update(text, 'utf8').digest('hex'),
    expected: { specs, warnings },
  })
}

writeFileSync(join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8')
for (const fixture of manifest.fixtures) {
  console.log(String(fixture.bytes).padStart(6), String(fixture.slug).padEnd(22), JSON.stringify(fixture.expected))
}
