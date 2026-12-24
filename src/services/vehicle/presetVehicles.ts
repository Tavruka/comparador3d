/**
 * Base local de veículos para pesquisa instantânea e offline.
 *
 * Medidas (mm, largura SEM espelhos), potência (cv) e peso (kg) confirmados em
 * fichas técnicas de auto-data.net. Todos os modelos são comercializados novos
 * em Portugal; `year` é o ano da versão da ficha, não o ano de venda.
 *
 * Preços em euros (Portugal, IVA incluído): os confirmados nos sites oficiais
 * (dacia.pt, renault.pt, toyota.pt) não têm comentário; os restantes são valores
 * de REFERÊNCIA aproximados de entrada de gama, marcados com "referência".
 *
 * Este ficheiro só tem imports de tipos (removidos em runtime), para poder ser
 * importado diretamente nos testes do Node.
 */

import type { VehicleData } from './types'

export const PRESET_VEHICLES: VehicleData[] = [
  {
    id: 'tesla-model-3-2024',
    brand: 'Tesla',
    model: 'Model 3',
    year: 2024,
    priceEur: 42990, // referência
    powerHp: 283,
    fuelType: 'EV',
    bodyStyle: 'Sedan',
    weightKg: 1765,
    dimensions: { lengthMm: 4720, widthMm: 1850, heightMm: 1441, wheelbaseMm: 2875 },
    source: 'preset',
  },
  {
    id: 'tesla-model-y-2025',
    brand: 'Tesla',
    model: 'Model Y',
    year: 2025,
    priceEur: 44990, // referência
    powerHp: 299,
    fuelType: 'EV',
    bodyStyle: 'SUV',
    weightKg: 1928,
    dimensions: { lengthMm: 4790, widthMm: 1920, heightMm: 1624, wheelbaseMm: 2890 },
    source: 'preset',
  },
  {
    id: 'byd-seal-2026',
    brand: 'BYD',
    model: 'Seal Excellence AWD',
    year: 2026,
    priceEur: 49690, // referência
    powerHp: 530,
    fuelType: 'EV',
    bodyStyle: 'Sedan',
    weightKg: 2185,
    dimensions: { lengthMm: 4800, widthMm: 1875, heightMm: 1460, wheelbaseMm: 2920 },
    source: 'preset',
  },
  {
    id: 'dacia-spring-2024',
    brand: 'Dacia',
    model: 'Spring',
    year: 2024,
    priceEur: 16900,
    powerHp: 65,
    fuelType: 'EV',
    bodyStyle: 'Hatchback',
    weightKg: 975,
    dimensions: { lengthMm: 3701, widthMm: 1583, heightMm: 1519, wheelbaseMm: 2423 },
    source: 'preset',
  },
  {
    id: 'volvo-ex30-2024',
    brand: 'Volvo',
    model: 'EX30',
    year: 2024,
    priceEur: 38900, // referência
    powerHp: 272,
    fuelType: 'EV',
    bodyStyle: 'SUV',
    weightKg: 1830,
    dimensions: { lengthMm: 4233, widthMm: 1837, heightMm: 1549, wheelbaseMm: 2650 },
    source: 'preset',
  },
  {
    id: 'peugeot-208-2023',
    brand: 'Peugeot',
    model: '208 Hybrid 100',
    year: 2023,
    priceEur: 22900, // referência
    powerHp: 100,
    fuelType: 'Petrol',
    bodyStyle: 'Hatchback',
    weightKg: 1175,
    dimensions: { lengthMm: 4055, widthMm: 1745, heightMm: 1430, wheelbaseMm: 2540 },
    source: 'preset',
  },
  {
    id: 'renault-5-e-tech-2025',
    brand: 'Renault',
    model: '5 E-Tech',
    year: 2025,
    priceEur: 24900,
    powerHp: 150,
    fuelType: 'EV',
    bodyStyle: 'Hatchback',
    weightKg: 1450,
    dimensions: { lengthMm: 3920, widthMm: 1770, heightMm: 1500, wheelbaseMm: 2540 },
    source: 'preset',
  },
  {
    id: 'bmw-i4-2024',
    brand: 'BMW',
    model: 'i4 eDrive40',
    year: 2024,
    priceEur: 59900, // referência
    powerHp: 340,
    fuelType: 'EV',
    bodyStyle: 'Coupe',
    weightKg: 2050,
    dimensions: { lengthMm: 4783, widthMm: 1852, heightMm: 1448, wheelbaseMm: 2856 },
    source: 'preset',
  },
  {
    id: 'hyundai-ioniq-5-2024',
    brand: 'Hyundai',
    model: 'Ioniq 5',
    year: 2024,
    priceEur: 46900, // referência
    powerHp: 229,
    fuelType: 'EV',
    bodyStyle: 'SUV',
    weightKg: 2015,
    dimensions: { lengthMm: 4655, widthMm: 1890, heightMm: 1605, wheelbaseMm: 3000 },
    source: 'preset',
  },
  {
    id: 'mg-mg4-2023',
    brand: 'MG',
    model: 'MG4 Luxury',
    year: 2023,
    priceEur: 32490, // referência
    powerHp: 204,
    fuelType: 'EV',
    bodyStyle: 'Hatchback',
    weightKg: 1685,
    dimensions: { lengthMm: 4287, widthMm: 1836, heightMm: 1504, wheelbaseMm: 2705 },
    source: 'preset',
  },
  {
    id: 'renault-clio-2023',
    brand: 'Renault',
    model: 'Clio E-Tech',
    year: 2023,
    priceEur: 22090,
    powerHp: 143,
    fuelType: 'HEV',
    bodyStyle: 'Hatchback',
    weightKg: 1238,
    dimensions: { lengthMm: 4053, widthMm: 1798, heightMm: 1439, wheelbaseMm: 2583 },
    source: 'preset',
  },
  {
    id: 'dacia-sandero-stepway-2025',
    brand: 'Dacia',
    model: 'Sandero Stepway',
    year: 2025,
    priceEur: 16400,
    powerHp: 110,
    fuelType: 'Petrol',
    bodyStyle: 'SUV',
    weightKg: 1095,
    dimensions: { lengthMm: 4102, widthMm: 1853, heightMm: 1586, wheelbaseMm: 2604 },
    source: 'preset',
  },
  {
    id: 'peugeot-2008-2023',
    brand: 'Peugeot',
    model: '2008 PureTech 130',
    year: 2023,
    priceEur: 27900, // referência
    powerHp: 130,
    fuelType: 'Petrol',
    bodyStyle: 'SUV',
    weightKg: 1205,
    dimensions: { lengthMm: 4304, widthMm: 1775, heightMm: 1550, wheelbaseMm: 2605 },
    source: 'preset',
  },
  {
    id: 'toyota-corolla-2022',
    brand: 'Toyota',
    model: 'Corolla Hybrid',
    year: 2022,
    priceEur: 32960,
    powerHp: 140,
    fuelType: 'HEV',
    bodyStyle: 'Hatchback',
    weightKg: 1240,
    dimensions: { lengthMm: 4370, widthMm: 1790, heightMm: 1435, wheelbaseMm: 2640 },
    source: 'preset',
  },
  {
    id: 'volkswagen-golf-2024',
    brand: 'Volkswagen',
    model: 'Golf eTSI 150',
    year: 2024,
    priceEur: 31900, // referência
    powerHp: 150,
    fuelType: 'Petrol',
    bodyStyle: 'Hatchback',
    weightKg: 1301,
    dimensions: { lengthMm: 4282, widthMm: 1789, heightMm: 1483, wheelbaseMm: 2620 },
    source: 'preset',
  },
]
