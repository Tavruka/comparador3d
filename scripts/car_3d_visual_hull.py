"""Visual Hull 3D determinístico (< 2 s CPU) a partir de 4 máscaras ortogonais.

Convenção glTF right-handed Y-up:
  - X: largura  [-W/2, +W/2]  (+X = lado esquerdo do veículo)
  - Y: altura   [0, H]        (chão em y = 0)
  - Z: comprimento [-L/2, +L/2] (+Z = frente)

Projeção das vistas (bbox recortado ao foreground mask > 127):
  - v = 1.0 - (y / H) (topo y=H -> linha 0, chão y=0 -> linha H_img-1)
  - front: u = (x + W/2) / W       (simetrizada: m | flip_x(m))
  - back:  u = (W/2 - x) / W       (simetrizada: m | flip_x(m))
  - left:  u = (L/2 - z) / L       (câmara em +X, nariz à esquerda da imagem)
  - right: u = (z + L/2) / L       (forçada como flip_x(left) para simetria X perfeita)

Backends:
  - Usa `scipy` + `skimage.measure.marching_cubes` + `trimesh` quando disponíveis
    (ex.: Python embebido do ComfyUI).
  - Fallback vetorizado puro `numpy` (Naive Surface Nets + exportador GLB 2.0
    não comprimido) quando `scipy`/`skimage`/`trimesh` não estão no Python do sistema.

Uso:
  python scripts/car_3d_visual_hull.py --front-mask f.png --back-mask b.png \
      --left-mask l.png --right-mask r.png --length-mm 4720 --width-mm 1850 \
      --height-mm 1440 --grid 128 --dilate-voxels 1 --out hull.glb
  python scripts/car_3d_visual_hull.py --self-test
"""
from __future__ import annotations

import argparse
import importlib.util
import json
import struct
import tempfile
import time
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image

_HAS_SCIPY = importlib.util.find_spec("scipy") is not None
_HAS_SKIMAGE = importlib.util.find_spec("skimage") is not None
_HAS_TRIMESH = importlib.util.find_spec("trimesh") is not None


def _load_mask_cropped(path: Path) -> np.ndarray:
    """Carrega máscara binária (> 127) e recorta ao seu bounding box de foreground."""
    img = Image.open(path)
    if img.mode == "RGBA":
        arr = np.asarray(img.getchannel("A"), dtype=np.uint8)
    else:
        arr = np.asarray(img.convert("L"), dtype=np.uint8)
    binary = arr > 127
    ys, xs = np.nonzero(binary)
    if ys.size == 0:
        raise ValueError(f"Máscara vazia (sem pixels > 127): {path}")
    return binary[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1]


def _sample_mask_separable(mask: np.ndarray, u: np.ndarray, v: np.ndarray) -> np.ndarray:
    """Amostra máscara 2D (H, W) por arrays 1D u (len N_u) e v (len N_v) -> shape (N_u, N_v)."""
    h_img, w_img = mask.shape
    cols = np.clip(np.round(u * (w_img - 1)).astype(np.int32), 0, w_img - 1)
    rows = np.clip(np.round(v * (h_img - 1)).astype(np.int32), 0, h_img - 1)
    return mask[np.ix_(rows, cols)].T  # (len(u), len(v))


def _build_occupancy_grid(
    front_crop: np.ndarray,
    back_crop: np.ndarray,
    left_crop: np.ndarray,
    *,
    width_m: float,
    height_m: float,
    length_m: float,
    grid: int,
) -> np.ndarray:
    """Constrói grelha 3D booleana (X, Y, Z) com simetria X exata."""
    front_sym = front_crop | np.fliplr(front_crop)
    back_sym = back_crop | np.fliplr(back_crop)
    right_sym = np.fliplr(left_crop)

    x = np.linspace(-width_m * 0.5, width_m * 0.5, grid, dtype=np.float64)
    y = np.linspace(0.0, height_m, grid, dtype=np.float64)
    z = np.linspace(-length_m * 0.5, length_m * 0.5, grid, dtype=np.float64)

    v = 1.0 - (y / height_m)  # topo y=H -> row 0, chão y=0 -> row H_img-1
    u_front = (x + width_m * 0.5) / width_m
    u_back = (width_m * 0.5 - x) / width_m
    u_left = (length_m * 0.5 - z) / length_m
    u_right = (z + length_m * 0.5) / length_m

    occ_front = _sample_mask_separable(front_sym, u_front, v)   # (nx, ny)
    occ_back = _sample_mask_separable(back_sym, u_back, v)      # (nx, ny)
    occ_xy = occ_front & occ_back
    # Garante simetria X bit-a-bit contra eventuais empates de arredondamento.
    occ_xy = occ_xy | occ_xy[::-1, :]

    occ_left = _sample_mask_separable(left_crop, u_left, v)     # (nz, ny)
    occ_right = _sample_mask_separable(right_sym, u_right, v)   # (nz, ny)
    occ_zy = (occ_left & occ_right).T                           # (ny, nz)

    occ = occ_xy[:, :, None] & occ_zy[None, :, :]               # (nx, ny, nz)
    return occ


