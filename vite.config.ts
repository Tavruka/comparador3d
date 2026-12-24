import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/** Só em `vite dev` com `LOCAL_CATALOG=1`: serve `merged-local.json` sem o copiar para `public/` nem `dist/`. */
function localCatalogPlugin(): Plugin {
  const localFile = resolve('data/sources/merged-local.json')
  return {
    name: 'local-catalog-dev',
    configureServer(server) {
      server.middlewares.use('/__local/catalog', (_req, res) => {
        if (process.env.LOCAL_CATALOG === '1' && existsSync(localFile)) {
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
  plugins: [react(), tailwindcss(), localCatalogPlugin()],
  define: {
    'import.meta.env.VITE_LOCAL_CATALOG': JSON.stringify(process.env.LOCAL_CATALOG === '1'),
  },
  // Permite que o frontend use localmente a pesquisa oficial e o consultor.
  server: { proxy: { '/api': 'http://127.0.0.1:3001' } },
  // O three.js é grande por natureza; evita o aviso de chunk no build.
  build: { chunkSizeWarningLimit: 1500 },
})
