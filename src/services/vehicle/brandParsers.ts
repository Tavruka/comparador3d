/**
 * Parsers específicos por marca para texto arquivado de páginas de fabricante.
 *
 * O parser genérico (`vehicleFromText`) continua a ser o fallback. Estes
 * parsers só acrescentam/corrigem identidade (brand, model, version?, fuelType?,
 * notes?) a partir do URL + cabeçalho/texto arquivado. Nunca inventam dimensões.
 *
 * Sem dependências de Node para poder ser testado diretamente.
 */

import { foldText } from './normalizer.ts'
import type { FuelType } from './types.ts'

export interface BrandParseResult {
  brand?: string
  model?: string
  version?: string
  fuelType?: FuelType
  /** Notas factuais extraídas do texto (sem inventar). */
  notes?: string[]
}

export interface BrandParserInput {
  brand: string
  url?: string
  text: string
  title?: string
}

const DS_NAME_RE = /^(DS\s*\d+(?:\s+CROSSBACK)?(?:\s+E-TENSE)?(?:\s+HYBRID)?(?:\s+PLUG-IN\s+HYBRID)?(?:\s+DIESEL)?(?:\s+H[ÍI]BRIDO)?|N[°º]\s*\d+(?:\s+E-TENSE)?(?:\s+HYBRID)?(?:\s+PLUG-IN\s+HYBRID)?(?:\s+DIESEL)?(?:\s+H[ÍI]BRID)?|DS\s+N[°º]\s*\d+(?:\s+E-TENSE)?(?:\s+HYBRID)?(?:\s+PLUG-IN\s+HYBRID)?(?:\s+DIESEL)?(?:\s+H[ÍI]BRIDO)?)$/i

const DS_CTA_RE = /^(descubra|descubra aqui|saiba mais|saber mais|hybrid|hibrido|hibridos|eletrico|100%\s*eletrico|pedir proposta|pedir uma proposta|pedido de proposta|peca uma proposta|ser contactado|contacte-nos|marque uma visita|marque um test|marcar um test|book an appointment|alugue um ds|apresentacao|consumo|configurar|simply drive|renting|ofertas|avalie o seu|avalie o valor|mencoes legais|informacoes legais|grupos propulsores|motorizacoes|active|\(active\s*\)|plug-in|todo o prazer|a partir de)$/i

const GENERIC_NON_MODEL_URL_RE = /\/(configurador|configurator|configure|ofertas|offers|campanhas|promotions|preowned-cars|carros-usados|veiculos-usados|veiculo-usado|used-cars|stock-cars|stock-search|stock|tutoriais|manuais|manual|manuals|o-seu-ds|comprar-alugar|comprar|buy-rent|cart|checkout|customizer|product-details|login|legal|cookies|faqs?|perguntas-frequentes|contactos|contacte-nos|test-drive|links-uteis|apos-venda|manutencao|retoma-de-carros|dacia-financiamento|financing-and-leasing|sign-up-newsletter|news|noticias|blog|crie-o-seu-mazda|formularios|proprietarios|old-showrooms|grade-selector|catalogos|viaturas|webstore|loja-acessorios|opinioes-clientes-certificadas|comparador-caracteristicas|compare|selector|online-booking|mopar|ferramentas|universo-cupra|o-seu-cupra|landingpages|search|api)\b/i

function cleanLine(value: string): string {
  return value.replace(/\s+/g, ' ').replace(/\u00a0/g, ' ').trim()
}

function firstLines(text: string, max = 40): string[] {
  return text
    .split(/\r?\n/)
    .map(cleanLine)
    .filter(Boolean)
    .slice(0, max)
}

