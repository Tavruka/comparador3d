import { useEffect, useMemo, useRef, useState } from 'react'
import { Globe, LoaderCircle, ScanText, Search, X } from 'lucide-react'
import { eur, num } from '../../lib/format'
import { scrapeVehicleViaApi } from '../../services/vehicle/advancedSearchClient'
import { searchPresetVehicles } from '../../services/vehicle/vehicleService'
import { searchWikidataVehicles } from '../../services/vehicle/wikidataProvider'
import type { VehicleData } from '../../services/vehicle/types'
import type { Slot } from '../../lib/theme'

const SOURCE: Record<VehicleData['source'], string> = {
  preset: 'Base local',
  wikidata: 'Wikidata',
  stagehand: 'Página oficial',
}

interface SearchModalProps {
  open: boolean
  onClose: () => void
  onPick: (vehicle: VehicleData, slot: Slot) => void
}

export default function SearchModal({ open, onClose, onPick }: SearchModalProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const abort = useRef<AbortController | null>(null)
  const [query, setQuery] = useState('')
  const [sourceUrl, setSourceUrl] = useState('')
  const [online, setOnline] = useState<VehicleData[]>([])
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const element = dialog.current
    if (open && !element?.open) element?.showModal()
    if (!open && element?.open) element.close()
  }, [open])

  useEffect(() => () => abort.current?.abort(), [])

  const local = useMemo(() => searchPresetVehicles(query, 15), [query])
  const results = [...local, ...online.filter((candidate) => !local.some((item) => item.id === candidate.id))]

  const run = async (task: (signal: AbortSignal) => Promise<VehicleData[]>) => {
    abort.current?.abort()
    const controller = new AbortController()
    abort.current = controller
    setBusy(true)
    setMessage('')
    try {
      const found = await task(controller.signal)
      if (controller.signal.aborted) return
      setOnline(found)
      setMessage(found.length ? `${found.length} resultado${found.length === 1 ? '' : 's'} online.` : 'Sem resultados online. A base local continua disponível.')
    } catch (error) {
      if (!controller.signal.aborted) setMessage((error as Error).message)
    } finally {
      if (abort.current === controller) setBusy(false)
    }
  }

  const close = () => {
    abort.current?.abort()
    setBusy(false)
    onClose()
  }

  return (
    <dialog ref={dialog} onClose={close} aria-labelledby="vehicle-search-title" className="modal">
      <div className="space-y-4 p-5 sm:p-6">
        <header className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[10px] tracking-[0.2em] uppercase text-white/45">Catálogo automóvel</p>
            <h2 id="vehicle-search-title" className="font-serif text-3xl">Encontrar um modelo</h2>
          </div>
          <button type="button" className="icon" aria-label="Fechar pesquisa" onClick={close}><X size={18} /></button>
        </header>

        <form className="flex flex-wrap gap-2" onSubmit={(event) => {
          event.preventDefault()
          if (query.trim().length > 1) void run((signal) => searchWikidataVehicles(query, { signal, timeoutMs: 20_000 }))
        }}>
          <label className="field flex min-w-48 flex-1 items-center gap-2 !rounded-full">
            <Search size={15} className="shrink-0 opacity-50" />
            <input autoFocus aria-label="Marca ou modelo" value={query} onChange={(event) => { setQuery(event.target.value); setOnline([]); setMessage('') }} placeholder="Marca ou modelo" className="w-full bg-transparent outline-none" />
          </label>
          <button type="submit" className="btn btn-primary" disabled={query.trim().length < 2 || busy}>
            {busy ? <LoaderCircle size={14} className="animate-spin" /> : <Globe size={14} />} Procurar online
          </button>
        </form>

        <p role="status" className="min-h-4 text-xs text-white/55">{message}</p>

        <ul className="max-h-[42dvh] divide-y divide-white/10 overflow-y-auto">
          {results.map((vehicle) => (
            <li key={`${vehicle.source}:${vehicle.id}`} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-sm">{vehicle.brand} {vehicle.model}</p>
                <p className="text-xs tabular-nums text-white/55">
                  {num(vehicle.dimensions.lengthMm)} × {num(vehicle.dimensions.widthMm)} × {num(vehicle.dimensions.heightMm)} mm
                  {vehicle.powerHp ? ` · ${num(vehicle.powerHp)} cv` : ''}
                  {vehicle.priceEur ? ` · ${eur(vehicle.priceEur)}` : ''}
                  {` · ${SOURCE[vehicle.source]}`}
                  {vehicle.estimated?.length ? ' · inclui dados estimados' : ''}
                </p>
              </div>
              <div className="flex gap-1.5">
                {(['A', 'B'] as const).map((slot) => (
                  <button key={slot} type="button" className="btn" onClick={() => { onPick(vehicle, slot); close() }}>
                    {slot === 'A' ? 'Esquerda' : 'Direita'}
                  </button>
                ))}
              </div>
            </li>
          ))}
          {!results.length && <li className="py-5 text-center text-xs text-white/45">Escreve um modelo para filtrar os 15 presets locais.</li>}
        </ul>

        <details className="border-t border-white/10 pt-3 text-sm">
          <summary className="cursor-pointer text-white/70">Ler ficha numa página oficial</summary>
          <form className="mt-3 flex flex-wrap gap-2" onSubmit={(event) => {
            event.preventDefault()
            if (query.trim()) void run(async () => [await scrapeVehicleViaApi(query, { sourceUrl: sourceUrl.trim(), extractor: 'auto', trimPage: true })])
          }}>
            <input type="url" required aria-label="URL da página oficial do modelo" value={sourceUrl} onChange={(event) => setSourceUrl(event.target.value)} placeholder="https://fabricante.pt/modelo" className="field min-w-48 flex-1" />
            <button type="submit" className="btn" disabled={!query.trim() || busy}><ScanText size={14} /> Extrair ficha</button>
          </form>
          <p className="mt-2 text-[10px] text-white/40">Sem API paga. Usa uma página HTTPS de uma marca autorizada; o servidor local bloqueia os restantes domínios.</p>
        </details>
      </div>
    </dialog>
  )
}
