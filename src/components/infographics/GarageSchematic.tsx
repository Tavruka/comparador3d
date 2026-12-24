import type { Car } from '../../data/cars'
import { BAY, GARAGE_COLORS, GARAGE_PRESETS, assessGarage, clampGarageBay, type GarageBay } from '../../lib/garage'
import { SLOT_COLORS } from '../../lib/theme'

/** Controlo compacto de medidas universais e personalizadas de garagem. */
export function GarageControls({ bay, onChange }: { bay: GarageBay; onChange: (next: GarageBay) => void }) {
  const selectedPreset = GARAGE_PRESETS.find((p) => p.comprimento === bay.comprimento && p.largura === bay.largura)?.id ?? 'custom'

  return (
    <div className="space-y-2 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-[11px]">
      <label className="flex flex-col gap-1">
        <span className="text-[10px] tracking-[0.12em] text-white/55 uppercase">Tamanho da garagem</span>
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

      <div className="grid grid-cols-2 gap-2">
        <label className="flex flex-col gap-0.5 text-[10px] text-white/60">
          Comprimento (cm)
          <input
            type="number"
            min={300}
            max={900}
            step={5}
            className="field !py-1 !text-xs tabular-nums"
            value={Math.round(bay.comprimento / 10)}
            onChange={(e) => {
              const cm = Number(e.target.value)
              if (Number.isFinite(cm) && cm > 0) onChange(clampGarageBay({ comprimento: cm * 10, largura: bay.largura, id: 'custom' }))
            }}
          />
        </label>
        <label className="flex flex-col gap-0.5 text-[10px] text-white/60">
          Largura (cm)
          <input
            type="number"
            min={180}
            max={500}
            step={5}
            className="field !py-1 !text-xs tabular-nums"
            value={Math.round(bay.largura / 10)}
            onChange={(e) => {
              const cm = Number(e.target.value)
              if (Number.isFinite(cm) && cm > 0) onChange(clampGarageBay({ comprimento: bay.comprimento, largura: cm * 10, id: 'custom' }))
            }}
          />
        </label>
      </div>
    </div>
  )
}

/**
 * Planta SVG de um lugar de estacionamento configurável
 * com o carro desenhado à escala e folgas em centímetros.
 */
export default function GarageSchematic({ car, slot = 'A', bay = BAY }: { car: Car; slot?: 'A' | 'B'; bay?: GarageBay }) {
  const result = assessGarage(car, bay)
  const color = GARAGE_COLORS[result.status]
  const carColor = SLOT_COLORS[slot]
  const hasMirrors = car.dimensoes_mm.largura_com_espelhos != null
  const widthMm = car.dimensoes_mm.largura_com_espelhos ?? car.dimensoes_mm.largura
  const sideCm = Math.floor((bay.largura - widthMm) / 20)

  const vbW = 300
  const vbH = 156
  const maxBoxW = 228
  const maxBoxH = 108
  const scale = Math.min(maxBoxW / bay.comprimento, maxBoxH / bay.largura)
  const bayW = bay.comprimento * scale
  const bayH = bay.largura * scale
  const bayX = (vbW - bayW) / 2
  const bayY = (vbH - bayH) / 2

  const cL = car.dimensoes_mm.comprimento * scale
  const cW = widthMm * scale
  const cx = vbW / 2 - cL / 2
  const cy = vbH / 2 - cW / 2

  return (
    <figure className="space-y-1.5 rounded-xl border border-white/10 bg-white/[0.03] p-3">
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <span className="font-medium text-white/85 tabular-nums">
          Lugar {Math.round(bay.comprimento / 10)} × {Math.round(bay.largura / 10)} cm
        </span>
        <span className="font-semibold" style={{ color }}>{result.message}</span>
      </div>
      <svg
        viewBox={`0 0 ${vbW} ${vbH}`}
        className="w-full"
        role="img"
        aria-label={`Teste de garagem para ${car.marca} ${car.modelo}: ${result.message}, ${sideCm} cm de folga lateral por lado, ${result.length} cm de folga em comprimento.`}
      >
        <rect
          x={bayX}
          y={bayY}
          width={bayW}
          height={bayH}
          rx={4}
          fill="white"
          fillOpacity={0.02}
          stroke={color}
          strokeOpacity={0.7}
          strokeWidth={1.5}
          strokeDasharray="6 3"
        />
        <rect
          x={cx}
          y={cy}
          width={cL}
          height={cW}
          rx={Math.min(10, cW * 0.2)}
          fill={carColor}
          fillOpacity={0.18}
          stroke={carColor}
          strokeWidth={1.6}
        />
        <text x={vbW / 2} y={bayY - 5} textAnchor="middle" className="fill-white/70 text-[9px] tabular-nums">
          {sideCm >= 0 ? `${sideCm} cm / lado` : `${-sideCm} cm fora / lado`}
        </text>
        <text x={vbW / 2} y={bayY + bayH + 12} textAnchor="middle" className="fill-white/70 text-[9px] tabular-nums">
          {result.length >= 0 ? `${result.length} cm de folga no comprimento` : `${-result.length} cm acima do lugar`}
        </text>
      </svg>
      <p className="text-[10px] text-white/45">
        {hasMirrors
          ? 'Cálculo com largura incluindo espelhos.'
          : 'Cálculo com largura sem espelhos (soma ~20–30 cm se tiveres espelhos abertos).'}
      </p>
    </figure>
  )
}
