/**
 * Identidade da plataforma num único sítio.
 *
 * `main.tsx` publica `accentA`/`accentB` como variáveis CSS (`--accent-a`/`--accent-b`)
 * para que o Tailwind e o CSS deixem de ter cores de marca duplicadas.
 */
export const BRAND_CONFIG = {
  name: 'AXIS // 3D',
  tagline: 'Spatial Automotive Studio',
  accentA: '#00d8ff',
  accentB: '#ff8c00',
} as const

export type BrandConfig = typeof BRAND_CONFIG