def _dilate_3d_numpy(occ: np.ndarray, iterations: int) -> np.ndarray:
    """Dilatação morfológica 3D 6-conexa em NumPy puro."""
    out = occ.astype(bool, copy=True)
    for _ in range(iterations):
        padded = np.pad(out, 1, mode="constant", constant_values=False)
        out = (
            out
            | padded[:-2, 1:-1, 1:-1]
            | padded[2:, 1:-1, 1:-1]
            | padded[1:-1, :-2, 1:-1]
            | padded[1:-1, 2:, 1:-1]
            | padded[1:-1, 1:-1, :-2]
            | padded[1:-1, 1:-1, 2:]
        )
    return out


def _gaussian_1d_kernel(sigma: float) -> np.ndarray:
    radius = max(1, int(round(3.0 * sigma)))
    coords = np.arange(-radius, radius + 1, dtype=np.float32)
    kernel = np.exp(-0.5 * (coords / sigma) ** 2)
    kernel /= kernel.sum()
    return kernel


def _gaussian_filter_3d_numpy(vol: np.ndarray, sigma: float) -> np.ndarray:
    """Filtro gaussiano separável 3D em NumPy puro (padding com zeros)."""
    if sigma <= 0.0:
        return vol.astype(np.float32, copy=True)
    kernel = _gaussian_1d_kernel(sigma)
    r = kernel.size // 2
    out = vol.astype(np.float32, copy=True)
    for axis in (0, 1, 2):
        pad_width = [(0, 0), (0, 0), (0, 0)]
        pad_width[axis] = (r, r)
        padded = np.pad(out, pad_width, mode="constant", constant_values=0.0)
        acc = np.zeros_like(out)
        for k_idx, w in enumerate(kernel):
            sl = [slice(None), slice(None), slice(None)]
            sl[axis] = slice(k_idx, k_idx + out.shape[axis])
            acc += w * padded[tuple(sl)]
        out = acc
    return out


def _smooth_and_pad(
    occ: np.ndarray,
    *,
    dilate_voxels: int,
    sigma: float,
    use_scipy: bool,
) -> np.ndarray:
    """Aplica dilatação 3D, suavização gaussiana, simetria X e borda de zeros."""
    # Pad antes da dilatação/suavização para que a superfície feche sempre dentro da grelha.
    margin = max(2, dilate_voxels + 2)
    work = np.pad(occ.astype(bool), margin, mode="constant", constant_values=False)

    if use_scipy:
        from scipy import ndimage

        if dilate_voxels > 0:
            work = ndimage.binary_dilation(work, iterations=int(dilate_voxels))
        field = work.astype(np.float32)
        if sigma > 0.0:
            field = ndimage.gaussian_filter(field, sigma=float(sigma), mode="constant", cval=0.0)
    else:
        if dilate_voxels > 0:
            work = _dilate_3d_numpy(work, int(dilate_voxels))
        field = _gaussian_filter_3d_numpy(work.astype(np.float32), float(sigma))

    # Garante simetria X perfeita após a filtragem.
    field = 0.5 * (field + field[::-1, :, :])
    # Borda estrita zero nas 6 faces para garantir malha fechada.
    field[0, :, :] = 0.0
    field[-1, :, :] = 0.0
    field[:, 0, :] = 0.0
    field[:, -1, :] = 0.0
    field[:, :, 0] = 0.0
    field[:, :, -1] = 0.0
    return field


