import { existsSync, readFileSync, readdirSync, rmdirSync, rmSync, unlinkSync } from 'node:fs'
import { dirname, resolve, sep } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

function pruneEmptyParents(startDir: string, stopRoot: string) {
  let dir = resolve(startDir)
  const root = resolve(stopRoot)
  while (dir !== root && dir.startsWith(root + sep)) {
    if (!existsSync(dir)) {
      dir = dirname(dir)
      continue
    }
    if (readdirSync(dir).length > 0) break
    rmdirSync(dir)
    dir = dirname(dir)
  }
}

/**
 * `devOnly` fica em `public/` para `vite dev`, mas o Vite copia `public/` inteiro para `dist/`.
 * No build de produção remove o GLB e os sprites dessas entradas (ex.: iX3 sem licença).
 */
function excludeDevOnlyPublicAssetsPlugin(): Plugin {
  let root = process.cwd()
  let outDir = resolve(root, 'dist')
  return {
    name: 'exclude-dev-only-public-assets',
    apply: 'build',
    configResolved(config) {
      root = config.root
      outDir = resolve(config.root, config.build.outDir)
    },
    closeBundle() {
      const manifestPath = resolve(root, 'data/models.json')
      if (!existsSync(manifestPath)) return
      const raw = JSON.parse(readFileSync(manifestPath, 'utf8')) as {
        models?: Array<{ devOnly?: boolean; path?: string; sprites?: { dir?: string } }>
      }
      const modelsRoot = resolve(outDir, 'models')
      const spritesRoot = resolve(outDir, 'sprites')
      for (const model of raw.models ?? []) {
        if (!model.devOnly) continue
        if (typeof model.path === 'string' && model.path) {
          const glb = resolve(outDir, model.path.replace(/^\/+/, ''))
          if (existsSync(glb)) {
            unlinkSync(glb)
            pruneEmptyParents(dirname(glb), modelsRoot)
          }
        }
        const spriteDir = model.sprites?.dir
        if (typeof spriteDir === 'string' && spriteDir) {
          const dir = resolve(outDir, spriteDir.replace(/^\/+/, ''))
          if (existsSync(dir)) {
            rmSync(dir, { recursive: true, force: true })
            pruneEmptyParents(dirname(dir), spritesRoot)
          }
        }
      }
    },
  }
}

/** Em `vite dev` serve `merged-local.json` com o URL da página, só para verificação local. */
function localCatalogPlugin(): Plugin {
  const localFile = resolve('data/sources/merged-local.json')
  return {
    name: 'local-catalog-dev',
    configureServer(server) {
      server.middlewares.use('/__local/catalog', (_req, res) => {
        if (existsSync(localFile)) {
          res.setHeader('Content-Type', 'application/json; charset=utf-8')
          res.setHeader('Cache-Control', 'no-store')
          res.end(readFileSync(localFile, 'utf8'))
          return
        }
        res.statusCode = 404
        res.end()
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), localCatalogPlugin(), excludeDevOnlyPublicAssetsPlugin()],
  // Permite que o frontend use localmente a pesquisa oficial e o consultor.
  server: { proxy: { '/api': 'http://127.0.0.1:3001' } },
  // O three.js é grande por natureza; evita o aviso de chunk no build.
  build: { chunkSizeWarningLimit: 1500 },
})
