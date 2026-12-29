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

// Equipamento/trim: não deve rejeitar candidatas RDW (RDW normalmente não traz trim).
export const EQUIPMENT_TOKENS = new Set([
  'URBAN', 'PLUS', 'ACTIVE', 'ADVANCE', 'GR', 'SPORT', 'LUXURY', 'EXECUTIVE', 'BUSINESS',
  'BASE', 'CORE', 'COMFORT', 'STYLE', 'PREMIUM', 'PRO', 'LITE', 'MAX',
  'TECH', 'DRIVE', 'GT', 'LINE', 'GTLINE', 'DYNAMIC', 'LIMITED', 'LAUNCH', 'EDITION',
  'FIRST', 'ONE', 'COOPER', 'JCW', 'FAVOURED', 'TWIN', 'MOTOR', 'INSPIRATION', 'MOTION',
  'ELITE', 'EXPERIENCE', 'CONCEPT', 'ESSENTIAL', 'EXTREME', 'ELEVATE', 'INVITE', 'FEEL',
  'SHINE', 'LIVE', 'INTENSE', 'ICONIC', 'RS', 'VRS', 'FR', 'CUPRA', 'VZ',
  'MT', 'DCT', 'AT', 'CVT', 'AUTO', 'MANUAL',
  'PASSENGER', 'CARGO', 'SWB', 'LWB',
]);

export function isEquipmentToken(token: string): boolean {
  const t = token.toUpperCase();
  if (EQUIPMENT_TOKENS.has(t)) return true;
  // "7L"/"5L" passenger config, not in RDW
  if (/^\d+L$/.test(t)) return true;
  return false;
}

export function isMotorVersionToken(token: string): boolean {
  const t = token.toUpperCase();
  if (/^\d+$/.test(t)) return true; // 40, 60
  if (parseDesignation(t).num) return true; // M50, XDRIVE20I, EDRIVE40
  // E/SE as versão de gama (Aceman E/SE) - bloqueante
  if (t === 'E' || t === 'SE') return true;
  // tração/propulsão explícita
  if (['AWD','RWD','FWD','XDRIVE','SDRIVE','EDRIVE','4MATIC','4MOTION','QUATTRO'].includes(t)) return true;
  // BEV/PHEV/HEV/MHEV são tipo de combustível - já filtrado por fuel, não bloquear
  if (['HEV','PHEV','BEV','EV','MHEV','ICE'].includes(t)) return false;
  if (isEquipmentToken(t)) return false;
  return false;
}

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
  'CROSS', 'FASTBACK', 'TOURING', 'SW', 'CC', 'CABRIO', 'COUPE', 'GRAND', 'SPACE', 'LAND', 'CRUISER',
]);

// Modelos base conhecidos de 2 tokens (quando aparecem no início).
const TWO_TOKEN_BASES = new Set([
  'C HR', 'S CROSS', 'V CROSS', 'X CROSS', 'E CROSS', 'LAND CRUISER', 'MODEL Y', 'MODEL 3', 'MODEL S', 'MODEL X',
]);

function isBaseContinuation(token: string, baseTokens: string[], versionTokens: string[]): boolean {
  if (versionTokens.length > 0) return false;
  if (baseTokens.length === 0) return false;
  // "C HR" => HR continua o nome base
  const joined = [...baseTokens, token].join(' ');
  if (TWO_TOKEN_BASES.has(joined)) return true;
  // Se base é 1 token curto (C, S, V, X, E) e próximo é letras puras curtas, provável continuação (C-HR)
  if (baseTokens.length === 1 && baseTokens[0].length <= 2 && /^[A-Z]{1,3}$/.test(token)) return true;
  // Série BMW "SERIE 3" etc
  if (baseTokens[0] === 'SERIE' && /^\d+$/.test(token) && baseTokens.length === 1) return true;
  return false;
}

