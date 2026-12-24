import { BRAND_CONFIG } from '../config/brand'

export type Slot = 'A' | 'B'
export type ViewMode = 'single' | 'side' | 'overlay'
export type CameraView = '3d' | 'lateral' | 'frente' | 'topo'
export type AtmosphereId = 'obsidian' | 'tunnel' | 'clay'

export const SLOT_COLORS: Record<Slot, string> = { A: BRAND_CONFIG.accentA, B: BRAND_CONFIG.accentB }

export const ATMOSPHERES: Record<AtmosphereId, { label: string; background: string; light: boolean }> = {
  obsidian: { label: 'Obsidian Studio', background: '#05060a', light: false },
  tunnel: { label: 'Cyber Wind Tunnel', background: '#02040c', light: false },
  clay: { label: 'Architectural Clay', background: '#e6e3dd', light: true },
}
