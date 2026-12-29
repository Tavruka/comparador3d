/**
 * Normalização e identidade de veículo partilhada por RDW e ASTRA.
 *
 * Objetivo: comparar modelos/variantes sem falsos positivos por pontuação,
 * maiúsculas, acentos, marca repetida ou ordem arbitrária.
 */

export interface IdentityTokens {
  brand: string;
  /** Nome comercial/modelo normalizado, sem marca repetida. */
  model: string;
  /** Tokens do modelo base (sem versão/equipamento). */
  baseTokens: string[];
  /** Tokens de versão/apêndice (ex.: 40, 50, XDRIVE, E, SE, CROSS, PLUS). */
  versionTokens: string[];
  /** Chave estável do modelo base. */
  baseKey: string;
  /** Chave estável completa (base + versão). */
  fullKey: string;
}

const BRAND_ALIASES: Record<string, string> = {
  'MERCEDES BENZ': 'MERCEDES-BENZ',
  'MERCEDES': 'MERCEDES-BENZ',
  VW: 'VOLKSWAGEN',
  VOLKSWAGEN: 'VOLKSWAGEN',
  BMW: 'BMW',
  MINI: 'MINI',
  TOYOTA: 'TOYOTA',
  LEXUS: 'LEXUS',
  CUPRA: 'CUPRA',
  POLESTAR: 'POLESTAR',
  XPENG: 'XPENG',
  KIA: 'KIA',
  DS: 'DS',
};

function stripAccents(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export function normBrand(raw: string | null | undefined): string {
  const n = stripAccents(String(raw ?? ''))
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
  return BRAND_ALIASES[n] ?? n;
}

export function normText(raw: string | null | undefined): string {
  return stripAccents(String(raw ?? ''))
    .toUpperCase()
    .replace(/[^A-Z0-9+]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

/** Remove a marca quando aparece repetida no início do nome comercial. */
export function stripBrandPrefix(modelRaw: string | null | undefined, brandRaw: string | null | undefined): string {
  const brand = normBrand(brandRaw);
  let model = normText(modelRaw);
  if (!brand || !model) return model;
  const brandTokens = brand.split(' ').filter(Boolean);
  const modelTokens = model.split(' ').filter(Boolean);

  // Remove uma ou mais repetições da marca no início (ex.: "TOYOTA TOYOTA YARIS").
  let changed = true;
  while (changed) {
    changed = false;
    if (brandTokens.length > 0 && modelTokens.length >= brandTokens.length) {
      const head = modelTokens.slice(0, brandTokens.length).join(' ');
      if (head === brandTokens.join(' ')) {
        modelTokens.splice(0, brandTokens.length);
        changed = true;
      }
    }
  }
  // Caso especial: "BMW I7" com brand BMW ok; "MERCEDES BENZ ..." já normalizado.
  model = modelTokens.join(' ').trim();
  // Também remove marca colada sem espaço residual (raro).
  if (model === brand) return '';
  return model;
}

const VERSION_TOKENS = new Set([
  // níveis/versões comuns
  'E', 'SE', 'HEV', 'PHEV', 'BEV', 'EV', 'MHEV',
  'URBAN', 'PLUS', 'PERFORMANCE', 'LONG', 'RANGE', 'STANDARD', 'MAX', 'PRO', 'LITE',
  'ACTIVE', 'ADVANCE', 'GR', 'SPORT', 'LUXURY', 'EXECUTIVE', 'BUSINESS',
  'BASE', 'CORE', 'COMFORT', 'STYLE', 'PREMIUM',
  'AWD', 'FWD', 'RWD', 'XDRIVE', 'EDRIVE', 'SDRIVE',
  'M60', 'M70', 'M50',
]);

function isVersionToken(token: string, index: number, tokens: string[]): boolean {
  if (!token) return false;
  if (/^\d{1,3}$/.test(token)) return true; // 40, 50, 60, 220, 320 etc.
  if (/^\d{2,3}[A-Z]{0,3}$/.test(token)) return true; // 60I, 40E (raro)
  if (VERSION_TOKENS.has(token)) return true;
  // "CROSS" / "TOURING" / "FASTBACK" / "SW" / "PLUS" como sufixo de carroçaria/variante: tratamos como
  // diferenciador de modelo (não "versão" descartável) porque YARIS != YARIS CROSS, P7 != P7+.
  // "XDRIVE"/"EDRIVE"/"SDRIVE" são versão/tração.
  // P7+ -> token "P7+" normaliza para "P7+" mas normText vira "P7+"? normText keeps +.
  if (token.endsWith('+')) return true;
  // "GR SPORT" etc: manter GR como versão mas SPORT? já na lista.
  // tokens de tração compostos tipo "X DRIVE" já separados.
  // "IX3" não é versão, é modelo.
  return false;
}

/**
 * Separa modelo base de versão.
 * Regra prática: o primeiro token (ou primeiros tokens que formam o nome base) fica no base;
 * números e qualificadores de versão/tração vão para version. Exceções: sufixos que distinguem
 * modelo diferente (CROSS, PLUS como parte do nome P7+, FASTBACK) ficam no base.
 */
const MODEL_SUFFIX_DISTINGUISHERS = new Set([
  'CROSS', 'FASTBACK', 'TOURING', 'SW', 'CC', 'CABRIO', 'COUPE', 'GRAND', 'SPACE',
]);

export function splitBaseAndVersion(modelRaw: string | null | undefined, brandRaw?: string | null | undefined): { baseTokens: string[]; versionTokens: string[]; model: string } {
  const model = stripBrandPrefix(modelRaw, brandRaw);
  const tokens = model.split(' ').filter(Boolean);
  if (tokens.length === 0) return { baseTokens: [], versionTokens: [], model: '' };

  const baseTokens: string[] = [];
  const versionTokens: string[] = [];

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    // Primeiro token é sempre base (IX3, I7, YARIS, ACEMAN, G9, C-HR, etc.)
    if (i === 0) {
      baseTokens.push(t);
      continue;
    }
    // Sufixos que distinguem modelo diferente ficam no base.
    if (MODEL_SUFFIX_DISTINGUISHERS.has(t)) {
      // "YARIS CROSS" => CROSS distingue modelo; "SERIE 5 TOURING"? TOURING distingue.
      // Mas cuidado: "GRAND COUPE"? 
      baseTokens.push(t);
      continue;
    }
    // "P7+" foi normalizado para "P7" + ? normText keeps '+' as char but we replaced non A-Z0-9+ with space => "P7+" stays as "P7+"
    if (t.includes('+')) {
      // Ex.: "P7+" como token único não chega aqui porque já seria token 0; "G9+" idem.
      // Se aparecer como segundo token, é distinguidor de modelo.
      baseTokens.push(t);
      continue;
    }
    if (isVersionToken(t, i, tokens)) {
      versionTokens.push(t);
      continue;
    }
    // Token alfanumérico desconhecido após base: se o base já tem um "nome principal",
    // e o token parece parte do nome (ex.: "MODEL Y"? não comum) tratamos como base
    // quando curto e não puramente numérico? Para segurança, tokens não reconhecidos
    // após o primeiro vão para versão apenas se número; senão ficam no base.
    // Ex.: "C HR" -> after C, HR é parte do nome? but C-HR normaliza para "C HR".
    // Melhor: se o base tem só 1 token e este parece continuação do nome (letras, sem número), junta ao base.
    if (/^[A-Z]+$/.test(t) && baseTokens.length <= 2 && versionTokens.length === 0) {
      baseTokens.push(t);
    } else {
      versionTokens.push(t);
    }
  }

  return { baseTokens, versionTokens, model };
}

export function vehicleIdentity(brandRaw: string | null | undefined, modelRaw: string | null | undefined): IdentityTokens {
  const brand = normBrand(brandRaw);
  const { baseTokens, versionTokens, model } = splitBaseAndVersion(modelRaw, brandRaw);
  const baseKey = baseTokens.join(' ');
  const versionKey = versionTokens.join(' ');
  return {
    brand,
    model,
    baseTokens,
    versionTokens,
    baseKey,
    fullKey: versionKey ? `${baseKey}__${versionKey}` : baseKey,
  };
}

/** Modelo base coincide (YARIS == YARIS, mas YARIS != YARIS CROSS). */
export function sameBaseModel(a: IdentityTokens, b: IdentityTokens): boolean {
  if (!a.brand || !b.brand || a.brand !== b.brand) return false;
  if (a.baseTokens.length === 0 || b.baseTokens.length === 0) return false;
  return a.baseKey === b.baseKey;
}

/**
 * Versão compatível: se ambos especificam versão, os tokens numéricos principais têm de bater.
 * Se um não especifica versão, não rejeita (fica ambíguo a jusante, não falso negativo aqui).
 */
function versionNums(tokens: string[]): string[] {
  const out: string[] = [];
  for (const t of tokens) {
    if (/^\d+$/.test(t)) out.push(t);
    const m = t.match(/^(\d{2,3})[A-Z]*$/); // 60I
    if (m) { out.push(m[1]); continue; }
    const m2 = t.match(/^[A-Z]+(\d{2,3})$/); // M70, IX40
    if (m2) out.push(m2[1]);
  }
  return [...new Set(out)];
}

export function versionCompatible(a: IdentityTokens, b: IdentityTokens): boolean {
  if (a.versionTokens.length === 0 || b.versionTokens.length === 0) return true;
  const aNums = versionNums(a.versionTokens);
  const bNums = versionNums(b.versionTokens);
  if (aNums.length > 0 && bNums.length > 0) {
    // Números principais têm de ser iguais (40 != 50, 60 != 70).
    if (aNums[0] !== bNums[0]) return false;
  }
  // Tokens de distinção fortes (E/SE, XDRIVE/SDRIVE) - se ambos têm, comparar.
  const strong = (tokens: string[]) => tokens.filter((t) => ['E', 'SE', 'XDRIVE', 'SDRIVE', 'EDRIVE', 'RWD', 'AWD', 'FWD', 'PERFORMANCE', 'PLUS'].includes(t));
  const as = strong(a.versionTokens);
  const bs = strong(b.versionTokens);
  if (as.length > 0 && bs.length > 0) {
    for (const t of as) if (!bs.includes(t)) return false;
    for (const t of bs) if (!as.includes(t)) return false;
  }
  return true;
}

export function modelsCompatible(a: IdentityTokens, b: IdentityTokens): boolean {
  return sameBaseModel(a, b) && versionCompatible(a, b);
}

export function powerCompatibleHp(
  catalogHp: number | null | undefined,
  candidateKw: number | null | undefined,
  fuelType: string | null | undefined,
  toleranceCv = 3,
): boolean | 'skip' {
  const fuel = (fuelType ?? '').toUpperCase();
  const isHybrid = fuel === 'HEV' || fuel === 'PHEV' || fuel === 'MHEV';
  if (isHybrid) return 'skip';
  if (typeof catalogHp !== 'number' || !Number.isFinite(catalogHp)) return 'skip';
  if (typeof candidateKw !== 'number' || !Number.isFinite(candidateKw)) return 'skip';
  const hp = candidateKw * 1.35962;
  return Math.abs(hp - catalogHp) <= toleranceCv;
}

export function fuelCompatible(
  catalogFuel: string | null | undefined,
  rdwFuelTypes: Array<string | null | undefined>,
  hybridClass?: string | null,
): boolean | 'unknown' {
  const fuel = (catalogFuel ?? '').toUpperCase();
  const types = rdwFuelTypes.map((t) => (t ?? '').toLowerCase());
  const hasElec = types.some((t) => t.includes('elektr'));
  const hasComb = types.some((t) => t.includes('benz') || t.includes('diesel') || t.includes('lpg') || t.includes('cng') || t.includes('waterstof'));
  const hc = (hybridClass ?? '').toUpperCase();
  if (types.length === 0) return 'unknown';
  if (fuel === 'EV') return hasElec && !hasComb;
  if (fuel === 'PHEV') return (hasElec && hasComb) || hc === 'OVC-HEV';
  if (fuel === 'HEV' || fuel === 'MHEV') {
    if (hc === 'NOVC-HEV' || hc === 'OVC-HEV') return true;
    if (hasElec && hasComb) return true; // NOVC-HEV reportado como dois combustíveis
    if (hasComb && !hasElec) return 'unknown'; // sem classe híbrida explícita: não excluir por segurança
    return 'unknown';
  }
  if (fuel === 'PETROL') return types.some((t) => t.includes('benz')) && !hasElec && !hc;
  if (fuel === 'DIESEL') return types.some((t) => t.includes('diesel')) && !hasElec && !hc;
  return 'unknown';
}

export function dimensionDeltaMm(a: number | null | undefined, b: number | null | undefined): number | null {
  if (typeof a !== 'number' || typeof b !== 'number') return null;
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.abs(a - b);
}
