import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import {
  extractCompareModelVersions,
  parseArchivedVersionSpecs,
  parseBmwSelectedVersion,
  parseMiniColumnVersions,
} from '../src/services/vehicle/versionSpecs.ts'

const acemanTable = `
NOVO MINI ACEMAN ELÉTRICO - DADOS TÉCNICOS
MINI Aceman E
MINI Aceman SE
TOTAL POWERTRAIN
Potência em kW (cv)
135 (184)
160 (218)
Binário em Nm
290
330
Tipo de motor
Elétrico
Elétrico
Consumo de energia, combinado WLTP em kWh/100km
14.6–14.1
14.7–14
Electric range, WLTP in km 2
301–309
384–405
Comprimento em mm
4079
4079
Largura em mm
1754
1754
Altura em mm
1514
1514
Distância entre eixos em mm
2606.0
2606.0
Capacidade da bagageira em l
300–1005
300–1005
`

test('MINI Aceman: a tabela separa E e SE e mantém o intervalo WLTP', () => {
  const versions = parseMiniColumnVersions(acemanTable)
  assert.equal(versions.length, 2)
  assert.equal(versions[0]?.versionName, 'Aceman E')
  assert.equal(versions[1]?.versionName, 'Aceman SE')
  assert.equal(versions[0]?.powerHp, 184)
  assert.equal(versions[1]?.powerHp, 218)
  assert.deepEqual(versions[0]?.rangeWltpKm?.interval, { min: 301, max: 309 })
  assert.equal(versions[0]?.rangeWltpKm?.value, undefined)
  assert.equal(versions[0]?.lengthMm, 4079)
  assert.deepEqual(versions[0]?.boot?.interval, { min: 300, max: 1005 })
})

test('BMW iX3 40: o bloco selecionado não herda o intervalo do 50 xDrive', () => {
  const text = `
BMW iX3 50 xDrive: Consumo de energia, combinado, WLTP em kWh/100 km: 19,3–16,1; Autonomia elétrica, WLTP em km: 668–806
Dados técnicos do BMW iX3.
Selecionar modelo
BMW iX3 40
Potência em kW (cv)
235 (320)
Tipo de Combustível
Elétrico
Consumo de energia elétrica, combinado, WLTP, em kWh/100 km
18,9–15,7
Autonomia elétrica, WLTP em km 2
532–645
Comprimento em mm
4782
Largura em mm
1895
Altura em mm
1635
Distância entre eixos em mm
2897
`
  const specs = parseBmwSelectedVersion(text)
  assert.ok(specs)
  assert.equal(specs?.versionName, 'iX3 40')
  assert.equal(specs?.powerHp, 320)
  assert.deepEqual(specs?.rangeWltpKm?.interval, { min: 532, max: 645 })
  assert.equal(specs?.rangeWltpKm?.value, undefined)
  assert.notEqual(specs?.rangeWltpKm?.interval?.min, 668)
  assert.equal(specs?.lengthMm, 4782)
})

function compareModelsJson(models: Array<{ modelName: string; modelCode: string; power: string; range?: string }>): string {
  return JSON.stringify({
    compareModels: models.map((model) => ({
      modelName: model.modelName,
      modelCode: model.modelCode,
      technicalDataGroupList: [
        {
          items: [
            { id: 'POWER_TRAIN_SYSTEM_POWER_ID', value: model.power },
            ...(model.range ? [{ id: 'ELECTRIC_RANGE_COMBINED_ID', value: model.range }] : []),
          ],
        },
      ],
    })),
  })
}

test('JSON compareModels do Aceman inclui E, SE e JCW sem reduzir intervalos', async () => {
  let text = ''
  try {
    text = await readFile('.cache/vehicle-text/www-mini-pt-pt-pt-home-gama-mini-aceman-dados-tecnicos-html-7cf5fb8894.txt', 'utf8')
  } catch {
    // sem cache: usa fixture equivalente
  }
  // O arquivo por innerText pode substituir o texto original (sem JSON inline).
  if (!text.includes('compareModels')) {
    text = compareModelsJson([
      { modelName: 'MINI Aceman E', modelCode: '31GC', power: '135 (184)', range: '301–309' },
      { modelName: 'MINI Aceman SE', modelCode: '81GC', power: '160 (218)', range: '384–405' },
      { modelName: 'MINI John Cooper Works Aceman', modelCode: '21HF', power: '190 (258)', range: '345–355' },
    ])
  }
  const versions = extractCompareModelVersions(text, 'MINI')
  const names = versions.map((version) => version.versionName)
  assert.equal(names.includes('Aceman E'), true)
  assert.equal(names.includes('Aceman SE'), true)
  assert.equal(names.some((name) => /John Cooper Works Aceman/i.test(name)), true)
  const acemanE = versions.find((version) => version.versionName === 'Aceman E')
  assert.equal(acemanE?.powerHp, 184)
  assert.equal(acemanE?.modelCode, '31GC')
  assert.deepEqual(acemanE?.rangeWltpKm?.interval, { min: 301, max: 309 })
  assert.equal(acemanE?.rangeWltpKm?.value, undefined)
  assert.equal(parseArchivedVersionSpecs(text, { brand: 'MINI' }).length, versions.length)
})

test('MINI Countryman: a potência da versão não é substituída pelo motor de 48 V', async () => {
  let text = ''
  try {
    text = await readFile('.cache/vehicle-text/www-mini-pt-pt-pt-home-gama-mini-countryman-dados-tecnicos-h-29fec77393.txt', 'utf8')
  } catch {
    // sem cache: usa fixture equivalente
  }
  if (!text.includes('compareModels')) {
    text = compareModelsJson([
      { modelName: 'MINI Countryman C Mild Hybrid', modelCode: '11GA', power: '125 (170)' },
    ])
  }
  const versions = extractCompareModelVersions(text, 'MINI')
  const countrymanC = versions.find((version) => /Countryman C/i.test(version.versionName))
  assert.ok(countrymanC)
  assert.ok((countrymanC?.powerHp ?? 0) >= 100)
})
