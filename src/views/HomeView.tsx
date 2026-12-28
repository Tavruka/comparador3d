import { Box, Car as CarIcon, ChevronDown } from 'lucide-react'
import { useState } from 'react'
import type { Car } from '../data/cars'
import { BRAND_CONFIG } from '../config/brand'
import { ACCENT, fuel, name, range, type Shared } from '../lib/axis'
import { num, signed } from '../lib/format'
import TypeFilter from '../components/TypeFilter'
import { VEHICLE_TYPE_LABELS, filterByType, vehicleType } from '../lib/vehicleType'
import BlueprintOverlay from '../components/infographics/BlueprintOverlay'
import SeletorCarroModal from '../components/SeletorCarroModal'
import { brandLabel, energyKpi } from '../lib/catalogPresentation'

interface Duel {
  title: string
  subtitle: string
  a: Car
  b: Car
}

// Cada carro é um recorte de public/background-entry.jpg (1344×756):
// x = 60 (A) ou 710 (B), y = 340, 580×340 px. Se a imagem mudar, ajustar estes valores.
const HERO_CARS = [
  { slot: 'A', position: '7.85% 81.73%', side: 'lg:left-[max(-1rem,calc(50%-35rem))]' },
  { slot: 'B', position: '92.93% 81.73%', side: 'lg:right-[max(-1rem,calc(50%-35rem))]' },
] as const

const HERO_MASK = 'radial-gradient(closest-side, #000 68%, transparent 100%)'

function pairSummary(a: Car, b: Car) {
  const items: { label: string; value: string }[] = []
  const ra = range(a)
  const rb = range(b)
  if (ra != null && rb != null && ra !== rb) {
    items.push({ label: 'WLTP', value: `${name(b)} ${signed(rb - ra)} km` })
  }
  if (a.potencia_cv != null && b.potencia_cv != null && a.potencia_cv !== b.potencia_cv) {
    items.push({ label: 'Potência', value: `${name(b)} ${signed(b.potencia_cv - a.potencia_cv)} cv` })
  }
  const dLen = (b.dimensoes_mm.comprimento - a.dimensoes_mm.comprimento) / 10
  if (Math.abs(dLen) >= 2) {
    items.push({ label: 'Comp.', value: `${name(b)} ${signed(dLen, 1)} cm` })
  }
  return items.slice(0, 3)
}

/** Par da mesma família com comprimento próximo (diferença até 15%). */
function pickClosePair(pool: Car[]): [Car, Car] | null {
  const sorted = [...pool].sort((x, y) => x.dimensoes_mm.comprimento - y.dimensoes_mm.comprimento || name(x).localeCompare(name(y), 'pt'))
  let best: [Car, Car] | null = null
  let bestGap = Infinity
  for (let i = 0; i < sorted.length; i++) {
    for (let j = i + 1; j < sorted.length; j++) {
      const a = sorted[i]
      const b = sorted[j]
      if (a.demo || b.demo) continue
      if (a.marca === b.marca && a.modelo.split(/\s+/)[0] === b.modelo.split(/\s+/)[0]) continue
      const gap = b.dimensoes_mm.comprimento - a.dimensoes_mm.comprimento
      const base = Math.max(a.dimensoes_mm.comprimento, b.dimensoes_mm.comprimento)
      if (base > 0 && gap / base > 0.15) break
      if (gap < bestGap) {
        best = [a, b]
        bestGap = gap
      }
    }
  }
  return best
}

