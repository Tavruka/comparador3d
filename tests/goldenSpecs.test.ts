import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { parseSpecs } from '../src/lib/parseSpecs.ts'

interface GoldenFixture {
  slug: string
  file: string
  url: string
  note: string
  bytes: number
  archivedAt: string
  sha256: string
  expected: { specs: Record<string, unknown>; warnings: string[] }
}

interface GoldenManifest {
  description: string
  generatedAt: string
  fixtures: GoldenFixture[]
}

const manifest = JSON.parse(
  readFileSync(new URL('./golden/specs/manifest.json', import.meta.url), 'utf8'),
) as GoldenManifest

test('golden de fichas: manifesto tem os casos reais e proveniência', () => {
  assert.ok(manifest.fixtures.length >= 5, 'poucos casos golden')
  const slugs = new Set(manifest.fixtures.map((fixture) => fixture.slug))
  assert.equal(slugs.size, manifest.fixtures.length, 'slugs repetidos')
  for (const fixture of manifest.fixtures) {
    assert.match(fixture.url, /^https:\/\//, `${fixture.slug}: URL em falta`)
    assert.match(fixture.sha256, /^[0-9a-f]{64}$/, `${fixture.slug}: sha256 inválido`)
    assert.ok(fixture.bytes > 1000, `${fixture.slug}: fixture suspeitamente pequena`)
  }
})

for (const fixture of manifest.fixtures) {
  test(`golden de ficha real: ${fixture.slug}`, () => {
    const bytes = readFileSync(new URL(`./golden/specs/${fixture.file}`, import.meta.url))
    assert.equal(bytes.length, fixture.bytes, `${fixture.slug}: tamanho mudou`)
    assert.equal(
      createHash('sha256').update(bytes).digest('hex'),
      fixture.sha256,
      `${fixture.slug}: sha256 não coincide com o manifesto`,
    )

    const result = parseSpecs(bytes.toString('utf8'))
    // Normaliza undefined/NaN como o JSON do manifesto para comparar o contrato.
    const actual = JSON.parse(JSON.stringify({ specs: result.specs, warnings: result.warnings }))
    assert.deepEqual(actual, fixture.expected, `${fixture.slug}: parseSpecs mudou`)
  })
}
