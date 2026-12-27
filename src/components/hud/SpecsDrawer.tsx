import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import RadarChart, { type RadarAxis } from './RadarChart'
import ComparisonBar from '../infographics/ComparisonBar'
import BlueprintOverlay from '../infographics/BlueprintOverlay'
import GarageSchematic, { GarageControls } from '../infographics/GarageSchematic'
import { num } from '../../lib/format'
import { BAY, type GarageBay } from '../../lib/garage'
import { DIMENSION_LEGEND, METRIC_DESCRIPTIONS } from '../../lib/measureDescriptions'
import { FEATURE_CATEGORY_LABELS, getFeatureDef, type FeatureCategory } from '../../lib/extractFeatures'
import { SLOT_COLORS, type Slot } from '../../lib/theme'
import type { Car, MeasureKey } from '../../data/cars'
import { DATA_CONFIDENCE, TOM_CLASSE } from '../../lib/dataQuality'
import { energyKpi, siblingCars, splitFamilyVersion } from '../../lib/catalogPresentation'
import { MEASURE_KEYS, measureStatus } from '../../lib/measureStatus'
import {
  DEFAULT_TARIFFS,
  STATE_LABELS,
  carName,
  conclusionFor,
  consumptionOf,
  costPer100Km,
  electricRows,
  formatEur2,
  formatEur2Delta,
  rangeOf,
  singleConclusion,
  sourceDetail,
  summaryRows,
  type Conclusion,
  type CostPer100,
  type SummaryCell,
  type SummaryRow,
  type Tariffs,
} from '../../lib/compare'

type TabId = 'resumo' | 'dimensoes' | 'energia' | 'performance' | 'praticidade' | 'equipamento'

const TABS: { id: TabId; label: string }[] = [
  { id: 'resumo', label: 'Resumo' },
  { id: 'dimensoes', label: 'Dimensões' },
  { id: 'energia', label: 'Energia' },
  { id: 'performance', label: 'Performance' },
  { id: 'praticidade', label: 'Praticidade' },
  { id: 'equipamento', label: 'Equipamento' },
]

interface Metric {
  label: string
  note?: string
  unit?: string
  measureKey?: MeasureKey
  direction?: 'higher' | 'lower'
  get: (car: Car) => number | undefined
  format: (value: number) => string
}

const mm = (v: number) => `${num(v)} mm`
const kw = (v: number) => `${num(v)} kW`
const kg = (v: number) => `${num(v)} kg`

