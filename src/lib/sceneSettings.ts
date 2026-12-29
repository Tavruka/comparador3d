import type { SceneSettings } from '../components/Scene3D'
import type { ModelReport } from '../components/CarModel'

/**
 * Aplica uma alteração às definições da cena.
 * - A sobreposição é sobre medidas: liga as cotas ao entrar.
 * - O Dock mostra Lateral e 3D (Topo com a garagem), mas o consultor pode pedir Topo ou
 *   Traseira: a vista pedida é sempre respeitada.
 * - Rodar carros desliga-se ao mudar de vista; a traseira só vale enquanto não se escolhe outra vista.
 */
export function nextSceneSettings(prev: SceneSettings, patch: Partial<SceneSettings>): SceneSettings {
  // Ao entrar na garagem abre-se a vista de topo, salvo se for pedida outra.
  const asked = patch.view ?? (patch.garage && !prev.garage ? 'topo' : undefined)
  const view = asked ?? prev.view
  const viewChanged = patch.view !== undefined && patch.view !== prev.view
  const rear = patch.rear ?? (patch.view !== undefined ? false : (prev.rear ?? false))
  return {
    ...prev,
    ...(patch.mode === 'overlay' && prev.mode !== 'overlay' ? { showDimensions: true } : {}),
    ...patch,
    view,
    turntable: patch.turntable ?? (viewChanged ? false : prev.turntable),
    rear: view === '3d' && rear,
  }
}

type SlotReport = readonly [slot: 'A' | 'B', report: ModelReport | undefined]

/** Legenda da cena: diz se cada carro está como modelo 3D gerado ou só com a caixa das medidas. */
export function sceneCaption(slots: readonly SlotReport[]): string {
  if (slots.some(([, report]) => report?.status === 'loading')) return 'A carregar modelo 3D · caixa provisória à escala'
  const glb = slots.map(([, report]) => report?.origem === 'glb')
  if (glb.every(Boolean)) return 'Modelo 3D gerado (protótipo) · ajustado às medidas reais'
  if (glb.some(Boolean)) {
    return slots.map(([slot], i) => `${slot}: ${glb[i] ? 'modelo 3D gerado' : 'caixa das medidas'}`).join(' · ') + ' · à escala real'
  }
  return 'Sem modelo 3D · caixa com as medidas reais'
}
