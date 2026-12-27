/** Formatação de números em pt-PT, com agrupamento também nos milhares de 4 dígitos. */
const decimalCache = new Map<string, Intl.NumberFormat>()
const decimal = (digits: number, signed: boolean) => {
  const key = `${digits}:${signed ? 1 : 0}`
  let format = decimalCache.get(key)
  if (!format) {
    format = new Intl.NumberFormat('pt-PT', {
      maximumFractionDigits: digits,
      useGrouping: true,
      ...(signed ? { signDisplay: 'exceptZero' as const } : {}),
    })
    decimalCache.set(key, format)
  }
  return format
}

const eurFormat = new Intl.NumberFormat('pt-PT', {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 0,
  useGrouping: true,
})

export const num = (value: number, digits = 0) => decimal(digits, false).format(value)

export const signed = (value: number, digits = 0) => decimal(digits, true).format(value)

export const eur = (value: number) => eurFormat.format(value)

/** Texto de motorização para a interface: os códigos internos em inglês saem em português. */
export const motorizacaoLabel = (value?: string) =>
  value?.replace(/\bPetrol\b/gi, 'Gasolina').replace(/\bEV\b/gi, 'Elétrico')
