import { useEffect, useRef, useState, type FormEvent } from 'react'
import { toCar } from '../../lib/catalog'
import VehicleSearch from './VehicleSearch'
import type { VehicleData } from '../../services/vehicle/types'
import { Download, FileBox, FileUp, Sparkles, WandSparkles, X } from 'lucide-react'
import { LIMITS, parseNumber, parseSpecs, type ParsedSpecs } from '../../lib/parseSpecs'
import { extractWithOllama, listModels } from '../../lib/ollama'
import type { Slot } from '../../lib/theme'
import type { Car, Segmento } from '../../data/cars'

type NumericField = keyof typeof LIMITS

const NUMERIC_FIELDS: { key: NumericField; label: string; required?: boolean }[] = [
  { key: 'comprimento', label: 'Comprimento (mm)', required: true },
  { key: 'largura', label: 'Largura sem espelhos (mm)', required: true },
  { key: 'altura', label: 'Altura (mm)', required: true },
  { key: 'distancia_eixos', label: 'Entre eixos (mm)' },
  { key: 'largura_com_espelhos', label: 'Largura com espelhos (mm)' },
  { key: 'bagageira_litros', label: 'Bagageira (L)' },
  { key: 'potencia_cv', label: 'Potência (cv)' },
  { key: 'preco_eur', label: 'Preço (€)' },
  { key: 'peso_kg', label: 'Peso (kg)' },
  { key: 'bateria_kwh', label: 'Bateria (kWh)' },
  { key: 'autonomia_km', label: 'Autonomia (km)' },
  { key: 'consumo', label: 'Consumo (por 100 km)' },
]

type Form = Partial<Record<NumericField | 'marca' | 'modelo' | 'ano' | 'motorizacao', string>> & {
  segmento: Segmento
  consumo_unidade: 'l/100 km' | 'kWh/100 km'
}

const EMPTY: Form = { segmento: 'SUV', consumo_unidade: 'l/100 km' }

const fromSpecs = (specs: ParsedSpecs): Partial<Form> =>
  Object.fromEntries(Object.entries(specs).map(([k, v]) => [k, String(v).replace('.', k === 'consumo_unidade' ? '.' : ',')]))

interface ImportModalProps {
  open: boolean
  editing?: Car
  editingSlot: Slot
  onClose: () => void
  onSave: (car: Car, glb: File | undefined, slot: Slot) => void
  onExport: () => void
  onImport: (file: File) => Promise<number>
}

const toForm = (car: Car): Form => {
  const efficiency = car.autonomia_ou_consumo
  const values: Record<string, unknown> = {
    ...car.dimensoes_mm,
    potencia_cv: car.potencia_cv,
    preco_eur: car.preco_eur,
    peso_kg: car.peso_kg,
    bateria_kwh: car.bateria_kwh,
    autonomia_km: efficiency?.tipo === 'autonomia' ? efficiency.valor : undefined,
    consumo: efficiency?.tipo === 'consumo' ? efficiency.valor : undefined,
    ano: car.ano,
  }
  return {
    ...Object.fromEntries(Object.entries(values).filter(([, value]) => value !== undefined).map(([key, value]) => [key, String(value).replace('.', ',')])),
    marca: car.marca,
    modelo: car.modelo,
    motorizacao: car.motorizacao ?? '',
    segmento: car.segmento,
    consumo_unidade: efficiency?.tipo === 'consumo' ? efficiency.unidade : 'l/100 km',
  }
}

