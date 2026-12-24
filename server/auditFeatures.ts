import { readFileSync, existsSync } from 'node:fs'
import { extractCanonicalFeatures } from '../src/lib/extractFeatures.ts'

const analysis = JSON.parse(readFileSync('.cache/text-analysis.json', 'utf8'))
const counts: Record<string, number> = {}
let withAny = 0
for (const entry of analysis) {
  if (!existsSync(entry.file)) continue
  const feats = extractCanonicalFeatures(readFileSync(entry.file, 'utf8'))
  if (feats.length) withAny++
  for (const f of feats) counts[f] = (counts[f] ?? 0) + 1
}
console.log('Páginas com >=1 feature canónica:', withAny, '/', analysis.length)
for (const [k, v] of Object.entries(counts).sort((a, b) => b[1] - a[1])) {
  console.log(' ', k.padEnd(22), v)
}
