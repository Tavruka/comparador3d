export const num = (value: number, digits = 0) =>
  value.toLocaleString('pt-PT', { maximumFractionDigits: digits, useGrouping: true })

export const signed = (value: number, digits = 0) =>
  value.toLocaleString('pt-PT', { maximumFractionDigits: digits, signDisplay: 'exceptZero' })

export const eur = (value: number) =>
  value.toLocaleString('pt-PT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })
