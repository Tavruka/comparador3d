/**
 * Catálogo canónico de equipamento/features automóveis (PT) e deteção
 * limpa a partir de texto de fichas técnicas ou feeds de parceiros.
 *
 * Sem dependências em tempo de execução (testável diretamente no Node).
 */

export type FeatureCategory = 'seguranca' | 'conforto' | 'multimedia' | 'assistencia' | 'eletrico'

export interface FeatureDef {
  id: string
  label: string
  category: FeatureCategory
  pattern: RegExp
}

export const FEATURE_CATEGORY_LABELS: Record<FeatureCategory, string> = {
  seguranca: 'Segurança',
  conforto: 'Conforto',
  multimedia: 'Multimédia',
  assistencia: 'Assistência à condução',
  eletrico: 'Carregamento & EV',
}

export const CANONICAL_FEATURES: readonly FeatureDef[] = [
  // Segurança
  { id: 'aeb', label: 'Travagem autónoma de emergência', category: 'seguranca', pattern: /\b(travagem autonoma|frenagem autonoma|autonomous emergency braking|\baeb\b|front assist|pre-sense|city safety)\b/i },
  { id: 'blind_spot', label: 'Monitorização de ângulo morto', category: 'seguranca', pattern: /\b(angulo morto|blind spot|ponto cego|side assist)\b/i },
  { id: 'isofix', label: 'Fixações ISOFIX', category: 'seguranca', pattern: /\bisofix\b/i },
  { id: 'matrix_led', label: 'Faróis LED / Matrix', category: 'seguranca', pattern: /\b(matrix led|farois led|full led|led headlights|high beam assist|maximos automaticos)\b/i },

  // Assistência à condução
  { id: 'acc', label: 'Cruise control adaptativo', category: 'assistencia', pattern: /\b(cruise control adaptativo|adaptive cruise|\bacc\b|distronic|driving assistant plus)\b/i },
  { id: 'lane_assist', label: 'Assistente de faixa', category: 'assistencia', pattern: /\b(assistente de faixa|manutencao na faixa|lane keep|lane assist|lane departure)\b/i },
  { id: 'rear_camera', label: 'Câmara traseira', category: 'assistencia', pattern: /\b(camara traseira|camara de marcha[- ]?atras|rear[- ]?view camera|backup camera|reversing camera)\b/i },
  { id: 'camera_360', label: 'Câmara 360°', category: 'assistencia', pattern: /\b(camara 360|360[°º]?\s*(?:camera|view|graus)|surround view|around view)\b/i },
  { id: 'parking_sensors', label: 'Sensores de estacionamento', category: 'assistencia', pattern: /\b(sensores? de estacionamento|parking sensors?|park assist|park distance|pdc)\b/i },
  { id: 'auto_park', label: 'Estacionamento automático', category: 'assistencia', pattern: /\b(estacionamento automatico|automatic parking|park assist plus|remote parking)\b/i },
  { id: 'hud', label: 'Head-up display', category: 'assistencia', pattern: /\b(head[- ]?up display|\bhud\b)\b/i },

  // Conforto
  { id: 'panoramic_roof', label: 'Teto panorâmico', category: 'conforto', pattern: /\b(teto panoramico|panoramic (?:glass )?roof|tejadilho panoramico)\b/i },
  { id: 'heated_seats', label: 'Bancos aquecidos', category: 'conforto', pattern: /\b(bancos? aquecidos?|heated seats?|assentos aquecidos)\b/i },
  { id: 'heated_wheel', label: 'Volante aquecido', category: 'conforto', pattern: /\b(volante aquecido|heated steering wheel)\b/i },
  { id: 'keyless', label: 'Acesso e arranque sem chave', category: 'conforto', pattern: /\b(sem chave|keyless|comfort access|hands[- ]?free entry)\b/i },
  { id: 'electric_tailgate', label: 'Bagageira elétrica', category: 'conforto', pattern: /\b(bagageira eletrica|porta da bagageira eletrica|power tailgate|electric tailgate)\b/i },
  { id: 'adaptive_suspension', label: 'Suspensão adaptativa', category: 'conforto', pattern: /\b(suspensao adaptativa|suspensao pneumatica|air suspension|adaptive suspension|\bdcc\b)\b/i },
  { id: 'climate_auto', label: 'Ar condicionado automático', category: 'conforto', pattern: /\b(ar condicionado automatico|climatizacao automatica|bi[- ]?zona|dual[- ]?zone|tri[- ]?zona|automatic climate)\b/i },

  // Multimédia
  { id: 'carplay_android', label: 'Apple CarPlay / Android Auto', category: 'multimedia', pattern: /\b(carplay|android auto|smartphone integration)\b/i },
  { id: 'wireless_charging', label: 'Carregamento sem fios', category: 'multimedia', pattern: /\b(carregamento sem fios|carregador sem fios|wireless charg|inducao)\b/i },
  { id: 'premium_audio', label: 'Sistema de som premium', category: 'multimedia', pattern: /\b(harman ?kardon|bose|bang ?& ?olufsen|burmester|bowers ?& ?wilkins|focal|dynaudio|meridian|krell|mark levinson|som premium)\b/i },
  { id: 'ota', label: 'Atualizações OTA', category: 'multimedia', pattern: /\b(over[- ]?the[- ]?air|atualizacoes ota|remote software upgrade)\b/i },

  // Carregamento & EV
  { id: 'heat_pump', label: 'Bomba de calor', category: 'eletrico', pattern: /\b(bomba de calor|heat pump)\b/i },
  { id: 'v2l', label: 'Vehicle-to-Load (V2L)', category: 'eletrico', pattern: /\b(v2l|vehicle[- ]?to[- ]?load|v2g|v2h|carregamento bidirecional|bidirectional charg)\b/i },
  { id: 'battery_precond', label: 'Pré-condicionamento de bateria', category: 'eletrico', pattern: /\b(pre[- ]?condicionamento da bateria|battery pre[- ]?conditioning)\b/i },
  { id: 'one_pedal', label: 'Condução One-Pedal', category: 'eletrico', pattern: /\b(one[- ]?pedal|i[- ]?pedal|e[- ]?pedal|travagem regenerativa)\b/i },
]

/** Itens típicos de navegação/menus/rodapés que não são equipamento de carro. */
const NOISE_LINE =
  /\b(menu|frota e empresas|como comprar|experiences?|additionals?|collection|produtos de conservacao|servicos?|politica de privacidade|cookies?|termos e condicoes|concessionari|test[- ]?drive|configurador|contactos?|newsletter|redes sociais|carreiras|sobre nos|faqs?|ajuda|pesquisar|iniciar sessao|minha conta|area de cliente|financiamento|aluguer|renting|seguros?|assistencia em viagem|pecas|acessorios|oficina|marcacao|agendar|ver mais|saber mais|fechar|voltar|seguinte|anterior|descarregar|download|pdf|brochura|subscrever)\b|\(abre numa nova janela\)|^https?:\/\//i

function fold(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
}

/** Devolve true quando uma linha de "equipamento" é apenas ruído de navegação/UI do site. */
export function isEquipmentNoise(raw: string): boolean {
  const clean = fold(raw).trim()
  if (clean.length < 3 || clean.length > 120) return true
  if (NOISE_LINE.test(clean)) return true
  // Palavras soltas sem conteúdo técnico.
  if (!clean.includes(' ') && clean.length < 6 && !/isofix|hud|aeb|v2l|led|ota|pdc/.test(clean)) return true
  return false
}

/** Extrai IDs canónicos de features a partir de texto livre (ou lista de itens). */
export function extractCanonicalFeatures(input: string | readonly string[]): string[] {
  const haystack = fold(typeof input === 'string' ? input : input.join('\n'))
  if (!haystack.trim()) return []
  const found: string[] = []
  for (const def of CANONICAL_FEATURES) {
    if (def.pattern.test(haystack)) found.push(def.id)
  }
  return found
}

/** Converte um ID canónico no respetivo metadado (label e categoria). */
export function getFeatureDef(id: string): FeatureDef | undefined {
  return CANONICAL_FEATURES.find((f) => f.id === id)
}
