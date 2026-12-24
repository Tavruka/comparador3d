/**
 * Camada 1 do consultor automóvel: regras locais, custo zero e resposta
 * imediata. Quando nenhuma regra corresponde, devolve `needsAi: true` e o
 * chamador pode usar o fallback de IA (camada 2).
 */

import type { Car } from '../data/cars'

export type UIAction =
  | 'GARAGE_TOP_VIEW'
  | 'REAR_VIEW'
  | 'HOLOGRAM'
  | 'SIDE_VIEW'
  | 'TOP_VIEW'

export interface ChatRouterResult {
  text: string
  action?: UIAction
  suggestedCars?: Car[]
  /** Nenhuma regra local respondeu: seguir para a IA. */
  needsAi?: boolean
}

/** Lugar de garagem de referência (mm). */
export const GARAGE_BAY = { length: 5000, width: 2500 } as const

const eur = (value?: number | null): string =>
  value == null
    ? 'sem preço'
    : new Intl.NumberFormat('pt-PT', {
        style: 'currency',
        currency: 'EUR',
        maximumFractionDigits: 0,
      }).format(value)

const cm = (mm: number): string =>
  `${(mm / 10).toLocaleString('pt-PT', { maximumFractionDigits: 1 })} cm`

const carName = (car: Car): string => `${car.marca} ${car.modelo}`

export function rangeKm(car: Car): number | undefined {
  const eficiencia = car.autonomia_ou_consumo
  return eficiencia?.tipo === 'autonomia' ? eficiencia.valor : undefined
}

function consumption(car: Car): { valor: number; unidade: string } | undefined {
  const eficiencia = car.autonomia_ou_consumo
  return eficiencia?.tipo === 'consumo'
    ? { valor: eficiencia.valor, unidade: eficiencia.unidade }
    : undefined
}

function totalBootLitres(car: Car): number | undefined {
  const boot = car.dimensoes_mm.bagageira_litros
  return boot == null ? undefined : boot + (car.frunk_litros ?? 0)
}

/** Extrai um orçamento de "até 40 000 €", "abaixo de 35 mil" ou "orçamento de 30k". */
export function parseBudget(query: string): number | undefined {
  const match =
    /(?:at[eé]|abaixo de|menos de|or[cç]amento de|por)\s*(\d{1,3}(?:[ .]\d{3})+|\d+(?:[.,]\d+)?)\s*(mil|k)?\s*(?:€|euros?)?/i.exec(
      query,
    )
  if (!match) return undefined

  let value = Number(match[1].replace(/[ .]/g, '').replace(',', '.'))
  if (!Number.isFinite(value)) return undefined
  if (match[2]) value *= 1000
  return value >= 1000 ? value : undefined
}

function priceAnswer(carA: Car, carB: Car, allCars: Car[]): ChatRouterResult {
  const priced = [carA, carB].filter((car) => car.preco_eur != null)
  if (!priced.length) return { text: 'Não tenho preço para nenhum dos dois carros.' }

  const sorted = [...priced].sort((a, b) => (a.preco_eur ?? 0) - (b.preco_eur ?? 0))
  const cheapest = sorted[0]
  const other = sorted[1]

  let text = other
    ? `${carName(cheapest)} é o mais barato: ${eur(cheapest.preco_eur)}, ${eur(
        (other.preco_eur ?? 0) - (cheapest.preco_eur ?? 0),
      )} abaixo do ${carName(other)}.`
    : `Só tenho preço do ${carName(cheapest)}: ${eur(cheapest.preco_eur)}.`

  const cheaper = allCars
    .filter((car) => car.id !== carA.id && car.id !== carB.id)
    .filter((car) => car.preco_eur != null && (car.preco_eur ?? Infinity) < (cheapest.preco_eur ?? Infinity))
    .sort((a, b) => (a.preco_eur ?? 0) - (b.preco_eur ?? 0))
    .slice(0, 3)

  if (cheaper.length) {
    text += ` Mais baratos no catálogo: ${cheaper
      .map((car) => `${carName(car)} (${eur(car.preco_eur)})`)
      .join(', ')}.`
  }

  return { text, suggestedCars: cheaper.length ? cheaper : undefined }
}

function rangeAnswer(carA: Car, carB: Car): ChatRouterResult {
  const describe = (car: Car): string => {
    const parts: string[] = []
    const range = rangeKm(car)
    const consumo = consumption(car)
    parts.push(
      range != null
        ? `autonomia ${range} km`
        : consumo
          ? `consumo ${consumo.valor} ${consumo.unidade}`
          : 'sem autonomia',
    )
    parts.push(
      car.carregamento_10_80_min != null
        ? `carregamento 10–80% em ${car.carregamento_10_80_min} min`
        : 'sem dados de carregamento',
    )
    return `${carName(car)}: ${parts.join(', ')}`
  }

  const rangeA = rangeKm(carA)
  const rangeB = rangeKm(carB)
  let comparison = 'Falta autonomia a um deles para comparar.'
  if (rangeA != null && rangeB != null) {
    comparison =
      rangeA === rangeB
        ? 'Têm a mesma autonomia.'
        : `${carName(rangeA > rangeB ? carA : carB)} tem mais ${Math.abs(rangeA - rangeB)} km de autonomia.`
  }

  return { text: `${describe(carA)} · ${describe(carB)} ${comparison}` }
}

