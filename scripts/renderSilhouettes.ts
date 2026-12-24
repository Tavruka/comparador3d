/**
 * Desenha as silhuetas 3D em imagens fixas (3D, lateral, frente, topo), sem browser.
 * Usa a mesma geometria de `src/three/silhouette.ts` e projeta-a em ortográfica.
 * Uso: npx tsx scripts/renderSilhouettes.ts
 */
import { deflateSync } from 'node:zlib'
import { fileURLToPath } from 'node:url'
import { mkdirSync, writeFileSync } from 'node:fs'
import * as THREE from 'three'
import { buildSilhouette } from '../src/three/silhouette'
import type { Car } from '../src/data/cars'

type V3 = [number, number, number]

const SLOT_A = '#6f9bd1'
const SLOT_B = '#e0a15a'

const CARS: { file: string; color: string; car: Car }[] = [
  {
    file: 'ponto1-hatchback.png',
    color: SLOT_A,
    car: {
      id: 'hatch', marca: 'GENÉRICO', modelo: 'Hatchback', bodyStyle: 'Hatchback', segmento: 'Citadino',
      dimensoes_mm: { comprimento: 3960, largura: 1750, altura: 1500, distancia_eixos: 2560 },
    } as unknown as Car,
  },
  {
    file: 'ponto1-berlina.png',
    color: SLOT_B,
    car: {
      id: 'sedan', marca: 'GENÉRICO', modelo: 'Berlina', bodyStyle: 'Sedan', segmento: 'Sedan',
      dimensoes_mm: { comprimento: 5060, largura: 1900, altura: 1520, distancia_eixos: 3000 },
    } as unknown as Car,
  },
]

interface Tri { a: V3; b: V3; c: V3; color: [number, number, number] }

function hex(h: string): [number, number, number] {
  const n = parseInt(h.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function collect(root: THREE.Group, color: string): Tri[] {
  root.updateMatrixWorld(true)
  const body = hex(color)
  const tris: Tri[] = []
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh
    if (!mesh.isMesh) return
    const geo = mesh.geometry as THREE.BufferGeometry
    const pos = geo.getAttribute('position')
    const index = geo.getIndex()
    const mat = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as THREE.MeshStandardMaterial
    const c = mat?.color ?? new THREE.Color('#fff')
    const dark = c.r + c.g + c.b < 0.45
    const rgb: [number, number, number] = dark ? [74, 82, 92] : body.map((v) => v * 0.65 + c.r * 0) as [number, number, number]
    if (mat && !dark) {
      const k = mat.roughness > 0.8 ? 1 : 0.62
      rgb[0] = Math.round(body[0] * k)
      rgb[1] = Math.round(body[1] * k)
      rgb[2] = Math.round(body[2] * k)
    }
    const v = (i: number): V3 => {
      const p = new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld)
      return [p.x, p.y, p.z]
    }
    const count = index ? index.count : pos.count
    for (let i = 0; i < count; i += 3) {
      const ia = index ? index.getX(i) : i
      const ib = index ? index.getX(i + 1) : i + 1
      const ic = index ? index.getX(i + 2) : i + 2
      tris.push({ a: v(ia), b: v(ib), c: v(ic), color: rgb })
    }
  })
  return tris
}

interface Panel { name: string; tris: Tri[]; project: (p: V3) => V3 }

function makePanels(root: THREE.Group, color: string) {
  const tris = collect(root, color)
  const views: { name: string; right: V3; up: V3; forward: V3 }[] = [
    { name: '3D', ...cameraBasis(0.72, 1.33) },
    { name: 'Lateral', right: [0, 0, 1], up: [0, 1, 0], forward: [-1, 0, 0] },
    { name: 'Frente', right: [1, 0, 0], up: [0, 1, 0], forward: [0, 0, -1] },
    { name: 'Topo', right: [0, 0, 1], up: [-1, 0, 0], forward: [0, -1, 0] },
  ]
  const panels: Panel[] = views.map((v) => ({
    name: v.name,
    tris,
    project: (p: V3) => [p[0] * v.right[0] + p[1] * v.right[1] + p[2] * v.right[2], p[0] * v.up[0] + p[1] * v.up[1] + p[2] * v.up[2], p[0] * v.forward[0] + p[1] * v.forward[1] + p[2] * v.forward[2]],
  }))
  return panels
}

function cameraBasis(az: number, pol: number) {
  const pos: V3 = [Math.sin(pol) * Math.sin(az), Math.cos(pol), Math.sin(pol) * Math.cos(az)]
  const norm = (v: V3): V3 => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l] }
  const forward = norm([-pos[0], -pos[1], -pos[2]])
  const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
  const right = norm(cross([0, 1, 0], forward))
  const up = cross(forward, right)
  return { right, up, forward }
}

// --- Rasterizador mínimo com z-buffer e sombreado plano ---
const PW = 760, PH = 470, GAP = 14
const W = PW * 2 + GAP * 3, H = PH * 2 + GAP * 3