export default function HomeView({ cars, picks, pick, duel, types, setTypes }: Shared) {
  const [slotOpen, setSlotOpen] = useState<'A' | 'B' | null>(null)
  const byName = (pattern: RegExp) => cars.find((car) => pattern.test(name(car)))
  const electricSuv = cars.filter((car) => car.segmento === 'SUV' && fuel(car) === 'Elétrico')
  const city = cars
    .filter((car) => vehicleType(car) === 'citadino')
    .sort((a, b) => a.dimensoes_mm.comprimento - b.dimensoes_mm.comprimento)

  const sedanPair = pickClosePair(cars.filter((car) => vehicleType(car) === 'berlina' && fuel(car) === 'Elétrico'))
    ?? [byName(/CLA 250|i5/), byName(/i4 eDrive40|ES/)] as [Car | undefined, Car | undefined]
  const suvPair = pickClosePair(electricSuv) ?? [electricSuv[0], electricSuv[1]]
  const cityPair = pickClosePair(city.filter((car) => car.dimensoes_mm.comprimento >= 3000)) ?? [city[0], city[1]]

  const duels = [
    {
      title: 'Berlinas Elétricas',
      subtitle: 'Espaço, energia e potência, conforme os dados disponíveis',
      a: sedanPair[0],
      b: sedanPair[1],
    },
    {
      title: 'SUVs Elétricos',
      subtitle: 'Porte, energia e garagem, conforme os dados disponíveis',
      a: suvPair[0],
      b: suvPair[1],
    },
    {
      title: 'Citadinos',
      subtitle: 'Agilidade, peso e energia, conforme os dados disponíveis',
      a: cityPair[0],
      b: cityPair[1],
    },
  ].filter((item): item is Duel => Boolean(item.a && item.b && item.a.id !== item.b.id))

  const same = Boolean(picks.A && picks.B && picks.A === picks.B)
  const canDuel = Boolean(picks.A && picks.B && !same)

  return (
    <div className="relative isolate overflow-hidden px-4 py-10 md:py-16">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[36rem]"
        style={{
          background:
            'radial-gradient(45% 60% at 15% 30%, color-mix(in srgb, var(--accent-a) 14%, transparent), transparent), radial-gradient(45% 60% at 85% 30%, color-mix(in srgb, var(--accent-b) 14%, transparent), transparent)',
        }}
      />
      {/* Grelha de chão em perspetiva, por trás dos carros. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-40 hidden h-72 overflow-hidden [mask-image:linear-gradient(transparent,#000_40%,transparent)] lg:block">
        <div className="absolute -inset-x-1/2 -top-1/2 h-[200%] [background-image:linear-gradient(rgba(125,170,210,0.13)_1px,transparent_1px),linear-gradient(90deg,rgba(125,170,210,0.13)_1px,transparent_1px)] [background-size:56px_56px] [transform:perspective(420px)_rotateX(62deg)]" />
      </div>

      <div className="relative">
        {/* Telemóvel: os dois carros lado a lado. Desktop: um de cada lado do título. */}
        <div aria-hidden="true" className="pointer-events-none mx-auto grid max-w-xl grid-cols-2 lg:static lg:block lg:max-w-none">
          {HERO_CARS.map(({ slot, position, side }) => (
            <div
              key={slot}
              className={`aspect-[58/34] mix-blend-lighten lg:absolute lg:top-4 lg:w-[min(22rem,26vw)] ${side}`}
              style={{
                backgroundImage: 'url(/background-entry.jpg)',
                backgroundSize: '231.72% auto',
                backgroundPosition: position,
                maskImage: HERO_MASK,
                WebkitMaskImage: HERO_MASK,
              }}
            />
          ))}
        </div>

        <div className="relative mx-auto max-w-xl text-center lg:min-h-56">
          <p className="text-[11px] font-medium tracking-[0.28em] text-zinc-400 uppercase">{BRAND_CONFIG.tagline}</p>
          <h1 className="mt-4 font-title text-4xl font-semibold tracking-tight text-balance md:text-5xl">
            Compara carros novos lado a lado.
          </h1>
          <p className="mx-auto mt-4 max-w-md text-sm text-zinc-400 md:text-base">
            Autonomia, consumos, potência, equipamento, garagem e proporções em 3D num só sítio.
          </p>
          <p className="mt-2 text-[11px] text-zinc-500">
            Silhuetas ilustrativas à escala real · Dados abertos e fichas de referência por confirmar · Sem ligação às marcas
          </p>
        </div>
      </div>

      <div className="relative mx-auto mt-6 max-w-3xl text-center">
        <div className="glass rounded-2xl p-4 shadow-2xl shadow-black/50 md:p-5">
          <TypeFilter cars={cars} selected={types} onChange={setTypes} className="justify-center" />

          <div className="mt-4 grid items-end gap-3 text-left md:grid-cols-[1fr_auto_1fr]">
            {(['A', 'B'] as const).map((slot) => {
              const selected = cars.find((car) => car.id === picks[slot])
              return (
                <div key={slot} className={`flex min-w-0 flex-col gap-2 ${slot === 'B' ? 'md:order-3' : ''}`}>
                  <span className="pl-1 text-[11px] tracking-[0.2em] text-zinc-400 uppercase">Veículo {slot}</span>
                  <button
                    type="button"
                    aria-label={`Escolher Veículo ${slot}`}
                    onClick={() => setSlotOpen(slot)}
                    className="field flex w-full items-center gap-2 pr-3! pl-3! text-left"
                    style={{ borderColor: ACCENT[slot] }}
                  >
                    <CarIcon aria-hidden="true" className="size-4 shrink-0 text-zinc-400" />
                    <span className={`min-w-0 flex-1 truncate ${selected ? 'text-white' : 'text-zinc-400'}`}>
                      {selected ? `${name(selected)} · ${energyKpi(selected).label} ${energyKpi(selected).value}` : `Escolher Veículo ${slot}`}
                    </span>
                    <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-zinc-400" />
                  </button>
                </div>
              )
            })}
            <span
              aria-hidden="true"
              className="hidden h-12 w-11 place-items-center bg-cyan-400/60 [clip-path:polygon(50%_0,100%_25%,100%_75%,50%_100%,0_75%,0_25%)] md:order-2 md:grid"
            >
              <span className="grid h-[calc(100%-3px)] w-[calc(100%-3px)] place-items-center bg-[#0b1a22] font-title text-base font-bold text-cyan-300 [clip-path:inherit]">
                VS
              </span>
            </span>
          </div>

          <button
            type="button"
            disabled={!canDuel}
            onClick={() => picks.A && picks.B && duel(picks.A, picks.B)}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-cyan-300 to-sky-500 px-8 py-2.5 font-semibold text-slate-950 shadow-[0_0_24px_rgba(34,211,238,0.45)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-70 disabled:shadow-none"
          >
            <Box aria-hidden="true" className="size-4" />
            Comparar em 3D
          </button>
          {same && <p className="mt-3 text-xs text-amber-200/80">Escolhe dois carros diferentes para iniciar a comparação.</p>}
        </div>

        <h2 className="mt-12 mb-1 text-left font-title text-2xl">Duelos da mesma família</h2>
        <p className="mb-4 text-left text-xs text-zinc-500">
          Comparar dentro do mesmo segmento destaca melhor autonomia, potência, peso e diferenças reais de porte.
        </p>
        <div className="grid gap-4 text-left md:grid-cols-3">
          {duels.map(({ title, subtitle, a, b }) => {
            const metrics = pairSummary(a, b)
            return (
              <button
                key={title}
                type="button"
                onClick={() => duel(a.id, b.id)}
                className="glass flex flex-col gap-3 p-5 text-left transition hover:-translate-y-1 focus-visible:-translate-y-1"
              >
                <div>
                  <b className="font-title text-lg">{title}</b>
                  <p className="mt-0.5 text-[11px] text-zinc-400">{subtitle}</p>
                </div>
                <BlueprintOverlay a={a} b={b} compact />
                <div className="space-y-0.5 text-sm">
                  <p className="flex items-center gap-2" style={{ color: ACCENT.A }}>
                    <span className="w-4 border-t-2" style={{ borderColor: ACCENT.A }} aria-hidden="true" />
                    <span className="truncate">{name(a)}</span>
                  </p>
                  <p className="flex items-center gap-2" style={{ color: ACCENT.B }}>
                    <span className="w-4 border-t-2 border-dashed" style={{ borderColor: ACCENT.B }} aria-hidden="true" />
                    <span className="truncate">{name(b)}</span>
                  </p>
                </div>
                {metrics.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 border-t border-white/[0.07] pt-2.5">
                    {metrics.map((m) => (
                      <span
                        key={m.label}
                        className="num rounded-md bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-zinc-300"
                      >
                        <span className="text-zinc-500">{m.label}</span> {m.value}
                      </span>
                    ))}
                  </div>
                )}
                {(a.demo || b.demo) && (
                  <p className="text-[10px] text-zinc-500">
                    Inclui ficha de demonstração · {num(a.dimensoes_mm.comprimento)} vs {num(b.dimensoes_mm.comprimento)} mm
                  </p>
                )}
              </button>
            )
          })}
        </div>
        {!duels.length && <p className="text-left text-sm text-zinc-400">Ainda não há carros suficientes para sugerir duelos.</p>}
      </div>

      {slotOpen && (
        <SeletorCarroModal
          carros={filterByType(cars, types).map((car) => ({
            id: car.id,
            marca: brandLabel(car.marca),
            modelo: car.modelo,
            segmento: VEHICLE_TYPE_LABELS[vehicleType(car)],
            motor: fuel(car) ?? '',
            cv: car.potencia_cv ?? null,
            energia: `${energyKpi(car).label} ${energyKpi(car).value}`,
          }))}
          slot={slotOpen}
          onEscolher={(id, slot) => { pick(slot, id); setSlotOpen(null) }}
          onFechar={() => setSlotOpen(null)}
        />
      )}
    </div>
  )
}
