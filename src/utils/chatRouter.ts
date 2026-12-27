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

/**
 * Resolve a pergunta localmente. Devolve `needsAi: true` quando não há regra.
 * Nunca faz pedidos de rede.
 */
export function processUserQuery(
  query: string,
  carA: Car,
  carB: Car,
  _allCars: Car[],
): ChatRouterResult {
  const text = query.trim()
  if (!text) return { text: 'Escreve uma pergunta sobre os dois carros.' }

  if (/(garagem|estacion|cabe|caiba|tamanho|folga|apertad)/i.test(text)) return garageAnswer(carA, carB)
  if (/(bagageir|mala|bagagem|fam[ií]lia|frunk|porta-bagagens)/i.test(text)) return bootAnswer(carA, carB)
  if (/(autonomia|viagem|carreg|bateria)/i.test(text)) return rangeAnswer(carA, carB)
  if (/(potente|cavalos|\bcv\b|r[aá]pido|acelera)/i.test(text)) return powerAnswer(carA, carB)

  // Perguntas claramente fora do âmbito automóvel (ex.: meteorologia, horas, receitas) respondidas localmente.
  if (/(tempo\s+(?:hoje|amanh[aã]|agora|em\b)|previs[aã]o|chuva|meteorolog|temperatura\s+exterior|que\s+horas|receita|futebol|not[ií]cias)/i.test(text)) {
    return {
      text: 'Só consigo ajudar com comparações automóveis (dimensões, garagem, bagageira, autonomia ou potência).',
    }
  }

  return { text: '', needsAi: true }
}
