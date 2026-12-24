import * as THREE from 'three'
import type { Car } from '../data/cars'

/** pipeline: gerado pelo mesh-fitter (já à medida) | template: molde base do segmento */
export type VehicleModelKind = 'pipeline' | 'template'

export interface Medidas {
  comprimento: number
  largura: number
  altura: number
}

/**
 * Monta o veículo em metros: carroçaria com as medidas exatas, rodas sem distorção,
 * centrado em X/Z e com a base dos pneus em y = 0.
 */
export function assembleVehicle(source: THREE.Object3D, car: Car, kind: VehicleModelKind) {
  const { comprimento, largura, altura, distancia_eixos } = car.dimensoes_mm
  const model = source.clone(true)
  model.updateMatrixWorld(true)

  const wheels = model.children.filter((c) => c.name.startsWith('Wheel_'))
  const body = new THREE.Group()
  body.add(...model.children.filter((c) => !c.name.startsWith('Wheel_')))

  const box = new THREE.Box3().setFromObject(body, true)
  const size = box.getSize(new THREE.Vector3())
  if (box.isEmpty() || Math.min(size.x, size.y, size.z) <= 0) throw new Error('O modelo não tem carroçaria.')

  // Num modelo do pipeline estes fatores são ~1. A altura conta a partir do chão (y = 0).
  const scale = new THREE.Vector3(largura / 1000 / size.x, altura / 1000 / box.max.y, comprimento / 1000 / size.z)
  const centreZ = (box.min.z + box.max.z) / 2
  body.scale.copy(scale)
  body.position.z = -centreZ * scale.z

  // As rodas só mudam de posição e, no molde genérico, de tamanho por igual nos três eixos.
  const size1 = kind === 'template' ? scale.y : 1
  const axleZ = wheels.map((w) => (w.position.z - centreZ) * scale.z)
  const middle = (Math.min(...axleZ) + Math.max(...axleZ)) / 2
  wheels.forEach((wheel, i) => {
    const front = axleZ[i] > middle
    // Uma roda ampliada não pode sair para lá da largura da carroçaria.
    const tyreWidth = new THREE.Box3().setFromObject(wheel, true).getSize(new THREE.Vector3()).x * size1
    const lateral = Math.min(Math.abs(wheel.position.x * scale.x), largura / 2000 - tyreWidth / 2 - 0.01)
    wheel.position.set(
      Math.sign(wheel.position.x) * lateral,
      wheel.position.y * size1,
      kind === 'template' && distancia_eixos ? middle + ((front ? 1 : -1) * distancia_eixos) / 2000 : axleZ[i],
    )
    wheel.scale.setScalar(size1)
  })

  const root = new THREE.Group()
  root.add(body, ...wheels)
  const bounds = new THREE.Box3().setFromObject(root, true)
  const centre = bounds.getCenter(new THREE.Vector3())
  root.position.set(-centre.x, -bounds.min.y, -centre.z)

  const final = bounds.getSize(new THREE.Vector3())
  const medidas: Medidas = { comprimento: final.z * 1000, largura: final.x * 1000, altura: final.y * 1000 }
  // Um grupo exterior preserva a correção de posição quando a cena move o carro.
  return { object: new THREE.Group().add(root), medidas }
}
