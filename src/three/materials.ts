import * as THREE from 'three'

/** Partilhado por todos os hologramas: a mesma linha de varrimento atravessa os dois carros. */
export const scanUniform = { value: 0 }

export function createHologramMaterial(color: string, wireframe: boolean, lightBackground: boolean, opacity = 1) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uScan: scanUniform,
      uLight: { value: lightBackground ? 1 : 0 },
      uWire: { value: wireframe ? 1 : 0 },
      uOpacity: { value: opacity },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vView;
      varying vec3 vWorld;
      void main() {
        vec4 local = vec4(position, 1.0);
        vec3 n = normal;
        #ifdef USE_INSTANCING
          local = instanceMatrix * local;
          n = mat3(instanceMatrix) * n;
        #endif
        vWorld = (modelMatrix * local).xyz;
        vec4 mv = modelViewMatrix * local;
        vNormal = normalize(normalMatrix * n);
        vView = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uScan;
      uniform float uLight;
      uniform float uWire;
      uniform float uOpacity;
      varying vec3 vNormal;
      varying vec3 vView;
      varying vec3 vWorld;
      void main() {
        float facing = abs(dot(normalize(vNormal), normalize(vView)));
        // max(): "facing" pode passar 1 por arredondamento e pow() de negativo dá NaN,
        // que o Bloom espalha até o ecrã ficar preto.
        float fresnel = pow(max(1.0 - facing, 0.0), 2.4);
        // Poucas linhas internas, espaçadas (~12 cm), para não atravessar a forma.
        float lines = 1.0 - smoothstep(0.05, 0.24, abs(fract(vWorld.y * 8.5) - 0.5));
        // Varrimento da frente (+Z) para trás, com rasto curto.
        float d = vWorld.z - uScan;
        float band = exp(-d * d * 500.0);
        float trail = step(0.0, d) * exp(-d * 4.5);

        float alpha = 0.035 + 0.16 * fresnel + 0.018 * lines + 0.32 * band + 0.04 * trail;
        if (uWire > 0.5) alpha = 0.14 + 0.55 * band + 0.1 * trail;
        // Valores acima de 1 são apanhados pelo Bloom (fraco).
        vec3 glow = uColor * (0.6 + 0.28 * fresnel + 1.5 * band);
        vec3 ink = uColor * 0.5;
        gl_FragColor = vec4(mix(glow, ink, uLight), clamp(mix(alpha, alpha * 1.5 + 0.04, uLight), 0.0, 1.0) * uOpacity);
      }
    `,
    wireframe,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  })
}

export const createClayMaterial = () =>
  new THREE.MeshStandardMaterial({ color: '#d9d5ce', roughness: 0.82, metalness: 0, envMapIntensity: 0.7 })
