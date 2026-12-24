/**
 * Identidade da plataforma num único sítio.
 *
 * `main.tsx` publica `accentA`/`accentB` como variáveis CSS (`--accent-a`/`--accent-b`)
 * para que o Tailwind e o CSS deixem de ter cores de marca duplicadas.
 */
export const BRAND_CONFIG = {
  name: 'AXIS // 3D',
  tagline: 'Spatial Automotive Studio',
  accentA: '#6f9bd1',
  accentB: '#e0a15a',
} as const

export type BrandConfig = typeof BRAND_CONFIG