def _extract_surface_nets_numpy(vol: np.ndarray, level: float = 0.5) -> tuple[np.ndarray, np.ndarray]:
    """Naive Surface Nets vetorizado em NumPy puro (1 vértice/célula ativa, quads->tris)."""
    nx, ny, nz = vol.shape
    inside = vol >= level

    # 8 cantos de cada célula (cx, cy, cz) para shape (nx-1, ny-1, nz-1).
    c000 = vol[:-1, :-1, :-1]
    c100 = vol[1:, :-1, :-1]
    c010 = vol[:-1, 1:, :-1]
    c110 = vol[1:, 1:, :-1]
    c001 = vol[:-1, :-1, 1:]
    c101 = vol[1:, :-1, 1:]
    c011 = vol[:-1, 1:, 1:]
    c111 = vol[1:, 1:, 1:]

    corners_in = (
        inside[:-1, :-1, :-1].astype(np.uint8)
        + inside[1:, :-1, :-1].astype(np.uint8)
        + inside[:-1, 1:, :-1].astype(np.uint8)
        + inside[1:, 1:, :-1].astype(np.uint8)
        + inside[:-1, :-1, 1:].astype(np.uint8)
        + inside[1:, :-1, 1:].astype(np.uint8)
        + inside[:-1, 1:, 1:].astype(np.uint8)
        + inside[1:, 1:, 1:].astype(np.uint8)
    )
    active = (corners_in > 0) & (corners_in < 8)
    ai, aj, ak = np.nonzero(active)
    if ai.size == 0:
        raise RuntimeError("Visual hull vazio: nenhuma célula cruza o iso-nível 0.5.")

    cell_to_vert = np.full(active.shape, -1, dtype=np.int32)
    cell_to_vert[ai, aj, ak] = np.arange(ai.size, dtype=np.int32)

    # 8 valores nos cantos apenas para células ativas.
    vals = np.stack(
        [
            c000[ai, aj, ak],
            c100[ai, aj, ak],
            c010[ai, aj, ak],
            c110[ai, aj, ak],
            c001[ai, aj, ak],
            c101[ai, aj, ak],
            c011[ai, aj, ak],
            c111[ai, aj, ak],
        ],
        axis=1,
    )
    corner_offsets = np.array(
        [
            [0.0, 0.0, 0.0],
            [1.0, 0.0, 0.0],
            [0.0, 1.0, 0.0],
            [1.0, 1.0, 0.0],
            [0.0, 0.0, 1.0],
            [1.0, 0.0, 1.0],
            [0.0, 1.0, 1.0],
            [1.0, 1.0, 1.0],
        ],
        dtype=np.float64,
    )
    edges = (
        (0, 1), (2, 3), (4, 5), (6, 7),  # X
        (0, 2), (1, 3), (4, 6), (5, 7),  # Y
        (0, 4), (1, 5), (2, 6), (3, 7),  # Z
    )
    pos_sum = np.zeros((ai.size, 3), dtype=np.float64)
    hit_cnt = np.zeros((ai.size, 1), dtype=np.float64)
    for e0, e1 in edges:
        v0 = vals[:, e0]
        v1 = vals[:, e1]
        in0 = v0 >= level
        in1 = v1 >= level
        cross = in0 != in1
        if not np.any(cross):
            continue
        denom = v1[cross] - v0[cross]
        t = np.where(np.abs(denom) > 1e-8, (level - v0[cross]) / np.where(np.abs(denom) > 1e-8, denom, 1.0), 0.5)
        t = np.clip(t, 0.0, 1.0)[:, None]
        p = corner_offsets[e0] + t * (corner_offsets[e1] - corner_offsets[e0])
        pos_sum[cross] += p
        hit_cnt[cross] += 1.0

    local_pos = pos_sum / np.maximum(hit_cnt, 1.0)
    verts = local_pos + np.stack([ai, aj, ak], axis=1).astype(np.float64)

    face_chunks: list[np.ndarray] = []

    def _emit_quads(a: np.ndarray, b: np.ndarray, c: np.ndarray, d: np.ndarray, flip: np.ndarray) -> None:
        if a.size == 0:
            return
        t1 = np.stack([a, np.where(flip, c, b), np.where(flip, b, c)], axis=1)
        t2 = np.stack([a, np.where(flip, d, c), np.where(flip, c, d)], axis=1)
        face_chunks.append(t1)
        face_chunks.append(t2)

    # Arestas interiores ao longo de +X: (i, j, k) -> (i+1, j, k), j in [1..ny-2], k in [1..nz-2]
    in_x0 = inside[:-1, 1:-1, 1:-1]
    in_x1 = inside[1:, 1:-1, 1:-1]
    ex_i, ex_j, ex_k = np.nonzero(in_x0 != in_x1)
    if ex_i.size:
        ej = ex_j + 1
        ek = ex_k + 1
        va = cell_to_vert[ex_i, ej - 1, ek - 1]
        vb = cell_to_vert[ex_i, ej, ek - 1]
        vc = cell_to_vert[ex_i, ej, ek]
        vd = cell_to_vert[ex_i, ej - 1, ek]
        flip = ~in_x0[ex_i, ex_j, ex_k]
        _emit_quads(va, vb, vc, vd, flip)

    # Arestas interiores ao longo de +Y: (i, j, k) -> (i, j+1, k), i in [1..nx-2], k in [1..nz-2]
    in_y0 = inside[1:-1, :-1, 1:-1]
    in_y1 = inside[1:-1, 1:, 1:-1]
    ey_i, ey_j, ey_k = np.nonzero(in_y0 != in_y1)
    if ey_i.size:
        ei = ey_i + 1
        ek = ey_k + 1
        va = cell_to_vert[ei - 1, ey_j, ek - 1]
        vb = cell_to_vert[ei - 1, ey_j, ek]
        vc = cell_to_vert[ei, ey_j, ek]
        vd = cell_to_vert[ei, ey_j, ek - 1]
        flip = ~in_y0[ey_i, ey_j, ey_k]
        _emit_quads(va, vb, vc, vd, flip)

    # Arestas interiores ao longo de +Z: (i, j, k) -> (i, j, k+1), i in [1..nx-2], j in [1..ny-2]
    in_z0 = inside[1:-1, 1:-1, :-1]
    in_z1 = inside[1:-1, 1:-1, 1:]
    ez_i, ez_j, ez_k = np.nonzero(in_z0 != in_z1)
    if ez_i.size:
        ei = ez_i + 1
        ej = ez_j + 1
        va = cell_to_vert[ei - 1, ej - 1, ez_k]
        vb = cell_to_vert[ei, ej - 1, ez_k]
        vc = cell_to_vert[ei, ej, ez_k]
        vd = cell_to_vert[ei - 1, ej, ez_k]
        flip = ~in_z0[ez_i, ez_j, ez_k]
        _emit_quads(va, vb, vc, vd, flip)

    faces = np.concatenate(face_chunks, axis=0).astype(np.int32)
    return verts, faces