const METRICS_BY_TAB: Record<Exclude<TabId, 'equipamento' | 'resumo'>, Metric[]> = {
  dimensoes: [
    { label: 'Comprimento', unit: 'mm', measureKey: 'comprimento', get: (c) => c.dimensoes_mm.comprimento, format: mm },
    { label: 'Largura', note: 'sem espelhos', unit: 'mm', measureKey: 'largura', get: (c) => c.dimensoes_mm.largura, format: mm },
    { label: 'Largura com espelhos', unit: 'mm', get: (c) => c.dimensoes_mm.largura_com_espelhos, format: mm },
    { label: 'Altura', unit: 'mm', measureKey: 'altura', get: (c) => c.dimensoes_mm.altura, format: mm },
    { label: 'Entre eixos', unit: 'mm', measureKey: 'distancia_eixos', get: (c) => c.dimensoes_mm.distancia_eixos, format: mm },
  ],
  energia: [
    { label: 'Autonomia WLTP', unit: 'km', get: rangeOf, format: (v) => `${num(v)} km` },
    {
      label: 'Consumo WLTP',
      direction: 'lower',
      get: (c) => consumptionOf(c)?.value,
      format: (v) => num(v, 1),
    },
    { label: 'Bateria', unit: 'kWh', get: (c) => c.bateria_kwh, format: (v) => `${num(v, 1)} kWh` },
    { label: 'Carregamento AC', unit: 'kW', get: (c) => c.carregamento_ac_kw, format: kw },
    { label: 'Carregamento DC', unit: 'kW', get: (c) => c.carregamento_dc_kw, format: kw },
    { label: 'Carga 10–80%', unit: 'min', direction: 'lower', get: (c) => c.carregamento_10_80_min, format: (v) => `${num(v)} min` },
    { label: 'Emissões CO₂', unit: 'g/km', direction: 'lower', get: (c) => c.co2_g_km, format: (v) => `${num(v)} g/km` },
  ],
  performance: [
    { label: 'Potência', unit: 'cv', get: (c) => c.potencia_cv, format: (v) => `${num(v)} cv` },
    { label: 'Binário', unit: 'Nm', get: (c) => c.binario_nm, format: (v) => `${num(v)} Nm` },
    { label: '0–100 km/h', unit: 's', direction: 'lower', get: (c) => c.aceleracao_0_100_s, format: (v) => `${num(v, 1)} s` },
    { label: 'Velocidade máxima', unit: 'km/h', get: (c) => c.velocidade_maxima_kmh, format: (v) => `${num(v)} km/h` },
    {
      label: 'Peso/potência',
      unit: 'kg/cv',
      direction: 'lower',
      get: (c) => (c.peso_kg && c.potencia_cv ? c.peso_kg / c.potencia_cv : undefined),
      format: (v) => `${num(v, 1)} kg/cv`,
    },
  ],
  praticidade: [
    { label: 'Peso (ordem de marcha)', unit: 'kg', get: (c) => c.peso_kg, format: kg },
    { label: 'Tara (vazio)', unit: 'kg', get: (c) => c.peso_vazio_kg, format: kg },
    { label: 'Peso bruto máx.', unit: 'kg', get: (c) => c.peso_bruto_kg, format: kg },
    { label: 'Portas', get: (c) => c.portas, format: (v) => num(v) },
    { label: 'Lugares', get: (c) => c.lugares, format: (v) => num(v) },
    { label: 'Bagageira', unit: 'L', get: (c) => c.dimensoes_mm.bagageira_litros, format: (v) => `${num(v)} L` },
    { label: 'Bagageira dianteira (frunk)', unit: 'L', get: (c) => c.frunk_litros, format: (v) => `${num(v)} L` },
  ],
}

/** No radar "mais longe do centro" é sempre "maior": o peso/potência passa a cv por tonelada. */
const RADAR: Metric[] = [
  METRICS_BY_TAB.performance[0],
  { label: 'cv/t', get: (c) => (c.peso_kg && c.potencia_cv ? (c.potencia_cv / c.peso_kg) * 1000 : undefined), format: (v) => num(v) },
  METRICS_BY_TAB.dimensoes[0],
  METRICS_BY_TAB.dimensoes[1],
  METRICS_BY_TAB.dimensoes[3],
  METRICS_BY_TAB.energia[0],
]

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

function ValueCell({ slot, cell, better, name }: { slot: Slot; cell: SummaryCell; better: boolean; name: string }) {
  const muted = cell.state === 'missing' || cell.state === 'na'
  const tag = STATE_LABELS[cell.state]
  return (
    <td
      className={`py-2 pl-1.5 text-right align-top text-[11px] leading-snug tabular-nums ${
        muted ? 'text-white/40' : better ? 'font-semibold text-white' : 'text-white/85'
      }`}
    >
      <span className="sr-only">{slot}, {name}: </span>
      {cell.text}
      {better && !muted && (
        <span className="ml-1 inline-block rounded-full border border-emerald-400/30 bg-emerald-400/10 px-1 text-[9px] font-medium text-emerald-200">
          melhor
        </span>
      )}
      {!muted && tag && (
        <span className={`block text-[9px] leading-tight font-normal ${cell.state === 'estimated' ? 'text-amber-200/85' : 'text-white/40'}`}>{tag}</span>
      )}
    </td>
  )
}

