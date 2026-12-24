/**
 * Cache persistente em JSON para a camada de veículos (Node-only).
 *
 * Evita repetir browser e chamadas ao modelo entre execuções: as fichas já
 * extraídas ficam em `.cache/vehicle-data.json` (ignorado pelo git).
 * Escritas são serializadas e entradas antigas são removidas.
 */

import { createHash } from 'node:crypto'
import { appendFile, mkdir, readFile, readdir, stat, unlink, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'

interface CacheEntry {
  at: number
  value: unknown
}

type CacheStore = Record<string, CacheEntry>

const DEFAULT_FILE = '.cache/vehicle-data.json'
/** Entradas mais velhas do que isto são descartadas na escrita seguinte. */
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000

let cacheFile = DEFAULT_FILE
let store: CacheStore | null = null
let pendingWrite: Promise<void> = Promise.resolve()
let prunedTexts = false
let textIndex: Map<string, string> | null = null

/** Muda o ficheiro de cache (útil em testes). Limpa a cópia em memória. */
export function configurePersistentCache(file: string): void {
  cacheFile = file
  store = null
  prunedTexts = false
  textIndex = null
}

/** Textos brutos ficam ao lado do JSON, em ficheiros individuais. */
function textDirectory(): string {
  return join(dirname(cacheFile), 'vehicle-text')
}

/** Formato antigo (só hash), mantido para leitura. */
function legacyTextPath(key: string): string {
  const hash = createHash('sha1').update(key).digest('hex')
  return join(textDirectory(), `${hash}.txt`)
}

/** Índice append-only: uma linha por texto guardado, nunca se perde. */
function textIndexFile(): string {
  return join(textDirectory(), 'index.ndjson')
}

/** Nome legível: dominio-caminho-hash.txt. */
function textFileName(key: string): string {
  const hash = createHash('sha1').update(key).digest('hex').slice(0, 10)
  let slug = 'pagina'
  try {
    const url = new URL(key)
    slug =
      `${url.host}${url.pathname}`
        .replace(/[^a-z0-9]+/gi, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 60)
        .toLowerCase() || slug
  } catch {
    // Chave que não é um URL: fica só o hash.
  }
  return `${slug}-${hash}.txt`
}

/** Remove textos com mais de MAX_AGE_MS (uma vez por processo). */
async function pruneTexts(): Promise<void> {
  if (prunedTexts) return
  prunedTexts = true

  try {
    const directory = textDirectory()
    for (const name of await readdir(directory)) {
      const file = join(directory, name)
      const info = await stat(file)
      if (Date.now() - info.mtimeMs > MAX_AGE_MS) await unlink(file)
    }
  } catch {
    // O diretório ainda não existe.
  }
}

/**
 * Guarda texto bruto num ficheiro próprio (fora do JSON da cache) e devolve o
 * caminho. Assim a recolha de texto pode crescer sem reescrever o JSON inteiro.
 */
export async function cacheSetText(key: string, text: string): Promise<string> {
  const file = join(textDirectory(), textFileName(key))
  await mkdir(dirname(file), { recursive: true })
  await pruneTexts()
  await writeFile(file, text, 'utf8')

  // Registo de proveniência: quando, de que URL e para que ficheiro.
  await appendFile(
    textIndexFile(),
    `${JSON.stringify({ at: Date.now(), url: key, file, chars: text.length })}\n`,
    'utf8',
  )
  textIndex?.set(key, file)
  return file
}

async function loadTextIndex(): Promise<Map<string, string>> {
  if (textIndex) return textIndex
  textIndex = new Map()

  try {
    const raw = await readFile(textIndexFile(), 'utf8')
    for (const line of raw.split('\n')) {
      if (!line.trim()) continue
      try {
        const entry = JSON.parse(line) as { url?: string; file?: string }
        if (entry.url && entry.file) textIndex.set(entry.url, entry.file) // a última linha ganha
      } catch {
        // Linha truncada: ignora.
      }
    }
  } catch {
    // Ainda não há índice.
  }
  return textIndex
}

/** Lê o texto guardado para uma chave (via índice), ou null. */
export async function cacheGetText(key: string): Promise<string | null> {
  const index = await loadTextIndex()
  const file = index.get(key)

  for (const candidate of [file, legacyTextPath(key)]) {
    if (!candidate) continue
    try {
      return await readFile(candidate, 'utf8')
    } catch {
      // Tenta o formato antigo.
    }
  }
  return null
}

async function load(): Promise<CacheStore> {
  if (store) return store

  try {
    const parsed: unknown = JSON.parse(await readFile(cacheFile, 'utf8'))
    store = parsed && typeof parsed === 'object' ? (parsed as CacheStore) : {}
  } catch {
    // Ficheiro inexistente ou corrompido: começa vazio.
    store = {}
  }
  return store
}

/** Devolve o valor se existir e estiver dentro do TTL; senão null. */
export async function cacheGet<T>(key: string, ttlMs: number): Promise<T | null> {
  const data = await load()
  const entry = data[key]
  if (!entry) return null
  if (Date.now() - entry.at > ttlMs) {
    delete data[key]
    return null
  }
  return entry.value as T
}

/** Guarda um valor e persiste o ficheiro (escrita serializada). */
export async function cacheSet<T>(key: string, value: T): Promise<void> {
  const data = await load()
  data[key] = { at: Date.now(), value }

  const oldest = Date.now() - MAX_AGE_MS
  for (const [entryKey, entry] of Object.entries(data)) {
    if (entry.at < oldest) delete data[entryKey]
  }

  const snapshot = JSON.stringify(data)
  pendingWrite = pendingWrite
    .catch(() => undefined)
    .then(async () => {
      await mkdir(dirname(cacheFile), { recursive: true })
      await writeFile(cacheFile, snapshot, 'utf8')
    })
  await pendingWrite
}

/** Apaga uma entrada específica. */
export async function cacheDelete(key: string): Promise<void> {
  const data = await load()
  delete data[key]
}

/** Esvazia a cache em memória e no disco. */
export async function cacheClear(): Promise<void> {
  store = {}
  pendingWrite = pendingWrite
    .catch(() => undefined)
    .then(async () => {
      await mkdir(dirname(cacheFile), { recursive: true })
      await writeFile(cacheFile, '{}', 'utf8')
    })
  await pendingWrite
}