export default function ImportModal({ open, editing, editingSlot, onClose, onSave, onExport, onImport }: ImportModalProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const abort = useRef<AbortController>(null)
  const [text, setText] = useState('')
  const [form, setForm] = useState<Form>(EMPTY)
  const [glb, setGlb] = useState<File>()
  const [slot, setSlot] = useState<Slot>('B')
  const [messages, setMessages] = useState<string[]>([])
  const [models, setModels] = useState<string[]>()
  const [model, setModel] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const d = dialog.current
    if (open && !d?.open) d?.showModal()
    if (!open && d?.open) d.close()
  }, [open])

  useEffect(() => {
    setForm(editing ? toForm(editing) : EMPTY)
    setText('')
    setGlb(undefined)
    setMessages([])
    if (editing) setSlot(editingSlot)
  }, [editing, editingSlot])

  const set = (patch: Partial<Form>) => setForm((prev) => ({ ...prev, ...patch }))

  /** Os campos preenchidos pela extração substituem os anteriores; os restantes ficam. */
  const pick = (v: VehicleData) => {
    const car = toCar(v)
    set({
      marca: v.brand,
      modelo: v.model,
      ano: car.ano ? String(car.ano) : '',
      comprimento: v.estimated?.includes('lengthMm') ? '' : String(v.dimensions.lengthMm),
      largura: v.estimated?.includes('widthMm') ? '' : String(v.dimensions.widthMm),
      altura: v.estimated?.includes('heightMm') ? '' : String(v.dimensions.heightMm),
      distancia_eixos: String(car.dimensoes_mm.distancia_eixos ?? ''),
      potencia_cv: v.powerHp ? String(v.powerHp) : '',
      preco_eur: v.priceEur ? String(v.priceEur) : '',
      segmento: v.bodyStyle === 'SUV' ? 'SUV' : v.bodyStyle === 'Hatchback' ? 'Citadino' : 'Sedan',
    })
  }

  const extract = () => {
    const { specs, warnings } = parseSpecs(text)
    const count = Object.keys(specs).filter((k) => k !== 'consumo_unidade').length
    set(fromSpecs(specs))
    setMessages([count ? `${count} valores encontrados. Confirma antes de guardar.` : 'Não encontrei valores. Preenche à mão.', ...warnings])
  }

  const connect = async () => {
    try {
      const found = await listModels()
      setModels(found)
      setModel(found[0] ?? '')
      setMessages(found.length ? [] : ['O Ollama está a correr, mas não tem modelos instalados.'])
    } catch {
      setMessages(['Não consegui ligar ao Ollama em localhost:11434. Confirma que está a correr.'])
    }
  }

  const useOllama = async () => {
    setBusy(true)
    setMessages(['A ler a ficha com o Ollama…'])
    abort.current = new AbortController()
    const timeout = setTimeout(() => abort.current?.abort(), 180_000)
    try {
      const ai = await extractWithOllama(model, text, abort.current.signal)
      const regex = parseSpecs(text)
      // O que as expressões regulares encontram no texto tem prioridade.
      const merged = { ...ai.specs, ...regex.specs }
      const doubtful = ai.unverified.filter((k) => !(k in regex.specs))
      set({
        ...fromSpecs(merged),
        ...Object.fromEntries(
          Object.entries({ marca: ai.marca, modelo: ai.modelo, motorizacao: ai.motorizacao, segmento: ai.segmento, ano: ai.ano && String(ai.ano) }).filter(([, v]) => v),
        ),
      })
      setMessages([
        `${Object.keys(merged).length} valores extraídos. Confirma antes de guardar.`,
        ...regex.warnings,
        ...(doubtful.length
          ? [`Confirma na ficha original, não aparecem no texto: ${doubtful.map((k) => NUMERIC_FIELDS.find((f) => f.key === k)?.label ?? k).join(', ')}.`]
          : []),
      ])
    } catch (error) {
      setMessages([`O Ollama falhou: ${(error as Error).message}`])
    } finally {
      clearTimeout(timeout)
      setBusy(false)
    }
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const values: Partial<Record<NumericField, number>> = {}
    for (const { key, label, required } of NUMERIC_FIELDS) {
      const raw = form[key]?.trim()
      if (!raw) {
        if (required) return setMessages([`Falta preencher: ${label}.`])
        continue
      }
      const value = parseNumber(raw)
      const [min, max] = LIMITS[key]
      if (!(value >= min && value <= max)) return setMessages([`${label} tem de estar entre ${min} e ${max}.`])
      values[key] = value
    }
    const marca = form.marca?.trim()
    const modelo = form.modelo?.trim()
    if (!marca || !modelo) return setMessages(['Falta a marca ou o modelo.'])

    const { comprimento, largura, altura, distancia_eixos, largura_com_espelhos, bagageira_litros } = values
    const estimados = editing?.estimados?.filter((key) => {
      if (key === 'ano') return (Number(form.ano) || undefined) === editing.ano
      if (key === 'motorizacao') return (form.motorizacao?.trim() || undefined) === editing.motorizacao
      const field = key as NumericField
      return values[field] === editing.dimensoes_mm[field as keyof Car['dimensoes_mm']]
    })

    onSave(
      {
        ...editing,
        id: editing?.id ?? `importado-${crypto.randomUUID()}`,
        marca,
        modelo,
        segmento: form.segmento,
        bodyStyle: editing?.segmento === form.segmento
          ? editing.bodyStyle
          : form.segmento === 'SUV' ? 'SUV' : form.segmento === 'Citadino' ? 'Hatchback' : 'Sedan',
        ano: Number(form.ano) || undefined,
        motorizacao: form.motorizacao?.trim() || undefined,
        potencia_cv: values.potencia_cv,
        preco_eur: values.preco_eur,
        peso_kg: values.peso_kg,
        bateria_kwh: values.bateria_kwh,
        autonomia_ou_consumo: values.autonomia_km
          ? { tipo: 'autonomia', valor: values.autonomia_km, unidade: 'km' }
          : values.consumo
            ? { tipo: 'consumo', valor: values.consumo, unidade: form.consumo_unidade }
            : undefined,
        dimensoes_mm: { comprimento: comprimento!, largura: largura!, altura: altura!, distancia_eixos, largura_com_espelhos, bagageira_litros },
        modelPath: '',
        importado: true,
        estimados,
      },
      glb,
      slot,
    )
    setText('')
    setForm(EMPTY)
    setGlb(undefined)
    setMessages([])
    onClose()
  }

  const close = () => {
    abort.current?.abort()
    onClose()
  }

  return (
    <dialog ref={dialog} onClose={close} aria-labelledby="import-title" className="modal">
      <form onSubmit={submit} noValidate className="space-y-5 p-6">
        <header className="flex items-center justify-between gap-3">
          <h3 id="import-title" className="font-serif text-3xl">
          {editing ? 'Editar veículo' : 'Adicionar veículo'}
          </h3>
          <button type="button" className="icon" title="Fechar (Esc)" onClick={close}>
            <X size={18} />
          </button>
        </header>

        {!editing && <VehicleSearch onPick={pick} />}

        {!editing && <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-white/20 px-4 py-3 text-sm hover:border-white/50">
          <FileBox size={18} />
          <span className="truncate">{glb ? glb.name : 'Escolher o modelo .glb (opcional)'}</span>
          <input type="file" accept=".glb,model/gltf-binary" className="sr-only" onChange={(e) => setGlb(e.target.files?.[0])} />
        </label>}

        <div className="space-y-2">
          <label htmlFor="ficha" className="text-sm">
            Texto da ficha técnica
          </label>
          <textarea
            id="ficha"
            rows={6}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={'Cola aqui o texto copiado do site do fabricante.\nComprimento: 4.620 mm\nPotência: 215 cv'}
            className="field w-full resize-y"
          />
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className="btn btn-primary" disabled={!text.trim() || busy} onClick={extract}>
              <WandSparkles size={14} /> Extrair dados
            </button>
            {models?.length ? (
              <>
                <select aria-label="Modelo do Ollama" value={model} onChange={(e) => setModel(e.target.value)} className="field">
                  {models.map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
                <button type="button" className="btn" disabled={!text.trim() || busy} onClick={useOllama}>
                  <Sparkles size={14} /> {busy ? 'A ler…' : 'Extrair com Ollama'}
                </button>
              </>
            ) : (
              <button type="button" className="btn" onClick={connect}>
                <Sparkles size={14} /> Ligar ao Ollama (opcional)
              </button>
            )}
          </div>
        </div>

        <div aria-live="polite" className="space-y-1 text-sm text-amber-200 empty:hidden">
          {messages.map((m) => (
            <p key={m}>{m}</p>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {(['marca', 'modelo', 'ano'] as const).map((key) => (
            <label key={key} className="label">
              {{ marca: 'Marca *', modelo: 'Modelo *', ano: 'Ano' }[key]}
              <input className="field" value={form[key] ?? ''} onChange={(e) => set({ [key]: e.target.value })} />
            </label>
          ))}
          <label className="label">
            Silhueta
            <select className="field" value={form.segmento} onChange={(e) => set({ segmento: e.target.value as Segmento })}>
              <option>SUV</option>
              <option>Sedan</option>
              <option>Citadino</option>
            </select>
          </label>
          <label className="label sm:col-span-2">
            Motorização
            <input className="field" value={form.motorizacao ?? ''} onChange={(e) => set({ motorizacao: e.target.value })} />
          </label>
          {NUMERIC_FIELDS.map(({ key, label, required }) => (
            <label key={key} className="label">
              {label}
              {required ? ' *' : ''}
              <input className="field tabular-nums" inputMode="decimal" value={form[key] ?? ''} onChange={(e) => set({ [key]: e.target.value })} />
            </label>
          ))}
          <label className="label">
            Unidade do consumo
            <select className="field" value={form.consumo_unidade} onChange={(e) => set({ consumo_unidade: e.target.value as Form['consumo_unidade'] })}>
              <option>l/100 km</option>
              <option>kWh/100 km</option>
            </select>
          </label>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
          {!editing && <div className="flex flex-wrap gap-2">
            <button type="button" className="btn" onClick={onExport}>
              <Download size={14} /> Exportar JSON
            </button>
            <label className="btn cursor-pointer">
              <FileUp size={14} /> Importar JSON
              <input
                type="file"
                accept=".json,application/json"
                className="sr-only"
                onChange={async (e) => {
                  const file = e.target.files?.[0]
                  e.target.value = ''
                  if (!file) return
                  try {
                    setMessages([`${await onImport(file)} carros importados.`])
                  } catch {
                    setMessages(['Não consegui ler esse JSON.'])
                  }
                }}
              />
            </label>
          </div>}
          <div className="flex items-center gap-2">
            {!editing && <select aria-label="Colocar em" value={slot} onChange={(e) => setSlot(e.target.value as Slot)} className="field">
              <option value="A">Mostrar em A</option>
              <option value="B">Mostrar em B</option>
            </select>}
            <button type="submit" className="btn btn-primary">
              {editing ? 'Guardar alterações' : 'Guardar veículo'}
            </button>
          </div>
        </footer>
      </form>
    </dialog>
  )
}
