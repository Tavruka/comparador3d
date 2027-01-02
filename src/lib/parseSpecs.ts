/**
 * Extrai especificações de texto colado de fichas técnicas (PT, EN e o essencial de ES/FR).
 * Só devolve o que encontra: um campo ausente fica por preencher, nunca é estimado.
 * Este ficheiro não tem dependências em tempo de execução (é testado diretamente no Node).
 */

export interface ParsedSpecs {
  comprimento?: number
  largura?: number
  altura?: number
  largura_com_espelhos?: number
  distancia_eixos?: number
  bagageira_litros?: number
  potencia_cv?: number
  preco_eur?: number
  peso_kg?: number
  bateria_kwh?: number
  autonomia_km?: number
  consumo?: number
  consumo_unidade?: 'l/100 km' | 'kWh/100 km'
  /** Dados extra da ficha, recolhidos quando existem. */
  torque_nm?: number
  aceleracao_0_100_s?: number
  velocidade_maxima_kmh?: number
  carregamento_dc_kw?: number
  carregamento_ac_kw?: number
  co2_g_km?: number
  peso_bruto_kg?: number
  carga_util_kg?: number
  lugares?: number
  portas?: number
  /** Todas as potências encontradas (versões diferentes da mesma página). */
  potencias_cv?: number[]
  /** Todos os preços encontrados (versões diferentes da mesma página). */
  precos_eur?: number[]
  /** Lista de equipamento de série/opcional, quando a página a tem. */
  equipamento?: string[]
}

export interface ParseResult {
  specs: ParsedSpecs
  /** Situações que o utilizador deve confirmar. */
  warnings: string[]
}

export interface ParseSpecsContext {
  /**
   * Nome/versão do modelo: numa página com várias versões, dá prioridade ao
   * preço que aparece junto ao nome do modelo procurado.
   */
  model?: string
}

/** Intervalos plausíveis: descartam números apanhados por engano. */
export const LIMITS = {
  comprimento: [2000, 7000],
  largura: [1200, 2400],
  altura: [1000, 2800],
  largura_com_espelhos: [1400, 2800],
  distancia_eixos: [1600, 4500],
  bagageira_litros: [50, 4000],
  potencia_cv: [20, 2500],
  preco_eur: [3000, 5_000_000],
  peso_kg: [400, 4500],
  bateria_kwh: [1, 250],
  autonomia_km: [30, 2000],
  consumo: [0.3, 60],
  torque_nm: [50, 2000],
  aceleracao_0_100_s: [1, 30],
  velocidade_maxima_kmh: [50, 500],
  carregamento_dc_kw: [1, 1000],
  carregamento_ac_kw: [1, 100],
  co2_g_km: [0, 1000],
  peso_bruto_kg: [500, 6000],
  carga_util_kg: [50, 2000],
  lugares: [1, 9],
  portas: [1, 6],
} as const

type NumericKey = keyof typeof LIMITS

const within = (key: NumericKey, v: number) => v >= LIMITS[key][0] && v <= LIMITS[key][1]

/** Número com separadores de milhares ("4 620", "4.620", "4,620") ou decimais ("4,62"). */
const NUMBER = String.raw`\d{1,3}(?:[ .,']\d{3})+(?:[.,]\d{1,2})?(?!\d)|\d+(?:[.,]\d+)?`

