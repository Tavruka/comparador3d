import { BRAND_CONFIG as B } from '../config/brand'

export default function BrandLogo() {
  return (
    <span className="flex items-center gap-2 whitespace-nowrap">
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none" strokeWidth="2.5" strokeLinecap="round" aria-hidden>
        <path d="M4 22C6 9 15 4 24 6" stroke={B.accentA} />
        <path d="M24 22C22 9 13 4 4 6" stroke={B.accentB} />
      </svg>
      <span className="hidden font-title sm:inline text-base font-semibold tracking-tight">{B.name}</span>
    </span>
  )
}
