import * as THREE from 'three'
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { applyHologram } from '../three/holograma'

/**
 * 16 vistas (0°, 22,5°, …) de um GLB em PNG com fundo transparente.
 * Na consola, com `npm run dev`:
 *   const { exportarSprites } = await import('/src/utils/exportSprites.ts')
 *   await exportarSprites('/models/generic/suv_concept_45.glb')
 * Devolve data URLs; por omissão descarrega os ficheiros.
 * Índice 00 = frente (nariz em +Z virado para a câmara); cada passo roda 22,5° em torno de Y.
 * `meiaAlturaM`: fixa o enquadramento em metros (meia altura da imagem) para todos os carros
 * ficarem à mesma escala entre si; sem isto cada GLB é enquadrado pelo seu próprio tamanho.
 */
export async function exportarSprites(
  url: string,
  { cor = '#00d8ff', largura = 640, altura = 360, elevacao = 12, descarregar = true, meiaAlturaM }: { cor?: string; largura?: number; altura?: number; elevacao?: number; descarregar?: boolean; meiaAlturaM?: number } = {},
) {
  const draco = new DRACOLoader()
  draco.setDecoderPath(`${import.meta.env.BASE_URL}draco/`)
  const loader = new GLTFLoader()
  loader.setDRACOLoader(draco)
  const { scene: model } = await loader.loadAsync(url)
  draco.dispose()
  const centre = new THREE.Box3().setFromObject(model).getCenter(new THREE.Vector3())
  model.position.sub(centre)
  const pivot = new THREE.Group()
  pivot.add(model)
  const radius = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3()).length() / 2

  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true })
  renderer.setPixelRatio(1)
  renderer.setSize(largura, altura, false)
  renderer.setClearColor(0x000000, 0)

  // O mesmo zoom em todos os ângulos, para os carros não mudarem de tamanho.
  const halfH = meiaAlturaM ?? Math.max(radius / (largura / altura), radius * 0.6)
  const camera = new THREE.OrthographicCamera((-halfH * largura) / altura, (halfH * largura) / altura, halfH, -halfH, 0.01, radius * 10)
  camera.updateProjectionMatrix()
  const tilt = THREE.MathUtils.degToRad(elevacao)
  camera.position.set(0, Math.sin(tilt), Math.cos(tilt)).multiplyScalar(radius * 4)
  camera.lookAt(0, 0, 0)

  const scene = new THREE.Scene()
  scene.add(pivot)
  const restore = applyHologram(model, cor)

  const images: string[] = []
  const name = url.split('/').pop()!.replace(/\.glb$/i, '')
  try {
    for (let i = 0; i < 16; i++) {
      const degrees = i * 22.5
      pivot.rotation.y = THREE.MathUtils.degToRad(degrees)
      renderer.render(scene, camera)
      const data = renderer.domElement.toDataURL('image/png')
      images.push(data)
      if (descarregar) {
        const link = document.createElement('a')
        link.href = data
        link.download = `${name}_${String(i).padStart(2, '0')}.png`
        link.click()
      }
    }
  } finally {
    restore()
    // Liberta a geometria do GLB (carregado só para isto, fora da cache do useGLTF).
    model.traverse((obj) => (obj as THREE.Mesh).isMesh && (obj as THREE.Mesh).geometry.dispose())
    renderer.dispose()
    renderer.forceContextLoss()
  }
  return images
}
