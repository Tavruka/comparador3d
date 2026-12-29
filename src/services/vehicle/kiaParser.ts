/**
 * Parser piloto Kia (PT) para textos arquivados.
 *
 * Extrai apenas valores explicitamente presentes no texto. Não inventa.
 * Prioridade de leitura: specifications -> overview -> versions.
 */

export interface KiaParsedSpecs {
  lengthMm?: number
  widthMm?: number
  heightMm?: number
  wheelbaseMm?: number
  bootLitres?: number
  powerHp?: number
  powerKw?: number
  torqueNm?: number
  batteryKwh?: number
  rangeKm?: number
  weightKg?: number
  fuelConsumptionL100?: number
  co2Gkm?: number
  acceleration0to100S?: number
  topSpeedKmh?: number
  seats?: number
  sourceUrls: string[]
  evidence: string[]
}

export interface KiaSourcePage {
  type: 'specifications' | 'overview' | 'versions' | 'design' | 'performance' | 'other' | 'support' | 'offers' | 'compare'
  url: string
  text: string
}

const NUM = (s: string) => Number(s.replace(/\./g, '').replace(',', '.'))

function pushEvidence(out: KiaParsedSpecs, label: string, value: string, url: string) {
  out.evidence.push(`${label}: ${value} (${url})`)
  if (!out.sourceUrls.includes(url)) out.sourceUrls.push(url)
}

function pick(text: string, patterns: RegExp[]): RegExpMatchArray | null {
  for (const p of patterns) {
    const m = p.exec(text)
    if (m) return m
  }
  return null
}

function setNum<K extends keyof KiaParsedSpecs>(out: KiaParsedSpecs, key: K, value: number | undefined, label: string, raw: string, url: string) {
  if (value == null || !Number.isFinite(value)) return
  if (out[key] == null) {
    ;(out[key] as number | undefined) = value
    pushEvidence(out, label, raw.trim(), url)
  }
}

function reasonable(value: number, min: number, max: number): number | undefined {
  return value >= min && value <= max ? value : undefined
}

