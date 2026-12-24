import { Suspense, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer, MeshReflectorMaterial } from '@react-three/drei'
import * as THREE from 'three'
import { ATMOSPHERES, type AtmosphereId } from '../lib/theme'

/** Névoa relativa à distância da câmara: continua correta com teleobjetivas e zoom. */
function Fog({ color, near, far }: { color: string; near: number; far: number }) {
  const fog = useRef<THREE.Fog>(null)
  useFrame(({ camera }) => {
    if (!fog.current) return
    const distance = camera.position.length()
    fog.current.near = distance + near
    fog.current.far = distance + far
  })
  return <fog ref={fog} attach="fog" args={[color, 10, 40]} />
}

/** O chão não apanha o estúdio: em ângulo rasante ficava cinzento e o HUD perdia contraste. */
const NO_ENV = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1)
NO_ENV.mapping = THREE.EquirectangularReflectionMapping
NO_ENV.needsUpdate = true

/** Grelha arquitetónica subtil (1 m × 1 m) com desvanecimento radial suave. */
function StudioGrid() {
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={0.001}>
      <planeGeometry args={[80, 80]} />
      <shaderMaterial
        transparent
        depthWrite={false}
        vertexShader={/* glsl */ `
          varying vec3 vWorld;
          void main() {
            vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
            gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
          }
        `}
        fragmentShader={/* glsl */ `
          varying vec3 vWorld;
          float gridLine(float v) {
            float w = max(fwidth(v), 0.001);
            return 1.0 - smoothstep(0.0, w * 1.25, abs(fract(v - 0.5) - 0.5));
          }
          void main() {
            float minor = max(gridLine(vWorld.x), gridLine(vWorld.z));
            float major = max(gridLine(vWorld.x * 0.2), gridLine(vWorld.z * 0.2));
            float fade = exp(-length(vWorld.xz) * 0.085);
            float alpha = (minor * 0.08 + major * 0.14) * fade;
            gl_FragColor = vec4(vec3(0.55, 0.67, 0.82), alpha);
          }
        `}
      />
    </mesh>
  )
}

/** Estúdio: o mesmo HDR do preset "studio" do drei, servido localmente. */
function Obsidian({ lowQuality }: { lowQuality: boolean }) {
  return (
    <>
      <Fog color={ATMOSPHERES.obsidian.background} near={2} far={22} />
      <ambientLight intensity={0.2} />
      <spotLight position={[0, 9, 0]} angle={0.7} penumbra={1} intensity={220} />

      <Suspense fallback={null}>
        <Environment files={`${import.meta.env.BASE_URL}hdri/studio_small_03_1k.hdr`} environmentIntensity={0.55} />
      </Suspense>

      {[-10, -14].map((z) => (
        <mesh key={z} position={[0, 0, z]}>
          <torusGeometry args={[6.5, 0.012, 6, 96, Math.PI]} />
          <meshBasicMaterial color={[1.3, 1.45, 1.8]} toneMapped={false} />
        </mesh>
      ))}

      <mesh rotation-x={-Math.PI / 2} position-y={-0.004}>
        <planeGeometry args={[120, 120]} />
        <MeshReflectorMaterial
          envMap={NO_ENV}
          resolution={lowQuality ? 256 : 768}
          blur={[320, 90]}
          mixBlur={1}
          mixStrength={4}
          mirror={0.55}
          roughness={0.75}
          depthScale={1.1}
          minDepthThreshold={0.4}
          maxDepthThreshold={1.3}
          color="#06080c"
          metalness={0.4}
        />
      </mesh>
      <StudioGrid />
      <ContactShadows position={[0, 0.002, 0]} scale={18} far={2} blur={1.8} opacity={0.7} resolution={512} />
    </>
  )
}

function LaserGrid({ animate }: { animate: boolean }) {
  const material = useRef<THREE.ShaderMaterial>(null)
  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), [])
  useFrame((_, delta) => {
    if (animate) uniforms.uTime.value += delta
  })
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={-0.002}>
      <planeGeometry args={[60, 60]} />
      <shaderMaterial
        ref={material}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        vertexShader={/* glsl */ `
          varying vec3 vWorld;
          void main() {
            vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
            gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
          }
        `}
        fragmentShader={/* glsl */ `
          uniform float uTime;
          varying vec3 vWorld;
          float gridLine(float v) {
            float w = fwidth(v);
            return 1.0 - smoothstep(0.0, w * 1.5, abs(fract(v - 0.5) - 0.5));
          }
          void main() {
            // Quadrados de 1 m a correr para trás.
            float g = max(gridLine(vWorld.x), gridLine(vWorld.z + uTime * 1.5));
            float fade = exp(-length(vWorld.xz) * 0.12);
            float pulse = exp(-pow(fract((vWorld.z + uTime * 6.0) / 14.0) - 0.5, 2.0) * 160.0);
            gl_FragColor = vec4(vec3(0.05, 0.45, 1.0) * (1.1 + pulse * 3.0), g * fade);
          }
        `}
      />
    </mesh>
  )
}

function Tunnel({ animate }: { animate: boolean }) {
  return (
    <>
      <Fog color={ATMOSPHERES.tunnel.background} near={3} far={24} />
      <ambientLight intensity={0.25} />
      <directionalLight position={[3, 6, 2]} intensity={0.9} color="#bcd4ff" />
      <Environment resolution={256} frames={1}>
        <Lightformer intensity={2.2} color="#6fb6ff" position={[-5, 2, 0]} rotation-y={Math.PI / 2} scale={[12, 0.6, 1]} />
        <Lightformer intensity={2.2} color="#3355ff" position={[5, 2, 0]} rotation-y={-Math.PI / 2} scale={[12, 0.6, 1]} />
        <Lightformer intensity={1.4} position={[0, 5, 0]} rotation-x={Math.PI / 2} scale={[2, 10, 1]} />
      </Environment>
      <LaserGrid animate={animate} />
      <ContactShadows position={[0, 0.001, 0]} scale={18} far={2} blur={2.2} opacity={0.9} resolution={512} />
    </>
  )
}

function Clay() {
  const background = ATMOSPHERES.clay.background
  return (
    <>
      <Fog color={background} near={5} far={30} />
      <hemisphereLight args={['#ffffff', '#8d887f', 0.55]} />
      <directionalLight position={[4, 7, 3]} intensity={1.15} />
      <Environment resolution={256} frames={1} environmentIntensity={0.55}>
        <Lightformer intensity={1.6} position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[10, 10, 1]} />
        <Lightformer intensity={0.8} position={[-6, 2, 2]} rotation-y={Math.PI / 2} scale={[6, 3, 1]} />
      </Environment>
      <mesh rotation-x={-Math.PI / 2} position-y={-0.004}>
        <planeGeometry args={[120, 120]} />
        <meshStandardMaterial color="#dedad3" roughness={1} />
      </mesh>
      <ContactShadows position={[0, 0.001, 0]} scale={18} far={2} blur={1.8} opacity={0.55} resolution={512} color="#38332c" />
    </>
  )
}

export default function Atmosphere({ id, animate, lowQuality }: { id: AtmosphereId; animate: boolean; lowQuality: boolean }) {
  return (
    <>
      <color attach="background" args={[ATMOSPHERES[id].background]} />
      {id === 'obsidian' && <Obsidian lowQuality={lowQuality} />}
      {id === 'tunnel' && <Tunnel animate={animate} />}
      {id === 'clay' && <Clay />}
    </>
  )
}