def _signed_volume(verts: np.ndarray, faces: np.ndarray) -> float:
    tris = verts[faces]
    return float(np.sum(np.einsum("ij,ij->i", tris[:, 0], np.cross(tris[:, 1], tris[:, 2]))) / 6.0)


def _compute_vertex_normals(verts: np.ndarray, faces: np.ndarray) -> np.ndarray:
    tris = verts[faces]
    face_n = np.cross(tris[:, 1] - tris[:, 0], tris[:, 2] - tris[:, 0])
    vn = np.zeros_like(verts, dtype=np.float64)
    np.add.at(vn, faces[:, 0], face_n)
    np.add.at(vn, faces[:, 1], face_n)
    np.add.at(vn, faces[:, 2], face_n)
    lengths = np.linalg.norm(vn, axis=1, keepdims=True)
    vn = np.where(lengths > 1e-12, vn / np.where(lengths > 1e-12, lengths, 1.0), np.array([[0.0, 1.0, 0.0]]))
    return vn.astype(np.float32)


def _write_glb_uncompressed(path: Path, verts: np.ndarray, faces: np.ndarray, normals: np.ndarray) -> None:
    """Escreve GLB glTF 2.0 não comprimido com POSITION, NORMAL e INDICES."""
    pos = np.ascontiguousarray(verts, dtype=np.float32)
    nrm = np.ascontiguousarray(normals, dtype=np.float32)
    idx = np.ascontiguousarray(faces, dtype=np.uint32)

    pos_bytes = pos.tobytes()
    nrm_bytes = nrm.tobytes()
    idx_bytes = idx.tobytes()

    bin_blob = idx_bytes + pos_bytes + nrm_bytes
    bin_pad = (-len(bin_blob)) % 4
    if bin_pad:
        bin_blob += b"\x00" * bin_pad

    idx_offset = 0
    pos_offset = len(idx_bytes)
    nrm_offset = pos_offset + len(pos_bytes)

    gltf: dict[str, Any] = {
        "asset": {"version": "2.0", "generator": "car_3d_visual_hull.py"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"mesh": 0, "name": "VisualHull"}],
        "meshes": [
            {
                "name": "VisualHull",
                "primitives": [
                    {
                        "attributes": {"POSITION": 1, "NORMAL": 2},
                        "indices": 0,
                        "mode": 4,
                    }
                ],
            }
        ],
        "buffers": [{"byteLength": len(bin_blob)}],
        "bufferViews": [
            {"buffer": 0, "byteOffset": idx_offset, "byteLength": len(idx_bytes), "target": 34963},
            {"buffer": 0, "byteOffset": pos_offset, "byteLength": len(pos_bytes), "target": 34962},
            {"buffer": 0, "byteOffset": nrm_offset, "byteLength": len(nrm_bytes), "target": 34962},
        ],
        "accessors": [
            {
                "bufferView": 0,
                "componentType": 5125,  # UNSIGNED_INT
                "count": int(idx.size),
                "type": "SCALAR",
                "min": [int(idx.min())],
                "max": [int(idx.max())],
            },
            {
                "bufferView": 1,
                "componentType": 5126,  # FLOAT
                "count": int(pos.shape[0]),
                "type": "VEC3",
                "min": pos.min(axis=0).tolist(),
                "max": pos.max(axis=0).tolist(),
            },
            {
                "bufferView": 2,
                "componentType": 5126,  # FLOAT
                "count": int(nrm.shape[0]),
                "type": "VEC3",
            },
        ],
    }

    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    json_pad = (-len(json_bytes)) % 4
    if json_pad:
        json_bytes += b" " * json_pad

    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_blob)
    header = struct.pack("<III", 0x46546C67, 2, total_len)
    json_chunk = struct.pack("<II", len(json_bytes), 0x4E4F534A) + json_bytes
    bin_chunk = struct.pack("<II", len(bin_blob), 0x004E4942) + bin_blob

    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(header + json_chunk + bin_chunk)