export function parseKiaSpecs(pages: KiaSourcePage[]): KiaParsedSpecs {
  const out: KiaParsedSpecs = { sourceUrls: [], evidence: [] }
  const ordered = [...pages].sort((a, b) => {
    const prio = (t: string) => ({ specifications: 0, overview: 1, versions: 2, design: 3, performance: 4, other: 5, compare: 6, offers: 7, support: 8 } as Record<string, number>)[t] ?? 9
    return prio(a.type) - prio(b.type)
  })

  for (const page of ordered) {
    const text = page.text
    const url = page.url

    // Dimensões
    let m = pick(text, [/Comprimento(?:\s+total)?[:\s]+([\d.,]+)\s*mm/i, /\bComprimento\b[^\n\d]{0,30}([\d.,]+)\s*mm/i])
    if (m) setNum(out, 'lengthMm', reasonable(NUM(m[1]), 2500, 6500), 'Comprimento', m[0], url)
    m = pick(text, [/Largura(?:\s+total)?[:\s]+([\d.,]+)\s*mm/i, /\bLargura\b[^\n\d]{0,30}([\d.,]+)\s*mm/i])
    if (m) setNum(out, 'widthMm', reasonable(NUM(m[1]), 1400, 2600), 'Largura', m[0], url)
    m = pick(text, [/Altura(?:\s+total)?[:\s]+([\d.,]+)\s*mm/i, /\bAltura\b[^\n\d]{0,30}([\d.,]+)\s*mm/i])
    if (m) setNum(out, 'heightMm', reasonable(NUM(m[1]), 1200, 2800), 'Altura', m[0], url)
    m = pick(text, [/(?:Distância entre eixos|Entre-eixos|Wheelbase)[:\s]+([\d.,]+)\s*mm/i])
    if (m) setNum(out, 'wheelbaseMm', reasonable(NUM(m[1]), 1800, 4500), 'Distância entre eixos', m[0], url)

    // Bagageira / volume
    m = pick(text, [
      /(\d{2,4})\s*l(?:itros?)?\s+de\s+bagageira/i,
      /bagageira[^\n\d]{0,30}(\d{2,4})\s*l/i,
      /Volume\s+de\s+carga[^\n\d]{0,30}([\d.,]+)\s*m³/i,
      /([\d.,]+)\s*m³[^\n\d]{0,30}(?:de\s+carga|de\s+capacidade|capacidade)/i,
    ])
    if (m) {
      const raw = m[0]
      if (/m³/i.test(raw)) {
        const m3 = NUM(m[1])
        const litres = Math.round(m3 * 1000)
        setNum(out, 'bootLitres', reasonable(litres, 100, 6000), 'Volume de carga', raw, url)
      } else {
        setNum(out, 'bootLitres', reasonable(Number(m[1]), 100, 3000), 'Bagageira', raw, url)
      }
    }

    // Potência
    m = pick(text, [/(\d{2,4})\s*cv\b(?:\s+de\s+pot[êe]ncia)?/i, /Pot[êe]ncia[:\s]+(\d{2,4})\s*cv/i, /Pot[êe]ncia[:\s]+[\d.,]+\s*kW\s*\/\s*(\d{2,4})\s*cv/i])
    if (m) setNum(out, 'powerHp', reasonable(Number(m[1]), 40, 1000), 'Potência', m[0], url)
    m = pick(text, [/(\d{2,4})\s*kW\b/i, /Pot[êe]ncia[:\s]+([\d.,]+)\s*kW/i])
    if (m) setNum(out, 'powerKw', reasonable(NUM(m[1]), 30, 800), 'Potência kW', m[0], url)

    // Binário
    m = pick(text, [/(\d{2,4})\s*Nm\b/i, /Bin[áa]rio[:\s]+(\d{2,4})\s*Nm/i])
    if (m) setNum(out, 'torqueNm', reasonable(Number(m[1]), 50, 1500), 'Binário', m[0], url)

    // Bateria
    m = pick(text, [/bateria\s+de\s+([\d.,]+)\s*kWh/i, /([\d.,]+)\s*kWh\b/i])
    if (m) setNum(out, 'batteryKwh', reasonable(NUM(m[1]), 10, 200), 'Bateria', m[0], url)

    // Autonomia
    m = pick(text, [/at[ée]\s+([\d.,]+)\s*km(?:\s+de\s+autonomia)?/i, /autonomia[^\n\d]{0,30}([\d.,]+)\s*km/i])
    if (m) setNum(out, 'rangeKm', reasonable(NUM(m[1]), 50, 1200), 'Autonomia', m[0], url)

    // Consumo
    m = pick(text, [/Consumo(?:\s+combinado)?[^\n\d]{0,40}?([\d.,]+)\s*l\/100\s*km/i, /Consumo(?:\s+combinado)?[^\n\d]{0,40}?l\/100\s*km[^\n\d]{0,10}([\d.,]+)/i, /([\d.,]+)\s*l\/100\s*km/i])
    if (m) setNum(out, 'fuelConsumptionL100', reasonable(NUM(m[1]), 2, 20), 'Consumo', m[0], url)

    // CO2
    m = pick(text, [/([\d.,]+)\s*g\/km(?:\s*de\s*CO2)?/i, /CO2[^\n\d]{0,30}([\d.,]+)\s*g\/km/i])
    if (m) setNum(out, 'co2Gkm', reasonable(NUM(m[1]), 0, 400), 'CO2', m[0], url)

    // Peso
    m = pick(text, [/(?:Peso|Tara)[^\n\d]{0,30}([\d.,]+)\s*kg/i])
    if (m) setNum(out, 'weightKg', reasonable(NUM(m[1]), 500, 4000), 'Peso', m[0], url)

    // Aceleração
    m = pick(text, [/(?:0-100\s*km\/h|Acelera[cç][aã]o\s+0-100\s*km\/h)[^\n\d]{0,30}([\d.,]+)\s*s(?:egundos?)?/i])
    if (m) setNum(out, 'acceleration0to100S', reasonable(NUM(m[1]), 2, 30), '0-100 km/h', m[0], url)

    // Velocidade máxima
    m = pick(text, [/Velocidade\s+m[áa]xima[^\n\d]{0,30}(\d{2,3})\s*km\/h/i])
    if (m) setNum(out, 'topSpeedKmh', reasonable(Number(m[1]), 80, 350), 'Velocidade máxima', m[0], url)

    // Lugares
    m = pick(text, [/(\d)\s+lugares/i, /Lugares[:\s]+(\d)/i])
    if (m) setNum(out, 'seats', reasonable(Number(m[1]), 2, 9), 'Lugares', m[0], url)
  }

  return out
}
