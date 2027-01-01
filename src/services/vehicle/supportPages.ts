/**
 * Filtro de páginas de apoio do crawler (financiamento, configurador, serviços,
 * notícias, usados, rodapés legais…).
 *
 * Os radicais são comparados com o início de cada token do URL (host, caminho
 * e query), por isso apanham plurais e derivados (`servicos`, `manutencao`,
 * `garantias`…). Alguns radicais têm exclusões para não apanhar páginas de
 * modelos (`standard`, `apple`, `comercializacao`…).
 *
 * Sem dependências em runtime: pode ser testado diretamente no Node.
 */

const SUPPORT_STEMS = [
  'configur',
  'oferta',
  'oportunidad',
  'campanh',
  'promoc',
  'servic',
  'manutenc',
  'assistenc',
  'garanti',
  'acessor',
  'pecas',
  'loja',
  'store',
  'shop',
  'blog',
  'noticia',
  'news',
  'imprensa',
  'press',
  'carreir',
  'career',
  'sustentab',
  'legal',
  'privacid',
  'cookie',
  'recall',
  'oficina',
  'reparac',
  'agendar',
  'marcar',
  'compar',
  'used',
  'seminov',
  'usad',
  'stock',
  'frota',
  'fleet',
  'empres',
  'business',
  'profission',
  'comercial',
  'concession',
  'dealer',
  'rede',
  'stand',
  'testdrive',
  'newsletter',
  'contact',
  'financ',
  'leasing',
  'renting',
  'seguro',
  'insurance',
  'login',
  'conta',
  'account',
  'app',
  'download',
  'pdf',
  'brochur',
  'politica',
  'termos',
  'aviso',
] as const

type SupportStem = (typeof SUPPORT_STEMS)[number]

/** Tokens parecidos com radicais de apoio mas que são páginas de modelo. */
const SUPPORT_EXCLUSIONS: Partial<Record<SupportStem, RegExp>> = {
  comercial: /^comercializ/,
  stand: /^stand(?:ard|alone)/,
  app: /^(?:apple|approved|apply|applica)/,
}

/** Padrões com separador que se perdem na tokenização por `[^a-z0-9]+`. */
const SUPPORT_PATTERNS: Array<{ label: string; pattern: RegExp }> = [
  { label: 'my-', pattern: /(?:^|[^a-z0-9])my[-_]/ },
  { label: 'test-drive', pattern: /(?:^|[^a-z0-9])test[-_]drive(?:[^a-z0-9]|$)/ },
  { label: 'links-uteis', pattern: /(?:^|[^a-z0-9])links[-_]uteis(?:[^a-z0-9]|$)/ },
  { label: 'mencoes-legais', pattern: /(?:^|[^a-z0-9])mencoes[-_]legais(?:[^a-z0-9]|$)/ },
  { label: 'catalogo-geral', pattern: /(?:^|[^a-z0-9])catalogo[-_]geral(?:[^a-z0-9]|$)/ },
]

function foldUrl(value: unknown): string {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
}

/** Radical/padrão que fez o URL ser considerado página de apoio, ou null. */
export function supportPageMatch(url: unknown): string | null {
  const raw = foldUrl(url).trim()
  if (!raw) return null

  for (const token of raw.split(/[^a-z0-9]+/)) {
    if (!token) continue
    for (const stem of SUPPORT_STEMS) {
      if (!token.startsWith(stem)) continue
      if (SUPPORT_EXCLUSIONS[stem]?.test(token)) continue
      return stem
    }
  }

  return SUPPORT_PATTERNS.find(({ pattern }) => pattern.test(raw))?.label ?? null
}

/** Verdadeiro para configurações, serviços, notícias, usados, legal, etc. */
export function isSupportPageUrl(url: unknown): boolean {
  return supportPageMatch(url) !== null
}
