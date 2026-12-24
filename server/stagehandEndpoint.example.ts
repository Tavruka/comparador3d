/**
 * Exemplo de endpoint Node/Express para a pesquisa avançada (Stagehand).
 * Não faz parte do build do frontend: corre num processo Node à parte.
 *
 * Configuração:
 *   npm i express
 *   .env: OPENCODE_API_KEY=...   (ou GROQ_API_KEY=... para /api/chat)
 *
 * O browser é local (Chromium/Playwright), por isso NÃO precisas de
 * BROWSERBASE_API_KEY. O LLM por omissão é o OpenCode Zen
 * (https://opencode.ai/zen/v1, modelo subq-savant-1.4-free); se GROQ_API_KEY
 * estiver definida, o chat usa o Groq.
 *
 * Arranque (Node 22+ com tipos):
 *   npx playwright install chromium   (uma vez)
 *   npm run server
 */
import express from 'express'
import { chatWithLlm } from '../src/services/vehicle/llmClient'
import { scrapeVehicleDetails } from '../src/services/vehicle/stagehandScraper'
import { VehicleServiceError } from '../src/services/vehicle/types'
import { isAllowedSource } from './allowedSources'

const app = express()
app.use(express.json())
const PORT = Number(process.env.PORT ?? 3001)

/**
 * Chat do consultor automóvel.
 * Body: { prompt: string, model?: string }
 * Usa Groq se GROQ_API_KEY existir; senão cai no OpenCode Zen/Ollama do llmClient.
 */
const chatHits = new Map<string, { day: string; dayCount: number; recent: number[] }>()
const CHAT_LIMIT_PER_MIN = Number(process.env.CHAT_LIMIT_PER_MIN ?? 5)
const CHAT_LIMIT_PER_DAY = Number(process.env.CHAT_LIMIT_PER_DAY ?? 30)

function allowChatRequest(ip: string): { ok: true } | { ok: false; error: string } {
  const now = Date.now()
  const day = new Date().toISOString().slice(0, 10)
  const prev = chatHits.get(ip)
  const recent = (prev?.recent ?? []).filter((t) => now - t < 60_000)
  const dayCount = prev?.day === day ? prev.dayCount : 0

  if (recent.length >= CHAT_LIMIT_PER_MIN) {
    return { ok: false, error: `Limite de ${CHAT_LIMIT_PER_MIN} perguntas de IA por minuto atingido.` }
  }
  if (dayCount >= CHAT_LIMIT_PER_DAY) {
    return { ok: false, error: `Limite diário de ${CHAT_LIMIT_PER_DAY} perguntas de IA atingido.` }
  }
  chatHits.set(ip, { day, dayCount: dayCount + 1, recent: [...recent, now] })
  return { ok: true }
}

app.post('/api/chat', async (req, res) => {
  const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : ''
  if (!prompt) {
    res.status(400).json({ error: 'Falta o campo prompt.' })
    return
  }

  const limit = allowChatRequest(req.ip || 'local')
  if (!limit.ok) {
    res.status(429).json({ error: limit.error })
    return
  }

  const groqKey = process.env.GROQ_API_KEY
  const llm = groqKey
    ? {
        baseUrl: 'https://api.groq.com/openai/v1',
        apiKey: groqKey,
        model: (typeof req.body?.model === 'string' && req.body.model) || process.env.GROQ_MODEL || 'openai/gpt-oss-20b',
      }
    : undefined

  try {
    const text = await chatWithLlm(
      [
        {
          role: 'system',
          content:
            'És um consultor automóvel para o mercado português. Responde em português, no máximo 3 frases objetivas.',
        },
        { role: 'user', content: prompt },
      ],
      llm,
    )
    res.json({ text })
  } catch (error) {
    res.status(502).json({ error: error instanceof Error ? error.message : 'Falha na IA.' })
  }
})

app.get('/api/vehicles/scrape', async (req, res) => {
  const rawQuery = req.query.q
  const rawUrl = req.query.url
  const query = typeof rawQuery === 'string' ? rawQuery.trim() : ''
  const sourceUrl = typeof rawUrl === 'string' ? rawUrl.trim() : ''

  if (query.length < 2 || query.length > 120) {
    res.status(400).json({ error: 'Usa ?q= com 2 a 120 caracteres (ex: ?q=BYD%20Seal).' })
    return
  }
  if (!/^https?:\/\//i.test(sourceUrl)) {
    res.status(400).json({
      error: 'Usa ?url= com a página HTTPS oficial do fabricante/importador.',
    })
    return
  }
  if (!isAllowedSource(sourceUrl)) {
    res.status(400).json({ error: 'Só aceito páginas HTTPS dos fabricantes e importadores autorizados.' })
    return
  }

  const extractor =
    req.query.extractor === 'llm' || req.query.extractor === 'text' ? req.query.extractor : 'auto'

  try {
    const vehicle = await scrapeVehicleDetails(query, {
      sourceUrl,
      headless: true,
      timeoutMs: 90_000,
      extractor,
      trimPage: req.query.trim === '1',
      // LLM por omissão: OpenCode Zen (OPENCODE_API_KEY).
      // Para Ollama local: llm: { baseUrl: 'http://localhost:11434/v1', model: 'llama3.1' }
    })
    res.json({ vehicle })
  } catch (error) {
    const message =
      error instanceof VehicleServiceError ? error.message : 'Falha inesperada na extração.'
    res.status(502).json({ error: message })
  }
})

app.listen(PORT, '127.0.0.1', () => {
  console.log(`API pronta em http://localhost:${PORT}`)
  console.log(`- POST /api/chat`)
  console.log(`- GET  /api/vehicles/scrape?q=BYD%20Seal&url=https%3A%2F%2Fwww.byd-auto.pt%2Fmodelos%2Fbyd-seal`)
})