def _read_glb_geometry(path: Path) -> tuple[np.ndarray, np.ndarray]:
    """Lê POSITION e INDICES de um GLB não comprimido para validação."""
    raw = path.read_bytes()
    magic, version, length = struct.unpack_from("<III", raw, 0)
    if magic != 0x46546C67 or version != 2 or length != len(raw):
        raise ValueError(f"GLB inválido: {path}")
    json_len, json_type = struct.unpack_from("<II", raw, 12)
    assert json_type == 0x4E4F534A
    gltf = json.loads(raw[20 : 20 + json_len].decode("utf-8"))
    bin_start = 20 + json_len
    bin_len, bin_type = struct.unpack_from("<II", raw, bin_start)
    assert bin_type == 0x004E4942
    bin_data = raw[bin_start + 8 : bin_start + 8 + bin_len]

    prim = gltf["meshes"][0]["primitives"][0]
    pos_acc = gltf["accessors"][prim["attributes"]["POSITION"]]
    pos_bv = gltf["bufferViews"][pos_acc["bufferView"]]
    pos_off = pos_bv.get("byteOffset", 0) + pos_acc.get("byteOffset", 0)
    verts = np.frombuffer(bin_data, dtype=np.float32, count=pos_acc["count"] * 3, offset=pos_off).reshape(-1, 3)

    idx_acc = gltf["accessors"][prim["indices"]]
    idx_bv = gltf["bufferViews"][idx_acc["bufferView"]]
    idx_off = idx_bv.get("byteOffset", 0) + idx_acc.get("byteOffset", 0)
    idx_dtype = np.uint32 if idx_acc["componentType"] == 5125 else np.uint16
    faces = np.frombuffer(bin_data, dtype=idx_dtype, count=idx_acc["count"], offset=idx_off).reshape(-1, 3)
    return verts.copy(), faces.astype(np.int32, copy=True)


