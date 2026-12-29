import type { Car } from '../data/cars'

export interface GarageBay {
  /** Comprimento interior (mm). */
  comprimento: number
  /** Largura interior (mm). */
  largura: number
  /** Altura interior (mm). */
  altura: number
  /** Vão do portão (mm). */
  portaoLargura: number
  portaoAltura: number
  id?: string
  label?: string
}

/** Medidas de partida: o utilizador deve confirmar as suas. */
export const GARAGE_PRESETS: readonly Required<GarageBay>[] = [
  { id: 'compacta-pt', label: 'Compacta / antiga (480 × 220 cm)', comprimento: 4800, largura: 2200, altura: 2200, portaoLargura: 2100, portaoAltura: 2000 },
  { id: 'padrao-eu', label: 'Padrão (500 × 250 cm)', comprimento: 5000, largura: 2500, altura: 2400, portaoLargura: 2400, portaoAltura: 2100 },
  { id: 'ampla', label: 'Ampla (550 × 280 cm)', comprimento: 5500, largura: 2800, altura: 2500, portaoLargura: 2600, portaoAltura: 2200 },
  { id: 'suv-larga', label: 'Box larga (600 × 320 cm)', comprimento: 6000, largura: 3200, altura: 2700, portaoLargura: 3000, portaoAltura: 2400 },
]

export const BAY: GarageBay = GARAGE_PRESETS[1]

const STORAGE_KEY = 'axis:garage-bay'

export const GARAGE_LIMITS = {
  comprimento: [3000, 9000],
  largura: [1800, 5000],
  altura: [1700, 5000],
  portaoLargura: [1700, 5000],
  portaoAltura: [1600, 4500],
} as const

export type GarageMeasure = keyof typeof GARAGE_LIMITS

export function clampGarageBay(bay: Partial<GarageBay>): GarageBay {
  const next: GarageBay = { ...BAY, id: bay.id, label: bay.label }
  for (const key of Object.keys(GARAGE_LIMITS) as GarageMeasure[]) {
    const [lo, hi] = GARAGE_LIMITS[key]
    const value = bay[key]
    next[key] = Math.round(Math.min(hi, Math.max(lo, typeof value === 'number' && Number.isFinite(value) ? value : BAY[key])))
  }
  return next
}

export function loadGarageBay(): GarageBay {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return BAY
    const parsed = JSON.parse(raw) as Partial<GarageBay>
    if (typeof parsed.comprimento === 'number' && typeof parsed.largura === 'number') {
      // Guardado antes de haver altura e portão: ficam os valores de partida.
      return clampGarageBay({ ...parsed, id: typeof parsed.id === 'string' ? parsed.id : 'custom' })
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

/** Folga mínima por lado e por cima no portão (cm). */
const GATE_MARGIN_CM = 10

export function assessGarage(car: Car, bay: GarageBay = BAY) {
  const d = car.dimensoes_mm
  // Abrir portas conta a carroçaria; passar no portão conta os espelhos, quando há o dado.
  const side = Math.floor((bay.largura - d.largura) / 20)
  const length = Math.floor((bay.comprimento - d.comprimento) / 10)
  const mirrors = d.largura_com_espelhos
  const gateSide = Math.floor((bay.portaoLargura - (mirrors ?? d.largura)) / 20)
  const gateTop = Math.floor((bay.portaoAltura - d.altura) / 10)

  let status: GarageStatus = 'ok'
  let message = 'Folga confortável'
  if (gateSide < 0 || gateTop < 0) {
    status = 'critico'
    message = 'Não passa no portão'
  } else if (side < 0 || length < 0 || d.altura > bay.altura) {
    status = 'critico'
    message = 'Não cabe'
  } else if (side < CLEARANCE.critico) {
    status = 'critico'
    message = 'Portas quase sem espaço'
  } else if (gateSide < GATE_MARGIN_CM || gateTop < GATE_MARGIN_CM) {
    status = 'justo'
    message = 'Portão justo'
  } else if (side < CLEARANCE.justo) {
    status = 'justo'
    message = 'Justo para abrir portas'
  } else if (length < LENGTH_MARGIN_CM) {
    status = 'justo'
    message = 'Comprimento justo'
  }
  // Vãos livres à volta do carro centrado; o teto não é o mesmo que o portão.
  const end = Math.floor(length / 2)
  const roof = Math.floor((bay.altura - d.altura) / 10)
  const gaps: Record<'side' | 'length' | 'roof', GarageStatus> = {
    side: side < CLEARANCE.critico ? 'critico' : side < CLEARANCE.justo ? 'justo' : 'ok',
    length: length < 0 ? 'critico' : length < LENGTH_MARGIN_CM ? 'justo' : 'ok',
    roof: roof < 0 ? 'critico' : roof < GATE_MARGIN_CM ? 'justo' : 'ok',
  }
  return { end, roof, gaps, side, length, gateSide, gateTop, mirrorsKnown: mirrors != null, status, message }
}
