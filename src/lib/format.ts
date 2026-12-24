export const num = (value: number, digits = 0) =>
  value.toLocaleString('pt-PT', { maximumFractionDigits: digits, useGrouping: true })

export const signed = (value: number, digits = 0) =>
  value.toLocaleString('pt-PT', { maximumFractionDigits: digits, signDisplay: 'exceptZero' })

export const eur = (value: number) =>
  value.toLocaleString('pt-PT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })

/** Texto de motorização para a interface: os códigos internos em inglês saem em português. */
export const motorizacaoLabel = (value?: string) =>
  value?.replace(/\bPetrol\b/gi, 'Gasolina')
