import type { Car } from '../data/cars'
import { brandLabel } from './catalogPresentation.ts'
import { num } from './format.ts'

/** "Polestar 3: +129 cv, mas +355 kg". Só com valores dos dois carros; null se não houver nada a dizer. */
export function resumoTroca(a: Car, b: Car): string | null {
  const nome = (car: Car) => {
    const marca = brandLabel(car.marca)
    return car.modelo.toLowerCase().startsWith(marca.toLowerCase()) ? car.modelo : `${marca} ${car.modelo}`
  }
  const par = (x?: number | null, y?: number | null) =>
    x != null && y != null && x !== y ? { dif: Math.abs(x - y), aMaior: x > y } : null

  const potencia = par(a.potencia_cv, b.potencia_cv)
  const mala = par(a.dimensoes_mm.bagageira_litros, b.dimensoes_mm.bagageira_litros)
  const peso = par(a.peso_kg, b.peso_kg)

  const ganho = potencia ?? mala
  if (ganho) {
    const quem = ganho.aMaior ? a : b
    let frase = `${nome(quem)}: +${num(ganho.dif)} ${potencia ? 'cv' : 'L de bagageira'}`
    if (peso) frase += peso.aMaior === ganho.aMaior ? `, mas +${num(peso.dif)} kg` : ` e −${num(peso.dif)} kg`
    else if (potencia && mala && mala.aMaior !== potencia.aMaior) frase += `, mas −${num(mala.dif)} L de bagageira`
    return frase
  }
  const comprimento = par(a.dimensoes_mm.comprimento, b.dimensoes_mm.comprimento)
  if (!comprimento) return null
  return `${nome(comprimento.aMaior ? a : b)}: +${num(comprimento.dif)} mm de comprimento`
}