function SummaryTable({
  rows,
  a,
  b,
  single,
  caption,
}: {
  rows: SummaryRow[]
  a: Car
  b: Car
  single: boolean
  caption: string
}) {
  const nameA = carName(a)
  const nameB = carName(b)
  return (
    <table className="w-full table-fixed border-collapse text-xs">
      <caption className="sr-only">{caption}</caption>
      <colgroup>
        <col className={single ? 'w-[48%]' : 'w-[32%]'} />
        <col className={single ? 'w-[52%]' : 'w-[23%]'} />
        {!single && <col className="w-[23%]" />}
        {!single && <col className="w-[22%]" />}
      </colgroup>
      <thead>
        <tr className="border-b border-white/10 align-bottom text-[10px] tracking-[0.08em] text-white/50 uppercase">
          <th scope="col" className="py-1.5 pr-2 text-left font-medium">Critério</th>
          <th scope="col" className="py-1.5 pl-1.5 text-right font-medium">
            <span className="inline-flex items-center justify-end gap-1"><SlotLetter slot="A" />A</span>
            <span className="mt-0.5 block text-[10px] leading-tight font-normal tracking-normal break-words normal-case text-white/70">{nameA}</span>
          </th>
          {!single && (
            <th scope="col" className="py-1.5 pl-1.5 text-right font-medium">
              <span className="inline-flex items-center justify-end gap-1"><SlotLetter slot="B" />B</span>
              <span className="mt-0.5 block text-[10px] leading-tight font-normal tracking-normal break-words normal-case text-white/70">{nameB}</span>
            </th>
          )}
          {!single && (
            <th scope="col" className="py-1.5 pl-1.5 text-right font-medium normal-case">B − A</th>
          )}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.key} className="border-b border-white/[0.06] align-top">
            <th scope="row" className="py-2 pr-2 text-left text-[11px] leading-snug font-normal text-white/75">
              {row.label}
              {row.note && <span className="block text-[10px] leading-snug text-white/40">{row.note}</span>}
            </th>
            <ValueCell slot="A" cell={row.a} better={row.better === 'A'} name={nameA} />
            {!single && <ValueCell slot="B" cell={row.b} better={row.better === 'B'} name={nameB} />}
            {!single && (
              <td className="py-2 pl-1.5 text-right align-top text-[11px] leading-snug tabular-nums text-white/80">
                {row.deltaText ?? <span className="text-white/35" title="Sem dados comparáveis">—</span>}
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function ConclusionBlock({ conclusion, single }: { conclusion: Conclusion; single: boolean }) {
  return (
    <section className="rounded-xl border border-white/10 bg-white/[0.03] p-3" aria-label="Conclusão">
      <div className="flex flex-wrap items-center gap-2">
        <h4 className="text-[10px] font-semibold tracking-[0.14em] text-white/50 uppercase">Conclusão</h4>
        {conclusion.estimated && conclusion.kind !== 'none' && (
          <span className="rounded-full border border-amber-300/35 bg-amber-300/10 px-2 py-0.5 text-[9px] text-amber-200">Estimado</span>
        )}
      </div>
      <p className="mt-1.5 font-serif text-xl leading-snug text-balance text-white">{conclusion.headline}</p>
      {conclusion.note && <p className="mt-1.5 text-[10px] leading-snug text-white/45">{conclusion.note}</p>}
      {!single && (
        <p className="mt-1.5 text-[10px] leading-snug text-white/40">
          Nenhum carro ganha só por ser maior ou mais pesado. "Melhor" só aparece em critérios com direção clara, como potência, bagageira ou autonomia.
        </p>
      )}
    </section>
  )
}

function VersionFacts({ car, cars, onPickSibling }: { car: Car; cars: Car[]; onPickSibling?: (id: string) => void }) {
  const energy = energyKpi(car)
  const siblings = siblingCars(car, cars)
  if (energy.kind !== 'interval' && energy.kind !== 'note' && !siblings.length) return null
  return (
    <section className="space-y-2 rounded-xl border border-white/10 bg-white/[0.02] p-3">
      {(energy.kind === 'interval' || energy.kind === 'note') && (
        <p className="text-[11px] leading-snug text-white/70">
          {carName(car)}: {energy.label} {energy.value}
          {energy.note ? ` · ${energy.kind === 'interval' ? energy.note : 'sem valor único'}` : ''}
        </p>
      )}
      {siblings.length > 0 && (
        <div>
          <p className="text-[10px] font-semibold tracking-[0.14em] text-white/50 uppercase">Versões neste modelo</p>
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
      )}
    </section>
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
  if (!cost.comparable) {
    return (
      <section className="space-y-1.5 rounded-xl border border-white/10 bg-white/[0.02] p-3">
        <h4 className="text-[10px] font-semibold tracking-[0.14em] text-white/50 uppercase">Custo por 100 km</h4>
        <p className="text-[11px] leading-snug text-white/55">{cost.reason} Sem comparação de custos por 100 km.</p>
      </section>
    )
  }

  const kinds = [...new Set(cost.entries.map((e) => e.tariffKind))]
  return (
    <section className="space-y-2 rounded-xl border border-white/10 bg-white/[0.02] p-3" aria-label="Custo por 100 km">
      <h4 className="text-[10px] font-semibold tracking-[0.14em] text-white/50 uppercase">Custo por 100 km</h4>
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
        Tarifa explícita definida por ti (não vem do catálogo). Custo estimado a partir do consumo WLTP.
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
                <span className="block text-[9px] leading-tight font-normal text-amber-200/85">Estimado</span>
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
    </section>
  )
}

function measureCount(car: Car): string {
  const known = MEASURE_KEYS.filter((key) => measureStatus(car, key) !== 'missing').length
  return `${known}/4`
}

function ProvenanceLine({ car }: { car: Car }) {
  const confidence = car.dataConfidence ? DATA_CONFIDENCE[car.dataConfidence] : null
  return (
    <p className="mt-1 text-[11px] text-white/55">
      {carName(car)}
      {confidence ? ` · ${confidence.label}` : ''}
      {` · medidas ${measureCount(car)}`}
      {car.fonte?.data ? ` · ${car.fonte.data}` : ''}
    </p>
  )
}

function Resumo({
  a,
  b,
  single,
  cars,
  onPickSibling,
}: {
  a: Car
  b: Car
  single: boolean
  cars: Car[]
  onPickSibling?: (id: string) => void
}) {
  // No modo unitário o carro B está oculto: as linhas comparam A consigo próprio.
  const pair = single ? a : b
  const rows = summaryRows(a, pair)
  const evRows = electricRows(a, pair)
  const conclusion = single ? singleConclusion(a) : conclusionFor(a, b)
  const [tariffs, setTariffs] = useState<Tariffs>(loadTariffs)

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

  const cost = single ? null : costPer100Km(a, b, tariffs)

  return (
    <div className="space-y-4">
      <ConclusionBlock conclusion={conclusion} single={single} />
      <VersionFacts car={a} cars={cars} onPickSibling={onPickSibling} />
      {!single && <VersionFacts car={b} cars={cars} />}

      <section className="space-y-2" aria-label={single ? 'Ficha resumida' : 'Resumo da comparação'}>
        <SummaryTable rows={rows} a={a} b={b} single={single} caption={single ? 'Dados principais do veículo A' : 'Resumo da comparação entre A e B'} />
      </section>

      {evRows && (
        <section className="space-y-2 rounded-xl border border-white/10 bg-white/[0.02] p-3" aria-label="Secção do elétrico">
          <div>
            <h4 className="text-[10px] font-semibold tracking-[0.14em] text-white/50 uppercase">Secção do elétrico</h4>
            <p className="mt-0.5 text-[10px] leading-snug text-white/45">
              Autonomia, consumo elétrico e carregamento. O carro não elétrico fica como «Não aplicável», sem barras vazias.
            </p>
          </div>
          <SummaryTable
            rows={evRows}
            a={a}
            b={b}
            single={single}
            caption="Autonomia, consumo e carregamento do veículo elétrico"
          />
        </section>
      )}

      {cost && <CostBlock cost={cost} tariffs={tariffs} onChange={changeTariff} />}
    </div>
  )
}

function Sources({ a, b, single, rows }: { a: Car; b: Car; single: boolean; rows: SummaryRow[] }) {
  const cars: [Slot, Car][] = single ? [['A', a]] : [['A', a], ['B', b]]
  return (
    <details className="group rounded-xl border border-white/10 bg-white/[0.02]">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2.5 text-[11px] font-semibold tracking-[0.12em] text-white/65 uppercase select-none [&::-webkit-details-marker]:hidden">
        <span>Ver fontes</span>
        <span aria-hidden="true" className="text-white/40 transition-transform group-open:rotate-180">▾</span>
      </summary>
      <div className="space-y-3 px-3 pb-3 text-[11px]">
        {cars.map(([slot, car]) => (
          <div key={slot} className="space-y-1">
            <p className="flex items-center gap-1.5 font-medium text-white/85">
              <SlotLetter slot={slot} />
              <span className="break-words">{carName(car)}</span>
            </p>
            <p className="leading-snug text-white/50">
              {car.demo ? (
                'Dados de demonstração (marca fictícia); não são valores oficiais.'
              ) : car.fonte ? (
                <>
                  Verificação local: <a className="underline hover:text-white/80" href={car.fonte.url} target="_blank" rel="noreferrer">abrir a página</a>
                  {car.fonte.data ? ` (${car.fonte.data})` : ''}. O catálogo público não usa este URL como fonte.
                </>
              ) : (
                'Sem fonte indicada para este veículo.'
              )}
            </p>
            {car.dataConfidence && (
              <p className="leading-snug text-white/50" title={DATA_CONFIDENCE[car.dataConfidence].descricao}>
                Confiança dos dados:{' '}
                <span className={TOM_CLASSE[DATA_CONFIDENCE[car.dataConfidence].tom]}>{DATA_CONFIDENCE[car.dataConfidence].label}</span>
                {' · '}{DATA_CONFIDENCE[car.dataConfidence].descricao}
              </p>
            )}
            <ul className="space-y-1 border-t border-white/[0.06] pt-1.5">
              {rows.map((row) => {
                const cell = row[slot === 'A' ? 'a' : 'b']
                return (
                  <li key={row.key} className="flex justify-between gap-3">
                    <span className="text-white/55">{row.label}</span>
                    <span className="text-right leading-snug tabular-nums text-white/75">
                      {cell.text}
                      <span className="block text-[10px] text-white/40">{sourceDetail(car, cell)}</span>
                    </span>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </div>
    </details>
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
  const [tab, setTab] = useState<TabId>('resumo')

  // O painel só existe quando está aberto: ao montar, o foco vai para o botão de fechar.
  useEffect(() => {
    close.current?.focus({ preventScroll: true })
  }, [])

  const axes: RadarAxis[] = RADAR.flatMap((m) => {
    const va = m.get(a)
    const vb = m.get(b)
    if (va === undefined || vb === undefined) return []
    return [{ label: m.label, values: [va, vb], text: [m.format(va), m.format(vb)], max: Math.max(...cars.map((c) => m.get(c) ?? 0), 1) }]
  })

  const visibleCars = single ? [a] : [a, b]
  const allFeatureIds = [...new Set(visibleCars.flatMap((c) => c.features ?? []))]
  const isDemoPair = visibleCars.some((c) => c.demo || DEMO_IDS.has(c.id))

  const pair = single ? a : b
  const sourceRows = [...summaryRows(a, pair), ...(electricRows(a, pair) ?? [])]
  const tabMetrics = tab === 'resumo' || tab === 'equipamento' ? [] : METRICS_BY_TAB[tab]
  const presentMetrics = tabMetrics.filter((m) => m.get(a) !== undefined || (!single && m.get(b) !== undefined))
  const hiddenCount = tabMetrics.length - presentMetrics.length
  const metricUnit = (m: Metric) =>
    m.label === 'Consumo WLTP' ? (consumptionOf(a)?.unit ?? (single ? undefined : consumptionOf(b)?.unit)) : m.unit

  return (
    <aside
      aria-label="Especificações"
      className="z-30 flex w-full min-w-0 shrink-0 flex-col border-t border-white/10 bg-[#0a0c12]/90 text-white backdrop-blur-2xl lg:h-[calc(100dvh-4rem)] lg:w-[clamp(360px,30vw,560px)] lg:border-t-0 lg:border-l"
    >
      <header className="flex items-start justify-between px-6 pt-5 pb-2">
        <div>
          <h3 className="font-serif text-3xl leading-none">{single ? 'Ficha técnica' : 'Frente a frente'}</h3>
          <p className="mt-1 text-[11px] text-white/50">Comparação de proporções e dados técnicos</p>
          <ProvenanceLine car={a} />
          {!single && <ProvenanceLine car={b} />}
        </div>
        <button ref={close} type="button" className="icon" title="Fechar (Esc)" onClick={onClose}>
          <X size={18} />
        </button>
      </header>

      <nav className="flex flex-wrap gap-1 border-b border-white/10 px-6 pb-3" aria-label="Categorias de comparação">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            aria-pressed={tab === item.id}
            className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] whitespace-nowrap transition-colors ${
              tab === item.id ? 'bg-white/15 text-white' : 'text-white/55 hover:text-white'
            }`}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <div className="space-y-5 overflow-y-auto px-6 py-4">
        {tab === 'resumo' && <Resumo a={a} b={b} single={single} cars={cars} onPickSibling={onPickSibling} />}

        {tab === 'dimensoes' && (
          <div className="space-y-4">
            <div className="space-y-2 rounded-xl border border-white/10 bg-white/[0.02] p-3">
              <p className="text-[10px] font-semibold tracking-[0.14em] text-white/50 uppercase">Silhueta lateral</p>
              <BlueprintOverlay a={a} b={single ? undefined : b} showTop />
            </div>
            <div className="space-y-1.5 rounded-xl border border-white/10 bg-white/[0.02] p-3">
              <p className="text-[10px] font-semibold tracking-[0.14em] text-white/50 uppercase">O que significa cada sigla</p>
              <dl className="space-y-1.5 text-[11px] leading-snug text-white/70">
                {DIMENSION_LEGEND.map((item) => (
                  <div key={item.code}>
                    <dt className="inline font-semibold text-white">
                      <span className="num mr-1.5 rounded bg-white/10 px-1 py-0 text-[10px]">{item.code}</span>
                      {item.name}:{' '}
                    </dt>
                    <dd className="inline">{item.short} <span className="text-white/50">{item.why}</span></dd>
                  </div>
                ))}
              </dl>
            </div>
            {!single && axes.length >= 3 && (
              <div className="space-y-1.5 rounded-xl border border-white/10 bg-white/[0.02] p-3">
                <p className="text-[10px] font-semibold tracking-[0.14em] text-white/50 uppercase">Perfil de desempenho</p>
                <RadarChart axes={axes} names={[`${a.marca} ${a.modelo}`, `${b.marca} ${b.modelo}`]} />
              </div>
            )}
          </div>
        )}

        {tab === 'praticidade' && (
          <div className="space-y-3">
            {onChangeGarageBay && <GarageControls bay={garageBay} onChange={onChangeGarageBay} />}
            <GarageSchematic car={a} slot="A" bay={garageBay} />
            {!single && <GarageSchematic car={b} slot="B" bay={garageBay} />}
          </div>
        )}

        {tab === 'equipamento' ? (
          allFeatureIds.length === 0 ? (
            <p className="rounded-xl border border-white/10 bg-white/5 p-4 text-xs text-white/60">
              {single
                ? 'Sem dados de equipamento estruturado para este veículo nesta fonte. Quando tiver uma ficha autorizada ou feed de parceiro com equipamento, as funcionalidades aparecem aqui.'
                : 'Sem dados de equipamento estruturado para estes dois veículos nesta fonte. Quando o carro tiver uma ficha autorizada ou feed de parceiro com equipamento, as funcionalidades aparecem aqui comparadas lado a lado.'}
            </p>
          ) : (
            <div className="space-y-4">
              <p className="text-[11px] text-white/55 tabular-nums">
                {allFeatureIds.length} funcionalidade{allFeatureIds.length === 1 ? '' : 's'} estruturada
                {allFeatureIds.length === 1 ? '' : 's'} encontrada{allFeatureIds.length === 1 ? '' : 's'}.
              </p>
              {(Object.keys(FEATURE_CATEGORY_LABELS) as FeatureCategory[]).map((cat) => {
                const defs = allFeatureIds
                  .map(getFeatureDef)
                  .filter((d): d is NonNullable<typeof d> => d != null && d.category === cat)
                if (!defs.length) return null
                return (
                  <div key={cat} className="space-y-1.5">
                    <h4 className="text-[10px] font-semibold tracking-[0.14em] text-white/55 uppercase">
                      {FEATURE_CATEGORY_LABELS[cat]}
                    </h4>
                    <ul className="space-y-1 text-xs">
                      {defs.map((def) => {
                        const hasA = Boolean(a.features?.includes(def.id))
                        const hasB = Boolean(b.features?.includes(def.id))
                        return (
                          <li
                            key={def.id}
                            className={`grid items-center gap-3 ${single ? 'grid-cols-[1fr_auto]' : 'grid-cols-[1fr_auto_auto]'}`}
                          >
                            <span className="text-white/85">{def.label}</span>
                            <span className="w-6 text-center font-semibold" style={{ color: hasA ? SLOT_COLORS.A : undefined }}>
                              {hasA ? '✓' : '—'}
                            </span>
                            {!single && (
                              <span className="w-6 text-center font-semibold" style={{ color: hasB ? SLOT_COLORS.B : undefined }}>
                                {hasB ? '✓' : '—'}
                              </span>
                            )}
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                )
              })}
            </div>
          )
        ) : tab === 'resumo' ? null : (
          <div className="space-y-3">
            {presentMetrics.map((m) => {
              const unit = metricUnit(m)
              return (
                <ComparisonBar
                  key={m.label}
                  label={m.label}
                  description={METRIC_DESCRIPTIONS[m.label]}
                  note={m.label === 'Consumo WLTP' ? unit : m.note}
                  unit={unit}
                  measureKey={m.measureKey}
                  direction={m.direction}
                  aCar={a}
                  bCar={single ? undefined : b}
                  va={m.get(a)}
                  vb={single ? undefined : m.get(b)}
                  format={m.format}
                />
              )
            })}
            {presentMetrics.length === 0 && (
              <p className="rounded-xl border border-white/10 bg-white/5 p-3 text-xs text-white/60">
                Ainda não há dados desta categoria nesta fonte. Consulta a página oficial na secção abaixo.
              </p>
            )}
            {hiddenCount > 0 && presentMetrics.length > 0 && (
              <p className="text-[10px] text-white/40">
                {hiddenCount} métrica{hiddenCount === 1 ? '' : 's'} sem dados nesta fonte (ocultada{hiddenCount === 1 ? '' : 's'} para clareza).
              </p>
            )}
          </div>
        )}

        <Sources a={a} b={b} single={single} rows={sourceRows} />
        {isDemoPair && (
          <p className="text-xs text-white/45">Aurora, Vela e Lumo são marcas fictícias, com dados de demonstração.</p>
        )}
      </div>
    </aside>
  )
}