function garageAnswer(carA: Car, carB: Car): ChatRouterResult {
  const describe = (car: Car): string => {
    const { comprimento, largura, largura_com_espelhos } = car.dimensoes_mm
    const fits = comprimento <= GARAGE_BAY.length && largura <= GARAGE_BAY.width
    const side = (GARAGE_BAY.width - largura) / 2
    const front = (GARAGE_BAY.length - comprimento) / 2
    const mirrors =
      largura_com_espelhos != null ? ` (com espelhos ${largura_com_espelhos} mm)` : ''

    return fits
      ? `${carName(car)} cabe: ${cm(side)} de folga por lado e ${cm(front)} à frente/atrás${mirrors}.`
      : `${carName(car)} NÃO cabe: ${comprimento}×${largura} mm${mirrors} no lugar de 5000×2500 mm.`
  }

  return {
    text: `${describe(carA)} ${describe(carB)} Lugar padrão: 5000×2500 mm.`,
    action: 'GARAGE_TOP_VIEW',
  }
}

function bootAnswer(carA: Car, carB: Car): ChatRouterResult {
  const describe = (car: Car): string => {
    const boot = car.dimensoes_mm.bagageira_litros
    if (boot == null) return `${carName(car)}: sem dados de bagageira`
    const frunk = car.frunk_litros ? ` + ${car.frunk_litros} l frunk` : ''
    return `${carName(car)}: ${boot} l${frunk}`
  }

  const bootA = totalBootLitres(carA)
  const bootB = totalBootLitres(carB)
  let comparison = 'Falta bagageira a um deles para comparar.'
  if (bootA != null && bootB != null) {
    comparison =
      bootA === bootB
        ? 'Têm a mesma capacidade.'
        : `${carName(bootA > bootB ? carA : carB)} tem mais ${Math.abs(bootA - bootB)} l.`
  }

  return { text: `${describe(carA)} · ${describe(carB)}. ${comparison}`, action: 'REAR_VIEW' }
}

function powerAnswer(carA: Car, carB: Car): ChatRouterResult {
  const powerA = carA.potencia_cv
  const powerB = carB.potencia_cv
  if (powerA == null && powerB == null) return { text: 'Não tenho potência para nenhum dos dois.' }

  const text =
    powerA != null && powerB != null
      ? powerA === powerB
        ? `Têm a mesma potência: ${powerA} cv.`
        : `${carName(powerA > powerB ? carA : carB)} é mais potente: ${Math.max(powerA, powerB)} cv contra ${Math.min(powerA, powerB)} cv (diferença de ${Math.abs(powerA - powerB)} cv).`
      : `${carName(powerA != null ? carA : carB)}: ${powerA ?? powerB} cv.`

  return { text }
}

function budgetAnswer(budget: number, allCars: Car[]): ChatRouterResult {
  const options = allCars
    .filter((car) => car.preco_eur != null && (car.preco_eur ?? Infinity) <= budget)
    .sort((a, b) => (a.preco_eur ?? 0) - (b.preco_eur ?? 0))
    .slice(0, 8)

  if (!options.length) return { text: `Não tenho carros até ${eur(budget)} no catálogo.` }

  return {
    text: `Até ${eur(budget)} há ${options.length} opções. A mais barata é ${carName(options[0])} (${eur(options[0].preco_eur)}).`,
    suggestedCars: options,
  }
}

/**
 * Resolve a pergunta localmente. Devolve `needsAi: true` quando não há regra.
 * Nunca faz pedidos de rede.
 */
export function processUserQuery(
  query: string,
  carA: Car,
  carB: Car,
  allCars: Car[],
): ChatRouterResult {
  const text = query.trim()
  if (!text) return { text: 'Escreve uma pergunta sobre os dois carros.' }

  const budget = parseBudget(text)
  if (budget != null) return budgetAnswer(budget, allCars)
  if (/(garagem|estacion|cabe|caiba|tamanho|folga|apertad)/i.test(text)) return garageAnswer(carA, carB)
  if (/(bagageir|mala|bagagem|fam[ií]lia|frunk|porta-bagagens)/i.test(text)) return bootAnswer(carA, carB)
  if (/(autonomia|viagem|carreg|bateria)/i.test(text)) return rangeAnswer(carA, carB)
  if (/(potente|cavalos|\bcv\b|r[aá]pido|acelera)/i.test(text)) return powerAnswer(carA, carB)
  if (/(pre[cç]o|barat|caro|euros|€|or[cç]amento)/i.test(text)) return priceAnswer(carA, carB, allCars)

  // Perguntas claramente fora do âmbito automóvel (ex.: meteorologia, horas, receitas) respondidas localmente.
  if (/(tempo\s+(?:hoje|amanh[aã]|agora|em\b)|previs[aã]o|chuva|meteorolog|temperatura\s+exterior|que\s+horas|receita|futebol|not[ií]cias)/i.test(text)) {
    return {
      text: 'Só consigo ajudar com comparações automóveis (dimensões, garagem, bagageira, autonomia, potência ou preço dos carros em catálogo).',
    }
  }

  return { text: '', needsAi: true }
}