function urlPath(url?: string): string {
  if (!url) return ''
  try {
    return new URL(url).pathname.toLowerCase()
  } catch {
    return url.split(/[?#]/)[0].toLowerCase()
  }
}

function headContext(input: BrandParserInput, lineCount = 12): string {
  const lines = firstLines(input.text, lineCount)
  return foldText([input.title ?? '', ...lines].filter(Boolean).join(' | '))
}

function isDsCta(value: string): boolean {
  const folded = foldText(value).replace(/[!?:.,]+$/g, '').trim()
  if (!folded) return true
  if (DS_CTA_RE.test(folded)) return true
  if (/^(descubra|saiba mais|saber mais|pedir\b|peca\b|ser contactado|contacte-nos|marque\b|book an appointment|alugue um ds|apresentacao|consumo)\b/.test(folded)) return true
  return false
}

function detectDsFuel(lines: string[], title = ''): FuelType | undefined {
  const top = lines.slice(0, 20).map((l) => foldText(l))
  for (let i = 0; i < top.length; i++) {
    if (top[i] === '(active )' || top[i] === 'active' || top[i] === '(active)') {
      const ctx = [top[i - 2] ?? '', top[i - 1] ?? ''].join(' ')
      if (/plug[- ]?in|phev/.test(ctx)) return 'PHEV'
      if (/diesel|bluehdi/.test(ctx)) return 'Diesel'
      if (/hybrid|hibrid/.test(ctx)) return 'HEV'
      if (/100\s*%\s*eletric|e[- ]tense|eletrico/.test(ctx)) return 'EV'
    }
  }
  const head = foldText([title, ...lines.slice(0, 12)].filter(Boolean).join(' | '))
  const hasPlugIn = /\bplug[- ]?in\b|\bphev\b|\bhibrido plug-in\b|\bhibrida plug-in\b/.test(head)
  const hasDiesel = /\bdiesel\b|\bbluehdi\b/.test(head)
  const hasEv = /\b100\s*%\s*eletric|\be[- ]tense\b/.test(head)
  const hasHybrid = /\bhybrid\b|\bhibrido\b|\bhibridos\b/.test(head)
  if (hasPlugIn) return 'PHEV'
  if (hasDiesel && !hasEv && !hasHybrid) return 'Diesel'
  if (hasEv && !hasHybrid) return 'EV'
  if (hasHybrid && !hasEv) return 'HEV'
  if (hasEv) return 'EV'
  if (hasHybrid) return 'HEV'
  if (hasDiesel) return 'Diesel'
  return undefined
}

const DS_URL_RULES: Array<{ re: RegExp; model: string; fuelType?: FuelType; version?: string }> = [
  { re: /\/modelos\/ds3\/eletrico(?:\.html|\/)?$/i, model: 'DS 3 E-TENSE', fuelType: 'EV' },
  { re: /\/modelos\/ds3\/hibrido(?:\.html|\/)?$/i, model: 'DS 3 HYBRID', fuelType: 'HEV' },
  { re: /\/modelos\/ds3\/collections\/([^/]+?)(?:\.html|\/)?$/i, model: 'DS 3' },
  { re: /\/modelos\/dsn4\/e-tense(?:\.html|\/)?$/i, model: 'N°4 E-TENSE', fuelType: 'EV' },
  { re: /\/modelos\/dsn4\/hybrid(?:\.html|\/)?$/i, model: 'N°4 HYBRID', fuelType: 'HEV' },
  { re: /\/modelos\/dsn4\/plug-in-hybrid(?:\.html|\/)?$/i, model: 'N°4 PLUG-IN HYBRID', fuelType: 'PHEV' },
  { re: /\/modelos\/dsn4\/diesel(?:\.html|\/)?$/i, model: 'N°4 DIESEL', fuelType: 'Diesel' },
  { re: /\/modelos\/dsn4\/collections\/([^/]+?)(?:\.html|\/)?$/i, model: 'N°4' },
  { re: /\/modelos\/ds4\/diesel(?:\.html|\/)?$/i, model: 'N°4 DIESEL', fuelType: 'Diesel' },
  { re: /\/modelos\/ds4\/ds4-hybrid(?:\.html|\/)?$/i, model: 'N°4 HYBRID', fuelType: 'HEV' },
  { re: /\/modelos\/ds4(?:\.html|\/)?$/i, model: 'N°4 HYBRID', fuelType: 'HEV' },
  { re: /\/modelos\/ds7\/hibrido-plug-in(?:\.html|\/)?$/i, model: 'DS 7 PLUG-IN HYBRID', fuelType: 'PHEV' },
  { re: /\/modelos\/ds7\/diesel(?:\.html|\/)?$/i, model: 'DS 7 DIESEL', fuelType: 'Diesel' },
  { re: /\/modelos\/ds7(?:\.html|\/)?$/i, model: 'DS 7 PLUG-IN HYBRID', fuelType: 'PHEV' },
  { re: /\/modelos\/dsn7\/hibrido(?:\.html|\/)?$/i, model: 'N°7 HYBRID', fuelType: 'HEV' },
  { re: /\/modelos\/dsn7\/eletrico(?:\.html|\/)?$/i, model: 'N°7 E-TENSE', fuelType: 'EV' },
  { re: /\/modelos\/dsn7\/la-premiere(?:\.html|\/)?$/i, model: 'N°7 LA PREMIÈRE', version: 'La Première' },
  { re: /\/modelos\/dsn8(?:\.html|\/)?$/i, model: 'N°8 E-TENSE', fuelType: 'EV' },
]

function parseDs(input: BrandParserInput): BrandParseResult | null {
  const path = urlPath(input.url)
  if (path && (GENERIC_NON_MODEL_URL_RE.test(path) || /\/modelos\/[^/]+\/(ofertas|configurador|configurator)(?:\.html|\/|$)/i.test(path))) {
    return null
  }
  const lines = firstLines(input.text)
  if (lines.length === 0 && !path) return null

  // 1) Resolução inequívoca a partir do URL (elimina colisões como "DESCUBRA").
  if (path) {
    for (const rule of DS_URL_RULES) {
      const m = path.match(rule.re)
      if (!m) continue
      const isCollection = path.includes('/collections/')
      const fuelType = rule.fuelType ?? detectDsFuel(lines, input.title)
      let model = rule.model
      let version = rule.version
      const notes: string[] = ['resolved-from-url']
      if (isCollection && m[1]) {
        const slug = m[1].replace(/^(?:ds3|dsn4)-/i, '').replace(/-/g, ' ').toUpperCase()
        version = slug
        notes.push('collection')
      } else if (!version) {
        version = model
      }
      return {
        brand: 'DS',
        model,
        ...(version ? { version } : {}),
        ...(fuelType ? { fuelType } : {}),
        notes,
      }
    }
    // Página fora de /modelos/ sem evidência clara de modelo -> rejeitar.
    if (!/\/modelos\//i.test(path)) return null
  }

  if (lines.length === 0) return null
  const joined = foldText(input.text.slice(0, 4000))

  // Sem URL, exigir indício real de página de modelo (e nunca ofertas/institucional).
  const isModelPage =
    /\b(ds\s*\d|n[°º]\s*\d)\b/i.test([input.title ?? '', ...lines.slice(0, 8)].join(' ')) &&
    /\b(a partir de|autonomia|configurar|test drive|marque um|marcar um|eletrico|e-tense|hibrido|bluehdi)\b/i.test(joined) &&
    !/\bofertas ds para particulares\b/i.test(joined)

  if (!isModelPage) return null

  // Nome: rejeitar explicitamente CTAs mesmo que apareçam no título ou topo.
  const rawTop = [input.title ?? '', ...lines.slice(0, 12)].filter(Boolean)
  const nameCandidates = rawTop
    .map((line) => cleanLine(line.split('|')[0] ?? line))
    .filter((line) => {
      if (line.length < 2 || line.length > 40) return false
      if (isDsCta(line)) return false
      return /^DS\s*\d/i.test(line) || /^DS\s+N[°º]\s*\d/i.test(line) || /^N[°º]\s*\d/i.test(line)
    })

  let model =
    nameCandidates.find((line) => /E-TENSE/i.test(line) && DS_NAME_RE.test(line)) ??
    nameCandidates.find((line) => /PLUG-IN\s+HYBRID|HYBRID|H[ÍI]BRID|DIESEL/i.test(line) && DS_NAME_RE.test(line)) ??
    nameCandidates.find((line) => DS_NAME_RE.test(line)) ??
    nameCandidates[0]

  if (model) {
    model = model.replace(/\s+/g, ' ').trim().toUpperCase().replace(/º/g, '°').replace(/^NOVO\s+/, '').replace(/^DS\s+N°/, 'N°')
  }

  if (!model) {
    const topSlice = lines.slice(0, 8)
    const ds3 = topSlice.find((line) => /^DS\s*3$/i.test(line))
    const ds7 = topSlice.find((line) => /^DS\s*7$/i.test(line))
    const n4 = topSlice.find((line) => /^N[°º]\s*4$/i.test(line))
    const n7 = topSlice.find((line) => /^N[°º]\s*7$/i.test(line))
    const n8 = topSlice.find((line) => /^N[°º]\s*8$/i.test(line))
    const fuel = detectDsFuel(lines, input.title)
    if (ds3) model = 'DS 3'
    else if (ds7) model = 'DS 7'
    else if (n4) model = 'N°4'
    else if (n7) model = 'N°7'
    else if (n8) model = 'N°8'
    if (model && fuel === 'EV') model = `${model} E-TENSE`
    else if (model && fuel === 'HEV') model = `${model} HYBRID`
    else if (model && fuel === 'PHEV') model = `${model} PLUG-IN HYBRID`
    else if (model && fuel === 'Diesel') model = `${model} DIESEL`
  }

  if (!model || isDsCta(model)) return null

  const fuelType = detectDsFuel(lines, input.title)
  if (!/E-TENSE|HYBRID|H[ÍI]BRID|DIESEL|LA PREMI[EÈ]RE/i.test(model)) {
    if (fuelType === 'EV') model = `${model} E-TENSE`
    else if (fuelType === 'HEV') model = `${model} HYBRID`
    else if (fuelType === 'PHEV') model = `${model} PLUG-IN HYBRID`
    else if (fuelType === 'Diesel') model = `${model} DIESEL`
  }

  return {
    brand: 'DS',
    model,
    version: model,
    ...(fuelType ? { fuelType } : {}),
  }
}

function detectFuelGeneric(text: string): FuelType | undefined {
  const f = foldText(text)
  if (/\bplug[- ]?in\b|\bphev\b|\be-hybrid\b|\bhibrido plug-in\b|\bhibrida plug-in\b|\bhibrido recarregavel\b/.test(f)) return 'PHEV'
  if (/\b100\s*%\s*eletric|\belectrico\b|\beletrico\b|\beletrica\b|\be-tech\s+eletric|\be-tense\b|\bbev\b|\belectric\b|\belectrique\b|\bzero emis\w*/.test(f)) return 'EV'
  if (/\bfull hybrid\b|\be-power\b|\bmild[- ]hybrid\b|\bmhev\b|\bhybrid\b|\bhibrido\b|\bhibrida\b|\bhev\b/.test(f)) return 'HEV'
  if (/\bdiesel\b|\bbluehdi\b|\bcdi\b|\btdi\b/.test(f)) return 'Diesel'
  if (/\bgasolina\b|\bbenzin|\bpetrol\b|\btce\b|\bgpl\b|\bbi-fuel\b|\beco-g\b/.test(f)) return 'Petrol'
  return undefined
}

const RENAULT_URL_MODELS: Array<{ re: RegExp; model: string; fuelType?: FuelType }> = [
  { re: /renault-5-turbo-3e|\/5-turbo-3e\b/i, model: '5 Turbo 3E', fuelType: 'EV' },
  { re: /renault-r4-e-tech|\/r4-e-tech|4-roland-garros/i, model: '4 E-Tech', fuelType: 'EV' },
  { re: /renault-r5-e-tech|\/r5-e-tech|5-roland-garros/i, model: '5 E-Tech', fuelType: 'EV' },
  { re: /megane-e-tech/i, model: 'Mégane E-Tech', fuelType: 'EV' },
  { re: /scenic-e-tech/i, model: 'Scénic E-Tech', fuelType: 'EV' },
  { re: /twingo-e-tech/i, model: 'Twingo E-Tech', fuelType: 'EV' },
  { re: /grand-kangoo-e-tech/i, model: 'Grand Kangoo E-Tech', fuelType: 'EV' },
  { re: /renault-grand-kangoo|grand-kangoo/i, model: 'Grand Kangoo' },
  { re: /\/austral\b|\/austral\//i, model: 'Austral', fuelType: 'HEV' },
  { re: /\/captur\b|\/captur\//i, model: 'Captur', fuelType: 'HEV' },
  { re: /\/clio\b|\/clio\//i, model: 'Clio', fuelType: 'HEV' },
  { re: /\/espace\b|\/espace\//i, model: 'Espace', fuelType: 'HEV' },
  { re: /\/rafale\b|\/rafale\//i, model: 'Rafale' },
  { re: /\/symbioz\b|\/symbioz\//i, model: 'Symbioz', fuelType: 'HEV' },
]

function parseRenault(input: BrandParserInput): BrandParseResult | null {
  const path = urlPath(input.url)
  if (path) {
    if (GENERIC_NON_MODEL_URL_RE.test(path) || /\/(como-reservar|eventos-ver-|simulador|planeador-viagens|veiculos-comerciais|gama-profissiona)/i.test(path)) {
      return null
    }
    if (!/\/(veiculos-eletricos|veiculos-hibridos|veiculos-passageiros)\//i.test(path)) return null
  }
  const head = headContext(input, 12)
  const hay = path || head
  for (const rule of RENAULT_URL_MODELS) {
    if (!rule.re.test(hay)) continue
    let fuelType = rule.fuelType ?? detectFuelGeneric(head)
    if (rule.model === 'Rafale' && /plug[- ]?in|300\s*cv|phev|4x4/.test(head)) fuelType = 'PHEV'
    else if (rule.model === 'Rafale' && !fuelType) fuelType = 'HEV'
    return {
      brand: 'Renault',
      model: rule.model,
      ...(fuelType ? { fuelType } : {}),
    }
  }
  return null
}

const LEXUS_URL_MODELS: Array<{ re: RegExp; model: string; fuelType?: FuelType }> = [
  { re: /\/(?:novos|new-cars)\/lbx(?:\/|$)/i, model: 'LBX', fuelType: 'HEV' },
  { re: /\/(?:novos|new-cars)\/nx(?:\/|$)/i, model: 'NX' },
  { re: /\/(?:novos|new-cars)\/rx(?:\/|$)/i, model: 'RX' },
  { re: /\/(?:novos|new-cars)\/rz(?:\/|$)/i, model: 'RZ', fuelType: 'EV' },
  { re: /\/(?:novos|new-cars)\/es(?:\/|$)/i, model: 'ES' },
  { re: /\/(?:novos|new-cars)\/tz(?:\/|$)/i, model: 'TZ' },
  { re: /\/(?:novos|new-cars)\/lm\b/i, model: 'LM', fuelType: 'HEV' },
]

function parseLexus(input: BrandParserInput): BrandParseResult | null {
  const path = urlPath(input.url)
  if (path) {
    if (GENERIC_NON_MODEL_URL_RE.test(path) || /\/build(?:\.|\/|$)|webgl-experience|world-premiere/i.test(path)) {
      return null
    }
    if (!/\/(?:novos|new-cars)\//i.test(path)) return null
  }
  const head = headContext(input, 12)
  if (path) {
    for (const rule of LEXUS_URL_MODELS) {
      if (!rule.re.test(path)) continue
      const fuelType = rule.fuelType ?? detectFuelGeneric(head)
      return {
        brand: 'Lexus',
        model: rule.model,
        ...(fuelType ? { fuelType } : {}),
      }
    }
    return null
  }
  const m = head.match(/\blexus\s+(lbx|nx|rx|rz|es|tz|lm)\b/i)
  if (!m) return null
  const model = m[1].toUpperCase()
  const fuelType = model === 'RZ' ? 'EV' : model === 'LBX' || model === 'LM' ? 'HEV' : detectFuelGeneric(head)
  return { brand: 'Lexus', model, ...(fuelType ? { fuelType } : {}) }
}

const MAZDA_URL_MODELS: Array<{ re: RegExp; model: string; fuelType?: FuelType }> = [
  { re: /\/carros\/(?:mazda-2-hybrid|mazda2-hybrid)\b/i, model: 'Mazda2 Hybrid', fuelType: 'HEV' },
  { re: /\/carros\/mazda3-hatchback\b/i, model: 'Mazda3 Hatchback' },
  { re: /\/carros\/mazda3-sedan\b/i, model: 'Mazda3 Sedan' },
  { re: /\/carros\/mazda-6e\b/i, model: 'Mazda6e', fuelType: 'EV' },
  { re: /\/carros\/mazda-cx-30\b/i, model: 'CX-30' },
  { re: /\/carros\/mazda-cx-5\b/i, model: 'CX-5' },
  { re: /\/carros\/mazda-cx-60\b/i, model: 'CX-60' },
  { re: /\/carros\/mazda-cx-6e\b/i, model: 'CX-6e', fuelType: 'EV' },
  { re: /\/carros\/mazda-cx-80\b/i, model: 'CX-80' },
  { re: /\/carros\/mazda-mx-5-rf\b/i, model: 'MX-5 RF', fuelType: 'Petrol' },
  { re: /\/carros\/mazda-mx-5\b/i, model: 'MX-5', fuelType: 'Petrol' },
]

function parseMazda(input: BrandParserInput): BrandParseResult | null {
  const path = urlPath(input.url)
  if (path) {
    if (GENERIC_NON_MODEL_URL_RE.test(path) || /\/carros\/?$/i.test(path) || !/\/carros\//i.test(path)) {
      return null
    }
  }
  const head = headContext(input, 12)
  if (path) {
    for (const rule of MAZDA_URL_MODELS) {
      if (!rule.re.test(path)) continue
      const fuelType = rule.fuelType ?? detectFuelGeneric(head)
      return {
        brand: 'Mazda',
        model: rule.model,
        ...(fuelType ? { fuelType } : {}),
      }
    }
    return null
  }
  const m = head.match(/\bmazda\s*(2 hybrid|3 hatchback|3 sedan|6e|cx[- ]?30|cx[- ]?5|cx[- ]?60|cx[- ]?6e|cx[- ]?80|mx[- ]?5 rf|mx[- ]?5)\b/i)
  if (!m) return null
  const raw = m[1].replace(/\s+/g, ' ').replace(/\u2011/g, '-').toUpperCase()
  const model = raw === '2 HYBRID' ? 'Mazda2 Hybrid'
    : raw === '3 HATCHBACK' ? 'Mazda3 Hatchback'
    : raw === '3 SEDAN' ? 'Mazda3 Sedan'
    : raw === '6E' ? 'Mazda6e'
    : raw === 'CX-6E' ? 'CX-6e'
    : raw
  const fuelType = (model === 'Mazda6e' || model === 'CX-6e') ? 'EV' : model === 'Mazda2 Hybrid' ? 'HEV' : detectFuelGeneric(head)
  return { brand: 'Mazda', model, ...(fuelType ? { fuelType } : {}) }
}

const NISSAN_URL_MODELS: Array<{ re: RegExp; model: string; fuelType?: FuelType }> = [
  { re: /\/(?:novos-veiculos|new-vehicles)\/ariya\b/i, model: 'Ariya', fuelType: 'EV' },
  { re: /\/(?:novos-veiculos|new-vehicles)\/(?:novo-nissan-)?leaf\b/i, model: 'Leaf', fuelType: 'EV' },
  { re: /\/(?:novos-veiculos|new-vehicles)\/(?:new-nissan-)?micra\b/i, model: 'Micra' },
  { re: /\/(?:novos-veiculos|new-vehicles)\/juke\b/i, model: 'Juke' },
  { re: /\/(?:novos-veiculos|new-vehicles)\/qashqai\b/i, model: 'Qashqai' },
  { re: /\/(?:novos-veiculos|new-vehicles)\/x-trail\b/i, model: 'X-Trail' },
  { re: /\/(?:novos-veiculos|new-vehicles)\/townstar-van\b/i, model: 'Townstar Van' },
  { re: /\/(?:novos-veiculos|new-vehicles)\/townstar\b/i, model: 'Townstar' },
  { re: /\/(?:novos-veiculos|new-vehicles)\/primastar(?:-combi-my24)?\b/i, model: 'Primastar' },
]

function parseNissan(input: BrandParserInput): BrandParseResult | null {
  const path = urlPath(input.url)
  const lines = firstLines(input.text, 10)
  // Content Factory shell sem texto real.
  if (lines.length <= 3 && /nissan content factory/i.test(lines.join(' '))) return null
  if (path) {
    if (GENERIC_NON_MODEL_URL_RE.test(path) || /\/(offres|acessorios|accessories|calculador-poupanca-ev|legado-nissan|leaf-unveil|pixo)\b/i.test(path)) {
      return null
    }
    if (!/\/(?:veiculos|vehicles)\/(?:novos-veiculos|new-vehicles)\//i.test(path)) return null
  }
  const head = headContext(input, 12)
  if (path) {
    for (const rule of NISSAN_URL_MODELS) {
      if (!rule.re.test(path)) continue
      const fuelType = rule.fuelType ?? detectFuelGeneric(head)
      return { brand: 'Nissan', model: rule.model, ...(fuelType ? { fuelType } : {}) }
    }
    return null
  }
  const m = head.match(/\bnissan\s+(ariya|leaf|micra|juke|qashqai|x-trail|townstar|primastar)\b/i)
  if (!m) return null
  const map: Record<string, string> = {
    ariya: 'Ariya', leaf: 'Leaf', micra: 'Micra', juke: 'Juke', qashqai: 'Qashqai',
    'x-trail': 'X-Trail', townstar: 'Townstar', primastar: 'Primastar',
  }
  const model = map[m[1].toLowerCase()]
  const fuelType = (model === 'Ariya' || model === 'Leaf') ? 'EV' : detectFuelGeneric(head)
  return { brand: 'Nissan', model, ...(fuelType ? { fuelType } : {}) }
}

const PEUGEOT_URL_MODELS: Array<{ re: RegExp; model: string; fuelType?: FuelType }> = [
  { re: /\/(?:novo-peugeot-)?208\/(?:208-)?eletrico\b|\/e-208\b/i, model: 'E-208', fuelType: 'EV' },
  { re: /\/novo-peugeot-208-gti\b/i, model: '208 GTi', fuelType: 'EV' },
  { re: /\/(?:novo-peugeot-)?208\/(?:208-)?hybrid|\/novo-208\b/i, model: '208', fuelType: 'HEV' },
  { re: /\/(?:novo-peugeot-)?2008\/eletrico\b/i, model: 'E-2008', fuelType: 'EV' },
  { re: /\/(?:novo-peugeot-)?2008\/hybrid|\/novo-2008\b/i, model: '2008', fuelType: 'HEV' },
  { re: /\/(?:novo-peugeot-)?308-sw\/eletrico\b/i, model: 'E-308 SW', fuelType: 'EV' },
  { re: /\/(?:novo-peugeot-)?308-sw\/hybrid|\/nouvelle-peugeot-308-sw\b/i, model: '308 SW' },
  { re: /\/(?:novo-peugeot-)?308\/eletrico\b/i, model: 'E-308', fuelType: 'EV' },
  { re: /\/(?:novo-peugeot-)?308\/hybrid|\/nouvelle-peugeot-308\b/i, model: '308' },
  { re: /\/(?:novo-peugeot-)?408\/(?:408-)?eletrico\b/i, model: 'E-408', fuelType: 'EV' },
  { re: /\/(?:novo-peugeot-)?408\/(?:408-)?hybrid|\/peugeot-408\/hybrid\b/i, model: '408' },
  { re: /\/508-sw[-/]peugeot-sport-enginereed\b/i, model: '508 SW PSE', fuelType: 'PHEV' },
  { re: /\/508-sw[-/]hybrid\b/i, model: '508 SW Hybrid', fuelType: 'PHEV' },
  { re: /\/508[-/]peugeot-sport-enginereed\b/i, model: '508 PSE', fuelType: 'PHEV' },
  { re: /\/508[-/]hybrid\b/i, model: '508 Hybrid', fuelType: 'PHEV' },
  { re: /\/(?:peugeot-)?3008\/3008-eletrico\b|\/novo-peugeot-e-3008\b/i, model: 'E-3008', fuelType: 'EV' },
  { re: /\/(?:peugeot-)?3008\/3008-hybrid\b/i, model: '3008' },
  { re: /\/(?:peugeot-)?5008\/5008-eletrico\b/i, model: 'E-5008', fuelType: 'EV' },
  { re: /\/(?:peugeot-)?5008\/5008-hybrid\b/i, model: '5008' },
  { re: /\/novo-peugeot-e-rifter\b/i, model: 'E-Rifter', fuelType: 'EV' },
  { re: /\/novo-peugeot-e-traveller\b/i, model: 'E-Traveller', fuelType: 'EV' },
  { re: /\/novo-peugeot-e-expert\b|\/(?:peugeot-)?expert\/eletrico\b/i, model: 'E-Expert', fuelType: 'EV' },
  { re: /\/(?:peugeot-)?expert(?:\/diesel)?\b/i, model: 'Expert', fuelType: 'Diesel' },
  { re: /\/novo-peugeot-e-boxer\b|\/(?:peugeot-)?boxer\/eletrico\b/i, model: 'E-Boxer', fuelType: 'EV' },
  { re: /\/(?:peugeot-)?boxer(?:\/diesel)?\b/i, model: 'Boxer', fuelType: 'Diesel' },
  { re: /\/(?:peugeot-)?partner\/diesel\b/i, model: 'Partner', fuelType: 'Diesel' },
]

function parsePeugeot(input: BrandParserInput): BrandParseResult | null {
  const path = urlPath(input.url)
  if (path) {
    if (GENERIC_NON_MODEL_URL_RE.test(path) || /\/showroom\/categoria-|\/sport\/hypercar-9x8|\/faq(?:\.html)?$/i.test(path)) {
      return null
    }
    if (!/\/showroom\//i.test(path)) return null
  }
  const head = headContext(input, 12)
  if (path) {
    for (const rule of PEUGEOT_URL_MODELS) {
      if (!rule.re.test(path)) continue
      const fuelType = rule.fuelType ?? detectFuelGeneric(head)
      return { brand: 'Peugeot', model: rule.model, ...(fuelType ? { fuelType } : {}) }
    }
    return null
  }
  const m = head.match(/\bpeugeot\s+(e-?208|e-?2008|e-?308\s+sw|e-?308|e-?408|508\s+sw|508|e-?3008|e-?5008|e-?rifter|e-?traveller)\b/i)
  if (!m) return null
  const model = m[1].toUpperCase().replace(/\s+/g, ' ')
  const fuelType = /^E-/.test(model) ? 'EV' : detectFuelGeneric(head)
  return { brand: 'Peugeot', model, ...(fuelType ? { fuelType } : {}) }
}

const FIAT_URL_MODELS: Array<{ re: RegExp; model: string; version?: string; fuelType?: FuelType }> = [
  { re: /\/modelos\/fiat-500-eletrico\b/i, model: '500e', fuelType: 'EV' },
  { re: /\/modelos\/fiat-500-hybrid-dolcevita\b/i, model: '500 Hybrid', version: 'Dolcevita', fuelType: 'HEV' },
  { re: /\/modelos\/fiat-500-hybrid-torino\b/i, model: '500 Hybrid', version: 'Torino', fuelType: 'HEV' },
  { re: /\/modelos\/500(?:\.html|\/|$)/i, model: '500 Hybrid', fuelType: 'HEV' },
  { re: /\/modelos\/fiat-600-eletrico\b/i, model: '600e', fuelType: 'EV' },
  { re: /\/modelos\/fiat-600-hibrido\b/i, model: '600 Hybrid', fuelType: 'HEV' },
  { re: /\/modelos\/fiat-600-gasolina\b/i, model: '600', fuelType: 'Petrol' },
  { re: /\/modelos\/fiat-600-(?:sport|street)\b/i, model: '600' },
  { re: /\/modelos\/grande-panda-electrico\b/i, model: 'Grande Panda Elétrico', fuelType: 'EV' },
  { re: /\/modelos\/grande-panda-hibrido\b/i, model: 'Grande Panda Hybrid', fuelType: 'HEV' },
  { re: /\/modelos\/(?:novo-)?grande-panda-gasolina\b/i, model: 'Grande Panda', fuelType: 'Petrol' },
  { re: /\/modelos\/grande-panda(?:\.html|\/|$)/i, model: 'Grande Panda' },
  { re: /\/modelos\/fiat-pandina\b/i, model: 'Pandina' },
  { re: /\/modelos\/fiat-qubo-l\b/i, model: 'Qubo L' },
  { re: /\/modelos\/topolino(?:-vilebrequin)?\b/i, model: 'Topolino', fuelType: 'EV' },
]

function parseFiat(input: BrandParserInput): BrandParseResult | null {
  const path = urlPath(input.url)
  if (path) {
    if (GENERIC_NON_MODEL_URL_RE.test(path) || /\/familia-fiat-grizzly-gama|\/promocoes-/i.test(path)) {
      return null
    }
    if (!/\/modelos\//i.test(path)) return null
  }
  const head = headContext(input, 12)
  if (path) {
    for (const rule of FIAT_URL_MODELS as Array<{ re: RegExp; model: string; version?: string; fuelType?: FuelType }>) {
      if (!rule.re.test(path)) continue
      const fuelType = rule.fuelType ?? detectFuelGeneric(head)
      return {
        brand: 'Fiat',
        model: rule.model,
        ...(rule.version ? { version: rule.version } : {}),
        ...(fuelType ? { fuelType } : {}),
      }
    }
    return null
  }
  const m = head.match(/\bfiat\s+(500e|500|600e|600|grande panda|pandina|qubo l|topolino)\b/i)
  if (!m) return null
  const model = m[1].replace(/\b\w/g, (c) => c.toUpperCase())
  const fuelType = /(?:500e|600e|topolino)/i.test(model) ? 'EV' : detectFuelGeneric(head)
  return { brand: 'Fiat', model, ...(fuelType ? { fuelType } : {}) }
}

const DACIA_URL_MODELS: Array<{ re: RegExp; model: string; fuelType?: FuelType }> = [
  { re: /\/sandero-stepway-crossover\b/i, model: 'Sandero Stepway' },
  { re: /\/sandero-citadino\b/i, model: 'Sandero' },
  { re: /\/jogger-hibrido\b/i, model: 'Jogger' },
  { re: /\/logan-berlina\b/i, model: 'Logan' },
  { re: /\/bigster-suv\b/i, model: 'Bigster' },
  { re: /\/duster-suv\b/i, model: 'Duster' },
  { re: /\/spring(?:-citadino)?\b/i, model: 'Spring', fuelType: 'EV' },
  { re: /\/striker\b/i, model: 'Striker' },
]

function parseDacia(input: BrandParserInput): BrandParseResult | null {
  const path = urlPath(input.url)
  if (path) {
    if (GENERIC_NON_MODEL_URL_RE.test(path) || /novo-sandero-stepway-jogger-logan|\/acessorios\.html|\/opinioes-clientes-certificadas/i.test(path)) {
      return null
    }
    if (!/\/(?:gama|gama-hibrida-eletrica)\//i.test(path)) return null
  }
  const head = headContext(input, 12)
  if (path) {
    for (const rule of DACIA_URL_MODELS) {
      if (!rule.re.test(path)) continue
      const fuelType = rule.fuelType ?? detectFuelGeneric(head)
      return { brand: 'Dacia', model: rule.model, ...(fuelType ? { fuelType } : {}) }
    }
    return null
  }
  const m = head.match(/\bdacia\s+(sandero stepway|sandero|jogger|logan|bigster|duster|spring|striker)\b/i)
  if (!m) return null
  const model = m[1].replace(/\b\w/g, (c) => c.toUpperCase())
  const fuelType = model === 'Spring' ? 'EV' : detectFuelGeneric(head)
  return { brand: 'Dacia', model, ...(fuelType ? { fuelType } : {}) }
}

const SMART_URL_MODELS: Array<{ re: RegExp; model: string }> = [
  { re: /\/models\/hashtag-one(?:\b|\/|$)/i, model: '#1' },
  { re: /\/models\/hashtag-two(?:\b|\/|$)/i, model: '#2' },
  { re: /\/models\/hashtag-three(?:\b|\/|$)/i, model: '#3' },
  { re: /\/models\/hashtag-five(?:\b|\/|$)/i, model: '#5' },
]

function parseSmart(input: BrandParserInput): BrandParseResult | null {
  const path = urlPath(input.url)
  if (path) {
    if (GENERIC_NON_MODEL_URL_RE.test(path) || /\/models\/(?:black-collection|brabus)\b|\/order-request|\/stories/i.test(path)) {
      return null
    }
    if (!/\/models\//i.test(path)) return null
  }
  if (path) {
    for (const rule of SMART_URL_MODELS) {
      if (!rule.re.test(path)) continue
      return { brand: 'Smart', model: rule.model, fuelType: 'EV' }
    }
    return null
  }
  const head = headContext(input, 6)
  const m = head.match(/\bsmart\s*(#1|#2|#3|#5)\b/i)
  if (!m) return null
  return { brand: 'Smart', model: m[1], fuelType: 'EV' }
}

const POLESTAR_URL_MODELS: Array<{ re: RegExp; model: string; version?: string }> = [
  { re: /\/polestar-2-bst-edition-230\b/i, model: 'Polestar 2', version: 'BST edition 230' },
  { re: /\/polestar-2-bst-edition-270\b/i, model: 'Polestar 2', version: 'BST edition 270' },
  { re: /\/polestar-4-models\/polestar-4-coupe\b|\/polestar-4(?:\b|\/|$)/i, model: 'Polestar 4 Coupé' },
  { re: /\/polestar-4-models\/polestar-4-suv\b/i, model: 'Polestar 4 SUV' },
  { re: /\/polestar-2(?:\b|\/|$)/i, model: 'Polestar 2' },
  { re: /\/polestar-3(?:\b|\/|$)/i, model: 'Polestar 3' },
  { re: /\/polestar-5(?:\b|\/|$)/i, model: 'Polestar 5' },
]

function parsePolestar(input: BrandParserInput): BrandParseResult | null {
  const path = urlPath(input.url)
  if (path) {
    if (GENERIC_NON_MODEL_URL_RE.test(path)) return null
    if (!/\/polestar-[2345]\b/i.test(path)) return null
  }
  if (path) {
    for (const rule of POLESTAR_URL_MODELS) {
      if (!rule.re.test(path)) continue
      return {
        brand: 'Polestar',
        model: rule.model,
        ...(rule.version ? { version: rule.version } : {}),
        fuelType: 'EV',
      }
    }
    return null
  }
  const head = headContext(input, 6)
  const m = head.match(/\bpolestar\s+(2|3|4\s*coupe|4\s*suv|4|5)\b/i)
  if (!m) return null
  const suffix = m[1].replace(/\s+/g, ' ').replace(/coupe/i, 'Coupé').replace(/suv/i, 'SUV')
  return { brand: 'Polestar', model: `Polestar ${suffix}`, fuelType: 'EV' }
}

const CUPRA_URL_MODELS: Array<{ re: RegExp; model: string; fuelType?: FuelType }> = [
  { re: /\/cupra-born\b/i, model: 'Born', fuelType: 'EV' },
  { re: /\/cupra-raval\b/i, model: 'Raval', fuelType: 'EV' },
  { re: /\/cupra-tavascan\b/i, model: 'Tavascan', fuelType: 'EV' },
  { re: /\/cupra-leon-sportstourer\b/i, model: 'Leon Sportstourer' },
  { re: /\/cupra-leon\b/i, model: 'Leon' },
  { re: /\/cupra-formentor\b/i, model: 'Formentor' },
  { re: /\/cupra-terramar\b/i, model: 'Terramar' },
]

function parseCupra(input: BrandParserInput): BrandParseResult | null {
  const path = urlPath(input.url)
  if (path) {
    if (GENERIC_NON_MODEL_URL_RE.test(path) || /formulario-campanha/i.test(path)) return null
    if (!/\/cupra-(born|formentor|leon|leon-sportstourer|raval|tavascan|terramar)\b/i.test(path)) return null
  }
  const head = headContext(input, 12)
  if (path) {
    for (const rule of CUPRA_URL_MODELS) {
      if (!rule.re.test(path)) continue
      const fuelType = rule.fuelType ?? detectFuelGeneric(head)
      return { brand: 'CUPRA', model: rule.model, ...(fuelType ? { fuelType } : {}) }
    }
    return null
  }
  const m = head.match(/\bcupra\s+(born|raval|tavascan|leon sportstourer|leon|formentor|terramar)\b/i)
  if (!m) return null
  const model = m[1].replace(/\b\w/g, (c) => c.toUpperCase())
  const fuelType = /^(Born|Raval|Tavascan)$/.test(model) ? 'EV' : detectFuelGeneric(head)
  return { brand: 'CUPRA', model, ...(fuelType ? { fuelType } : {}) }
}

const CITROEN_URL_MODELS: Array<{ re: RegExp; model: string; fuelType?: FuelType }> = [
  { re: /\/(?:modelos|models)\/utility[-/]ami-pro\b/i, model: 'Ami Pro', fuelType: 'EV' },
  { re: /\/(?:modelos|models)\/(?:novo-)?ami\b/i, model: 'Ami', fuelType: 'EV' },
  { re: /\/(?:modelos|models)\/(?:novo-)?e-?c3-?aircross\b/i, model: 'ë-C3 Aircross', fuelType: 'EV' },
  { re: /\/(?:modelos|models)\/(?:new-)?c3-aircross\b/i, model: 'C3 Aircross' },
  { re: /\/(?:modelos|models)\/(?:new-)?e-c3\b/i, model: 'ë-C3', fuelType: 'EV' },
  { re: /\/(?:modelos|models)\/c3(?:\.html|\/|$)/i, model: 'C3' },
  { re: /\/(?:modelos|models)\/(?:new-)?e-c4-x\b/i, model: 'ë-C4 X', fuelType: 'EV' },
  { re: /\/(?:modelos|models)\/(?:new-)?c4-x\b/i, model: 'C4 X' },
  { re: /\/(?:modelos|models)\/e-c4\b/i, model: 'ë-C4', fuelType: 'EV' },
  { re: /\/(?:modelos|models)\/c4(?:\.html|\/|$)/i, model: 'C4' },
  { re: /\/(?:modelos|models)\/novo-e-c5-aircross\b/i, model: 'ë-C5 Aircross', fuelType: 'EV' },
  { re: /\/(?:modelos|models)\/suv-citroen-c5-aircross-hibrido-plug-in\b/i, model: 'C5 Aircross Plug-in Hybrid', fuelType: 'PHEV' },
  { re: /\/(?:modelos|models)\/novo-c5-aircross\b/i, model: 'C5 Aircross' },
  { re: /\/(?:modelos|models)\/grand-c4-spacetourer\b/i, model: 'Grand C4 SpaceTourer' },
  { re: /\/(?:modelos|models)\/(?:novo-e-berlingo|berlingo-electrique)\b/i, model: 'ë-Berlingo', fuelType: 'EV' },
  { re: /\/(?:modelos|models)\/(?:novo-e-spacetourer|spacetourer-electrique)\b/i, model: 'ë-SpaceTourer', fuelType: 'EV' },
  { re: /\/(?:modelos|models)\/utility[-/]e-berlingo-van\b/i, model: 'ë-Berlingo Van', fuelType: 'EV' },
  { re: /\/(?:modelos|models)\/utility[-/](?:new-)?berlingo-van\b/i, model: 'Berlingo Van' },
  { re: /\/(?:modelos|models)\/utility[-/]ec3-van\b/i, model: 'ë-C3 Van', fuelType: 'EV' },
  { re: /\/(?:modelos|models)\/utility[-/](?:novo-|new-)?e-jumpy\b/i, model: 'ë-Jumpy', fuelType: 'EV' },
  { re: /\/(?:modelos|models)\/utility[-/]jumpy\b/i, model: 'Jumpy' },
  { re: /\/(?:modelos|models)\/utility[-/](?:novo-|new-)?e-jumper\b/i, model: 'ë-Jumper', fuelType: 'EV' },
  { re: /\/(?:modelos|models)\/utility[-/](?:novo-)?jumper\b/i, model: 'Jumper' },
]

function parseCitroen(input: BrandParserInput): BrandParseResult | null {
  const path = urlPath(input.url)
  if (path) {
    if (GENERIC_NON_MODEL_URL_RE.test(path) || /\/(?:outdoor-range|old-c3|c5-x-plug-in-hybrid-white-label)\b/i.test(path)) {
      return null
    }
    if (!/\/(?:modelos|models)\//i.test(path)) return null
  }
  const head = headContext(input, 12)
  // Rejeitar homepage genérica da Citroën sem modelo real.
  if (/site oficial da citroen/.test(head)) return null
  if (path) {
    for (const rule of CITROEN_URL_MODELS) {
      if (!rule.re.test(path)) continue
      const fuelType = rule.fuelType ?? detectFuelGeneric(head)
      return { brand: 'Citroën', model: rule.model, ...(fuelType ? { fuelType } : {}) }
    }
    return null
  }
  const m = head.match(/\bcitroen\s+(e-?c3 aircross|e-?c3|e-?c4 x|e-?c4|e-?c5 aircross|c3 aircross|c3|c4 x|c4|c5 aircross|ami|e-?berlingo|e-?spacetourer)\b/i)
  if (!m) return null
  const model = m[1].replace(/\s+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()).replace(/^E-/, 'ë-')
  const fuelType = /^ë-|ami/i.test(model) ? 'EV' : detectFuelGeneric(head)
  return { brand: 'Citroën', model, ...(fuelType ? { fuelType } : {}) }
}

const MERCEDES_URL_MODELS: Array<{ re: RegExp; model: string; fuelType?: FuelType }> = [
  { re: /\/models\/hatchback\/a-class\/amg\b/i, model: 'AMG Classe A' },
  { re: /\/models\/hatchback\/a-class\b/i, model: 'Classe A' },
  { re: /\/models\/saloon\/c-class-electric\b|\/new-c-class-electric-amg\b/i, model: 'Classe C Elétrico', fuelType: 'EV' },
  { re: /\/models\/estate\/c-class\b/i, model: 'Classe C Station' },
  { re: /\/models\/saloon\/c-class\b/i, model: 'Classe C' },
  { re: /\/models\/saloon\/e-class\/amg\b/i, model: 'AMG Classe E' },
  { re: /\/models\/saloon\/e-class\b/i, model: 'Classe E' },
  { re: /\/models\/saloon-long\/(?:mercedes-)?maybach-s-class\b/i, model: 'Maybach Classe S' },
  { re: /\/models\/saloon(?:-long)?\/s-class\b/i, model: 'Classe S' },
  { re: /\/models\/estate\/cla-shooting-brake-electric\b|\/cla-shooting-brake-electric-amg\b/i, model: 'CLA Shooting Brake Elétrico', fuelType: 'EV' },
  { re: /\/models\/estate\/cla-shooting-brake\b/i, model: 'CLA Shooting Brake' },
  { re: /\/models\/saloon\/cla-electric\b|\/cla-electric-amg\b/i, model: 'CLA Elétrico', fuelType: 'EV' },
  { re: /\/models\/saloon\/cla\b/i, model: 'CLA' },
  { re: /\/models\/cabriolet-roadster\/cle\b/i, model: 'CLE Cabriolet' },
  { re: /\/models\/coupe\/cle\b|\/cle-amg\b/i, model: 'CLE' },
  { re: /\/models\/suv\/g-class-electric\b|\/g-class-electric\b/i, model: 'Classe G Elétrico', fuelType: 'EV' },
  { re: /\/models\/suv\/g-class\b|\/g-class\b/i, model: 'Classe G' },
  { re: /\/models\/suv\/gla-electric\b/i, model: 'GLA Elétrico', fuelType: 'EV' },
  { re: /\/models\/suv\/gla\b/i, model: 'GLA' },
  { re: /\/models\/suv\/glb-electric\b/i, model: 'GLB Elétrico', fuelType: 'EV' },
  { re: /\/models\/suv\/glb\b/i, model: 'GLB' },
  { re: /\/models\/suv\/glc-electric\b|\/new-glc-electric-amg\b/i, model: 'GLC Elétrico', fuelType: 'EV' },
  { re: /\/models\/coupe\/glc-coupe\b|\/glc-coupe\b/i, model: 'GLC Coupé' },
  { re: /\/models\/suv\/glc\b/i, model: 'GLC' },
  { re: /\/models\/coupe\/gle-coupe\b|\/gle-coupe\b/i, model: 'GLE Coupé' },
  { re: /\/models\/suv\/gle\b/i, model: 'GLE' },
  { re: /\/models\/suv\/maybach-gls\b/i, model: 'Maybach GLS' },
  { re: /\/models\/suv\/gls\b/i, model: 'GLS' },
  { re: /\/models\/(?:saloon|suv)\/eqe\b/i, model: 'EQE', fuelType: 'EV' },
  { re: /\/models\/(?:saloon|suv)\/eqs\b/i, model: 'EQS', fuelType: 'EV' },
  { re: /\/models\/cabriolet-roadster\/(?:mercedes-)?maybach-sl\b/i, model: 'Maybach SL' },
  { re: /\/models\/cabriolet-roadster\/sl\b/i, model: 'SL' },
  { re: /\/amg-gt-2-door\b/i, model: 'AMG GT 2 portas' },
  { re: /\/amg-gt-4-door\b/i, model: 'AMG GT 4 portas' },
  { re: /\/amg-gt-suv\b/i, model: 'AMG GT SUV' },
  { re: /\/models\/van\/v-class\b/i, model: 'Classe V' },
  { re: /\/(?:new[-/])vle(?:\.html|\/|$)/i, model: 'VLE' },
]

function parseMercedes(input: BrandParserInput): BrandParseResult | null {
  const path = urlPath(input.url)
  if (path) {
    if (GENERIC_NON_MODEL_URL_RE.test(path) || /\/passengercars\/models\/(?:electric|hybrid|overview-all-terrain)\b/i.test(path)) {
      return null
    }
    if (!/\/passengercars\/models\//i.test(path)) return null
  }
  const head = headContext(input, 12)
  if (path) {
    for (const rule of MERCEDES_URL_MODELS) {
      if (!rule.re.test(path)) continue
      const fuelType = rule.fuelType ?? detectFuelGeneric(head)
      return { brand: 'Mercedes-Benz', model: rule.model, ...(fuelType ? { fuelType } : {}) }
    }
    return null
  }
  const m = head.match(/\b(classe [abcegsv]|cla|cle|gla|glb|glc|gle|gls|eqe|eqs)\b/i)
  if (!m) return null
  const model = m[1].toUpperCase().replace(/^CLASSE\s+/, 'Classe ')
  const fuelType = /^(EQE|EQS)$/.test(model) ? 'EV' : detectFuelGeneric(head)
  return { brand: 'Mercedes-Benz', model, ...(fuelType ? { fuelType } : {}) }
}

export function parseBrandText(input: BrandParserInput): BrandParseResult | null {
  const brand = foldText(input.brand)
  if (brand === 'ds' || brand === 'ds automobiles') return parseDs({ ...input, brand: 'DS Automobiles' })
  if (brand === 'renault') return parseRenault(input)
  if (brand === 'lexus') return parseLexus(input)
  if (brand === 'mazda') return parseMazda(input)
  if (brand === 'nissan') return parseNissan(input)
  if (brand === 'peugeot') return parsePeugeot(input)
  if (brand === 'fiat') return parseFiat(input)
  if (brand === 'dacia') return parseDacia(input)
  if (brand === 'smart') return parseSmart(input)
  if (brand === 'polestar') return parsePolestar(input)
  if (brand === 'cupra') return parseCupra(input)
  if (brand === 'citroen') return parseCitroen(input)
  if (brand === 'mercedes' || brand === 'mercedes-benz') return parseMercedes(input)
  return null
}
