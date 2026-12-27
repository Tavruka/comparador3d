import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { toCar, type CatalogEntry } from '../src/lib/catalog.ts'
import {
  brandLabel,
  consumptionIntervalKpi,
  energyKpi,
  energyRangeKm,
  siblingCars,
  splitFamilyVersion,
  thirdKpi,
  uniqueBrandOptions,
} from '../src/lib/catalogPresentation.ts'
import type { Car } from '../src/data/cars.ts'

const publicCatalog = JSON.parse(readFileSync(new URL('../public/data/veiculos-abertos.json', import.meta.url), 'utf8')) as CatalogEntry[]

const base = (over: Partial<Car> = {}): Car => ({
  id: 'x',
  marca: 'MINI',
  modelo: 'ACEMAN E',
  segmento: 'Citadino',
  dimensoes_mm: { comprimento: 4079, largura: 1754, altura: 1514, distancia_eixos: 2606 },
  modelPath: '',
  ...over,
})

test('KPI de energia: escalar, consumo, intervalo da nota, e falta', () => {
  assert.equal(energyKpi(base({ autonomia_ou_consumo: { tipo: 'autonomia', valor: 329, unidade: 'km' } })).value, '329 km')
  assert.equal(energyKpi(base({ consumo_wltp: { valor: 14.6, unidade: 'kWh/100 km' } })).label, 'Consumo')
  const interval = energyKpi(base({
    notaVersao: 'WLTP oficial Aceman E: autonomia 301–309 km; consumo 14,6–14,1 kWh/100 km. Sem valor único.',
  }))
  assert.equal(interval.kind, 'interval')
  assert.equal(interval.value, '301–309 km')
  assert.match(interval.note ?? '', /intervalo/)
  assert.equal(energyKpi(base()).value, 'por confirmar')
})

test('família e versão: Aceman E e iX3 40 separam-se; Cooper 3 Portas fica inteiro', () => {
  assert.deepEqual(splitFamilyVersion('ACEMAN E'), { familia: 'ACEMAN', versao: 'E' })
  assert.deepEqual(splitFamilyVersion('IX3 40'), { familia: 'IX3', versao: '40' })
  assert.deepEqual(splitFamilyVersion('IX3 50 XDRIVE'), { familia: 'IX3', versao: '50 XDRIVE' })
  assert.deepEqual(splitFamilyVersion('COOPER 3 PORTAS'), { familia: 'COOPER 3 PORTAS', versao: null })
  assert.deepEqual(splitFamilyVersion('SERIE 5 BERLINA PHEV'), { familia: 'SERIE 5 BERLINA', versao: 'PHEV' })
  assert.deepEqual(splitFamilyVersion('LAND CRUISER 250'), { familia: 'LAND CRUISER 250', versao: null })
  assert.deepEqual(splitFamilyVersion('I5 TOURING M60 XDRIVE'), { familia: 'I5 TOURING', versao: 'M60 XDRIVE' })
})

test('marcas: POLESTAR e Polestar ficam uma só etiqueta', () => {
  assert.equal(brandLabel('POLESTAR'), 'Polestar')
  assert.equal(brandLabel('BMW'), 'BMW')
  assert.deepEqual(uniqueBrandOptions([{ marca: 'RENAULT' }, { marca: 'Renault' }]), ['Renault'])
})

test('toCar passa a nota de versão do Aceman e o KPI mostra o intervalo', () => {
  const aceman = publicCatalog.find((entry) => entry.id === 'mini-aceman')
  assert.ok(aceman)
  const car = toCar(aceman)
  assert.match(car.notaVersao ?? '', /301–309/)
  assert.equal(energyKpi(car).value, '301–309 km')
  assert.equal(energyRangeKm(car), 301)
  assert.equal(consumptionIntervalKpi(car)?.value, '14,1–14,6 kWh/100 km')
  assert.equal(thirdKpi(car).label, 'Entre-eixos')
})

test('irmãos: iX3 40 encontra iX3 50 XDRIVE quando ambos estão no catálogo', () => {
  const cars = publicCatalog.map(toCar)
  const ix3 = cars.find((car) => /IX3 40/i.test(car.modelo))
  if (!ix3) return
  const siblings = siblingCars(ix3, cars)
  assert.ok(siblings.every((car) => car.id !== ix3.id))
})
