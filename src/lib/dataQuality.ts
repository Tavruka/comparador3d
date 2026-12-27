import type { Car } from '../data/cars'

/** Confiança do catálogo aberto, derivada do cruzamento com a homologação (ver server/publishCatalog.ts). */
export type DataConfidence = 'high' | 'medium' | 'low' | 'needs_review' | 'unverified'

export type Tom = 'ok' | 'mid' | 'warn' | 'muted'

export const DATA_CONFIDENCE: Record<DataConfidence, { label: string; descricao: string; tom: Tom }> = {
  high: { label: 'Verificado', descricao: 'Cruzado com a homologação europeia (modelo e variante), sem conflitos.', tom: 'ok' },
  medium: { label: 'Verificação parcial', descricao: 'Cruzado com a homologação europeia, sem confirmar a variante exata.', tom: 'mid' },
  low: { label: 'Correspondência fraca', descricao: 'Associado à homologação só pelo nome do modelo; confirma na página oficial.', tom: 'warn' },
  needs_review: { label: 'Em revisão', descricao: 'Há valores em conflito entre fontes; a confirmar.', tom: 'warn' },
  unverified: { label: 'Por verificar', descricao: 'Ainda sem cruzamento com a homologação europeia.', tom: 'muted' },
}

export const isDataConfidence = (value: unknown): value is DataConfidence =>
  typeof value === 'string' && Object.prototype.hasOwnProperty.call(DATA_CONFIDENCE, value)

/** Classes de cor (texto) por tom, iguais em todos os sítios. */
export const TOM_CLASSE: Record<Tom, string> = {
  ok: 'text-emerald-400',
  mid: 'text-sky-300',
  warn: 'text-amber-300',
  muted: 'text-zinc-400',
}

export interface EstadoDados {
  label: string
  tom: Tom
  /** Explicação para o tooltip, com o que falta. */
  detalhe?: string
}

/**
 * Selo de completude do cartão.
 * Essenciais: potência e energia (autonomia ou consumo), sem medidas estimadas.
 * Peso e bagageira contam como secundários: quase nenhuma fonte aberta os traz, por isso
 * não impedem o selo "Dados essenciais", mas ficam sempre indicados no detalhe.
 */
/** Um só selo no cartão: primeiro a completude; se estiver ok, a confiança do cruzamento. */
export function seloCartao(car: Car): EstadoDados {
  const estado = estadoDados(car)
  if (car.demo || estado.tom !== 'ok' || !car.dataConfidence) return estado
  const confianca = DATA_CONFIDENCE[car.dataConfidence]
  if (confianca.tom === 'ok') return estado
  return {
    label: confianca.label,
    tom: confianca.tom,
    detalhe: `${estado.detalhe ?? estado.label}. ${confianca.descricao}`,
  }
}

export function estadoDados(car: Car): EstadoDados {
  if (car.demo) return { label: 'Demonstração', tom: 'muted' }
  const essenciais: string[] = []
  if (car.potencia_cv == null) essenciais.push('potência')
  if (car.autonomia_ou_consumo == null && car.consumo_wltp == null && !car.notaVersao) essenciais.push('energia')
  const secundarios: string[] = []
  if (car.peso_kg == null) secundarios.push('peso')
  if (car.dimensoes_mm.bagageira_litros == null) secundarios.push('bagageira')
  const estimados = car.estimados?.length ?? 0
  const semSecundarios = secundarios.length ? `Sem ${secundarios.join(' e ')} nesta fonte.` : ''

  if (essenciais.length === 0 && estimados === 0) {
    return secundarios.length
      ? { label: 'Dados essenciais', tom: 'ok', detalhe: `Medidas, potência e energia completas. ${semSecundarios}` }
      : { label: 'Dados completos', tom: 'ok', detalhe: 'Medidas, potência, energia, peso e bagageira.' }
  }
  if (essenciais.length === 0) {
    return { label: `${estimados} estimado${estimados === 1 ? '' : 's'}`, tom: 'warn', detalhe: `Valores estimados pela fonte. ${semSecundarios}`.trim() }
  }
  const n = essenciais.length + estimados
  const falta = `Falta: ${essenciais.join(', ')}${estimados ? ` · ${estimados} estimado${estimados === 1 ? '' : 's'}` : ''}.`
  return { label: `${n} a confirmar`, tom: 'warn', detalhe: `${falta} ${semSecundarios}`.trim() }
}
