import { useEffect, useRef, useState, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { GarageControls } from '../infographics/GarageSchematic'
import LegalModal from './LegalModal'
import { num } from '../../lib/format'
import { BAY, GARAGE_COLORS, assessGarage, type GarageBay } from '../../lib/garage'
import { FEATURE_CATEGORY_LABELS, getFeatureDef, type FeatureCategory } from '../../lib/extractFeatures'
import { SLOT_COLORS, type Slot } from '../../lib/theme'
import type { Car, MeasureKey } from '../../data/cars'
import { siblingCars, splitFamilyVersion } from '../../lib/catalogPresentation'
import { measureStatus } from '../../lib/measureStatus'
import {
  DEFAULT_TARIFFS,
  carName,
  conclusionFor,
  consumptionOf,
  costPer100Km,
  electricRows,
  formatEur2,
  formatEur2Delta,
  formatSigned,
  rangeOf,
  singleConclusion,
  type CostPer100,
  type SummaryCell,
  type SummaryRow,
  type Tariffs,
} from '../../lib/compare'

// --- Linhas -----------------------------------------------------------------

interface Metric {
  key: string
  label: string
  /** Nome do campo em `car.estimados`, ou a medida com estado próprio. */
  field: string
  measureKey?: MeasureKey
  direction?: 'higher' | 'lower'
  get: (car: Car) => number | undefined
  format: (value: number) => string
  delta: (diff: number) => string
}

function metric(
  key: string,
  label: string,
  unit: string,
  get: Metric['get'],
  extra: Partial<Metric> = {},
  digits = 0,
): Metric {
  const suffix = unit ? ` ${unit}` : ''
  return {
    key,
    label,
    field: key,
    get,
    format: (v) => `${num(v, digits)}${suffix}`,
    delta: (d) => `${formatSigned(d, digits)}${suffix}`,
    ...extra,
  }
}

const measure = (key: MeasureKey, label: string) =>
  metric(key, label, 'mm', (c) => c.dimensoes_mm[key], { measureKey: key })

const DIMENSIONS: Metric[] = [
  measure('comprimento', 'Comprimento'),
  measure('largura', 'Largura sem espelhos'),
  metric('largura_com_espelhos', 'Largura com espelhos', 'mm', (c) => c.dimensoes_mm.largura_com_espelhos),
  measure('altura', 'Altura'),
  measure('distancia_eixos', 'Entre eixos'),
]

const PERFORMANCE: Metric[] = [
  metric('potencia_cv', 'Potência', 'cv', (c) => c.potencia_cv, { direction: 'higher' }),
  metric('binario_nm', 'Binário', 'Nm', (c) => c.binario_nm, { direction: 'higher' }),
  metric('aceleracao_0_100_s', '0–100 km/h', 's', (c) => c.aceleracao_0_100_s, { direction: 'lower' }, 1),
  metric('velocidade_maxima_kmh', 'Velocidade máxima', 'km/h', (c) => c.velocidade_maxima_kmh, { direction: 'higher' }),
  metric(
    'peso_potencia',
    'Peso/potência',
    'kg/cv',
    (c) => (c.peso_kg && c.potencia_cv ? c.peso_kg / c.potencia_cv : undefined),
    { direction: 'lower' },
    1,
  ),
]

const PRACTICALITY: Metric[] = [
  metric('bagageira_litros', 'Bagageira', 'L', (c) => c.dimensoes_mm.bagageira_litros, { direction: 'higher' }),
  metric('frunk_litros', 'Bagageira dianteira', 'L', (c) => c.frunk_litros, { direction: 'higher' }),
  metric('lugares', 'Lugares', '', (c) => c.lugares),
  metric('portas', 'Portas', '', (c) => c.portas),
  metric('peso_kg', 'Peso (ordem de marcha)', 'kg', (c) => c.peso_kg),
  metric('peso_vazio_kg', 'Tara (vazio)', 'kg', (c) => c.peso_vazio_kg),
  metric('peso_bruto_kg', 'Peso bruto máx.', 'kg', (c) => c.peso_bruto_kg),
]

const CO2 = metric('co2_g_km', 'Emissões CO₂', 'g/km', (c) => c.co2_g_km, { direction: 'lower' })
const RANGE = metric('autonomia_ou_consumo', 'Autonomia (WLTP)', 'km', rangeOf, { direction: 'higher' })
const FUEL = metric(
  'consumo',
  'Consumo (WLTP)',
  'l/100 km',
  (c) => (consumptionOf(c)?.unit === 'l/100 km' ? consumptionOf(c)?.value : undefined),
  { direction: 'lower' },
  1,
)

const missing: SummaryCell = { state: 'missing', origin: 'missing', text: '—' }

function cellOf(car: Car, m: Metric): SummaryCell {
  const value = m.get(car)
  if (value == null || !Number.isFinite(value)) return missing
  const status = m.measureKey ? measureStatus(car, m.measureKey) : car.demo || car.estimados?.includes(m.field) ? 'estimated' : 'ok'
  return { state: status, origin: 'catalogue', raw: value, text: m.format(value) }
}

/** Uma linha só existe quando pelo menos um dos carros tem o dado. */
const known = (cell: SummaryCell) => cell.state !== 'missing' && cell.state !== 'na'
const withData = (rows: SummaryRow[], single: boolean) =>
  rows.filter((row) => known(row.a) || (!single && known(row.b)))

function rowsOf(metrics: Metric[], a: Car, b: Car): SummaryRow[] {
  return metrics.map((m) => {
    const ca = cellOf(a, m)
    const cb = cellOf(b, m)
    const diff = ca.raw != null && cb.raw != null ? cb.raw - ca.raw : undefined
    const better = diff && m.direction ? ((m.direction === 'higher') === diff > 0 ? 'B' : 'A') : null
    return { key: m.key, label: m.label, a: ca, b: cb, deltaText: diff ? m.delta(diff) : undefined, better }
  })
}

function energyRows(a: Car, b: Car): SummaryRow[] {
  const electric = electricRows(a, b)
  if (!electric) return rowsOf([RANGE, FUEL, CO2], a, b)
  return [...electric, ...rowsOf([FUEL, CO2], a, b)]
}

/** Valores que o utilizador não deve tomar como certos. */
const uncertain = (cell: SummaryCell) => cell.state === 'estimated' || cell.state === 'to_confirm'

// --- Resumo -----------------------------------------------------------------

const TARIFF_KEY = 'comparador3d.tarifas.v1'

function loadTariffs(): Tariffs {
  try {
    const raw = localStorage.getItem(TARIFF_KEY)
    if (!raw) return DEFAULT_TARIFFS
    const parsed = JSON.parse(raw) as Partial<Tariffs>
    const pick = (value: unknown, fallback: number) => (typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : fallback)
    return {
      electricity: pick(parsed.electricity, DEFAULT_TARIFFS.electricity),
      petrol: pick(parsed.petrol, DEFAULT_TARIFFS.petrol),
      diesel: pick(parsed.diesel, DEFAULT_TARIFFS.diesel),
    }
  } catch {
    return DEFAULT_TARIFFS
  }
}

function SlotLetter({ slot }: { slot: Slot }) {
  return (
    <span
      aria-hidden="true"
      className="num inline-grid size-4 shrink-0 place-items-center rounded border text-[9px] font-bold"
      style={{ borderColor: SLOT_COLORS[slot], color: SLOT_COLORS[slot] }}
    >
      {slot}
    </span>
  )
}

function ValueCell({ cell, better, delta, name }: { cell: SummaryCell; better: boolean; delta?: string; name: string }) {
  return (
    <td className={`py-2 pl-2 text-right align-top text-xs tabular-nums ${!known(cell) ? 'text-white/35' : better ? 'font-semibold text-emerald-300' : 'text-white/90'}`}>
      <span className="sr-only">{name}: </span>
      {cell.state === 'missing' ? '—' : cell.text}
      {uncertain(cell) && <span className="text-amber-200/80" title="Estimado ou por confirmar">*</span>}
      {better && <span className="sr-only"> (melhor)</span>}
      {delta && <span className="block text-[10px] font-normal text-white/45">{delta}</span>}
    </td>
  )
}

function Table({ rows, a, b, single, title }: { rows: SummaryRow[]; a: Car; b: Car; single: boolean; title: string }) {
  return (
    <table className="w-full table-fixed border-collapse">
      <caption className="sr-only">{title}</caption>
      <colgroup>
        <col className={single ? 'w-1/2' : 'w-[40%]'} />
        <col />
        {!single && <col />}
      </colgroup>
      <thead className="sr-only">
        <tr>
          <th scope="col">Critério</th>
          <th scope="col">{carName(a)}</th>
          {!single && <th scope="col">{carName(b)}</th>}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.key} className="border-t border-white/[0.06]">
            <th scope="row" className="py-2 pr-2 text-left align-top text-xs font-normal text-white/65">{row.label}</th>
            <ValueCell cell={row.a} better={!single && row.better === 'A'} name={carName(a)} />
            {!single && <ValueCell cell={row.b} better={row.better === 'B'} delta={row.deltaText} name={carName(b)} />}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/** Secção que abre e fecha. O estado inicial é o do `open`. */
function Section({ title, open = false, children }: { title: string; open?: boolean; children: ReactNode }) {
  return (
    <details open={open} className="group rounded-xl border border-white/10 bg-white/[0.02]">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-3 text-[11px] font-semibold tracking-[0.12em] text-white/70 uppercase select-none [&::-webkit-details-marker]:hidden">
        <span>{title}</span>
        <span aria-hidden="true" className="text-white/40 transition-transform group-open:rotate-180">▾</span>
      </summary>
      <div className="px-3 pb-2">{children}</div>
    </details>
  )
}

function VersionFacts({ car, cars, onPickSibling }: { car: Car; cars: Car[]; onPickSibling?: (id: string) => void }) {
  const siblings = siblingCars(car, cars)
  if (!siblings.length) return null
  return (
    <div>
      <p className="text-[10px] font-semibold tracking-[0.14em] text-white/50 uppercase">Outras versões</p>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {siblings.map((sibling) => {
          const family = splitFamilyVersion(sibling.modelo)
          return (
            <button
              key={sibling.id}
              type="button"
              onClick={() => onPickSibling?.(sibling.id)}
              className="rounded-full border border-white/15 px-2.5 py-1 text-[11px] text-white/80 hover:border-[#38BDF8]/50"
            >
              {family.versao ?? sibling.modelo}
              {sibling.potencia_cv != null ? ` · ${sibling.potencia_cv} cv` : ''}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function CostBlock({
  cost,
  tariffs,
  onChange,
}: {
  cost: CostPer100
  tariffs: Tariffs
  onChange: (kind: keyof Tariffs, value: number) => void
}) {
  const [km, setKm] = useState(15000)
  if (!cost.comparable) return null

  const kinds = [...new Set(cost.entries.map((e) => e.tariffKind))]
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-x-4 gap-y-2">
        {kinds.map((kind) => {
          const e = cost.entries.find((entry) => entry.tariffKind === kind)!
          return (
            <label key={kind} className="flex items-center gap-1.5 text-[11px] text-white/70">
              <span>{e.tariffLabel}</span>
              <input
                type="number"
                inputMode="decimal"
                min={0.01}
                max={20}
                step={0.01}
                value={Number.isFinite(tariffs[kind]) ? tariffs[kind] : ''}
                aria-label={`Tarifa de ${e.tariffLabel} em ${e.tariffUnit}`}
                title="Tarifa definida por ti; podes editá-la"
                onChange={(event) => onChange(kind, Number(event.target.value))}
                className="num w-20 rounded-md border border-white/15 bg-white/5 px-2 py-1 text-right text-xs text-white"
              />
              <span className="text-white/45">{e.tariffUnit}</span>
            </label>
          )
        })}
      </div>
      <p className="text-[10px] leading-snug text-white/45">
        Estimativa com o consumo WLTP e a tarifa que definires.
      </p>
      <table className="w-full table-fixed border-collapse text-xs">
        <caption className="sr-only">Custo por 100 km de cada carro com as tarifas escolhidas</caption>
        <colgroup><col className="w-[34%]" /><col className="w-[33%]" /><col className="w-[33%]" /></colgroup>
        <thead>
          <tr className="border-b border-white/10 text-[10px] tracking-[0.08em] text-white/50 uppercase">
            <th scope="col" className="py-1.5 text-left font-medium">Custo</th>
            <th scope="col" className="py-1.5 text-right font-medium"><span className="inline-flex items-center gap-1"><SlotLetter slot="A" />A</span></th>
            <th scope="col" className="py-1.5 text-right font-medium"><span className="inline-flex items-center gap-1"><SlotLetter slot="B" />B</span></th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row" className="py-2 text-left text-[11px] font-normal text-white/75">Por 100 km</th>
            {cost.entries.map((entry) => (
              <td key={entry.slot} className={`py-2 text-right align-top text-[11px] tabular-nums ${cost.better === entry.slot ? 'font-semibold text-white' : 'text-white/85'}`}>
                <span className="sr-only">{entry.slot}: </span>
                {formatEur2(entry.cost)}
                {cost.better === entry.slot && (
                  <span className="ml-1 inline-block rounded-full border border-emerald-400/30 bg-emerald-400/10 px-1 text-[9px] font-medium text-emerald-200">melhor</span>
                )}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
      <p className="text-right text-[11px] tabular-nums text-white/70">
        B − A: {formatEur2Delta(cost.diff)}/100 km
      </p>
      <div className="space-y-1 border-t border-white/10 pt-2 text-[11px]">
        <label className="flex items-center justify-between gap-2 text-white/65">
          Quilómetros por ano
          <input
            type="number"
            min={0}
            step={1000}
            value={km || ''}
            onChange={(event) => setKm(Math.max(0, Number(event.target.value) || 0))}
            aria-label="Quilómetros por ano"
            className="field w-28 text-right tabular-nums"
          />
        </label>
        {cost.entries.map((entry) => (
          <p key={entry.slot} className="flex justify-between">
            <span>Energia por ano · {entry.slot}</span>
            <span className="num tabular-nums">{Math.round((entry.cost * km) / 100).toLocaleString('pt-PT')} €</span>
          </p>
        ))}
        <p className="text-white/45">Só eletricidade ou combustível; não inclui seguro, IUC nem manutenção.</p>
      </div>
    </div>
  )
}

// --- Painel ----------------------------------------------------------------

interface SpecsDrawerProps {
  cars: Car[]
  onClose: () => void
  a: Car
  b: Car
  single?: boolean
  garageBay?: GarageBay
  onChangeGarageBay?: (next: GarageBay) => void
  onPickSibling?: (id: string) => void
}

/** Fichas de demonstração: as marcas fictícias do catálogo não têm a marca `demo`. */
const DEMO_IDS = new Set(['aurora-terra', 'vela-s', 'lumo-go'])

export default function SpecsDrawer({
  cars,
  onClose,
  a,
  b,
  single = false,
  garageBay = BAY,
  onChangeGarageBay,
  onPickSibling,
}: SpecsDrawerProps) {
  const close = useRef<HTMLButtonElement>(null)
  const [legalOpen, setLegalOpen] = useState(false)
  const [tariffs, setTariffs] = useState<Tariffs>(loadTariffs)

  // O painel só existe quando está aberto: ao montar, o foco vai para o botão de fechar.
  useEffect(() => {
    close.current?.focus({ preventScroll: true })
  }, [])

  // A escrita no browser só acontece quando o utilizador muda uma tarifa.
  const changeTariff = (kind: keyof Tariffs, value: number) => {
    const next = { ...tariffs, [kind]: value }
    setTariffs(next)
    try {
      localStorage.setItem(TARIFF_KEY, JSON.stringify(next))
    } catch {
      /* sem armazenamento: a tarifa dura só esta sessão */
    }
  }

  // No modo unitário o carro B está oculto: as linhas comparam A consigo próprio.
  const pair = single ? a : b
  const shown: [Slot, Car][] = single ? [['A', a]] : [['A', a], ['B', b]]
  const conclusion = single ? singleConclusion(a) : conclusionFor(a, b)
  const cost = single ? null : costPer100Km(a, b, tariffs)

  const groups = [
    { title: 'Dimensões', open: true, rows: rowsOf(DIMENSIONS, a, pair) },
    { title: 'Performance', open: true, rows: rowsOf(PERFORMANCE, a, pair) },
    { title: 'Energia e carregamento', open: false, rows: energyRows(a, pair) },
    { title: 'Praticidade', open: false, rows: rowsOf(PRACTICALITY, a, pair) },
  ]
    .map((group) => ({ ...group, rows: withData(group.rows, single) }))
    .filter((group) => group.rows.length > 0)

  const hasUncertain = groups.some((g) => g.rows.some((r) => uncertain(r.a) || (!single && uncertain(r.b))))
  const hasDemo = shown.some(([, car]) => car.demo || DEMO_IDS.has(car.id))
  const features = [...new Set(shown.flatMap(([, car]) => car.features ?? []))]

  return (
    <aside
      aria-label="Especificações"
      className="z-30 flex w-full min-w-0 shrink-0 flex-col border-t border-white/10 bg-[#0a0c12]/90 text-white backdrop-blur-2xl lg:h-[calc(100dvh-4rem)] lg:w-[clamp(360px,30vw,560px)] lg:border-t-0 lg:border-l"
    >
      <header className="border-b border-white/10 px-4 pt-4 pb-3 sm:px-6">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-serif text-2xl leading-none">Ficha técnica</h3>
          <button ref={close} type="button" className="icon" title="Fechar (Esc)" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <div className={`mt-3 grid gap-2 ${single ? 'grid-cols-[1fr_1fr]' : 'grid-cols-[40%_1fr_1fr]'}`}>
          <span />
          {shown.map(([slot, car]) => (
            <p key={slot} className="flex flex-col items-end gap-1 text-right text-[11px] leading-tight text-white/80">
              <SlotLetter slot={slot} />
              <span className="break-words">{carName(car)}</span>
            </p>
          ))}
        </div>
      </header>

      <div className="space-y-3 overflow-y-auto px-4 py-4 sm:px-6">
        <p className="font-serif text-lg leading-snug text-balance" aria-label="Conclusão">{conclusion.headline}</p>

        {groups.map((group) => (
          <Section key={group.title} title={group.title} open={group.open}>
            <Table rows={group.rows} a={a} b={pair} single={single} title={group.title} />
          </Section>
        ))}

        <Section title="Garagem">
          <div className="space-y-2">
            {onChangeGarageBay && <GarageControls bay={garageBay} onChange={onChangeGarageBay} />}
            {shown.map(([slot, car]) => {
              const result = assessGarage(car, garageBay)
              const width = car.dimensoes_mm.largura_com_espelhos ?? car.dimensoes_mm.largura
              const side = Math.floor((garageBay.largura - width) / 20)
              return (
                <p key={slot} className="flex items-start gap-2 text-[11px] leading-snug">
                  <SlotLetter slot={slot} />
                  <span>
                    <b style={{ color: GARAGE_COLORS[result.status] }}>{result.message}</b>
                    <span className="block text-white/60">
                      {side} cm de cada lado · {result.length} cm no comprimento
                      {car.dimensoes_mm.largura_com_espelhos == null ? ' · sem contar espelhos' : ''}
                    </span>
                  </span>
                </p>
              )
            })}
          </div>
        </Section>

        {cost?.comparable && (
          <Section title="Custo por 100 km">
            <CostBlock cost={cost} tariffs={tariffs} onChange={changeTariff} />
          </Section>
        )}

        {features.length > 0 && (
          <Section title="Equipamento">
            {(Object.keys(FEATURE_CATEGORY_LABELS) as FeatureCategory[]).map((cat) => {
              const defs = features
                .map(getFeatureDef)
                .filter((d): d is NonNullable<typeof d> => d != null && d.category === cat)
              if (!defs.length) return null
              return (
                <div key={cat} className="space-y-1 py-1">
                  <h4 className="text-[10px] tracking-[0.12em] text-white/50 uppercase">{FEATURE_CATEGORY_LABELS[cat]}</h4>
                  <ul className="space-y-1 text-xs">
                    {defs.map((def) => (
                      <li key={def.id} className="flex items-center justify-between gap-3">
                        <span className="text-white/85">{def.label}</span>
                        <span className="flex gap-3">
                          {shown.map(([slot, car]) => {
                            const has = Boolean(car.features?.includes(def.id))
                            return (
                              <span key={slot} className="w-4 text-center font-semibold" style={{ color: has ? SLOT_COLORS[slot] : undefined }}>
                                <span className="sr-only">{slot}: {has ? 'sim' : 'sem informação'}</span>
                                <span aria-hidden="true">{has ? '✓' : '—'}</span>
                              </span>
                            )
                          })}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })}
          </Section>
        )}

        {single && <VersionFacts car={a} cars={cars} onPickSibling={onPickSibling} />}
        {!single && (
          <>
            <VersionFacts car={a} cars={cars} onPickSibling={onPickSibling} />
            <VersionFacts car={b} cars={cars} />
          </>
        )}

        <footer className="space-y-1 pt-1 text-[11px] text-white/45">
          {hasUncertain && <p>* Valor estimado ou por confirmar.</p>}
          {hasDemo && <p>Inclui uma ficha de demonstração, com valores não oficiais.</p>}
          <button type="button" className="cursor-pointer underline hover:text-white" onClick={() => setLegalOpen(true)}>
            Fontes e aviso legal
          </button>
        </footer>
      </div>
      <LegalModal open={legalOpen} onClose={() => setLegalOpen(false)} />
    </aside>
  )
}
