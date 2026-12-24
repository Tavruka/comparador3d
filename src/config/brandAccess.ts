/**
 * Estado de autorização por marca para publicação de dados oficiais recolhidos.
 *
 * Enquanto `authorized` for `false`, a publicação pública deve usar apenas dados
 * de fontes abertas (CC0 / CC BY) e manter as marcas apenas como texto informativo.
 * À medida que cada importador autorizar por escrito, muda-se a flag para `true`.
 */

export interface BrandAccessPolicy {
  authorized: boolean
  /** Referência interna (email/contrato/data) quando autorizado. */
  authorizedAt?: string
  note?: string
}

export const BRAND_ACCESS: Record<string, BrandAccessPolicy> = {
  BMW: { authorized: false },
  Polestar: { authorized: false },
  Toyota: { authorized: false },
  CUPRA: { authorized: false },
  Lexus: { authorized: false },
  MINI: { authorized: false },
  XPENG: { authorized: false },
}

export function isBrandAuthorized(brand: string): boolean {
  return BRAND_ACCESS[brand]?.authorized === true
}

/** Controla se os dados oficiais de marcas não autorizadas entram num build local de teste. */
export const LOCAL_SHOW_ALL_SOURCES = false
