/**
 * Regras puras da navegação AXIS // 3D: seleção A/B, URL canónico e catálogo público.
 *
 * Sem dependências de runtime (só `import type`) para poderem ser testadas
 * diretamente pelo `node --test` (`tests/axisRules.test.ts`).
 */
import type { Car } from '../data/cars'

export type AxisView = 'home' | 'catalog' | 'compare' | 'rankings'
export type SlotName = 'A' | 'B'
export type PicksMap = Partial<Record<SlotName, string>>

export const VIEWS: readonly AxisView[] = ['home', 'catalog', 'compare', 'rankings']
const OTHER: Record<SlotName, SlotName> = { A: 'B', B: 'A' }

/** Minúsculas e sem acentos, para pesquisas tolerantes ("citroen" encontra "Citroën"). */
export function foldText(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
}

export function displayName(car: Pick<Car, 'marca' | 'modelo'>): string {
  return `${car.marca} ${car.modelo}`.trim()
}

/** Tipo de motorização normalizado para os filtros do catálogo. */
export function fuelOf(motorizacao?: string): 'Elétrico' | 'Híbrido' | 'Combustão' | undefined {
  const value = motorizacao ?? ''
  if (!value) return undefined
  if (/h[ií]brid|hev/i.test(value)) return 'Híbrido'
  return /^ev$|el[eé]tric/i.test(value) ? 'Elétrico' : 'Combustão'
}

export function rangeOf(car: Car): number | undefined {
  return car.autonomia_ou_consumo?.tipo === 'autonomia' ? car.autonomia_ou_consumo.valor : undefined
}

/** Quantos campos úteis a ficha traz preenchidos (desempata duplicados). */
export function filledFields(car: Car): number {
  return [car.potencia_cv, rangeOf(car), car.modelUrl].filter((value) => value !== undefined && value !== null && value !== '').length
}

/**
 * Catálogo público: sem carros fictícios e sem duplicados pelo nome.
 *
 * - uma ficha real (preset/recolhida/importada) ganha sempre a uma de demonstração;
 * - entre fichas do mesmo tipo fica a que tem mais campos e, a empatar, a primeira.
 */
export function dedupeCars(all: Car[], fictionalIds: Iterable<string>): Car[] {
  const fictional = new Set(fictionalIds)
  const best = new Map<string, Car>()
  for (const car of all) {
    if (fictional.has(car.id)) continue
    const key = foldText(displayName(car))
    const current = best.get(key)
    if (!current) {
      best.set(key, car)
      continue
    }
    const sameKind = Boolean(current.demo) === Boolean(car.demo)
    if (!sameKind) {
      if (!car.demo) best.set(key, car)
      continue
    }
    if (filledFields(car) > filledFields(current)) best.set(key, car)
  }
  return [...best.values()]
}

/**
 * Escolhe um carro para um slot.
 * - `id` vazio limpa o slot;
 * - escolher num slot o carro que já está no outro troca os dois (nunca A = B).
 */
export function applyPick(picks: PicksMap, slot: SlotName, id: string): PicksMap {
  const other = OTHER[slot]
  if (!id) {
    const next = { ...picks }
    delete next[slot]
    return next
  }
  if (picks[other] === id) {
    const next: PicksMap = { ...picks, [slot]: id }
    if (picks[slot]) next[other] = picks[slot]
    else delete next[other]
    return next
  }
  return { ...picks, [slot]: id }
}

/** Troca A e B numa só atualização. */
export function swapPicks(picks: PicksMap): PicksMap {
  const next: PicksMap = {}
  if (picks.B) next.A = picks.B
  if (picks.A) next.B = picks.A
  return next
}

/**
 * Resolve um ID vindo do URL para um carro do catálogo público.
 * Se o ID já não existir mas for um duplicado escondido (ex.: `demo-bmw-i4-edrive40`
 * substituído pelo preset oficial), devolve o ID do equivalente público.
 */
export function resolvePick(id: string | undefined, all: Car[], cars: Car[]): string | undefined {
  if (!id) return undefined
  if (cars.some((car) => car.id === id)) return id
  const original = all.find((car) => car.id === id)
  if (!original) return undefined
  const key = foldText(displayName(original))
  return cars.find((car) => foldText(displayName(car)) === key)?.id
}

/** Remove/corrige IDs que já não existem no catálogo público (e impede A = B vindo do URL). */
export function prunePicks(picks: PicksMap, all: Car[], cars: Car[]): PicksMap {
  const next: PicksMap = {}
  const a = resolvePick(picks.A, all, cars)
  let b = resolvePick(picks.B, all, cars)
  if (a && b === a) b = undefined
  if (a) next.A = a
  if (b) next.B = b
  return next
}

/**
 * Par mostrado no comparador quando falta uma seleção (ou há só um dos lados).
 * Prefere o duelo da montra (CLA 250+ vs i4) e, em último caso, os dois primeiros carros.
 */
export function resolvePair(cars: Car[], picks: PicksMap): { a: Car; b: Car } {
  const byName = (pattern: RegExp) => cars.find((car) => pattern.test(displayName(car)))
  const a = cars.find((car) => car.id === picks.A) ?? byName(/CLA 250/) ?? cars[0]
  const wantedB = byName(/i4 eDrive40/) ?? cars[1] ?? a
  const fallbackB = wantedB.id === a.id ? (cars.find((car) => car.id !== a.id) ?? wantedB) : wantedB
  const pickedB = cars.find((car) => car.id === picks.B)
  const b = pickedB && pickedB.id !== a.id ? pickedB : fallbackB
  return { a, b }
}

export function samePicks(a: PicksMap, b: PicksMap): boolean {
  return a.A === b.A && a.B === b.B
}

/** Lê `?view=...&a=...&b=...`; sem `view`, ter carros implica comparador. */
export function parseQuery(search: string): { view: AxisView; picks: PicksMap } {
  const params = new URLSearchParams(search)
  const requested = params.get('view')
  const view = VIEWS.find((candidate) => candidate === requested) ?? (params.has('a') || params.has('b') ? 'compare' : 'home')
  const picks: PicksMap = {}
  const a = params.get('a')
  const b = params.get('b')
  if (a) picks.A = a
  if (b) picks.B = b
  return { view, picks }
}

/** Endereço canónico: vazio no início sem seleção; caso contrário `?...`. */
export function buildQuery(view: AxisView, picks: PicksMap): string {
  const params = new URLSearchParams()
  if (view !== 'home') params.set('view', view)
  if (picks.A) params.set('a', picks.A)
  if (picks.B) params.set('b', picks.B)
  const query = params.toString()
  return query ? `?${query}` : ''
}