def build_visual_hull(
    front_mask_path: Path,
    back_mask_path: Path,
    left_mask_path: Path,
    right_mask_path: Path,
    out_glb_path: Path,
    *,
    length_mm: float = 4720.0,
    width_mm: float = 1850.0,
    height_mm: float = 1440.0,
    grid: int = 128,
    dilate_voxels: int = 1,
    smooth_sigma: float = 0.8,
    backend: str = "auto",
) -> dict[str, Any]:
    """Constrói o Visual Hull 3D e exporta GLB não comprimido (Y-up, +Z frente)."""
    if grid < 16 or grid > 512:
        raise ValueError(f"grid fora do intervalo suportado [16, 512]: {grid}")
    if dilate_voxels < 0 or dilate_voxels > 16:
        raise ValueError(f"dilate_voxels inválido: {dilate_voxels}")
    if length_mm <= 0 or width_mm <= 0 or height_mm <= 0:
        raise ValueError("Dimensões --length-mm, --width-mm e --height-mm têm de ser > 0.")

    t0 = time.perf_counter()
    width_m = width_mm / 1000.0
    height_m = height_mm / 1000.0
    length_m = length_mm / 1000.0

    front_crop = _load_mask_cropped(front_mask_path)
    back_crop = _load_mask_cropped(back_mask_path)
    left_crop = _load_mask_cropped(left_mask_path)
    # Verifica existência/legibilidade de right_mask mas impõe right = flip_x(left) para simetria X perfeita.
    if right_mask_path.is_file():
        _ = _load_mask_cropped(right_mask_path)

    occ = _build_occupancy_grid(
        front_crop,
        back_crop,
        left_crop,
        width_m=width_m,
        height_m=height_m,
        length_m=length_m,
        grid=int(grid),
    )

    if backend == "auto":
        use_scipy_skimage = _HAS_SCIPY and _HAS_SKIMAGE
        use_trimesh = _HAS_TRIMESH
    elif backend == "skimage":
        if not (_HAS_SCIPY and _HAS_SKIMAGE):
            raise RuntimeError("Backend 'skimage' pedido, mas scipy/skimage não estão instalados neste Python.")
        use_scipy_skimage = True
        use_trimesh = _HAS_TRIMESH
    elif backend == "numpy":
        use_scipy_skimage = False
        use_trimesh = False
    else:
        raise ValueError(f"Backend inválido: '{backend}'. Usa auto, skimage ou numpy.")

    field = _smooth_and_pad(
        occ,
        dilate_voxels=int(dilate_voxels),
        sigma=float(smooth_sigma),
        use_scipy=use_scipy_skimage,
    )

    if use_scipy_skimage:
        from skimage import measure

        verts, faces, _, _ = measure.marching_cubes(field, level=0.5, allow_degenerate=False)
        verts = verts.astype(np.float64)
        faces = faces.astype(np.int32)
        extractor_name = "skimage_marching_cubes"
    else:
        verts, faces = _extract_surface_nets_numpy(field, level=0.5)
        extractor_name = "numpy_surface_nets"

    # Escala exatamente para (W, H, L) em metros, centra X/Z em 0 e assenta min_y = 0.0.
    mn = verts.min(axis=0)
    mx = verts.max(axis=0)
    span = mx - mn
    if np.any(span <= 1e-8):
        raise RuntimeError(f"Malha degenerada extraída (span={span.tolist()}).")

    target_span = np.array([width_m, height_m, length_m], dtype=np.float64)
    center_xz = 0.5 * (mn + mx)
    verts[:, 0] = (verts[:, 0] - center_xz[0]) * (target_span[0] / span[0])
    verts[:, 1] = (verts[:, 1] - mn[1]) * (target_span[1] / span[1])
    verts[:, 2] = (verts[:, 2] - center_xz[2]) * (target_span[2] / span[2])

    # Garante winding exterior (volume assinalado > 0).
    vol = _signed_volume(verts, faces)
    if vol < 0.0:
        faces = faces[:, [0, 2, 1]].copy()
        vol = -vol

    normals = _compute_vertex_normals(verts, faces)

    if use_trimesh:
        import trimesh

        mesh = trimesh.Trimesh(
            vertices=verts.astype(np.float32),
            faces=faces,
            vertex_normals=normals,
            process=False,
        )
        out_glb_path.parent.mkdir(parents=True, exist_ok=True)
        mesh.export(str(out_glb_path), file_type="glb")
        exporter_name = "trimesh_glb"
    else:
        _write_glb_uncompressed(out_glb_path, verts.astype(np.float32), faces, normals)
        exporter_name = "direct_glb"

    elapsed = time.perf_counter() - t0
    final_mn = verts.min(axis=0)
    final_mx = verts.max(axis=0)
    final_size = final_mx - final_mn
    return {
        "ok": True,
        "out": str(out_glb_path),
        "extractor": extractor_name,
        "exporter": exporter_name,
        "grid": int(grid),
        "dilate_voxels": int(dilate_voxels),
        "verts": int(verts.shape[0]),
        "faces": int(faces.shape[0]),
        "signed_volume_m3": round(float(vol), 6),
        "min_m": [round(float(v), 6) for v in final_mn],
        "max_m": [round(float(v), 6) for v in final_mx],
        "size_m": [round(float(v), 6) for v in final_size],
        "bytes": int(out_glb_path.stat().st_size),
        "elapsed_sec": round(float(elapsed), 3),
    }