export function parseNumber(raw: string): number {
  let s = raw.replace(/[ ']/g, '')
  const grouped = /^[1-9]\d{0,2}([.,])\d{3}(?:\1\d{3})*(?:[.,]\d{1,2})?$/.exec(s)
  if (grouped) {
    const thousands = grouped[1]
    s = s.split(thousands).join('')
  }
  return Number(s.replace(',', '.'))
}

export function normalizeText(text: string) {
  return text
    .replace(/\u00ad/g, '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[\u00a0\u2007\u2009\u202f]/g, ' ')
    .replace(/[\u2013\u2014]/g, '-')
    .toLowerCase()
    .replace(/\t/g, '  |  ')
}

interface Field {
  label: RegExp
  exclude?: RegExp
}

const FIELDS: Record<'comprimento' | 'largura' | 'altura' | 'distancia_eixos', Field> = {
  comprimento: {
    label: /\b(comprimento|length|longitud|longueur|largo total)\b/,
    exclude: /carga|bagag|interior|load|cargo|cabin/,
  },
  largura: {
    label: /\b(largura|width|anchura|largeur)\b/,
    exclude: /\bvias?\b|carga|bagag|interior|track|load|cargo|ombro|shoulder/,
  },
  altura: {
    label: /\b(altura|height|hauteur)\b/,
    exclude: /solo|livre|ground|clearance|carga|bagag|interior|load|cargo|acesso|banco|seat/,
  },
  distancia_eixos: {
    label: /(distancia entre[- ]?(os )?eixos|entre[- ]?eixos|wheel ?base|batalla|empattement)/,
  },
}

const ANY_DIMENSION_LABEL = /comprimento|largura|altura|length|width|height|eixos|wheelbase/

const DIMENSION_LABEL_STOP =
  /\b(?:comprimento|largura|altura|length|width|height|longitud|anchura|longueur|largeur|hauteur)\b|distancia entre[- ]?(?:os )?eixos|entre[- ]?eixos|wheel ?base|batalla|empattement/

/** "2,5 metros de comprimento": o número está antes da etiqueta, não depois. */
const VALUE_BEFORE_LABEL =
  /\d(?:[\d.,]*\d)?\s*(?:mm|cm|m|metros?|centimetros?|millimeters?|millimetres?)\s+(?:de\s+)?$/

/** Corta a pesquisa no fim da frase ou na etiqueta seguinte (ex.: raio de viragem). */
function trimClause(rest: string): string {
  let end = rest.length
  const sentence = /\.\s/.exec(rest)
  if (sentence?.index !== undefined) end = Math.min(end, sentence.index)
  const nextLabel = DIMENSION_LABEL_STOP.exec(rest)
  if (nextLabel?.index !== undefined) end = Math.min(end, nextLabel.index)
  return rest.slice(0, end)
}

const CSS_OR_JSON_LINE = /!important|backoffice_bg|font-size:|border-color:|border-width:|rgba?\(|\b(?:min|max|border|outline|stroke|device)-width\b|imwidth=|\b\d+(?:\.\d+)?px\b/i
const YEAR_CUE = /\b(?:em|de|in|from|since|ano|remodelad[oa]\s+em|lancad[oa]\s+em|model\s+year)\s*$/i

/** Primeiro valor de comprimento (em mm) depois da etiqueta, na mesma linha ou na seguinte. */
function lengthAfter(key: keyof typeof FIELDS | 'largura_com_espelhos', segment: string, header: string): number | undefined {
  const re = new RegExp(`(${NUMBER})\\s*(mm|cm|m|px|pt|vh|vw|rem|em|%)?(?![a-z0-9/])`, 'g')
  const headerUnit = /\((mm|cm|m)\)|\b(mm|cm|m)\b/.exec(header)
  for (const match of segment.matchAll(re)) {
    const rawUnit = match[2]
    // Unidades de ecrã/CSS nunca são dimensões de automóvel.
    if (rawUnit && rawUnit !== 'mm' && rawUnit !== 'cm' && rawUnit !== 'm') continue
    let value = parseNumber(match[1])
    const unit = rawUnit ?? headerUnit?.[1] ?? headerUnit?.[2]
    const before = segment.slice(Math.max(0, (match.index ?? 0) - 20), match.index ?? 0)
    // Sem unidade explícita, ignora números < 10 (evita CSS/versões) e anos em prosa.
    if (!unit) {
      if (value < 10) continue
      if (value >= 1900 && value <= 2100 && YEAR_CUE.test(before)) continue
    }
    if (unit === 'm') value *= 1000
    else if (unit === 'cm') value *= 10
    value = Math.round(value)
    if (within(key, value)) return value
  }
}

/** Distingue linhas de tabela/bloco estruturado de frases em prosa. */
function isStructuredMatch(
  line: string,
  matchIndex: number,
  matchLength: number,
  fromNextLine: boolean,
): boolean {
  if (fromNextLine) return true
  const before = line.slice(0, matchIndex)
  const after = line.slice(matchIndex + matchLength)
  // Etiqueta seguida de delimitador tabular ou de lista (":", "=", "|", com opcional qualificador/unidade).
  if (
    /^\s*(?:(?:total|exterior|exteriores|geral|maxima|maximo|aprox\.?)\s+)*(?:\([^)]{1,30}\)\s*)?[:=|]/i.test(
      after,
    )
  ) {
    return true
  }
  // Prefixo curto (vazio, "(B) ", "B: ", após ":"/"|"/",") e sem preposição de prosa logo após a etiqueta.
  const shortPrefix =
    before.trim() === '' ||
    /^\s*(?:\([a-z0-9]+\)|[a-z0-9]+[.:])\s*$/i.test(before) ||
    /[:,|]\s*$/.test(before)
  const proseAfter =
    /^\s+(?:de|da|do|dos|das|e|em|com|no|na|nos|nas|of|at|in|is|are|and)\b/i.test(after)
  return shortPrefix && !proseAfter
}

function parseDimension(lines: string[], key: keyof typeof FIELDS, specs: ParsedSpecs) {
  const { label, exclude } = FIELDS[key]
  let foundStructured = specs[key] !== undefined
  let proseFallback: number | undefined
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (CSS_OR_JSON_LINE.test(line)) continue
    const match = label.exec(line)
    if (!match || exclude?.test(line)) continue
    const charBefore = line.slice(Math.max(0, match.index - 1), match.index)
    if (/[-_]/.test(charBefore)) continue
    // "2,50 m de comprimento": o valor pertence à frase anterior/antes da etiqueta.
    if (VALUE_BEFORE_LABEL.test(line.slice(0, match.index))) continue

    let rest = trimClause(line.slice(match.index + match[0].length))
    let fromNextLine = false
    // Tabelas copiadas de sites põem muitas vezes o valor na linha seguinte
    // (ou em blocos verticais de 3 linhas: etiqueta / valor / unidade).
    if (!/\d/.test(rest.replace(/\(.*?\)/g, ''))) {
      const next = lines[i + 1] ?? ''
      if (ANY_DIMENSION_LABEL.test(next) || CSS_OR_JSON_LINE.test(next)) continue
      const unitLine = (lines[i + 2] ?? '').trim()
      const nextHasUnit = new RegExp(`(?:${NUMBER})\\s*(?:mm|cm|m)(?![a-z0-9/])`, 'i').test(next)
      const extraUnit =
        !nextHasUnit && /\d/.test(next) && /^(mm|cm|m)$/i.test(unitLine) ? ` ${unitLine}` : ''
      rest = trimClause(`${rest} ${next}${extraUnit}`)
      fromNextLine = true
    }

    if (key === 'largura' && /espelho|retrovisor|mirror/.test(line)) {
      // Na tabela Ford, «retrovisores recolhíveis» identifica a medida com os retrovisores recolhidos.
      if (/rebatid|folded|recolhid|recolhiv/.test(line)) continue
      const lineHasMeters = /\b(?:m|metros?)\b/i.test(line)
      const values = [...rest.matchAll(new RegExp(NUMBER, 'g'))]
        .map((m) => parseNumber(m[0]))
        .map((v) => Math.round(v < 10 && lineHasMeters ? v * 1000 : v))
        .filter((v) => within('largura_com_espelhos', v))
      // "sem/com espelhos: 1880 / 2120"
      if (values.length >= 2) {
        specs.largura ??= Math.min(...values)
        specs.largura_com_espelhos ??= Math.max(...values)
        foundStructured = true
        continue
      }
      const withoutMirrors = /\b(sem|without|excl|excluding|sin|sans)\b/.test(line)
      if (!withoutMirrors) {
        specs.largura_com_espelhos ??= lengthAfter('largura_com_espelhos', rest, line)
        continue
      }
    }

    if (foundStructured) continue
    const value = lengthAfter(key, rest, line)
    if (value === undefined) continue
    if (isStructuredMatch(line, match.index, match[0].length, fromNextLine)) {
      specs[key] = value
      foundStructured = true
      if (key !== 'largura' || specs.largura_com_espelhos !== undefined) return
      continue
    }
    proseFallback ??= value
  }
  if (!foundStructured && proseFallback !== undefined) specs[key] = proseFallback
}

/** "Comprimento x Largura x Altura: 4620 x 1880 x 1680 mm" */
function parseCombined(lines: string[], specs: ParsedSpecs) {
  const sep = String.raw`\s*(?:mm|cm|m)?\s*[x×*/|]\s*`
  const triple = new RegExp(`(${NUMBER})${sep}(${NUMBER})${sep}(${NUMBER})\\s*(mm|cm|m)?(?![a-z0-9/])`)
  for (let i = 0; i < lines.length; i++) {
    const match = triple.exec(lines[i])
    if (!match) continue
    const header = `${lines[i - 1] ?? ''} ${lines[i]}`
    if (!/dimens|compr|length|\b[lc]\s*[x×/]|medidas/.test(header)) continue
    const unit = match[4] ?? /\((mm|cm|m)\)/.exec(header)?.[1]
    const [l, w, h] = [match[1], match[2], match[3]].map((raw) => {
      const v = parseNumber(raw)
      return Math.round(unit === 'm' || v < 10 ? v * 1000 : unit === 'cm' ? v * 10 : v)
    })
    // Assume a ordem usual C × L × A e confirma que os três valores fazem sentido.
    if (within('comprimento', l) && within('largura', w) && within('altura', h)) {
      specs.comprimento ??= l
      specs.largura ??= w
      specs.altura ??= h
      return
    }
  }
}

/** Todos os valores plausíveis captados por uma expressão. */
function findAll(text: string, key: NumericKey, pattern: string, convert = (v: number) => v) {
  return [...text.matchAll(new RegExp(pattern, 'gm'))]
    .map((m) => convert(parseNumber(m[1])))
    .filter((v) => within(key, v))
}

/** Valor que vem a seguir a uma etiqueta (mesma linha ou seguinte). */
function labelled(text: string, key: NumericKey, label: string, unit: string) {
  return findAll(text, key, `(?:${label})[^\\d\\n]{0,60}\\n?[^\\d\\n]{0,20}(${NUMBER})\\s*(?:${unit})`)[0]
}

/** Primeiro número da linha seguinte a uma etiqueta (tabelas com unidade na etiqueta). */
function nextLineValue(text: string, key: NumericKey, label: string): number | undefined {
  const match = new RegExp(`(?:${label})[^\\n]*\\n\\s*(${NUMBER})`, 'i').exec(text)
  if (!match) return undefined

  const value = parseNumber(match[1])
  return within(key, value) ? value : undefined
}

/** Como `labelled`, mas a unidade pode estar na etiqueta e não após o número. */
function valueAfterLabel(text: string, key: NumericKey, label: string): number | undefined {
  const match = new RegExp(
    `(?:${label})[^\\d\\n]{0,60}\\n?[^\\d\\n]{0,20}(${NUMBER})`,
    'i',
  ).exec(text)
  if (!match) return undefined

  const value = parseNumber(match[1])
  return within(key, value) ? value : undefined
}

const PRICE_CUE =
  /\b(?:precos?|prices?|list\s*prices?|listprices?|pvp|precios?|prix)\b|\ba partir de\b|\bdesde\b|\bstarting\b|\bconfiguracao por\b|\bpor\s*:/
const SOCIAL_CAPITAL = /capital social|\bnipc\b|\bnif\b|contribuinte/

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** Padrões que identificam o nome/versão do modelo no texto. */
function modelMatchers(model: string | undefined): RegExp[] {
  const folded = normalizeText(model ?? '').trim()
  if (!folded) return []
  const tokens = folded.split(/[^a-z0-9#]+/).filter(Boolean)
  const strong = tokens.filter((token) => token.length >= 2 || /^#\d/.test(token))
  const selected = strong.length ? strong : tokens
  return selected.map((token) => new RegExp(`(?:^|[^a-z0-9])${escapeRegExp(token)}(?:[^a-z0-9]|$)`))
}

const EQUIPMENT_HEADER = /^(equipamento|equipment|features?|dotacao|opcionais|extras?|equipamiento)\b/
const SECTION_STOP =
  /^(preco|price|motor|potencia|power|dimens|consumo|emiss|garantia|financiamento|versao|version|peso|weight)\b/
const EQUIPMENT_NOISE =
  /\b(menu|frota e empresas|como comprar|experiences?|additionals?|collection|produtos de conservacao|servicos?|politica de privacidade|cookies?|termos e condicoes|concessionari|test[- ]?drive|configurador|contactos?|newsletter|redes sociais|carreiras|sobre nos|faqs?|ajuda|pesquisar|iniciar sessao|minha conta|area de cliente|financiamento|aluguer|renting|seguros?|assistencia em (?:viagem|estrada)|manutencao|reparacao|manuais do condutor|apoio ao cliente|garantias?|pecas|acessorios|oficina|marcacao|agendar|ver mais|saber mais|fechar|voltar|seguinte|anterior|descarregar|download|pdf|brochura|subscrever|aplicacoes|sobre a marca|amg|maybach|marca)\b|\(abre numa nova janela\)|^https?:\/\//i
const EQUIPMENT_MAX = 120
const EQUIPMENT_WINDOW = 60

/** Itens que seguem um cabeçalho de equipamento (janela limitada, sem ruído de menus). */
function parseEquipment(lines: string[]): string[] {
  const items: string[] = []
  const seen = new Set<string>()
  let remaining = 0

  for (const line of lines) {
    if (EQUIPMENT_HEADER.test(line)) {
      remaining = EQUIPMENT_WINDOW
      continue
    }
    if (remaining <= 0) continue
    remaining--

    if (SECTION_STOP.test(line)) {
      remaining = 0
      continue
    }

    const item = line.replace(/^[-•·*]\s*/, '').trim()
    if (item.length < 3 || item.length > 120) continue
    if (/^\d+([.,]\d+)?\s*(mm|kg|kw|cv|€|eur|km|l)\b/i.test(item)) continue
    if (EQUIPMENT_NOISE.test(item)) continue
    if (seen.has(item)) continue

    seen.add(item)
    items.push(item)
    if (items.length >= EQUIPMENT_MAX) break
  }

  return items
}

export function parseSpecs(input: string, context: ParseSpecsContext = {}): ParseResult {
  const text = normalizeText(input)
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
  const joined = lines.join('\n')
  const specs: ParsedSpecs = {}
  const warnings: string[] = []

  parseCombined(lines, specs)
  for (const key of Object.keys(FIELDS) as (keyof typeof FIELDS)[]) parseDimension(lines, key, specs)

  // Potência: cv tem prioridade; kW (nunca kWh) e hp são convertidos.
  const unitCv = String.raw`(?:cv|ch|ps|cavalos)\b`
  // Tabelas "Potência em kW (cv)": o primeiro valor é kW e o segundo, se
  // existir, já é cv. Ex: "250 (340)" -> 340 cv; "150" -> 204 cv.
  const kwCv = new RegExp(
    `(?:potencia|power)[^\\d\\n]{0,40}kw\\s*\\(\\s*cv\\s*\\)[^\\d\\n]{0,20}\\n?\\s*(${NUMBER})(?:\\s*\\(\\s*(${NUMBER})\\s*\\))?`,
    'i',
  ).exec(joined)
  const kwCvPower = kwCv
    ? kwCv[2]
      ? parseNumber(kwCv[2])
      : Math.round(parseNumber(kwCv[1]) * 1.35962)
    : undefined
  let powers = kwCvPower != null && within('potencia_cv', kwCvPower) ? [kwCvPower] : []
  if (!powers.length) powers = findAll(joined, 'potencia_cv', `(${NUMBER})\\s*${unitCv}`)
  if (!powers.length) powers = findAll(joined, 'potencia_cv', `(?:potencia|power)[^\\d\\n]{0,30}\\(cv\\)[^\\d\\n]{0,20}\\n?\\s*(${NUMBER})`)
  if (!powers.length) powers = findAll(joined, 'potencia_cv', `(${NUMBER})\\s*(?:hp|bhp)\\b`, (v) => Math.round(v * 1.01387))
  if (!powers.length) powers = findAll(joined, 'potencia_cv', `(${NUMBER})\\s*kw\\b(?!h)`, (v) => Math.round(v * 1.35962))
  if (powers.length) {
    const unique = [...new Set(powers.map(Math.round))]
    specs.potencia_cv = unique[0]
    if (unique.length > 1) {
      // Uma página com várias versões: não se perde nenhuma.
      specs.potencias_cv = unique
      warnings.push(`Há várias potências no texto (${unique.join(', ')} cv). Ficou a primeira; vê potencias_cv.`)
    }
  }

  // Preço: exige um sinal de preço na própria linha ou na anterior (ou uma
  // linha isolada com o valor + IVA). Ignora mensalidades, capital social e rodapés legais.
  const monthly = String.raw`(?!\s*(?:\/|por )\s*(?:mes|month))`
  const priceBefore = new RegExp(`(${NUMBER})\\s*(?:€|eur(?:os)?\\b)${monthly}`, 'g')
  const priceAfter = new RegExp(`(?:€|\\beur\\b)\\s*(${NUMBER})${monthly}`, 'g')
  const matchers = modelMatchers(context.model)
  const priceCandidates: Array<{ value: number; byModel: boolean }> = []
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (/^[\[{]/.test(line)) continue
    const prev = lines[i - 1] ?? ''
    if (SOCIAL_CAPITAL.test(line) || SOCIAL_CAPITAL.test(prev)) continue
    const window = [lines[i - 2] ?? '', prev, line]
    const matches: Array<{ start: number; end: number; raw: string }> = []
    for (const match of line.matchAll(priceBefore)) {
      const start = match.index ?? 0
      matches.push({ start, end: start + match[0].length, raw: match[1] })
    }
    for (const match of line.matchAll(priceAfter)) {
      const start = match.index ?? 0
      matches.push({ start, end: start + match[0].length, raw: match[1] })
    }
    if (!matches.length) continue
    matches.sort((a, b) => a.start - b.start)
    const cue = PRICE_CUE.test(line) || PRICE_CUE.test(prev)
    for (const match of matches) {
      const value = Math.round(parseNumber(match.raw))
      if (!Number.isFinite(value) || !within('preco_eur', value)) continue
      const before = line.slice(0, match.start)
      const after = line.slice(match.end)
      const iva = /\+\s*iva\b/.test(after)
      const rest = `${before}${after.replace(/\+\s*iva\b[\s*.,;:!?ª¹²³]*/g, '')}`
        .replace(/[\s*.,;:!?ª¹²³()%0-9\/-]+/g, ' ')
        .trim()
      const isolatedIva = iva && rest.length === 0
      if (!cue && !isolatedIva) continue
      const byModel =
        matchers.length > 0 && matchers.every((pattern) => window.some((text) => pattern.test(text)))
      priceCandidates.push({ value, byModel })
    }
  }
  if (priceCandidates.length) {
    const unique = [...new Set(priceCandidates.map((candidate) => candidate.value))]
    // Numa página com várias versões, o preço junto ao nome do modelo ganha.
    const withModel = priceCandidates.filter((candidate) => candidate.byModel)
    const pool = withModel.length ? withModel : priceCandidates
    // Fica o candidato mais frequente; em empate, o primeiro que apareceu.
    const counts = new Map<number, number>()
    for (const candidate of pool) counts.set(candidate.value, (counts.get(candidate.value) ?? 0) + 1)
    let chosen = pool[0].value
    let best = counts.get(chosen) ?? 1
    for (const candidate of pool) {
      const count = counts.get(candidate.value) ?? 0
      if (count > best) {
        best = count
        chosen = candidate.value
      }
    }
    specs.preco_eur = chosen
    if (unique.length > 1) {
      specs.precos_eur = unique
      warnings.push(
        `Há vários preços no texto (${unique.join(', ')} €). Ficou o mais frequente; vê precos_eur.`,
      )
    }
  }

  const litres = String.raw`(?:l\b(?!\/)|litros?|liters?|litres?|dm3|dm³)`
  const bootLabel = 'bagageira|porta[- ]?bagagens|mala|boot|luggage|cargo|trunk|maletero|coffre'
  specs.bagageira_litros =
    labelled(joined, 'bagageira_litros', bootLabel, litres) ??
    findAll(joined, 'bagageira_litros', `(?:${bootLabel})[^\\d\\n]{0,30}\\((?:l|litros)\\)[^\\d\\n]{0,10}\\n?\\s*(${NUMBER})`)[0]

  const weightLabel =
    '(?:peso|tara|kerb|curb|massa|weight)' +
    '(?!\\s*(?:brut[oa]|max[ií]m[oa]?|total|admiss[ií]vel|autorizad[oa]|de\\s+reboque|reboc|conjunto|t[eé]cnic|gross|max(?:imum)?|towing|trailer))'
  specs.peso_kg = labelled(joined, 'peso_kg', weightLabel, 'kg')

  specs.bateria_kwh = findAll(joined, 'bateria_kwh', `(${NUMBER})\\s*kwh\\b(?!\\s*\\/)`)[0]

  specs.autonomia_km =
    labelled(joined, 'autonomia_km', 'autonomia|range|alcance', String.raw`km\b(?!\/)`) ??
    findAll(joined, 'autonomia_km', `(?:autonomia|range)[^\\d\\n]{0,30}\\(km\\)[^\\d\\n]{0,10}\\n?\\s*(${NUMBER})`)[0]

  const consumption = new RegExp(`(${NUMBER})\\s*(l|kwh)\\s*(?:\\/|aos )\\s*100\\s*km`).exec(joined)
  if (consumption) {
    const value = parseNumber(consumption[1])
    if (within('consumo', value)) {
      specs.consumo = value
      specs.consumo_unidade = consumption[2] === 'l' ? 'l/100 km' : 'kWh/100 km'
    }
  }

  // Valores em tabelas com a unidade só na etiqueta.
  specs.bateria_kwh ??= nextLineValue(joined, 'bateria_kwh', 'bateria[^\\n]*carregamento')
  specs.autonomia_km ??= nextLineValue(joined, 'autonomia_km', 'autonomia[^\\n]*km')
  specs.bagageira_litros ??= nextLineValue(joined, 'bagageira_litros', 'bagageira[^\\n]*\\bl\\b')
  if (specs.consumo == null) {
    const electric = nextLineValue(joined, 'consumo', 'consumo[^\\n]*kwh')
    const fuel = electric == null ? nextLineValue(joined, 'consumo', 'consumo[^\\n]*l\\/100') : undefined
    if (electric != null) {
      specs.consumo = electric
      specs.consumo_unidade = 'kWh/100 km'
    } else if (fuel != null) {
      specs.consumo = fuel
      specs.consumo_unidade = 'l/100 km'
    }
  }

  // Dados extra: a unidade pode estar na etiqueta ("... em Nm") e não no valor.
  specs.torque_nm = valueAfterLabel(joined, 'torque_nm', 'bin[aá]rio|torque')
  specs.aceleracao_0_100_s = valueAfterLabel(joined, 'aceleracao_0_100_s', 'aceleracao\\s*0[–-]100|0[–-]100\\s*km')
  specs.velocidade_maxima_kmh = valueAfterLabel(joined, 'velocidade_maxima_kmh', 'velocidade m[aá]xima')
  specs.carregamento_dc_kw = valueAfterLabel(joined, 'carregamento_dc_kw', 'carregamento m[aá]xima\\s*cc')
  specs.carregamento_ac_kw = valueAfterLabel(joined, 'carregamento_ac_kw', 'carregamento m[aá]xima\\s*ca')
  specs.co2_g_km =
    valueAfterLabel(joined, 'co2_g_km', 'co\\s*2|co₂') ??
    findAll(joined, 'co2_g_km', `(${NUMBER})\\s*g\\/km`)[0]
  specs.peso_bruto_kg = valueAfterLabel(joined, 'peso_bruto_kg', 'peso bruto')
  specs.carga_util_kg = valueAfterLabel(joined, 'carga_util_kg', 'carga [úu]til')
  specs.lugares = findAll(joined, 'lugares', `(${NUMBER})\\s*lugares`)[0]
  specs.portas = findAll(joined, 'portas', `(${NUMBER})\\s*portas`)[0]

  const equipamento = parseEquipment(lines)
  if (equipamento.length) specs.equipamento = equipamento

  for (const key of Object.keys(specs) as (keyof ParsedSpecs)[]) {
    if (specs[key] === undefined) delete specs[key]
  }
  return { specs, warnings }
}
