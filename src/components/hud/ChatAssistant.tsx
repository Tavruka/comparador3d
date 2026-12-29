/**
 * Consultor automóvel híbrido (painel visual).
 *
 * Camada 1: `processUserQuery` responde localmente (garagem, bagageira,
 * autonomia, potência) sem qualquer pedido de rede.
 * Camada 2: se não houver regra local, `askConsultant` chama o backend
 * (`/api/chat`), que fala com Groq/Gemini/Ollama. As tags devolvidas são
 * convertidas em ações na cena 3D.
 */

import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowUpRight, Loader2, Send, Sparkles, X } from 'lucide-react'
import type { Car } from '../../data/cars'
import type { Slot } from '../../lib/theme'
import { askConsultant } from '../../utils/aiFallback'
import { processUserQuery, type UIAction } from '../../utils/chatRouter'

interface ChatAssistantProps {
  open: boolean
  onClose: () => void
  cars: Car[]
  carA: Car
  carB: Car
  /** Desloca o consultor para a esquerda quando o painel de Dados está aberto. */
  specsOpen?: boolean
  onAction: (action: UIAction) => void
  onLoadCar: (slot: Slot, carId: string) => void
}

const AI_LIMIT_PER_MIN = 5
const AI_LIMIT_PER_DAY = 20
const MAX_QUERY_CHARS = 400
const QUOTA_KEY = 'axis:ai-quota'

interface AiQuotaState {
  day: string
  dayCount: number
  recentTs: number[]
}

const todayIso = () => new Date().toISOString().slice(0, 10)

function readQuota(): AiQuotaState {
  try {
    const raw = localStorage.getItem(QUOTA_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AiQuotaState>
      const day = todayIso()
      const recentTs = Array.isArray(parsed.recentTs)
        ? parsed.recentTs.filter((t): t is number => typeof t === 'number' && Date.now() - t < 60_000)
        : []
      return {
        day,
        dayCount: parsed.day === day && typeof parsed.dayCount === 'number' ? parsed.dayCount : 0,
        recentTs,
      }
    }
  } catch {
    /* armazenamento indisponível */
  }
  return { day: todayIso(), dayCount: 0, recentTs: [] }
}

function saveQuota(state: AiQuotaState): void {
  try {
    localStorage.setItem(QUOTA_KEY, JSON.stringify(state))
  } catch {
    /* armazenamento indisponível */
  }
}

interface Message {
  id: number
  role: 'user' | 'assistant'
  text: string
  suggestedCars?: Car[]
}

const QUICK_QUESTIONS = [
  'Cabe numa garagem?',
  'Comparar bagageiras',
  'Qual tem mais autonomia?',
  'Qual é mais potente?',
]

let nextMessageId = 0