def _make_synthetic_masks(tmp_dir: Path) -> tuple[Path, Path, Path, Path]:
    """Cria 4 máscaras sintéticas estilo sedan (com ligeira assimetria intencional para testar simetria)."""
    # Front (W x H = 256 x 200): corpo largo em baixo, cabina mais estreita em cima, + leve assimetria.
    front = np.zeros((200, 256), dtype=np.uint8)
    front[105:190, 20:236] = 255  # carroçaria
    front[30:115, 50:204] = 255   # cabina (assimetria 2px à direita)
    front[165:198, 22:58] = 255   # pneu direito
    front[165:198, 196:234] = 255 # pneu esquerdo
    front[95:110, 225:248] = 255  # espelho só de um lado -> deve ser espelhado!

    # Back (256 x 200): semelhante à frente, ligeiramente diferente.
    back = np.zeros((200, 256), dtype=np.uint8)
    back[100:190, 22:234] = 255
    back[34:112, 54:202] = 255
    back[165:198, 24:60] = 255
    back[165:198, 196:232] = 255

    # Left (L x H = 400 x 160): nariz (+Z) à esquerda (colunas baixas).
    left = np.zeros((160, 400), dtype=np.uint8)
    left[85:142, 16:384] = 255     # linha inferior carroçaria
    # capô mais baixo à esquerda (nariz) e tejadilho/bagageira mais altos à direita
    for x_col in range(110, 340):
        t = (x_col - 110) / 230.0
        top_y = int(round(85 - 65 * np.sin(np.clip(t * 1.25, 0.0, 1.0) * np.pi * 0.72)))
        left[max(18, top_y) : 95, x_col] = 255
    # rodas
    yy, xx = np.ogrid[:160, :400]
    for cx in (92, 308):
        wheel = (xx - cx) ** 2 + (yy - 132) ** 2 <= 26**2
        left[wheel] = 255

    # Right intencionalmente diferente para confirmar que right = flip_x(left) é aplicado.
    right = np.full((160, 400), 255, dtype=np.uint8)

    paths = (
        tmp_dir / "front_mask.png",
        tmp_dir / "back_mask.png",
        tmp_dir / "left_mask.png",
        tmp_dir / "right_mask.png",
    )
    Image.fromarray(front, mode="L").save(paths[0])
    Image.fromarray(back, mode="L").save(paths[1])
    Image.fromarray(left, mode="L").save(paths[2])
    Image.fromarray(right, mode="L").save(paths[3])
    return paths


def _x_symmetry_error_m(verts: np.ndarray) -> float:
    """Mede assimetria X via diferença entre |min_x| e |max_x| e distância dos centróides/quantis."""
    pos_x = verts[verts[:, 0] > 1e-5]
    neg_x = verts[verts[:, 0] < -1e-5]
    bbox_err = abs(float(verts[:, 0].min()) + float(verts[:, 0].max()))
    if pos_x.size == 0 or neg_x.size == 0:
        return bbox_err
    # Compara distribuições espelhadas em X por média de |x|, y, z e bbox.
    mean_err = float(
        np.linalg.norm(
            np.array([-neg_x[:, 0].mean(), neg_x[:, 1].mean(), neg_x[:, 2].mean()])
            - np.array([pos_x[:, 0].mean(), pos_x[:, 1].mean(), pos_x[:, 2].mean()])
        )
    )
    return max(bbox_err, mean_err)