function render(panels: Panel[]) {
  const buf = new Uint8Array(W * H * 3)
  for (let i = 0; i < W * H; i++) { buf[i * 3] = 9; buf[i * 3 + 1] = 11; buf[i * 3 + 2] = 17 }
  const light = new THREE.Vector3(0.35, 0.85, 0.4).normalize()

  panels.forEach((panel, idx) => {
    const ox = GAP + (idx % 2) * (PW + GAP)
    const oy = GAP + Math.floor(idx / 2) * (PH + GAP)
    // Limites da projeção, com margem.
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity
    const proj = panel.tris.map((t) => ({ ...t, pa: panel.project(t.a), pb: panel.project(t.b), pc: panel.project(t.c) }))
    for (const t of proj) for (const p of [t.pa, t.pb, t.pc]) {
      minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0])
      minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1])
    }
    const margin = 0.09
    const spanX = (maxX - minX) * (1 + margin * 2)
    const spanY = (maxY - minY) * (1 + margin * 2)
    const scale = Math.min(PW / spanX, PH / spanY)
    const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2
    const toPx = (p: V3) => [ox + PW / 2 + (p[0] - cx) * scale, oy + PH / 2 - (p[1] - cy) * scale] as [number, number]

    const zbuf = new Float32Array(PW * PH).fill(Infinity)
    for (const t of proj) {
      const [x0, y0] = toPx(t.pa); const [x1, y1] = toPx(t.pb); const [x2, y2] = toPx(t.pc)
      const area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
      if (Math.abs(area) < 1e-6) continue
      const n = new THREE.Vector3(t.b[0] - t.a[0], t.b[1] - t.a[1], t.b[2] - t.a[2])
        .cross(new THREE.Vector3(t.c[0] - t.a[0], t.c[1] - t.a[1], t.c[2] - t.a[2])).normalize()
      const shade = 0.42 + 0.58 * Math.abs(n.dot(light))
      const col: [number, number, number] = [Math.min(255, t.color[0] * shade), Math.min(255, t.color[1] * shade), Math.min(255, t.color[2] * shade)]
      const bx0 = Math.max(0, Math.floor(Math.min(x0, x1, x2) - ox)), bx1 = Math.min(PW - 1, Math.ceil(Math.max(x0, x1, x2) - ox))
      const by0 = Math.max(0, Math.floor(Math.min(y0, y1, y2) - oy)), by1 = Math.min(PH - 1, Math.ceil(Math.max(y0, y1, y2) - oy))
      for (let py = by0; py <= by1; py++) {
        const Y = oy + py + 0.5
        for (let px = bx0; px <= bx1; px++) {
          const X = ox + px + 0.5
          const w0 = ((x1 - X) * (y2 - Y) - (x2 - X) * (y1 - Y)) / area
          const w1 = ((x2 - X) * (y0 - Y) - (x0 - X) * (y2 - Y)) / area
          const w2 = 1 - w0 - w1
          if (w0 < 0 || w1 < 0 || w2 < 0) continue
          const z = w0 * t.pa[2] + w1 * t.pb[2] + w2 * t.pc[2]
          const zi = py * PW + px
          if (z >= zbuf[zi]) continue
          zbuf[zi] = z
          const o = ((oy + py) * W + (ox + px)) * 3
          buf[o] = col[0]; buf[o + 1] = col[1]; buf[o + 2] = col[2]
        }
      }
    }
    // Moldura do painel e linha de chão.
    for (let x = 0; x < PW; x++) for (const y of [0, PH - 1]) {
      const o = ((oy + y) * W + ox + x) * 3
      buf[o] = 32; buf[o + 1] = 36; buf[o + 2] = 46
    }
    for (let y = 0; y < PH; y++) for (const x of [0, PW - 1]) {
      const o = ((oy + y) * W + ox + x) * 3
      buf[o] = 32; buf[o + 1] = 36; buf[o + 2] = 46
    }
  })
  return { width: W, height: H, buf }
}

// --- PNG (RGB, 8 bits) ---
function crc32(data: Uint8Array) {
  let c = 0xffffffff
  for (let i = 0; i < data.length; i++) {
    c ^= data[i]
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1))
  }
  return (c ^ 0xffffffff) >>> 0
}
function chunk(type: string, data: Uint8Array) {
  const out = new Uint8Array(12 + data.length)
  const dv = new DataView(out.buffer)
  dv.setUint32(0, data.length)
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i)
  out.set(data, 8)
  dv.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)))
  return out
}
function encodePng(width: number, height: number, rgb: Uint8Array) {
  const stride = width * 3
  const raw = new Uint8Array((stride + 1) * height)
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0
    raw.set(rgb.subarray(y * stride, (y + 1) * stride), y * (stride + 1) + 1)
  }
  const ihdr = new Uint8Array(13)
  const dv = new DataView(ihdr.buffer)
  dv.setUint32(0, width); dv.setUint32(4, height)
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0
  const sig = Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10])
  const parts = [sig, chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', new Uint8Array())]
  const total = parts.reduce((n, p) => n + p.length, 0)
  const out = new Uint8Array(total)
  let off = 0
  for (const p of parts) { out.set(p, off); off += p.length }
  return out
}

const dir = fileURLToPath(new URL('../capturas/', import.meta.url))
mkdirSync(dir, { recursive: true })
for (const { file, color, car } of CARS) {
  const root = buildSilhouette(car, color)
  const panels = makePanels(root, color)
  const img = render(panels)
  writeFileSync(`${dir}${file}`, encodePng(img.width, img.height, img.buf))
  console.log(`OK ${file} (${img.width}x${img.height})`)
}
