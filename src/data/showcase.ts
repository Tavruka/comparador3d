/**
 * Dados de demonstração para a montra de consumidor.
 * NÃO são fichas oficiais: servem só para a UI ter um par completo
 * (Mercedes-Benz CLA 250+ EQ vs BMW i4 eDrive40) enquanto os dados reais
 * não chegam do catálogo.
 */

import type { Car } from './cars'

export const SHOWCASE_CARS: Car[] = [
  {
    id: 'demo-mercedes-cla-250-eq',
    demo: true,
    marca: 'Mercedes-Benz',
    modelo: 'CLA 250+ EQ',
    segmento: 'Sedan',
    ano: 2026,
    preco_eur: 55300,
    motorizacao: 'Elétrico',
    potencia_cv: 272,
    peso_kg: 2050,
    bateria_kwh: 85,
    autonomia_ou_consumo: { tipo: 'autonomia', valor: 792, unidade: 'km' },
    carregamento_10_80_min: 22,
    dimensoes_mm: {
      comprimento: 4723,
      largura: 1855,
      altura: 1468,
      distancia_eixos: 2790,
      bagageira_litros: 405,
    },
    modelPath: '',
  },
  {
    id: 'demo-bmw-i4-edrive40',
    demo: true,
    marca: 'BMW',
    modelo: 'i4 eDrive40',
    segmento: 'Sedan',
    ano: 2026,
    preco_eur: 64700,
    motorizacao: 'Elétrico',
    potencia_cv: 340,
    peso_kg: 2050,
    bateria_kwh: 83.9,
    autonomia_ou_consumo: { tipo: 'autonomia', valor: 590, unidade: 'km' },
    carregamento_10_80_min: 31,
    dimensoes_mm: {
      comprimento: 4783,
      largura: 1852,
      altura: 1448,
      distancia_eixos: 2856,
      bagageira_litros: 470,
    },
    modelPath: '',
  },
]

/** Par inicial da montra. */
export const SHOWCASE_PAIR = { a: SHOWCASE_CARS[0].id, b: SHOWCASE_CARS[1].id } as const
