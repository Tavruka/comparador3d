import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseKiaSheet } from '../src/services/vehicle/kiaPdfParser.ts'

test('Kia PDF: K4 com 2 trims e bagageira min/máx', () => {
  const table = `#TRIMS: TECH | GT-Line
## Motor ICE
Potência máxima (cv / rpm) || 115 / 6.000 || 115 / 6.000
Binário máximo (Nm / rpm) || 200 / 1.500~3.500 || 200 / 1.500~3.500
Combustível || Gasolina || Gasolina
## Dimensões
Compr. / Larg. / Alt. (mm) || 4.440 / 1.850 / 1.435 || 4.440 / 1.850 / 1.435
Distância entre eixos (mm) || 2.720 || 2.720
Tara (kg) || 1.443 || 1.495
Peso bruto (kg) || 1.870 || 1.900
Capacidade da bagageira VDA min. / máx. (l) || 438 / 1.217 || 328 / 1.107
Nº de lugares || 5 || 5
## Prestações
Aceleração dos 0-100 km/h || 12,0 || 12,3
Velocidade máxima km/h || 186 || 186
## Consumos e Autonomia (WLTP)
Consumo Ciclo Combinado (l/100 km) || 5,9 || 5,7
Emissões CO2 Ciclo Combinado (g/km) || 134 || 130
`
  const out = parseKiaSheet(table)
  assert.deepEqual(out.warnings, [])
  assert.deepEqual(out.versions.map((v) => v.versionName), ['TECH', 'GT-Line'])
  const [tech, gt] = out.versions
  for (const version of [tech, gt]) {
    assert.equal(version.origin, 'kia-pdf')
    assert.equal(version.fuelType, 'Gasolina')
    assert.equal(version.powerHp, 115)
    assert.equal(version.torqueNm, 200)
    assert.equal(version.lengthMm, 4440)
    assert.equal(version.widthMm, 1850)
    assert.equal(version.heightMm, 1435)
    assert.equal(version.wheelbaseMm, 2720)
    assert.equal(version.accel0to100S !== undefined, true)
    assert.equal(version.topSpeedKmh, 186)
    assert.equal(version.seats, 5)
  }
  assert.equal(tech?.weightKg, 1443)
  assert.equal(tech?.boot?.value, 438)
  assert.equal(tech?.boot?.unit, 'l')
  assert.equal(tech?.consumption?.value, 5.9)
  assert.equal(tech?.consumption?.unit, 'l/100 km')
  assert.equal(tech?.co2Gkm, 134)
  assert.equal(gt?.boot?.value, 328)
  assert.equal(gt?.weightKg, 1495)
  assert.equal(gt?.accel0to100S, 12.3)
  assert.equal(gt?.powerKw, undefined)
})

test('Kia PDF: EV4 aplica células partilhadas e separa autonomia/consumo por trim', () => {
  const table = `#TRIMS: DRIVE | TECH | GT-Line
## Motor Elétrico
Potência máxima (kW / cv) ||  || 150 / 204 ||
Binário máximo (Nm) ||  || 283 ||
## Bateria
Capacidade (kWh) || 58,3 || 81,4 || 81,4
## Carroçaria
Compr. / Larg. / Alt. (mm) || 4.430 / 1.860 / 1.485 || 4.430 / 1.860 / 1.485 || 4.430 / 1.860 / 1.485
Distância entre eixos (mm) ||  || 2.820 ||
Tara (kg) || 1.814 || 1.921 || 1.941
Nº de lugares || 5 || 5 || 5
Capacidade da bagageira VDA min. / máx. (l) ||  || 435 / 1.415 ||
## Prestações
Aceleração dos 0 - 100 km/h || 7,4 || 7,8 || 7,8
Velocidade máxima km/h || 170 || 170 || 170
## Carregamento
Carga Normal (100%) - Cabo Combo || 11 kW / 5h 20min || 11 kW / 7h 15min || 11 kW / 7h 15min
Carga Rápida (80%) - Potência máxima || 101 kW máx. / 29min || 128 kW máx. / 31min || 128 kW máx. / 31min
## Consumos e Autonomia (WLTP)
Consumo Ciclo Combinado (kWh/100 km) || 14,7 || 15,5 || 15,8
Autonomia Ciclo Combinado (km) || 440 || 594 || 584
Emissões CO2 Ciclo Combinado (g/km) ||  || 0 ||
`
  const out = parseKiaSheet(table)
  assert.deepEqual(out.versions.map((v) => v.versionName), ['DRIVE', 'TECH', 'GT-Line'])
  assert.equal(out.versions.length, 3)
  for (const version of out.versions) {
    assert.equal(version.fuelType, 'Elétrico')
    assert.equal(version.powerKw, 150)
    assert.equal(version.powerHp, 204)
    assert.equal(version.torqueNm, 283)
    assert.equal(version.lengthMm, 4430)
    assert.equal(version.wheelbaseMm, 2820)
    assert.equal(version.boot?.value, 435)
    assert.equal(version.chargeAcKw, 11)
    assert.equal(version.seats, 5)
  }
  const [drive, tech, gt] = out.versions
  assert.equal(drive?.batteryKwh, 58.3)
  assert.equal(drive?.rangeWltpKm?.value, 440)
  assert.equal(drive?.consumption?.value, 14.7)
  assert.equal(drive?.chargeDcKw, 101)
  assert.equal(drive?.co2Gkm, 0)
  assert.equal(tech?.batteryKwh, 81.4)
  assert.equal(tech?.rangeWltpKm?.value, 594)
  assert.equal(tech?.consumption?.value, 15.5)
  assert.equal(tech?.consumption?.unit, 'kWh/100 km')
  assert.equal(tech?.chargeDcKw, 128)
  assert.equal(gt?.rangeWltpKm?.value, 584)
})