export default function ChatAssistant({
  open,
  onClose,
  cars,
  carA,
  carB,
  specsOpen = false,
  onAction,
  onLoadCar,
}: ChatAssistantProps) {
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState<Message[]>([])
  const [busy, setBusy] = useState(false)
  const [quota, setQuota] = useState<AiQuotaState>(readQuota)
  const listRef = useRef<HTMLUListElement>(null)

  useEffect(() => {
    const list = listRef.current
    if (list) list.scrollTop = list.scrollHeight
  }, [messages, busy])

  const push = useCallback((message: Omit<Message, 'id'>) => {
    setMessages((previous) => [...previous, { ...message, id: nextMessageId++ }])
  }, [])

  const send = useCallback(
    async (raw: string) => {
      const query = raw.trim()
      if (!query || busy) return
      if (query.length > MAX_QUERY_CHARS) {
        push({
          role: 'assistant',
          text: `A pergunta é demasiado longa (máximo ${MAX_QUERY_CHARS} caracteres). Resume-a e tenta novamente.`,
        })
        return
      }

      setInput('')
      push({ role: 'user', text: query })

      // Camada 1: resposta local imediata, sem custo.
      const local = processUserQuery(query, carA, carB, cars)
      if (!local.needsAi) {
        push({ role: 'assistant', text: local.text, suggestedCars: local.suggestedCars })
        if (local.action) onAction(local.action)
        return
      }

      // Camada 2: IA enxuta via backend com limite por minuto e por dia.
      const current = readQuota()
      if (current.recentTs.length >= AI_LIMIT_PER_MIN) {
        push({
          role: 'assistant',
          text: `Atingiste o limite de ${AI_LIMIT_PER_MIN} perguntas de IA por minuto. Aguarda alguns segundos — perguntas diretas sobre garagem, bagageira, autonomia ou potência funcionam sempre sem limite.`,
        })
        setQuota(current)
        return
      }
      if (current.dayCount >= AI_LIMIT_PER_DAY) {
        push({
          role: 'assistant',
          text: `Atingiste o limite diário de ${AI_LIMIT_PER_DAY} perguntas de IA. As perguntas diretas sobre os carros continuam disponíveis sem limite.`,
        })
        setQuota(current)
        return
      }

      setBusy(true)
      try {
        const ai = await askConsultant(query, carA, carB, cars)
        const fresh = readQuota()
        const nextQuota: AiQuotaState = {
          day: fresh.day,
          dayCount: fresh.dayCount + 1,
          recentTs: [...fresh.recentTs, Date.now()],
        }
        saveQuota(nextQuota)
        setQuota(nextQuota)
        push({ role: 'assistant', text: ai.text || 'O modelo não devolveu texto.' })
        if (ai.action) onAction(ai.action)
        if (ai.loadCarId && cars.some((c) => c.id === ai.loadCarId)) {
          onLoadCar('B', ai.loadCarId)
        }
      } catch (error) {
        const msg = (error as Error).message
        const friendly = /502|503|504|Failed to fetch|NetworkError/i.test(msg)
          ? 'O serviço de IA está temporariamente indisponível ou não foi iniciado localmente.'
          : msg
        push({
          role: 'assistant',
          text: `${friendly} Experimenta uma pergunta direta sobre garagem, bagageira, autonomia ou potência.`,
        })
      } finally {
        setBusy(false)
      }
    },
    [busy, carA, carB, cars, onAction, onLoadCar, push],
  )

  const loadSuggested = useCallback(
    (car: Car) => {
      const slot: Slot = car.id === carA.id ? 'B' : 'A'
      onLoadCar(slot, car.id)
      push({ role: 'assistant', text: `${car.marca} ${car.modelo} carregado no carro ${slot}.` })
    },
    [carA.id, onLoadCar, push],
  )

  if (!open) return null

  return (
    <section
      aria-label="Consultor IA"
      className={`pointer-events-auto fixed right-4 bottom-24 z-40 flex max-h-[min(72dvh,42rem)] w-96 max-w-[calc(100vw-2rem)] flex-col gap-3 overflow-hidden rounded-2xl border border-white/10 bg-zinc-950/90 p-4 shadow-2xl shadow-black/40 backdrop-blur-2xl transition-[right] duration-500 sm:bottom-28 ${
        specsOpen ? 'md:right-[30rem]' : 'sm:right-6'
      }`}
    >
      <header className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
        <div className="flex items-center gap-2.5">
          <span className="grid size-8 place-items-center rounded-full border border-white/15 bg-white/10 text-zinc-100"><Sparkles size={15} /></span>
          <div>
            <p className="text-xs font-medium tracking-wide">Consultor IA</p>
            <p className="mt-0.5 text-[10px] text-white/45">
              A · {carA.modelo} <span className="px-1">/</span> B · {carB.modelo}
              <span className="ml-2 text-white/35 tabular-nums">
                · IA {Math.max(0, AI_LIMIT_PER_DAY - quota.dayCount)}/{AI_LIMIT_PER_DAY} hoje
              </span>
            </p>
          </div>
        </div>
        <button type="button" className="icon text-white/60" onClick={onClose} aria-label="Fechar consultor">
          <X size={15} />
        </button>
      </header>

      <ul ref={listRef} className="min-h-28 max-h-64 space-y-3 overflow-y-auto pr-1">
        {messages.length === 0 && (
          <li className="max-w-[88%] rounded-2xl rounded-tl-md border border-white/[0.07] bg-white/[0.045] px-3 py-2.5 text-xs leading-relaxed text-white/70">
            Olá. Queres comparar estes dois modelos ou procurar uma alternativa?
          </li>
        )}

        {messages.map((message) => (
          <li
            key={message.id}
            className={`text-xs leading-relaxed ${
              message.role === 'user' ? 'ml-auto rounded-2xl rounded-tr-md border border-white/10 bg-white/10 px-3 py-2 text-right text-white/85' : 'mr-auto rounded-2xl rounded-tl-md border border-white/[0.07] bg-white/[0.045] px-3 py-2 text-white/75'
            }`}
          >
            <p className="whitespace-pre-line">{message.text}</p>

            {message.suggestedCars?.length ? (
              <div className="mt-2 flex flex-col gap-1">
                {message.suggestedCars.map((car) => (
                  <button
                    key={car.id}
                    type="button"
                    onClick={() => loadSuggested(car)}
                    className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-left transition hover:bg-white/10"
                  >
                    <span>
                      <span className="block text-[10px] tracking-wider uppercase opacity-60">
                        {car.marca}
                      </span>
                      {car.modelo}
                    </span>
                    <span className="flex shrink-0 items-center gap-1 text-[10px] tracking-wide text-zinc-300">Ver <ArrowUpRight size={12} /></span>
                  </button>
                ))}
              </div>
            ) : null}
          </li>
        ))}

        {busy && (
          <li className="mr-4 flex items-center gap-2 text-xs opacity-70">
            <Loader2 size={12} className="animate-spin" /> A pensar…
          </li>
        )}
      </ul>

      <div className="flex flex-wrap gap-1.5 border-t border-white/10 pt-3">
        {QUICK_QUESTIONS.map((question) => (
          <button
            key={question}
            type="button"
          className="pill !border !border-white/10 !bg-white/[0.035] !px-2.5 !py-1.5 text-left text-[10px] leading-tight !opacity-75 hover:!opacity-100"
            disabled={busy}
            onClick={() => void send(question)}
          >
            {question}
          </button>
        ))}
      </div>

      <div className="flex gap-2">
        <input
          className="field flex-1 !rounded-full !border-white/10 !bg-black/20 !px-3"
          aria-label="Pergunta ao consultor"
          placeholder="Pergunta sobre os carros…"
          maxLength={MAX_QUERY_CHARS}
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              void send(input)
            }
          }}
        />
        <button
          type="button"
          className="grid size-9 shrink-0 place-items-center rounded-full border border-white/15 bg-white/10 text-white transition hover:bg-white/20 disabled:opacity-30"
          disabled={busy || !input.trim()}
          onClick={() => void send(input)}
          aria-label="Enviar pergunta"
        >
          <Send size={14} />
        </button>
      </div>
    </section>
  )
}
