/**
 * Combina as duas bases estruturadas num ficheiro novo (sem alterar
 * `data/sources/veiculos.json` nem `data/sources/official.json`).
 *
 * Uso:
 *   npm run dados:merge                       # modo público (respeita BRAND_ACCESS)
 *   npm run dados:merge -- --mode=local       # modo local (junta e valida as 2 fontes)
 *   npm run dados:merge -- --out=data/sources/merged-public.json
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { BRAND_ACCESS, LOCAL_SHOW_ALL_SOURCES } from '../src/config/brandAccess'
import type { CatalogEntry } from '../src/lib/catalog'
import { mergeCatalogs, type MergeMode, type OpenHomologationRecord } from '../src/lib/mergeVehicleSources'

const OFFICIAL = process.env.OFFICIAL ?? 'data/sources/official.json'
const OPEN = process.env.OPEN ?? 'data/sources/rdw.json'

const args = process.argv.slice(2)
const modeArg = args.find((a) => a.startsWith('--mode='))?.slice('--mode='.length)
const mode: MergeMode =
  modeArg === 'local' ? 'local' : modeArg === 'public' ? 'public' : LOCAL_SHOW_ALL_SOURCES ? 'local' : 'public'
const out =
  args.find((a) => a.startsWith('--out='))?.slice('--out='.length) ??
  (mode === 'local' ? 'data/sources/merged-local.json' : 'data/sources/merged-public.json')

const officialList: CatalogEntry[] = JSON.parse(await readFile(OFFICIAL, 'utf8'))
const openList: OpenHomologationRecord[] = await readFile(OPEN, 'utf8').then(JSON.parse).catch(() => [])

const { entries, notes, skipped } = mergeCatalogs(officialList, openList, { mode, access: BRAND_ACCESS })

await mkdir(dirname(out), { recursive: true })
await writeFile(out, JSON.stringify(entries, null, 2) + '\n', 'utf8')

const verifiedCount = entries.reduce(
  (sum, e) => sum + Object.values(e.verification ?? {}).filter((s) => s === 'verified').length,
  0,
)
const totalDims = entries.length * 4
console.log(`Modo: ${mode} | Carros: ${entries.length}/${officialList.length} | Ignorados (sem fonte aberta): ${skipped.length}`)
console.log(`Medidas verificadas (cruzamento ≤10 mm): ${verifiedCount}/${totalDims}`)
for (const note of notes) {
  if (note.kind === 'open_only' || note.kind === 'authorized') continue
  console.log(`  [${note.kind}] ${note.id}: ${note.detail}`)
}
console.log(`Gravado: ${out}`)