export function splitBaseAndVersion(modelRaw: string | null | undefined, brandRaw?: string | null | undefined): { baseTokens: string[]; versionTokens: string[]; model: string } {
  const model = stripBrandPrefix(modelRaw, brandRaw);
  const tokens = model.split(' ').filter(Boolean);
  if (tokens.length === 0) return { baseTokens: [], versionTokens: [], model: '' };

  const baseTokens: string[] = [];
  const versionTokens: string[] = [];

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (i === 0) { baseTokens.push(t); continue; }
    if (MODEL_SUFFIX_DISTINGUISHERS.has(t)) { baseTokens.push(t); continue; }
    if (t.includes('+')) { baseTokens.push(t); continue; }
    if (isBaseContinuation(t, baseTokens, versionTokens)) { baseTokens.push(t); continue; }
    if (isVersionToken(t, i, tokens)) { versionTokens.push(t); continue; }
    // Token alfanumérico tipo XDRIVE20I / M50I / SDRIVE18I / EDRIVE40 => versão
    if (/^(XDRIVE|SDRIVE|EDRIVE)?\d{2,3}[A-Z]*$/i.test(t) && baseTokens.length >= 1) { versionTokens.push(t); continue; }
    if (/^M\d{2,3}[A-Z]*$/i.test(t) && baseTokens.length >= 1) { versionTokens.push(t); continue; }
    // Tokens desconhecidos após versão conhecida: versão/equipamento
    if (versionTokens.length > 0) { versionTokens.push(t); continue; }
    // Token de letras puro depois de base de 1-2 tokens: se parece trim/equipamento (TECH, DRIVE, ACTIVE, SPORT etc) vai para versão
    const EQUIP_TOKENS = new Set(['TECH','DRIVE','ACTIVE','SPORT','PLUS','PRO','MAX','STYLE','LINE','URBAN','ELEGANCE','GR','GT','BUSINESS','COMFORT','LUXURY','PREMIUM','EXCLUSIVE','ADVANCE','DYNAMIC','LIMITED','LAUNCH','EDITION','FIRST','ONE','COOPER','JCW','FAVOURED','TWIN','MOTOR','PERFORMANCE','LONG','RANGE','STANDARD','CONCEPT','INSPIRATION','MOTION','ELITE','PRIME','EXPERIENCE']);
    if (EQUIP_TOKENS.has(t)) { versionTokens.push(t); continue; }
    // Por defeito: se já temos base >=2 tokens, tratar como versão/trim
    if (baseTokens.length >= 2) { versionTokens.push(t); continue; }
    // base com 1 token e token curto de letras: pode ser parte do nome (ex: COROLLA CROSS já tratado; "SERIES"?)
    if (/^[A-Z]+$/.test(t) && t.length <= 4) { baseTokens.push(t); continue; }
    versionTokens.push(t);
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
interface VersionDesignation {
  raw: string;
  prefix: string; // M, XDRIVE, SDRIVE, EDRIVE, I, D, "" etc
  num: string | null;
  suffix: string;
}

function parseDesignation(token: string): VersionDesignation {
  const t = token.toUpperCase();
  const m = t.match(/^([A-Z]*?)(\d{1,3})([A-Z]*)$/);
  if (m) return { raw: t, prefix: m[1], num: m[2], suffix: m[3] };
  return { raw: t, prefix: t, num: null, suffix: '' };
}

function versionNums(tokens: string[]): string[] {
  const out: string[] = [];
  for (const t of tokens) {
    const d = parseDesignation(t);
    if (d.num) out.push(d.num);
  }
  return [...new Set(out)];
}

function isMotorDesignation(token: string): boolean {
  const d = parseDesignation(token);
  if (!d.num) return false;
  // designações tipo M50, M40I, XDRIVE20D, SDRIVE18I, EDRIVE40, 320I...
  // exclui puros números curtos que podem ser série (série 3/5) - mas aqui já são version tokens
  return true;
}

function designationFamily(prefix: string): string {
  const p = prefix.toUpperCase();
  if (p === 'M') return 'M';
  if (p === 'XDRIVE' || p === 'X') return 'XDRIVE';
  if (p === 'SDRIVE' || p === 'S') return 'SDRIVE';
  if (p === 'EDRIVE' || p === 'E') return 'EDRIVE';
  if (p === 'IDRIVE' || p === 'I') return 'IDRIVE';
  if (p === '') return '';
  return p;
}

export function versionCompatible(a: IdentityTokens, b: IdentityTokens): boolean {
  if (a.versionTokens.length === 0 || b.versionTokens.length === 0) return true;

  const aDes = a.versionTokens.map(parseDesignation);
  const bDes = b.versionTokens.map(parseDesignation);
  const aNums = aDes.map(d => d.num).filter(Boolean) as string[];
  const bNums = bDes.map(d => d.num).filter(Boolean) as string[];

  // Números principais têm de ser iguais (40 != 50, 60 != 70).
  if (aNums.length > 0 && bNums.length > 0) {
    if (aNums[0] !== bNums[0]) return false;
  }

  // Designação motorização completa: se catálogo tem token tipo M50/XDRIVE20I/EDRIVE40,
  // o registo tem de conter designação compatível (mesmo prefixo de família + mesmo número).
  // Evita aceitar XDRIVE50E quando catálogo pede M50.
  const aMotor = aDes.filter(d => isMotorDesignation(d.raw));
  const bMotor = bDes.filter(d => isMotorDesignation(d.raw));
  if (aMotor.length > 0 && bMotor.length > 0) {
    const aHasMatch = aMotor.some(ad => bMotor.some(bd => ad.num === bd.num && (designationFamily(ad.prefix) === designationFamily(bd.prefix) || !ad.prefix || !bd.prefix)));
    const bHasMatch = bMotor.some(bd => aMotor.some(ad => ad.num === bd.num && (designationFamily(ad.prefix) === designationFamily(bd.prefix) || !ad.prefix || !bd.prefix)));
    if (!aHasMatch || !bHasMatch) return false;
  }

  // Tokens de distinção fortes (E/SE, AWD/RWD...) - se ambos têm, comparar.
  const strong = (tokens: string[]) => tokens.filter((t) => ['E', 'SE', 'XDRIVE', 'SDRIVE', 'EDRIVE', 'RWD', 'AWD', 'FWD', 'PERFORMANCE', 'PLUS', 'LONG RANGE', 'STANDARD RANGE'].includes(t));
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