def run_self_test() -> None:
    length_mm, width_mm, height_mm = 4720.0, 1850.0, 1440.0
    backends_to_test = ["auto"]
    if _HAS_SCIPY and _HAS_SKIMAGE:
        backends_to_test.append("numpy")

    results: list[dict[str, Any]] = []
    with tempfile.TemporaryDirectory(prefix="visual_hull_test_") as td:
        tmp_dir = Path(td)
        f_p, b_p, l_p, r_p = _make_synthetic_masks(tmp_dir)
        for be in backends_to_test:
            out_glb = tmp_dir / f"hull_{be}.glb"
            info = build_visual_hull(
                f_p,
                b_p,
                l_p,
                r_p,
                out_glb,
                length_mm=length_mm,
                width_mm=width_mm,
                height_mm=height_mm,
                grid=96,
                dilate_voxels=1,
                backend=be,
            )
            verts, faces = _read_glb_geometry(out_glb)
            assert verts.shape[0] > 0 and faces.shape[0] > 0, f"Malha vazia no backend {be}."
            mn = verts.min(axis=0)
            mx = verts.max(axis=0)
            size = mx - mn
            assert abs(float(mn[1])) < 1e-4, f"min_y={mn[1]} não está em 0."
            sym_err = _x_symmetry_error_m(verts)
            assert sym_err < 0.001, f"Erro de simetria X >= 1 mm: {sym_err:.6f} m"
            err_w = abs(float(size[0]) - width_mm / 1000.0) / (width_mm / 1000.0)
            err_h = abs(float(size[1]) - height_mm / 1000.0) / (height_mm / 1000.0)
            err_l = abs(float(size[2]) - length_mm / 1000.0) / (length_mm / 1000.0)
            assert max(err_w, err_h, err_l) < 0.02, f"Erro de proporção >= 2%: W={err_w:.4f} H={err_h:.4f} L={err_l:.4f}"
            assert info["signed_volume_m3"] > 0.0, "Volume assinalado deve ser positivo (normais exteriores)."
            # Confirma que a frente (+Z) é mais baixa (capô) que a traseira (-Z) (tejadilho/bagageira).
            front_y = float(verts[verts[:, 2] > (length_mm / 1000.0) * 0.25, 1].mean())
            rear_y = float(verts[verts[:, 2] < -(length_mm / 1000.0) * 0.25, 1].mean())
            assert front_y < rear_y, f"Orientação +Z frente inválida: front_y={front_y:.3f} >= rear_y={rear_y:.3f}"
            info["sym_error_mm"] = round(sym_err * 1000.0, 5)
            info["dim_error_pct"] = round(max(err_w, err_h, err_l) * 100.0, 4)
            info["front_mean_y_m"] = round(front_y, 3)
            info["rear_mean_y_m"] = round(rear_y, 3)
            results.append(info)

    print(json.dumps({"ok": True, "self_test": "passed", "runs": results}, indent=2, ensure_ascii=False))


def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(description="Constrói Visual Hull 3D determinístico a partir de 4 máscaras ortogonais.")
    p.add_argument("--front-mask", default=None)
    p.add_argument("--back-mask", default=None)
    p.add_argument("--left-mask", default=None)
    p.add_argument("--right-mask", default=None)
    p.add_argument("--length-mm", type=float, default=4720.0)
    p.add_argument("--width-mm", type=float, default=1850.0)
    p.add_argument("--height-mm", type=float, default=1440.0)
    p.add_argument("--grid", type=int, default=128)
    p.add_argument("--dilate-voxels", type=int, default=1)
    p.add_argument("--smooth-sigma", type=float, default=0.8)
    p.add_argument("--backend", choices=["auto", "skimage", "numpy"], default="auto")
    p.add_argument("--out", default=None)
    p.add_argument("--self-test", action="store_true")
    return p


def main() -> None:
    parser = build_parser()
    args = parser.parse_args()
    if args.self_test:
        run_self_test()
        return
    missing = [k for k in ("front_mask", "back_mask", "left_mask", "right_mask", "out") if not getattr(args, k)]
    if missing:
        parser.error(f"Argumentos obrigatórios em falta: {', '.join('--' + m.replace('_', '-') for m in missing)}")
    res = build_visual_hull(
        Path(args.front_mask),
        Path(args.back_mask),
        Path(args.left_mask),
        Path(args.right_mask),
        Path(args.out),
        length_mm=args.length_mm,
        width_mm=args.width_mm,
        height_mm=args.height_mm,
        grid=args.grid,
        dilate_voxels=args.dilate_voxels,
        smooth_sigma=args.smooth_sigma,
        backend=args.backend,
    )
    print(json.dumps(res, ensure_ascii=False))


if __name__ == "__main__":
    main()
