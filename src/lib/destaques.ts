/** Linha dos destaques (diferenças principais entre A e B). */
export interface LinhaDestaque {
  nome: string
  un: string
  a?: number
  b?: number
  /** 'menor' = ganha o valor mais baixo; sem isto, não há vencedor. */
  melhor?: 'maior' | 'menor'
}

/** 0 é um valor válido; só undefined/null/NaN contam como falta de dados. */
export const temValor = (v: number | null | undefined): v is number => typeof v === 'number' && Number.isFinite(v)

export interface ResumoDestaque {
  /** Diferença absoluta, só quando os dois valores existem. */
  dif: number | null
  /** Vencedor, só para métricas com `melhor` e valores diferentes. */
  ganha: 'A' | 'B' | null
  /** Carro com o valor mais alto (informativo, sem juízo de valor). */
  maior: 'A' | 'B' | null
}

export function resumoDestaque(l: LinhaDestaque): ResumoDestaque {
  if (!temValor(l.a) || !temValor(l.b)) return { dif: null, ganha: null, maior: null }
  const dif = Math.abs(l.b - l.a)
  if (dif === 0) return { dif: 0, ganha: null, maior: null }
  const maior = l.b > l.a ? 'B' : 'A'
  const ganha = l.melhor ? ((l.b > l.a) === (l.melhor === 'maior') ? 'B' : 'A') : null
  return { dif, ganha, maior }
}

/** Só entram linhas com pelo menos um valor (0 incluído). */
export const linhasComDados = (linhas: LinhaDestaque[]) => linhas.filter((l) => temValor(l.a) || temValor(l.b))
