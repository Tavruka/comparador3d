import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import RadarChart, { type RadarAxis } from './RadarChart'
import ComparisonBar from '../infographics/ComparisonBar'
import BlueprintOverlay from '../infographics/BlueprintOverlay'
import GarageSchematic, { GarageControls } from '../infographics/GarageSchematic'
import type { ModelReport } from '../CarModel'
import { eur, num } from '../../lib/format'
import { BAY, type GarageBay } from '../../lib/garage'
import { DIMENSION_LEGEND, METRIC_DESCRIPTIONS } from '../../lib/measureDescriptions'
import { FEATURE_CATEGORY_LABELS, getFeatureDef, type FeatureCategory } from '../../lib/extractFeatures'
import { SLOT_COLORS } from '../../lib/theme'
import type { Car, MeasureKey } from '../../data/cars'

type TabId = 'dimensoes' | 'energia' | 'performance' | 'praticidade' | 'equipamento'

const TABS: { id: TabId; label: string }[] = [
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

const rangeValue = (c: Car) =>
  c.autonomia_ou_consumo?.tipo === 'autonomia' ? c.autonomia_ou_consumo.valor : undefined

const METRICS_BY_TAB: Record<Exclude<TabId, 'equipamento'>, Metric[]> = {
  dimensoes: [
    { label: 'Comprimento', unit: 'mm', measureKey: 'comprimento', get: (c) => c.dimensoes_mm.comprimento, format: mm },
    { label: 'Largura', note: 'sem espelhos', unit: 'mm', measureKey: 'largura', get: (c) => c.dimensoes_mm.largura, format: mm },
    { label: 'Largura com espelhos', unit: 'mm', get: (c) => c.dimensoes_mm.largura_com_espelhos, format: mm },
    { label: 'Altura', unit: 'mm', measureKey: 'altura', get: (c) => c.dimensoes_mm.altura, format: mm },
    { label: 'Entre eixos', unit: 'mm', measureKey: 'distancia_eixos', get: (c) => c.dimensoes_mm.distancia_eixos, format: mm },
  ],
  energia: [
    { label: 'Preço', unit: '€', direction: 'lower', get: (c) => c.preco_eur, format: eur },
    { label: 'Autonomia WLTP', unit: 'km', get: rangeValue, format: (v) => `${num(v)} km` },
    {
      label: 'Consumo WLTP',
      direction: 'lower',
      get: (c) => c.consumo_wltp?.valor ?? (c.autonomia_ou_consumo?.tipo === 'consumo' ? c.autonomia_ou_consumo.valor : undefined),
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
    { label: 'Peso (ordem de marcha)', unit: 'kg', direction: 'lower', get: (c) => c.peso_kg, format: kg },
    { label: 'Tara (vazio)', unit: 'kg', direction: 'lower', get: (c) => c.peso_vazio_kg, format: kg },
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
  METRICS_BY_TAB.energia[1],
]

interface SpecsDrawerProps {
  open: boolean
  cars: Car[]
  onClose: () => void
  a: Car
  b: Car
  single?: boolean
  garageBay?: GarageBay
  onChangeGarageBay?: (next: GarageBay) => void
  reports: Record<string, ModelReport>
}

export default function SpecsDrawer({
  open,
  cars,
  onClose,
  a,
  b,
  single = false,
  garageBay = BAY,
  onChangeGarageBay,
}: SpecsDrawerProps) {
  const close = useRef<HTMLButtonElement>(null)
  const [tab, setTab] = useState<TabId>('dimensoes')

  useEffect(() => {
    if (open) close.current?.focus({ preventScroll: true })
  }, [open])

  const axes: RadarAxis[] = RADAR.flatMap((m) => {
    const va = m.get(a)
    const vb = m.get(b)
    if (va === undefined || vb === undefined) return []
    return [{ label: m.label, values: [va, vb], text: [m.format(va), m.format(vb)], max: Math.max(...cars.map((c) => m.get(c) ?? 0), 1) }]
  })

  const efficiency = (c: Car) => {
    if (c.consumo_wltp) return `Consumo WLTP: ${num(c.consumo_wltp.valor, 1)} ${c.consumo_wltp.unidade}`
    const e = c.autonomia_ou_consumo
    return e && `${e.tipo === 'consumo' ? 'Consumo' : 'Autonomia'}: ${num(e.valor, 1)} ${e.unidade}`
  }

  const visibleCars = single ? [a] : [a, b]
  const allFeatureIds = [...new Set(visibleCars.flatMap((c) => c.features ?? []))]
  const isDemoPair = visibleCars.some((c) => c.id === 'aurora-terra' || c.id === 'vela-s' || c.id === 'lumo-go')

  return (
    <aside
      aria-label="Especificações"
      inert={!open}
      className={`absolute inset-y-0 right-0 z-30 flex w-full max-w-md flex-col border-l border-white/10 bg-[#0a0c12]/90 text-white backdrop-blur-2xl transition-transform duration-500 ease-out ${open ? 'translate-x-0' : 'translate-x-full'}`}
    >
      <header className="flex items-start justify-between px-6 pt-5 pb-2">
        <div>
          <h3 className="font-serif text-3xl leading-none">{single ? 'Ficha técnica' : 'Frente a frente'}</h3>
          <p className="mt-1 text-[11px] text-white/50">Comparação de proporções e dados técnicos</p>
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
        ) : (
          (() => {
            const tabMetrics = METRICS_BY_TAB[tab]
            const present = tabMetrics.filter(
              (m) => m.get(a) !== undefined || (!single && m.get(b) !== undefined),
            )
            const hiddenCount = tabMetrics.length - present.length
            return (
              <div className="space-y-3">
                {present.map((m) => {
                  const unit =
                    m.label === 'Consumo WLTP'
                      ? (a.consumo_wltp?.unidade ?? (!single ? b.consumo_wltp?.unidade : undefined))
                      : m.unit
                  return (
                    <ComparisonBar
                      key={m.label}
                      label={m.label}
                      description={METRIC_DESCRIPTIONS[m.label]}
                      note={m.label === 'Consumo WLTP' ? unit : m.note}
                      unit={m.label === 'Consumo WLTP' ? unit : m.unit}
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
                {present.length === 0 && (
                  <p className="rounded-xl border border-white/10 bg-white/5 p-3 text-xs text-white/60">
                    Ainda não há dados desta categoria nesta fonte. Consulta a página oficial na secção abaixo.
                  </p>
                )}
                {hiddenCount > 0 && present.length > 0 && (
                  <p className="text-[10px] text-white/40">
                    {hiddenCount} métrica{hiddenCount === 1 ? '' : 's'} sem dados nesta fonte (ocultada{hiddenCount === 1 ? '' : 's'} para clareza).
                  </p>
                )}
              </div>
            )
          })()
        )}

        <dl className="space-y-3 border-t border-white/10 pt-4 text-xs">
          {visibleCars.map((car, i) => (
            <div key={car.id}>
              <dt className="flex items-center gap-2 text-sm">
                <span className="size-1.5 rounded-full" style={{ background: SLOT_COLORS[i ? 'B' : 'A'] }} />
                {car.marca} {car.modelo}
              </dt>
              {car.motorizacao && <dd className="mt-1 text-white/70">{car.motorizacao}</dd>}
              {efficiency(car) && <dd className="text-white/70">{efficiency(car)}</dd>}
              {car.bateria_kwh && <dd className="text-white/70">Bateria: {num(car.bateria_kwh, 1)} kWh</dd>}
              {car.homologacao_eu && <dd className="text-white/45 tabular-nums">Homologação UE: {car.homologacao_eu}</dd>}
              {car.fonte && (
                <dd>
                  <a className="underline text-white/70" href={car.fonte.url} target="_blank" rel="noreferrer">
                    Página oficial{car.fonte.data ? `, ${car.fonte.data}` : ''}
                  </a>
                </dd>
              )}
            </div>
          ))}
        </dl>
        {isDemoPair && (
          <p className="text-xs text-white/45">Aurora, Vela e Lumo são marcas fictícias, com dados de demonstração.</p>
        )}
      </div>
    </aside>
  )
}
