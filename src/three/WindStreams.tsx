import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const LINES = 80
const SEGMENTS = 70
const REACH = 6

/** Linhas de corrente calculadas no vertex shader: nada é atualizado no CPU por frame. */
export default function WindStreams({ length, width, height, animate }: { length: number; width: number; height: number; animate: boolean }) {
  const geometry = useMemo(() => {
    const data: number[] = [] // (u, x, y, fase)
    const random = (n: number) => {
      const v = Math.sin(n * 127.1) * 43758.5453
      return v - Math.floor(v)
    }
    for (let i = 0; i < LINES; i++) {
      const x = random(i + 1) * 2 - 1
      const y = random(i + 101)
      const phase = random(i + 201)
      for (let s = 0; s < SEGMENTS; s++) {
        data.push(s / SEGMENTS, x, y, phase, (s + 1) / SEGMENTS, x, y, phase)
      }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((data.length / 4) * 3), 3))
    g.setAttribute('aData', new THREE.BufferAttribute(new Float32Array(data), 4))
    return g
  }, [])

  const uniforms = useMemo(
    () => ({ uTime: { value: 0 }, uSize: { value: new THREE.Vector3() } }),
    [],
  )
  uniforms.uSize.value.set(width, height, length)
  useFrame((_, delta) => {
    if (animate) uniforms.uTime.value += delta
  })

  return (
    <lineSegments geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        vertexShader={/* glsl */ `
          attribute vec4 aData;
          uniform float uTime;
          uniform vec3 uSize;
          varying float vAlpha;
          void main() {
            float u = aData.x;
            float z = mix(${REACH}.0, -${REACH}.0, u);
            float x = aData.y * (uSize.x * 0.62);
            float y = 0.12 + aData.z * (uSize.y * 1.15);
            // Envolvente da carroçaria: o ar contorna o tejadilho e afasta-se para os lados.
            float body = exp(-pow(abs(z + uSize.z * 0.04) / (uSize.z * 0.44), 4.0));
            float inside = 1.0 - smoothstep(0.75, 1.1, abs(x) / (uSize.x * 0.5));
            float over = uSize.y + 0.08 + aData.z * 0.22;
            y = mix(y, max(y, over), body * inside);
            x += sign(x) * body * 0.22;
            float head = fract(u - uTime * (0.32 + aData.w * 0.18) - aData.w);
            float ends = smoothstep(0.0, 0.18, u) * (1.0 - smoothstep(0.82, 1.0, u));
            vAlpha = (pow(head, 8.0) * 0.75 + 0.02) * ends;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(x, y, z, 1.0);
          }
        `}
        fragmentShader={/* glsl */ `
          varying float vAlpha;
          void main() {
            gl_FragColor = vec4(vec3(0.45, 0.8, 1.0) * 2.2, vAlpha);
          }
        `}
      />
    </lineSegments>
  )
}