test('Kia PDF: PV5 Cargo com 5 colunas, nomes L1H1/L2H1/L2H2 e valores mesclados', () => {
  const table = `#TRIMS: L1H1 Medium Range | L1H1 Long Range | L2H1 Medium Range | L2H1 Long Range | L2H2 Long Range
## Motor Elétrico
Potência máxima (kW / cv) || 89,4 / 122 || 120 / 163 || 89,4 / 122 || 120 / 163 || 120 / 163
Binário máximo (Nm) ||  ||  || 250 ||  ||
## Bateria
Capacidade (kWh) || 51,5 || 71,2 || 51,5 || 71,2 || 71,2
## Carroçaria
Compr. / Larg. / Alt. (mm) || 4.495 / 1.895 / 1.899 || 4.495 / 1.895 / 1.899 || 4.695 / 1.895 / 1.899 || 4.695 / 1.895 / 1.899 || 4.695 / 1.895 / 2.200
Distância entre eixos (mm) ||  ||  || 2.995 ||  ||
## Pesos e lotação
Tara 3P / 4P (kg) || 1.850 || 1.950 || 1.870 / 1.895 || 1.970 / 1.995 || 2.035
Peso bruto (kg) ||  ||  || 2.650 ||  ||
Nº de lugares || 2 / 3 || 2 / 3 || 3 || 2 / 3 || 3
## Carregamento
Carga Normal (100%) - Cabo Combo || 11 kW / 4h 45min || 11 kW / 6h 30min || 11 kW / 4h 45min || 11 kW / 6h 30min || 11 kW / 6h 30min
Carga Rápida (80%) - Potência máxima ||  ||  || 150 kW máx. / 30min ||  ||
## Consumos e Autonomia (WLTP)
Consumo Ciclo Combinado (kWh/100 km) || 19,4 || 19,5 || 19,0 || 19,1 || 21,1
Autonomia Ciclo Combinado (km) || 288 || 404 || 297 || 416 || 372
Emissões CO2 Ciclo Combinado (g/km) ||  ||  || 0 ||  ||
`
  const out = parseKiaSheet(table)
  assert.equal(out.versions.length, 5)
  assert.deepEqual(
    out.versions.map((v) => v.versionName),
    ['L1H1 Medium Range', 'L1H1 Long Range', 'L2H1 Medium Range', 'L2H1 Long Range', 'L2H2 Long Range'],
  )
  for (const version of out.versions) {
    assert.equal(version.fuelType, 'Elétrico')
    assert.equal(version.torqueNm, 250)
    assert.equal(version.wheelbaseMm, 2995)
    assert.equal(version.maxPermissibleKg, 2650)
    assert.equal(version.chargeAcKw, 11)
    assert.equal(version.chargeDcKw, 150)
    assert.equal(version.co2Gkm, 0)
    assert.equal(version.widthMm, 1895)
  }
  const [l1h1Mr, l1h1Lr, l2h1Mr, l2h1Lr, l2h2Lr] = out.versions
  assert.equal(l1h1Mr?.lengthMm, 4495)
  assert.equal(l1h1Mr?.heightMm, 1899)
  assert.equal(l1h1Mr?.batteryKwh, 51.5)
  assert.equal(l1h1Mr?.rangeWltpKm?.value, 288)
  assert.equal(l1h1Mr?.seats, 2)
  assert.equal(l1h1Lr?.lengthMm, 4495)
  assert.equal(l1h1Lr?.batteryKwh, 71.2)
  assert.equal(l2h1Mr?.lengthMm, 4695)
  assert.equal(l2h1Mr?.heightMm, 1899)
  assert.equal(l2h1Mr?.seats, 3)
  assert.equal(l2h1Lr?.lengthMm, 4695)
  assert.equal(l2h2Lr?.lengthMm, 4695)
  assert.equal(l2h2Lr?.heightMm, 2200)
})

