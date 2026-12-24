import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  cacheGetText,
  cacheSet,
  cacheSetText,
  configurePersistentCache,
} from '../src/services/vehicle/persistentCache.ts'

test('texto bruto fica em ficheiro próprio, fora do JSON da cache', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'vehicle-cache-'))
  try {
    configurePersistentCache(join(directory, 'vehicle-data.json'))

    const file = await cacheSetText('https://exemplo.pt/modelo', 'texto completo da página')
    assert.match(file, /vehicle-text/)
    assert.equal(await cacheGetText('https://exemplo.pt/modelo'), 'texto completo da página')
    assert.equal(await cacheGetText('https://exemplo.pt/inexistente'), null)

    await cacheSet('chave', { ok: true })
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})
