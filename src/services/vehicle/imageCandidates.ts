/** Tratamento puro dos URLs de imagem recolhidos de uma página (testável sem browser). */

export interface RawImage {
  /** Um URL único (src, data-src, meta). Pode conter vírgulas. */
  src?: string | null
  /** Lista `url descritor, url descritor`. */
  srcset?: string | null
  alt?: string | null
}

export type ViewHint = 'side' | 'front' | 'rear' | 'three-quarter' | 'unknown'

export interface ImageCandidate {
  url: string
  alt: string
  hint: ViewHint
}

/**
 * Segue a regra do HTML: o URL é uma sequência sem espaços, por isso as vírgulas
 * dentro dele (comuns em servidores de imagem) não o partem.
 */
export function parseSrcset(value: string): string[] {
  const urls: string[] = []
  let i = 0
  while (i < value.length) {
    while (/[\s,]/.test(value[i] ?? '')) i++
    let end = i
    while (end < value.length && !/\s/.test(value[end])) end++
    let url = value.slice(i, end)
    i = end
    if (url.endsWith(',')) url = url.replace(/,+$/, '')
    else {
      // salta o descritor até à vírgula que separa o candidato seguinte
      const comma = value.indexOf(',', i)
      i = comma === -1 ? value.length : comma + 1
    }
    if (url) urls.push(url)
  }
  return urls
}

/** Pista a partir do texto alternativo e do nome do ficheiro. Não substitui a verificação visual. */
export function viewHint(url: string, alt = ''): ViewHint {
  const file = url.split(/[?#]/)[0].split('/').pop() ?? ''
  const text = `${alt} ${file}`
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    // "em frente a" (lugar) e eixos/bancos traseiros não descrevem a vista do carro.
    .replace(/\bem frente\b|\beixos? dianteiros? e traseiros?\b|\bbancos traseiros\b/g, ' ')
  if (/tres quartos|three quarter|\b3 4\b/.test(text)) return 'three-quarter'
  if (/interior|habitaculo|cockpit|bancos/.test(text)) return 'unknown'
  if (/\b(lateral|side|perfil|profile)\b/.test(text)) return 'side'
  if (/\b(traseira|traseiro|rear|back)\b|visto de tras/.test(text)) return 'rear'
  if (/\b(frente|frontal|front|dianteira)\b/.test(text)) return 'front'
  return 'unknown'
}

const useless = (url: string) =>
  !/^https?:/i.test(url) ||
  /\.(svg|ico)(\?|$)/i.test(url) ||
  /(logo|icon|favicon|sprite|placeholder|pixel|tracking|badge|avatar|flag)/i.test(url)

/** URLs absolutos, úteis e únicos, com as vistas reconhecidas primeiro. */
export function imageCandidates(images: RawImage[], pageUrl: string): ImageCandidate[] {
  const found = new Map<string, ImageCandidate>()
  for (const { src, srcset, alt } of images) {
    for (const value of [src?.trim(), ...(srcset ? parseSrcset(srcset) : [])]) {
      if (!value) continue
      let url: string
      try {
        url = new URL(value, pageUrl).href
      } catch {
        continue
      }
      if (useless(url)) continue
      const label = alt?.trim() ?? ''
      const previous = found.get(url)
      if (!previous || (!previous.alt && label)) found.set(url, { url, alt: label, hint: viewHint(url, label) })
    }
  }
  const order: ViewHint[] = ['side', 'front', 'rear', 'unknown', 'three-quarter']
  return [...found.values()].sort((a, b) => order.indexOf(a.hint) - order.indexOf(b.hint))
}