test('Kia PDF: Sportage PHEV usa potência combinada e autonomia combinada/urbana', () => {
  const table = `#TRIMS: TECH
## Motor ICE
Potência máxima (cv / rpm) || 180 / 6.000
Binário máximo (Nm / rpm) || 265 / 1.500~4.500
Combustível || Gasolina
## Motor Elétrico
Potência máxima (cv / rpm) || 107 / 2.300~3.500
Binário máximo (Nm / rpm) || 334 / 2.200
## Bateria
Capacidade (kWh) || 13,8
## Performance combinada do Sistema Híbrido
Potência máxima (cv) || 288
Binário máximo (Nm) || 380
## Transmissão / Tração
Tipo || Automática de 6 velocidades (6AT) FWD
## Carregamento
Carga Normal (100%) - Cabo Combo || 7,2 kW / 1h 44min
## Consumos e Autonomia (WLTP)
Consumo Ciclo Combinado min.-máx. (l/100 km) || 2,8
Autonomia Ciclo Combinado / Urbano min.-máx. (km) || 70/89
`
  const out = parseKiaSheet(table)
  assert.equal(out.versions.length, 1)
  const version = out.versions[0]
  assert.equal(version?.versionName, 'TECH')
  assert.equal(version?.fuelType, 'Híbrido Plug-in')
  assert.equal(version?.powerHp, 288)
  assert.equal(version?.torqueNm, 380)
  assert.equal(version?.batteryKwh, 13.8)
  assert.equal(version?.rangeWltpKm?.value, 70)
  assert.equal(version?.consumption?.value, 2.8)
  assert.equal(version?.chargeAcKw, 7.2)
})

test('Kia PDF: Niro HEV distingue híbrido simples de plug-in', () => {
  const table = `#TRIMS: TECH
## Motor ICE
Potência máxima (cv / rpm) || 102 / 5.700
Combustível || Gasolina
## Motor Elétrico
Potência máxima (cv) || 44
## Bateria
Capacidade (kWh) || 1,32
## Performance Combinada do Sistema Híbrido
Potência máxima (cv) || 138
Binário máximo (Nm) || 265
## Transmissão / Tração
Tipo || 6 DCT
## Consumos e Autonomia (WLTP)
Consumo Ciclo Combinado (l/100 km) || 4,9
`
  const out = parseKiaSheet(table)
  const version = out.versions[0]
  assert.equal(version?.fuelType, 'Híbrido')
  assert.equal(version?.powerHp, 138)
  assert.equal(version?.torqueNm, 265)
  assert.equal(version?.batteryKwh, 1.32)
  assert.equal(version?.rangeWltpKm, undefined)
})

test('Kia PDF: desambigua trims repetidos pela transmissão', () => {
  const table = `#TRIMS: TECH | TECH
## Motor ICE
Potência máxima (cv / rpm) || 115 / 6.000 || 115 / 6.000
Combustível || Gasolina || Gasolina
## Transmissão / Tração
Tipo || 6MTFWD || 7DCTFWD
## Dimensões
Tara (kg) || 1.484 || 1.528
`
  const out = parseKiaSheet(table)
  assert.deepEqual(out.versions.map((v) => v.versionName), ['TECH (6 MT FWD)', 'TECH (7 DCT FWD)'])
})

test('Kia PDF: ignora limites ">" e TBD em autonomia/consumo', () => {
  const table = `#TRIMS: L2 Long Range
## Motor Elétrico
Potência máxima (kW / cv) || 120 / 163
## Bateria
Capacidade (kWh) || 71,2
## Consumos e Autonomia (WLTP)
Consumo Ciclo Combinado (kWh/100 km) || TBD
Autonomia Ciclo Combinado (km) || >350
Emissões CO2 Ciclo Combinado (g/km) || 0
`
  const out = parseKiaSheet(table)
  const version = out.versions[0]
  assert.equal(version?.versionName, 'L2 Long Range')
  assert.equal(version?.powerKw, 120)
  assert.equal(version?.rangeWltpKm, undefined)
  assert.equal(version?.consumption, undefined)
  assert.equal(version?.co2Gkm, 0)
})

test('Kia PDF: tabela sem cabeçalho devolve aviso', () => {
  const out = parseKiaSheet('Capacidade (kWh) || 58,3')
  assert.equal(out.versions.length, 0)
  assert.equal(out.warnings[0], 'sem cabeçalho #TRIMS')
})
