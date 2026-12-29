import type { Car } from '../../data/cars'
import { BAY, GARAGE_COLORS, GARAGE_PRESETS, assessGarage, clampGarageBay, type GarageBay, type GarageMeasure } from '../../lib/garage'
import { SLOT_COLORS } from '../../lib/theme'

/** Controlo compacto de medidas universais e personalizadas de garagem. */
export function GarageControls({ bay, onChange }: { bay: GarageBay; onChange: (next: GarageBay) => void }) {
  const selectedPreset = GARAGE_PRESETS.find((p) => p.comprimento === bay.comprimento && p.largura === bay.largura)?.id ?? 'custom'

  return (
    <div className="space-y-2 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-[11px]">
      <label className="flex flex-col gap-1">
        <span className="text-[10px] tracking-[0.12em] text-white/55 uppercase">A minha garagem</span>
        <select
          className="field !py-1.5 !text-xs"
          value={selectedPreset}
          onChange={(e) => {
            const preset = GARAGE_PRESETS.find((p) => p.id === e.target.value)
            if (preset) onChange(preset)
          }}
        >
          {GARAGE_PRESETS.map((p) => (
            <option key={p.id} value={p.id}>{p.label}</option>
          ))}
          <option value="custom">Personalizada</option>
        </select>
      </label>

      <div className="grid grid-cols-6 gap-2">
        {FIELDS.map(({ key, label, span }) => (
          <label key={key} className={`flex flex-col gap-0.5 text-[10px] text-white/60 ${span}`}>
            {label} (cm)
            {/* Só grava ao sair do campo ou com Enter, para não limitar o número a meio. */}
            <input
              key={bay[key]}
              type="number"
              step={5}
              className="field !py-1 !text-xs tabular-nums"
              defaultValue={Math.round(bay[key] / 10)}
              onBlur={(e) => {
                const cm = Number(e.target.value)
                if (Number.isFinite(cm) && cm > 0 && cm * 10 !== bay[key]) onChange(clampGarageBay({ ...bay, [key]: cm * 10, id: 'custom' }))
              }}
              onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
            />
          </label>
        ))}
      </div>
    </div>
  )
}

const FIELDS: { key: GarageMeasure; label: string; span: string }[] = [
  { key: 'comprimento', label: 'Comprimento', span: 'col-span-2' },
  { key: 'largura', label: 'Largura', span: 'col-span-2' },
  { key: 'altura', label: 'Altura', span: 'col-span-2' },
  { key: 'portaoLargura', label: 'Portão: largura', span: 'col-span-3' },
  { key: 'portaoAltura', label: 'Portão: altura', span: 'col-span-3' },
]

/** Resultado em texto para um carro, com a garagem do utilizador. */
export function GarageVerdict({ car, slot, bay = BAY }: { car: Car; slot: 'A' | 'B'; bay?: GarageBay }) {
  const r = assessGarage(car, bay)
  return (
    <div className="flex items-start gap-2 text-[11px] leading-snug">
      <b className="num rounded border px-1 text-[9px]" style={{ borderColor: SLOT_COLORS[slot], color: SLOT_COLORS[slot] }}>{slot}</b>
      <p>
        <b style={{ color: GARAGE_COLORS[r.status] }}>{r.message}</b>
        <span className="block text-white/60">Portas: {r.side} cm de cada lado · comprimento: {r.length} cm</span>
        <span className="block text-white/60">
          Portão: {r.gateSide} cm de cada lado · {r.gateTop} cm por cima
        </span>
        {!r.mirrorsKnown && (
          <span className="mt-1 block rounded border border-[#ffb000]/50 bg-[#ffb000]/10 px-2 py-1 text-[#ffcf66]">
            Portão calculado sem contar os espelhos: confirma a largura com eles.
          </span>
        )}
      </p>
    </div>
  )
}
