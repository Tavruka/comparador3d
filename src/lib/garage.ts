import type { Car } from '../data/cars'

export interface GarageBay {
  /** Comprimento do lugar/garagem (mm). */
  comprimento: number
  /** Largura do lugar/garagem (mm). */
  largura: number
  id?: string
  label?: string
}

export const GARAGE_PRESETS: readonly Required<GarageBay>[] = [
  { id: 'compacta-pt', label: 'Compacta / Antiga PT (480 × 220 cm)', comprimento: 4800, largura: 2200 },
  { id: 'padrao-eu', label: 'Padrão Europa (500 × 250 cm)', comprimento: 5000, largura: 2500 },
  { id: 'ampla', label: 'Ampla (550 × 280 cm)', comprimento: 5500, largura: 2800 },
  { id: 'suv-larga', label: 'Box Larga / SUV (600 × 320 cm)', comprimento: 6000, largura: 3200 },
]

/** Lugar de estacionamento padrão (mm). */
export const BAY: GarageBay = { comprimento: 5000, largura: 2500, id: 'padrao-eu', label: 'Padrão Europa (500 × 250 cm)' }

const STORAGE_KEY = 'axis:garage-bay'

export const GARAGE_LIMITS = {
  comprimento: [3000, 9000],
  largura: [1800, 5000],
} as const

export function clampGarageBay(bay: GarageBay): GarageBay {
  const clamp = (v: number, [lo, hi]: readonly [number, number]) =>
    Math.round(Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : lo)))
  return {
    ...bay,
    comprimento: clamp(bay.comprimento, GARAGE_LIMITS.comprimento),
    largura: clamp(bay.largura, GARAGE_LIMITS.largura),
  }
}

export function loadGarageBay(): GarageBay {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return BAY
    const parsed = JSON.parse(raw) as Partial<GarageBay>
    if (typeof parsed.comprimento === 'number' && typeof parsed.largura === 'number') {
      return clampGarageBay({
        comprimento: parsed.comprimento,
        largura: parsed.largura,
        id: typeof parsed.id === 'string' ? parsed.id : 'custom',
        label: typeof parsed.label === 'string' ? parsed.label : undefined,
      })
    }
  } catch {
    /* armazenamento indisponível */
  }
  return BAY
}

export function saveGarageBay(bay: GarageBay): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(clampGarageBay(bay)))
  } catch {
    /* armazenamento indisponível */
  }
}

/** Folga por lado, com o carro centrado (cm). Ajusta aqui os critérios. */
export const CLEARANCE = { justo: 35, critico: 25 }
const LENGTH_MARGIN_CM = 15

export type GarageStatus = 'ok' | 'justo' | 'critico'

export const GARAGE_COLORS: Record<GarageStatus, string> = { ok: '#35f09a', justo: '#ffb000', critico: '#ff2d3d' }

export function assessGarage(car: Car, bay: GarageBay = BAY) {
  const d = car.dimensoes_mm
  const side = Math.floor((bay.largura - d.largura) / 20)
  const length = Math.floor((bay.comprimento - d.comprimento) / 10)
  const mirrorsOut = (d.largura_com_espelhos ?? 0) > bay.largura

  let status: GarageStatus = 'ok'
  let message = 'Folga confortável'
  if (side < 0 || length < 0) {
    status = 'critico'
    message = 'Ultrapassa o lugar'
  } else if (side < CLEARANCE.critico) {
    status = 'critico'
    message = 'Portas quase sem espaço'
  } else if (side < CLEARANCE.justo || length < LENGTH_MARGIN_CM || mirrorsOut) {
    status = 'justo'
    message = mirrorsOut ? 'Espelhos passam as linhas' : side < CLEARANCE.justo ? 'Justo para abrir portas' : 'Comprimento justo'
  }
  return { side, length, status, message }
}
