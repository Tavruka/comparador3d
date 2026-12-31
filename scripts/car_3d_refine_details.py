"""Refina detalhes PBR e ótica/escape CAD num GLB de automóvel (Blender 5.3 + NumPy).

Fluxo:
  1. Importa o GLB preservando materiais, UVs e texturas embutidas (`Image_0`, `Image_1`).
  2. Edita cirurgicamente `Image_0` (baseColor sRGB) e `Image_1` (ORM Non-Color: G=Roughness,
     B=Metallic) exclusivamente sobre os triângulos UV de `Car_Body`:
       A. Apaga o emblema central da bagageira (Zona 1) e vestígios de lettering sob os
          farolins (Zona 2) com transição suave (*feather*), igualando a rugosidade à pintura.
       B. Calibra `G_rough` globalmente: pintura branco-pérola → `0.34`, vidros escuros → `0.06`,
          farolins traseiros → `G_rough = 0.06`, `B_metal = 0.04` e rubi acrílico mais profundo.
  3. Constrói faróis dianteiros 3D reais (`Headlight_Lenses` + `Headlight_Optics`):
       - Seleciona a cavidade escura de cada farol (excluindo chapa branco-pérola e frestas finas).
       - Duplica as faces para `Headlight_Lenses` (+0.002 m ao longo da normal, material `Headlight_Glass`).
       - Pinta o interior da cavidade em antracite técnico (`#12151b`, `G_rough = 0.26`) e recua
         os vértices interiores em `+0.020 m` em `+Y` mantendo o contorno fixo (zero rasgões).
       - Posiciona 2 projetores CAD (`headlight_projector.glb`) por lado + 1 faixa `DRL_LED` fina
         a acompanhar o bordo inferior/interior de cada cavidade (`Emission Strength = 0.65`).
  4. Posiciona 2 ponteiras de escape traseiras CAD (`exhaust_tip.glb`) simetricamente em
     `(-0.426, 2.270, 0.336)` e `(+0.426, 2.270, 0.336)` com escala `1.18×` em `XY`, material
     `Alloy_Satin` e tampa interior escura `#0b0d10`.
  5. Exporta GLB com Draco nível 6 e texturas WebP (q=88), imprimindo JSON de métricas.

Exemplo:
  blender -b --factory-startup --python scripts/car_3d_refine_details.py -- \\
    --input .cache/generic/sedan_pbr_test/sedan_pbr_forma_wheels.glb \\
    --output .cache/generic/sedan_pbr_test/sedan_pbr_refined.glb \\
    --projector-glb .cache/generic/sedan_pbr_test/forma/headlight_projector.glb \\
    --exhaust-glb .cache/generic/sedan_pbr_test/forma/exhaust_tip.glb
"""
from __future__ import annotations

import argparse
import json
import math
import struct
import sys
from pathlib import Path
from typing import Any

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector


def parse_args() -> argparse.Namespace:
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    p = argparse.ArgumentParser(description="Refina texturas PBR, faróis 3D e escapes CAD de um GLB.")
    p.add_argument("--input", required=True, help="Caminho do GLB de entrada.")
    p.add_argument("--output", required=True, help="Caminho do GLB de saída.")
    p.add_argument("--projector-glb", type=str, default=None, help="GLB do projetor ótico CAD.")
    p.add_argument("--exhaust-glb", type=str, default=None, help="GLB da ponteira de escape CAD.")
    p.add_argument("--render-front", type=str, default=None, help="Opcional: PNG close-up frontal Workbench.")
    p.add_argument("--render-rear", type=str, default=None, help="Opcional: PNG close-up traseiro Workbench.")
    p.add_argument("--render-rear-low", type=str, default=None, help="Opcional: PNG close-up escapes Workbench.")
    return p.parse_args(argv)


def srgb_channel_to_linear(c: float) -> float:
    if c <= 0.04045:
        return c / 12.92
    return ((c + 0.055) / 1.055) ** 2.4


def hex_to_linear_rgba(hex_color: str, alpha: float = 1.0) -> tuple[float, float, float, float]:
    h = hex_color.lstrip("#")
    return (
        srgb_channel_to_linear(int(h[0:2], 16) / 255.0),
        srgb_channel_to_linear(int(h[2:4], 16) / 255.0),
        srgb_channel_to_linear(int(h[4:6], 16) / 255.0),
        alpha,
    )


def hex_to_srgb_rgb(hex_color: str) -> np.ndarray:
    h = hex_color.lstrip("#")
    return np.array(
        [int(h[0:2], 16) / 255.0, int(h[2:4], 16) / 255.0, int(h[4:6], 16) / 255.0],
        dtype=np.float32,
    )


def smoothstep(edge0: float, edge1: float, x: np.ndarray | float) -> np.ndarray:
    arr = np.asarray(x, dtype=np.float32)
    d = edge1 - edge0
    if abs(d) < 1e-6:
        return (arr >= edge0).astype(np.float32)
    t = np.clip((arr - edge0) / d, 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def set_bsdf_input(bsdf: bpy.types.Node, names: tuple[str, ...], value: Any) -> None:
    for name in names:
        sock = bsdf.inputs.get(name)
        if sock is not None:
            sock.default_value = value
            return


def make_pbr_material(
    name: str,
    hex_color: str,
    *,
    metallic: float = 0.0,
    roughness: float = 0.5,
    alpha: float = 1.0,
    specular_ior_level: float | None = None,
    coat_weight: float | None = None,
    coat_roughness: float = 0.08,
    emission_color: str | None = None,
    emission_strength: float = 0.0,
    double_sided: bool = False,
    reuse_existing: bool = True,
) -> bpy.types.Material:
    mat = bpy.data.materials.get(name)
    if mat is not None and reuse_existing:
        return mat
    if mat is None:
        mat = bpy.data.materials.new(name=name)
    mat.use_backface_culling = not double_sided
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    out.location = (300, 0)
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (0, 0)
    set_bsdf_input(bsdf, ("Base Color",), hex_to_linear_rgba(hex_color, 1.0))
    set_bsdf_input(bsdf, ("Metallic",), metallic)
    set_bsdf_input(bsdf, ("Roughness",), roughness)
    set_bsdf_input(bsdf, ("Alpha",), alpha)
    if specular_ior_level is not None:
        set_bsdf_input(bsdf, ("Specular IOR Level", "Specular"), specular_ior_level)
    if coat_weight is not None:
        set_bsdf_input(bsdf, ("Coat Weight", "Clearcoat"), coat_weight)
        set_bsdf_input(bsdf, ("Coat Roughness", "Clearcoat Roughness"), coat_roughness)
    if emission_color is not None and emission_strength > 0.0:
        set_bsdf_input(bsdf, ("Emission Color", "Emission"), hex_to_linear_rgba(emission_color, 1.0))
        set_bsdf_input(bsdf, ("Emission Strength",), emission_strength)
    if alpha < 0.999:
        if hasattr(mat, "blend_method"):
            try:
                mat.blend_method = "BLEND"
            except Exception:
                pass
        if hasattr(mat, "surface_render_method"):
            try:
                mat.surface_render_method = "BLENDED"
            except Exception:
                pass
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def find_body_images(body: bpy.types.Object) -> tuple[bpy.types.Image, bpy.types.Image]:
    img_base = bpy.data.images.get("Image_0")
    img_orm = bpy.data.images.get("Image_1")
    if img_base is not None and img_orm is not None:
        return img_base, img_orm

    for mat in body.data.materials:
        if mat is None or mat.node_tree is None:
            continue
        for node in mat.node_tree.nodes:
            if node.type != "TEX_IMAGE" or node.image is None:
                continue
            cs = node.image.colorspace_settings.name
            if cs == "sRGB" and img_base is None:
                img_base = node.image
            elif cs == "Non-Color" and img_orm is None:
                img_orm = node.image
    if img_base is None or img_orm is None:
        raise RuntimeError(f"Imagens baseColor/ORM não encontradas para {body.name}")
    return img_base, img_orm


def load_image_array(img: bpy.types.Image) -> np.ndarray:
    w, h = int(img.size[0]), int(img.size[1])
    buf = np.empty(w * h * 4, dtype=np.float32)
    img.pixels.foreach_get(buf)
    return buf.reshape((h, w, 4))


def save_image_array(img: bpy.types.Image, arr: np.ndarray) -> None:
    arr_c = np.ascontiguousarray(np.clip(arr, 0.0, 1.0), dtype=np.float32)
    img.pixels.foreach_set(arr_c.ravel())
    img.update()
    img.pack()


def rasterize_tri_indices_and_pos(
    w: int,
    h: int,
    uv_tris: np.ndarray,
    pos_tris: np.ndarray | None = None,
    tri_mask: np.ndarray | None = None,
    pad: float = 0.0,
) -> tuple[np.ndarray, np.ndarray | None]:
    """Rasteriza triângulos UV no espaço de pixels (v=0 -> row=0) com bbox exata.

    Devolve `(mask_bool[H, W], pos_map[H, W, 3] | None)`.
    """
    mask = np.zeros((h, w), dtype=bool)
    pos_map = np.zeros((h, w, 3), dtype=np.float32) if pos_tris is not None else None
    indices = np.nonzero(tri_mask)[0] if tri_mask is not None else np.arange(len(uv_tris))

    # UV tiling defensivo se algum triângulo estiver fora de [0, 1]
    wm1 = float(w - 1)
    hm1 = float(h - 1)
    eps = -0.002 - pad

    for i in indices:
        uv = uv_tris[i]
        u0, v0 = float(uv[0, 0]) * wm1, float(uv[0, 1]) * hm1
        u1, v1 = float(uv[1, 0]) * wm1, float(uv[1, 1]) * hm1
        u2, v2 = float(uv[2, 0]) * wm1, float(uv[2, 1]) * hm1

        denom = (v1 - v2) * (u0 - u2) + (u2 - u1) * (v0 - v2)
        if abs(denom) < 1e-8:
            continue

        x0 = max(0, int(math.floor(min(u0, u1, u2) - (1.0 if pad > 0 else 0.0))))
        x1 = min(w - 1, int(math.ceil(max(u0, u1, u2) + (1.0 if pad > 0 else 0.0))))
        y0 = max(0, int(math.floor(min(v0, v1, v2) - (1.0 if pad > 0 else 0.0))))
        y1 = min(h - 1, int(math.ceil(max(v0, v1, v2) + (1.0 if pad > 0 else 0.0))))
        if x1 < x0 or y1 < y0:
            continue

        xs = np.arange(x0, x1 + 1, dtype=np.float32)[None, :]
        ys = np.arange(y0, y1 + 1, dtype=np.float32)[:, None]

        inv_d = 1.0 / denom
        b0 = ((v1 - v2) * (xs - u2) + (u2 - u1) * (ys - v2)) * inv_d
        b1 = ((v2 - v0) * (xs - u2) + (u0 - u2) * (ys - v2)) * inv_d
        b2 = 1.0 - b0 - b1

        inside = (b0 >= eps) & (b1 >= eps) & (b2 >= eps)
        if not np.any(inside):
            continue

        mask[y0 : y1 + 1, x0 : x1 + 1] |= inside
        if pos_map is not None:
            p = pos_tris[i]
            sub = pos_map[y0 : y1 + 1, x0 : x1 + 1]
            px = b0 * p[0, 0] + b1 * p[1, 0] + b2 * p[2, 0]
            py = b0 * p[0, 1] + b1 * p[1, 1] + b2 * p[2, 1]
            pz = b0 * p[0, 2] + b1 * p[1, 2] + b2 * p[2, 2]
            sub[inside, 0] = px[inside]
            sub[inside, 1] = py[inside]
            sub[inside, 2] = pz[inside]

    return mask, pos_map


def dilate_bool_1px(mask: np.ndarray) -> np.ndarray:
    out = mask.copy()
    out[1:, :] |= mask[:-1, :]
    out[:-1, :] |= mask[1:, :]
    out[:, 1:] |= mask[:, :-1]
    out[:, :-1] |= mask[:, 1:]
    return out


def get_body_triangles(body: bpy.types.Object) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Extrai `(pos_tris[T,3,3], uv_tris[T,3,2], normals[T,3])` em coordenadas de mundo."""
    mesh = body.data
    mesh.calc_loop_triangles()
    mw = body.matrix_world
    rot = mw.to_3x3().normalized()
    uv_layer = mesh.uv_layers.active
    if uv_layer is None:
        raise RuntimeError(f"Malha {body.name} sem camada UV.")
    uv_data = uv_layer.data

    verts_w = np.array([list(mw @ v.co) for v in mesh.vertices], dtype=np.float32)
    n_tris = len(mesh.loop_triangles)
    pos_tris = np.empty((n_tris, 3, 3), dtype=np.float32)
    uv_tris = np.empty((n_tris, 3, 2), dtype=np.float32)
    normals = np.empty((n_tris, 3), dtype=np.float32)

    for i, t in enumerate(mesh.loop_triangles):
        vi = t.vertices
        pos_tris[i, 0] = verts_w[vi[0]]
        pos_tris[i, 1] = verts_w[vi[1]]
        pos_tris[i, 2] = verts_w[vi[2]]
        li = t.loops
        uv0 = uv_data[li[0]].uv
        uv1 = uv_data[li[1]].uv
        uv2 = uv_data[li[2]].uv
        uv_tris[i, 0] = (uv0.x, uv0.y)
        uv_tris[i, 1] = (uv1.x, uv1.y)
        uv_tris[i, 2] = (uv2.x, uv2.y)
        nw = rot @ t.normal
        normals[i] = (nw.x, nw.y, nw.z)

    return pos_tris, uv_tris, normals


def compute_luminance(rgb: np.ndarray) -> np.ndarray:
    return 0.2126 * rgb[..., 0] + 0.7152 * rgb[..., 1] + 0.0722 * rgb[..., 2]


def select_headlight_polygons(
    body: bpy.types.Object,
    px0: np.ndarray,
) -> tuple[list[int], list[int]]:
    """Seleciona apenas as faces da cavidade de cada farol dianteiro, sem chapa branca nem frestas soltas."""
    mesh = body.data
    mw = body.matrix_world
    rot = mw.to_3x3().normalized()
    uv_data = mesh.uv_layers.active.data
    h0, w0, _ = px0.shape
    verts_w = np.array([list(mw @ v.co) for v in mesh.vertices], dtype=np.float32)

    candidates: dict[int, list[tuple[int, tuple[int, ...], np.ndarray, float]]] = {-1: [], 1: []}
    for p in mesh.polygons:
        v_ids = tuple(p.vertices)
        c = verts_w[list(v_ids)].mean(axis=0)
        if c[1] >= -1.68 or not (0.58 <= c[2] <= 0.788) or not (0.34 <= abs(c[0]) <= 0.74):
            continue
        nw = rot @ p.normal
        # Apenas faces orientadas para a frente/fora, evitando a parte interior do capô ou fundo da cava
        if nw.y > -0.15:
            continue
        uvs = np.array([[uv_data[li].uv.x, uv_data[li].uv.y] for li in p.loop_indices], dtype=np.float32)
        uvm = uvs.mean(axis=0)
        ix = int(np.clip((uvm[0] % 1.0) * (w0 - 1), 0, w0 - 1))
        iy = int(np.clip((uvm[1] % 1.0) * (h0 - 1), 0, h0 - 1))
        rgb = px0[iy, ix, :3]
        lum = float(0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2])
        is_orange = (rgb[0] > 0.40) and ((rgb[0] - rgb[2]) > 0.18) and (rgb[1] > 0.12)
        if lum < 0.76 or is_orange:
            side = -1 if c[0] < 0 else 1
            candidates[side].append((p.index, v_ids, c, lum))

    # Manter componentes principais da ótica e descartar micro-frestas isoladas na junção capô/para-lama
    selected: dict[int, list[int]] = {-1: [], 1: []}
    for side in (-1, 1):
        items = candidates[side]
        if not items:
            continue
        v_to_i: dict[int, int] = {}
        parent = list(range(len(items)))

        def find(a: int) -> int:
            while parent[a] != a:
                parent[a] = parent[parent[a]]
                a = parent[a]
            return a

        def union(a: int, b: int) -> None:
            ra, rb = find(a), find(b)
            if ra != rb:
                parent[ra] = rb

        for idx, (_, v_ids, _, _) in enumerate(items):
            for v in v_ids:
                if v in v_to_i:
                    union(idx, v_to_i[v])
                else:
                    v_to_i[v] = idx

        groups: dict[int, list[tuple[int, tuple[int, ...], np.ndarray, float]]] = {}
        for idx, item in enumerate(items):
            groups.setdefault(find(idx), []).append(item)

        # Incluir apenas componentes principais da lente (exclui frestas do capô/para-lama)
        keep_ids: set[int] = set()
        for g in sorted(groups.values(), key=len, reverse=True):
            pts = np.array([it[2] for it in g], dtype=np.float32)
            z_med = float(np.median(pts[:, 2]))
            if len(g) >= 18 and z_med <= 0.768 and float(np.abs(pts[:, 0]).max()) <= 0.72:
                for it in g:
                    keep_ids.add(it[0])

        # Fechar furos internos (manchas brancas de reflexo da IA dentro da cavidade do farol)
        if keep_ids:
            bm_tmp = bmesh.new()
            bm_tmp.from_mesh(mesh)
            bm_tmp.faces.ensure_lookup_table()
            for _ in range(6):
                added: list[int] = []
                for f in bm_tmp.faces:
                    if f.index in keep_ids:
                        continue
                    c = mw @ f.calc_center_median()
                    if c.y >= -1.68 or not (0.58 <= c.z <= 0.785) or (c.x * side <= 0) or not (0.34 <= abs(c.x) <= 0.72):
                        continue
                    nw = rot @ f.normal
                    if nw.y > -0.05:
                        continue
                    adj_sel = sum(
                        1 for e in f.edges
                        if any(lf.index in keep_ids for lf in e.link_faces if lf.index != f.index)
                    )
                    if adj_sel >= 2:
                        added.append(f.index)
                if not added:
                    break
                keep_ids.update(added)
            bm_tmp.free()

        # Fallback: se a conectividade foi excessivamente conservadora, usa todos os candidatos principais
        if len(keep_ids) < 80:
            keep_ids = {it[0] for it in items}

        selected[side] = sorted(keep_ids)

    return selected[-1], selected[1]


def build_headlight_lenses_and_recess(
    body: bpy.types.Object,
    hl_poly_indices_L: list[int],
    hl_poly_indices_R: list[int],
    glass_mat: bpy.types.Material,
) -> tuple[bpy.types.Object, dict[str, Any]]:
    """Cria `Headlight_Lenses` (+0.002 m normal) e recua suavemente o interior da cavidade em +Y."""
    all_hl = sorted(set(hl_poly_indices_L) | set(hl_poly_indices_R))
    if not all_hl:
        raise RuntimeError("Nenhuma face de farol dianteiro selecionada.")

    # Primeiro medir os centros e normais originais antes de recuar a cavidade
    mw = body.matrix_world
    rot = mw.to_3x3().normalized()
    mesh = body.data

    def measure_side(poly_ids: list[int], sign_x: int) -> dict[str, Any]:
        pts = np.array([list(mw @ mesh.polygons[i].center) for i in poly_ids], dtype=np.float32)
        nrms = np.array([list(rot @ mesh.polygons[i].normal) for i in poly_ids], dtype=np.float32)
        # Normaliza eixo X para |x|
        ax = np.abs(pts[:, 0])
        return {
            "sign_x": sign_x,
            "count": len(poly_ids),
            "x_min": float(ax.min()),
            "x_max": float(ax.max()),
            "y_min": float(pts[:, 1].min()),
            "y_max": float(pts[:, 1].max()),
            "z_min": float(pts[:, 2].min()),
            "z_max": float(pts[:, 2].max()),
            "pts": pts,
            "nrms": nrms,
        }

    info_L = measure_side(hl_poly_indices_L, -1)
    info_R = measure_side(hl_poly_indices_R, 1)

    # Duplicar faces originais para Headlight_Lenses usando bmesh
    bm_lens = bmesh.new()
    bm_body = bmesh.new()
    bm_body.from_mesh(mesh)
    bm_body.faces.ensure_lookup_table()
    bm_body.verts.ensure_lookup_table()

    hl_set = set(all_hl)
    hl_faces = [bm_body.faces[i] for i in all_hl]

    # Mapear vértices interiores vs contorno da cavidade (inclui costuras abertas da malha!)
    hl_vert_set = {v.index for f in hl_faces for v in f.verts}
    boundary_verts: set[int] = set()
    for v_idx in hl_vert_set:
        v = bm_body.verts[v_idx]
        if v.is_boundary or any(f.index not in hl_set for f in v.link_faces):
            boundary_verts.add(v_idx)

    interior_verts = hl_vert_set - boundary_verts

    # Calcular distância topológica (em anéis de aresta) ao contorno para transição suave
    dist_rings: dict[int, int] = {v_idx: 0 for v_idx in boundary_verts}
    frontier = list(boundary_verts)
    ring = 0
    while frontier:
        next_frontier: list[int] = []
        ring += 1
        for v_idx in frontier:
            v = bm_body.verts[v_idx]
            for e in v.link_edges:
                other = e.other_vert(v)
                if other.index in hl_vert_set and other.index not in dist_rings:
                    dist_rings[other.index] = ring
                    next_frontier.append(other.index)
        frontier = next_frontier

    # 1) Construir lente transparente (posição original + 0.002 m na normal exterior, sem encolher a curvatura)
    v_map: dict[int, bmesh.types.BMVert] = {}
    for v_idx in sorted(hl_vert_set):
        v = bm_body.verts[v_idx]
        n = v.normal.normalized() if v.normal.length > 1e-6 else Vector((0.0, -1.0, 0.0))
        co = v.co + n * 0.003
        nv = bm_lens.verts.new(co)
        v_map[v_idx] = nv

    bm_lens.verts.ensure_lookup_table()
    for f in hl_faces:
        try:
            nf = bm_lens.faces.new([v_map[v.index] for v in f.verts])
            nf.smooth = True
        except ValueError:
            pass

    lens_mesh = bpy.data.meshes.new("Headlight_Lenses_Mesh")
    bm_lens.to_mesh(lens_mesh)
    bm_lens.free()
    lens_mesh.materials.append(glass_mat)
    for p in lens_mesh.polygons:
        p.use_smooth = True

    lens_obj = bpy.data.objects.new("Headlight_Lenses", lens_mesh)
    lens_obj.matrix_world = body.matrix_world.copy()
    bpy.context.scene.collection.objects.link(lens_obj)

    # 2) Recuar suavemente os vértices interiores da cavidade (+Y + profundidade normal) mantendo contorno fixo
    inv_rot = mw.to_3x3().inverted()
    recess_y_local = inv_rot @ Vector((0.0, 0.022, 0.0))
    moved = 0
    for v_idx in interior_verts:
        d = dist_rings.get(v_idx, 1)
        w = 1.0 if d >= 2 else 0.80
        v = bm_body.verts[v_idx]
        n = v.normal.normalized() if v.normal.length > 1e-6 else Vector((0.0, -1.0, 0.0))
        # Combina +0.022 m em +Y com recuo perpendicular (-normal) para alojar os projetores CAD completos
        v.co += (recess_y_local - n * 0.024) * w
        moved += 1

    bm_body.normal_update()
    bm_body.to_mesh(mesh)
    bm_body.free()
    mesh.update()

    stats = {
        "L": {k: round(v, 4) if isinstance(v, float) else v for k, v in info_L.items() if k not in ("pts", "nrms")},
        "R": {k: round(v, 4) if isinstance(v, float) else v for k, v in info_R.items() if k not in ("pts", "nrms")},
        "lens_verts": len(lens_mesh.vertices),
        "lens_polys": len(lens_mesh.polygons),
        "recessed_interior_verts": moved,
        "boundary_pinned_verts": len(boundary_verts),
    }
    return lens_obj, {"stats": stats, "info_L": info_L, "info_R": info_R}


def import_cad_mesh_template(glb_path: Path, name: str) -> bpy.types.Mesh:
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(glb_path))
    added = [o for o in bpy.data.objects if o not in before]
    meshes = [o for o in added if o.type == "MESH"]
    if not meshes:
        raise RuntimeError(f"Nenhuma malha encontrada em {glb_path}")
    src = meshes[0]
    mesh = src.data.copy()
    mesh.name = name
    # Aplicar qualquer transformação de nó importado
    if src.matrix_world != Matrix.Identity(4):
        mesh.transform(src.matrix_world)
    for o in added:
        bpy.data.objects.remove(o, do_unlink=True)
    return mesh


def build_headlight_optics(
    projector_glb: Path,
    info_L: dict[str, Any],
    info_R: dict[str, Any],
    alloy_mat: bpy.types.Material,
    drl_mat: bpy.types.Material,
    dark_housing_mat: bpy.types.Material,
) -> bpy.types.Object:
    """Cria `Headlight_Optics` com 2 projetores CAD + 1 faixa DRL fina por lado."""
    proj_template = import_cad_mesh_template(projector_glb, "Headlight_Projector_Template")
    proj_template.materials.clear()
    proj_template.materials.append(alloy_mat)        # slot 0: anel exterior / carcaça
    proj_template.materials.append(drl_mat)          # slot 1: cúpula interior LED suave
    proj_template.materials.append(dark_housing_mat) # slot 2: carcaça traseira escura

    for p in proj_template.polygons:
        verts = np.array([list(proj_template.vertices[vi].co) for vi in p.vertices], dtype=np.float32)
        c = verts.mean(axis=0)
        r = float(math.hypot(c[0], c[1]))
        # Cúpula ótica convexa interior (r <= 0.0215 m, z > 0.002 m)
        if r <= 0.0216 and c[2] > 0.002:
            p.material_index = 1
        elif c[2] < 0.004:
            p.material_index = 2
        else:
            p.material_index = 0
        p.use_smooth = True

    bm_out = bmesh.new()
    # Slots de material no objeto final: 0=Alloy_Satin, 1=DRL_LED, 2=Headlight_Housing_Dark
    def append_mesh_transformed(src_mesh: bpy.types.Mesh, mat_xform: Matrix) -> None:
        tmp = bmesh.new()
        tmp.from_mesh(src_mesh)
        bmesh.ops.transform(tmp, matrix=mat_xform, verts=tmp.verts)
        # Copia para bm_out preservando material_index
        vert_lookup = [bm_out.verts.new(v.co) for v in tmp.verts]
        for f in tmp.faces:
            try:
                nf = bm_out.faces.new([vert_lookup[v.index] for v in f.verts])
                nf.material_index = f.material_index
                nf.smooth = f.smooth
            except ValueError:
                pass
        tmp.free()

    # Adicionar 2 projetores + 1 faixa DRL em cada lado
    def sample_cavity_surface(info: dict[str, Any], target_ax: float) -> tuple[Vector, Vector, float, float]:
        pts = info["pts"]
        nrms = info["nrms"]
        ax = np.abs(pts[:, 0])
        band = np.abs(ax - target_ax) <= 0.048
        if int(band.sum()) < 3:
            band = np.argsort(np.abs(ax - target_ax))[:6]
        sub_pts = pts[band]
        sub_nrms = nrms[band]
        z_min = float(sub_pts[:, 2].min())
        z_max = float(sub_pts[:, 2].max())
        # Centro Y/Z da lente original nesta faixa |x|
        center = Vector((
            info["sign_x"] * target_ax,
            float(np.median(sub_pts[:, 1])),
            float(0.5 * (z_min + z_max)),
        ))
        n = Vector(sub_nrms.mean(axis=0))
        if n.length < 1e-6:
            n = Vector((info["sign_x"] * 0.375, -0.927, 0.0))
        n.normalize()
        return center, n, z_min, z_max

    for info in (info_L, info_R):
        sx = int(info["sign_x"])
        # Orientação: eixo +Z local -> -Y frontal, inclinado ~22° para fora (±X)
        yaw = sx * math.radians(22.0)
        rot_mat = Matrix.Rotation(yaw, 4, "Z") @ Matrix.Rotation(math.pi / 2.0, 4, "X")
        fwd = (rot_mat @ Vector((0.0, 0.0, 1.0))).normalized()

        # 2 projetores dentro da faixa real |x| (evitando extremos muito estreitos da ponta da lente)
        ax_targets = (0.475, 0.585)
        scales = (0.82, 0.86)
        for ax_t, sc in zip(ax_targets, scales):
            center, cav_n, z_min, z_max = sample_cavity_surface(info, ax_t)
            # Ajustar ligeiramente em altura para centrar entre brow e base da cavidade
            span_z = max(z_max - z_min, 0.07)
            center.z = z_min + 0.52 * span_z
            # Orientar levemente seguindo a curvatura do para-lama (entre 22° e a normal real horizontal)
            n_horiz = Vector((cav_n.x, cav_n.y, 0.0))
            if n_horiz.length > 1e-4:
                n_horiz.normalize()
                # Mistura 65% fwd (22°) + 35% normal horizontal para acompanhar o contorno sem sair da lente
                aim_h = (fwd * 0.65 + n_horiz * 0.35).normalized()
                local_yaw = math.atan2(aim_h.x, -aim_h.y)
                p_rot = Matrix.Rotation(local_yaw, 4, "Z") @ Matrix.Rotation(math.pi / 2.0, 4, "X")
            else:
                aim_h = fwd
                p_rot = rot_mat
            # Anel frontal (local=+0.0175*sc) recuado ~10 mm atrás da lente e bem à frente do fundo recuado
            front_offset = 0.0175 * sc
            pos = center - aim_h * (front_offset + 0.010)
            xform = Matrix.Translation(pos) @ p_rot @ Matrix.Scale(sc, 4)
            append_mesh_transformed(proj_template, xform)

        # 1 faixa DRL geométrica fina (0.006 m largura × 0.005 m espessura) a seguir o bordo inferior/interior
        drl_xs = np.linspace(0.390, 0.650, 16)
        spine: list[Vector] = []
        for ax_t in drl_xs:
            pts = info["pts"]
            band = np.abs(np.abs(pts[:, 0]) - ax_t) <= 0.032
            if not np.any(band):
                continue
            sub = pts[band]
            z_lo = float(np.percentile(sub[:, 2], 18))
            y_lo = float(np.median(sub[:, 1]))
            # Recuada atrás da lente e bem à frente do fundo recuado para visibilidade limpa
            p = Vector((sx * float(ax_t), y_lo + 0.008, z_lo + 0.012))
            spine.append(p)

        if len(spine) >= 3:
            # Suavização Laplaciana limpa da curva DRL (4 passagens, extremos fixos)
            sm_spine = [p.copy() for p in spine]
            for _ in range(4):
                nxt = [sm_spine[0]]
                for i in range(1, len(sm_spine) - 1):
                    nxt.append(sm_spine[i - 1] * 0.25 + sm_spine[i] * 0.5 + sm_spine[i + 1] * 0.25)
                nxt.append(sm_spine[-1])
                sm_spine = nxt

            # Secção retangular chanfrada (largura vertical 0.006 m, espessura 0.005 m)
            half_h = 0.0029
            half_d = 0.0025
            depth_dir = Vector((-sx * 0.35, 0.93, 0.0)).normalized()
            rings: list[list[bmesh.types.BMVert]] = []
            for p in sm_spine:
                up = Vector((0.0, 0.0, 1.0))
                ring_v = [
                    bm_out.verts.new(p - depth_dir * half_d - up * half_h),
                    bm_out.verts.new(p + depth_dir * half_d - up * half_h),
                    bm_out.verts.new(p + depth_dir * half_d + up * half_h),
                    bm_out.verts.new(p - depth_dir * half_d + up * half_h),
                ]
                rings.append(ring_v)

            for i in range(len(rings) - 1):
                r0, r1 = rings[i], rings[i + 1]
                for k in range(4):
                    kn = (k + 1) % 4
                    f = bm_out.faces.new((r0[k], r0[kn], r1[kn], r1[k]))
                    f.material_index = 1
                    f.smooth = True
            # Tampas
            f_start = bm_out.faces.new((rings[0][3], rings[0][2], rings[0][1], rings[0][0]))
            f_start.material_index = 1
            f_end = bm_out.faces.new((rings[-1][0], rings[-1][1], rings[-1][2], rings[-1][3]))
            f_end.material_index = 1

    bpy.data.meshes.remove(proj_template)

    out_mesh = bpy.data.meshes.new("Headlight_Optics_Mesh")
    bm_out.normal_update()
    bm_out.to_mesh(out_mesh)
    bm_out.free()
    out_mesh.materials.append(alloy_mat)
    out_mesh.materials.append(drl_mat)
    out_mesh.materials.append(dark_housing_mat)

    obj = bpy.data.objects.new("Headlight_Optics", out_mesh)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def recess_exhaust_openings(body: bpy.types.Object, positions: tuple[Vector, ...]) -> int:
    """Recua ligeiramente a saliência escura dentro de cada abertura de escape para o tubo ficar limpo e oco."""
    mesh = body.data
    mw = body.matrix_world
    inv_rot = mw.to_3x3().inverted()
    bm = bmesh.new()
    bm.from_mesh(mesh)
    recessed = 0
    for v in bm.verts:
        p = mw @ v.co
        if p.y < 2.18:
            continue
        for center in positions:
            r = math.hypot(p.x - center.x, p.z - center.z)
            if r < 0.052:
                # Falloff suave entre r=0.038 (recuo máximo) e r=0.052 (fixo no bordo do para-choques)
                t = max(0.0, min(1.0, (0.052 - r) / (0.052 - 0.038)))
                w = t * t * (3.0 - 2.0 * t)
                v.co += inv_rot @ Vector((0.0, -0.050 * w, 0.0))
                recessed += 1
                break
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    return recessed


def build_exhaust_tips(
    exhaust_glb: Path,
    alloy_mat: bpy.types.Material,
    inner_dark_mat: bpy.types.Material,
) -> tuple[bpy.types.Object, tuple[Vector, ...]]:
    """Cria `Exhaust_Tips` simetricamente em (±0.426, 2.270, 0.336), apontando para +Y."""
    tip_template = import_cad_mesh_template(exhaust_glb, "Exhaust_Tip_Template")
    tip_template.materials.clear()
    tip_template.materials.append(alloy_mat)

    bm_out = bmesh.new()
    # Local +Z -> World +Y (saída traseira), Local +Y (aresta longa do slash-cut) -> World +Z (cima), det=+1
    rot_mat = Matrix.Rotation(math.pi, 4, "Z") @ Matrix.Rotation(math.pi / 2.0, 4, "X")
    scale_mat = Matrix.Diagonal((1.18, 1.18, 1.0, 1.0))

    positions = (
        Vector((-0.426, 2.270, 0.336)),
        Vector((+0.426, 2.270, 0.336)),
    )

    for pos in positions:
        xform = Matrix.Translation(pos) @ rot_mat @ scale_mat
        tmp = bmesh.new()
        tmp.from_mesh(tip_template)
        bmesh.ops.transform(tmp, matrix=xform, verts=tmp.verts)
        v_lookup = [bm_out.verts.new(v.co) for v in tmp.verts]
        for f in tmp.faces:
            try:
                nf = bm_out.faces.new([v_lookup[v.index] for v in f.verts])
                nf.material_index = 0
                nf.smooth = True
            except ValueError:
                pass
        tmp.free()

        # Tampa interior escura (#0b0d10) dentro do tubo para profundidade real e vedar o fundo
        cap_r = 0.0385 * 1.18
        cap_z_local = -0.008
        segs = 32
        ring_v = []
        for s in range(segs):
            ang = 2.0 * math.pi * s / segs
            p_loc = Vector((cap_r * math.cos(ang), cap_r * math.sin(ang), cap_z_local))
            ring_v.append(bm_out.verts.new(xform @ p_loc))
        f_cap = bm_out.faces.new(ring_v)
        f_cap.material_index = 1
        f_cap.smooth = False

    bpy.data.meshes.remove(tip_template)

    out_mesh = bpy.data.meshes.new("Exhaust_Tips_Mesh")
    bm_out.normal_update()
    bm_out.to_mesh(out_mesh)
    bm_out.free()
    out_mesh.materials.append(alloy_mat)
    out_mesh.materials.append(inner_dark_mat)

    obj = bpy.data.objects.new("Exhaust_Tips", out_mesh)
    bpy.context.scene.collection.objects.link(obj)
    return obj, positions


def refine_textures(
    body: bpy.types.Object,
    hl_poly_indices_L: list[int],
    hl_poly_indices_R: list[int],
) -> dict[str, Any]:
    """Aplica edições cirúrgicas a Image_0 e Image_1 sobre os triângulos UV de Car_Body."""
    img0, img1 = find_body_images(body)
    px0 = load_image_array(img0)
    px1 = load_image_array(img1)
    h, w, _ = px0.shape
    if px1.shape[0] != h or px1.shape[1] != w:
        raise RuntimeError(f"Tamanhos incompatíveis: Image_0={px0.shape}, Image_1={px1.shape}")

    pos_tris, uv_tris, _ = get_body_triangles(body)
    centers = pos_tris.mean(axis=1)
    cx, cy, cz = centers[:, 0], centers[:, 1], centers[:, 2]

    # Rasterizar mapa completo de cobertura + posição 3D de Car_Body (apenas pixels do carro)
    body_mask, body_pos = rasterize_tri_indices_and_pos(w, h, uv_tris, pos_tris)
    wx = body_pos[..., 0]
    wy = body_pos[..., 1]
    wz = body_pos[..., 2]

    lum0 = compute_luminance(px0[..., :3])
    sat0 = px0[..., :3].max(axis=-1) - px0[..., :3].min(axis=-1)
    red_dom = px0[..., 0] - px0[..., 1]

    # ------------------------------------------------------------------
    # A. Limpeza do emblema traseiro e vestígios de lettering
    # ------------------------------------------------------------------
    trunk_clean_mask = (
        body_mask
        & (wy > 2.15)
        & (np.abs(wx) < 0.25)
        & (wz >= 1.02)
        & (wz <= 1.09)
    )
    if np.any(trunk_clean_mask):
        trunk_rgb_med = np.median(px0[trunk_clean_mask, :3], axis=0).astype(np.float32)
        trunk_rough_med = float(np.median(px1[trunk_clean_mask, 1]))
    else:
        trunk_rgb_med = np.array([0.843, 0.824, 0.796], dtype=np.float32)
        trunk_rough_med = 0.68

    # Zona 1: emblema central (y > 2.15, |x| < 0.14, z in [0.91, 1.03])
    z1_box = body_mask & (wy > 2.15) & (np.abs(wx) < 0.14) & (wz >= 0.91) & (wz <= 1.03)
    # Feather suave nas bordas para zero costura
    z1_feath = (
        smoothstep(0.14, 0.115, np.abs(wx))
        * smoothstep(0.91, 0.928, wz)
        * smoothstep(1.03, 1.012, wz)
        * smoothstep(2.15, 2.18, wy)
    )
    # Mistura local limpa: prioriza o branco-pérola da tampa da bagageira (evita mancha cinza/escura)
    z1_dark_w = smoothstep(0.88, 0.76, lum0) * z1_feath
    # Também força remoção de qualquer núcleo claramente escuro/cinzento do emblema
    z1_apply = z1_box & (lum0 < 0.88)
    z1_w = np.where(z1_apply, np.clip(z1_dark_w + 0.15 * z1_feath, 0.0, 1.0), 0.0)
    z1_core = z1_box & (lum0 < 0.74) & (z1_feath > 0.35)
    z1_w = np.where(z1_core, np.maximum(z1_w, z1_feath), z1_w)

    # Leve variação natural da pintura preservando micro-gradiente (evita aspecto plástico chapado)
    px0[..., :3] = px0[..., :3] * (1.0 - z1_w[..., None]) + trunk_rgb_med[None, None, :] * z1_w[..., None]
    px1[..., 1] = px1[..., 1] * (1.0 - z1_w) + trunk_rough_med * z1_w

    # Zona 2: lettering sob farolins (y > 2.02, |x| in [0.22, 0.58], z in [0.68, 0.80])
    # Excluir pixels vermelhos do bordo inferior do farolim!
    z2_box = (
        body_mask
        & (wy > 2.02)
        & (np.abs(wx) >= 0.22)
        & (np.abs(wx) <= 0.58)
        & (wz >= 0.68)
        & (wz <= 0.80)
        & (red_dom <= 0.14)
    )
    # Usar mediana dos pixels limpos da própria zona (evita mancha mais escura onde o para-choques é mais claro)
    z2_clean_local = z2_box & (lum0 >= 0.86) & (sat0 < 0.12)
    if int(z2_clean_local.sum()) >= 50:
        z2_rgb_fill = np.median(px0[z2_clean_local, :3], axis=0).astype(np.float32)
        z2_rough_fill = float(np.median(px1[z2_clean_local, 1]))
    else:
        z2_rgb_fill = trunk_rgb_med
        z2_rough_fill = trunk_rough_med

    z2_feath = (
        smoothstep(0.22, 0.245, np.abs(wx))
        * smoothstep(0.58, 0.555, np.abs(wx))
        * smoothstep(0.68, 0.70, wz)
        * smoothstep(0.80, 0.782, wz)
        * smoothstep(2.02, 2.06, wy)
    )
    z2_dark_w = smoothstep(0.88, 0.78, lum0) * z2_feath
    z2_apply = z2_box & (lum0 < 0.88)
    z2_w = np.where(z2_apply, np.clip(z2_dark_w + 0.12 * z2_feath, 0.0, 1.0), 0.0)
    z2_core = z2_box & (lum0 < 0.78) & (z2_feath > 0.35)
    z2_w = np.where(z2_core, np.maximum(z2_w, z2_feath), z2_w)

    px0[..., :3] = px0[..., :3] * (1.0 - z2_w[..., None]) + z2_rgb_fill[None, None, :] * z2_w[..., None]
    px1[..., 1] = px1[..., 1] * (1.0 - z2_w) + z2_rough_fill * z2_w

    # Recalcular luminância/saturação após limpeza para calibração ORM consistente
    lum_clean = compute_luminance(px0[..., :3])
    sat_clean = px0[..., :3].max(axis=-1) - px0[..., :3].min(axis=-1)
    red_clean = px0[..., 0] - px0[..., 1]

    # ------------------------------------------------------------------
    # B. Calibrar Image_1 (G=Roughness, B=Metallic) globalmente em Car_Body
    # ------------------------------------------------------------------
    # Máscara das cavidades de farol dianteiro (para não afetar como pintura branca)
    mesh = body.data
    hl_poly_set = set(hl_poly_indices_L) | set(hl_poly_indices_R)
    tri_hl_mask = np.array([t.polygon_index in hl_poly_set for t in mesh.loop_triangles], dtype=bool)
    hl_uv_mask, _ = rasterize_tri_indices_and_pos(w, h, uv_tris, None, tri_mask=tri_hl_mask, pad=0.0)

    # Farolins traseiros
    tail_zone = (
        body_mask
        & (wy > 1.80)
        & (wz >= 0.77)
        & (wz <= 0.98)
        & (np.abs(wx) >= 0.24)
        & (np.abs(wx) <= 0.68)
    )
    tail_w = np.where(tail_zone, smoothstep(0.12, 0.20, red_clean), 0.0)
    tail_mask = tail_w > 0.02

    # Pintura branco-pérola: lum > 0.72, max-min < 0.12, fora dos farolins e cavidades de farol
    paint_w = smoothstep(0.70, 0.78, lum_clean) * smoothstep(0.14, 0.08, sat_clean)
    paint_w = np.where(body_mask & (~tail_mask) & (~hl_uv_mask), paint_w, 0.0)
    # Baixar suavemente G_rough (~0.61 -> 0.34), sem tornar ainda mais ásperas zonas já brilhantes
    target_paint_rough = np.minimum(px1[..., 1], 0.34)
    px1[..., 1] = px1[..., 1] * (1.0 - paint_w) + target_paint_rough * paint_w

    # Vidros escuros: z > 0.85, lum < 0.18, max-min < 0.10
    glass_w = smoothstep(0.20, 0.13, lum_clean) * smoothstep(0.12, 0.07, sat_clean)
    glass_w = np.where(body_mask & (wz > 0.85) & (~tail_mask), glass_w, 0.0)
    target_glass_rough = np.minimum(px1[..., 1], 0.06)
    px1[..., 1] = px1[..., 1] * (1.0 - glass_w) + target_glass_rough * glass_w

    # Farolins traseiros: G_rough = 0.06, B_metal = 0.04, aprofundar rubi acrílico em Image_0
    px1[..., 1] = px1[..., 1] * (1.0 - tail_w) + 0.06 * tail_w
    px1[..., 2] = px1[..., 2] * (1.0 - tail_w) + 0.04 * tail_w
    ruby = px0[..., :3].copy()
    ruby[..., 0] = np.clip(ruby[..., 0] * 0.88, 0.0, 1.0)
    ruby[..., 1] = np.clip(ruby[..., 1] * 0.52, 0.0, 1.0)
    ruby[..., 2] = np.clip(ruby[..., 2] * 0.60, 0.0, 1.0)
    px0[..., :3] = px0[..., :3] * (1.0 - tail_w[..., None]) + ruby * tail_w[..., None]

    # ------------------------------------------------------------------
    # C. Interior das cavidades dos faróis -> antracite técnico #12151b
    # ------------------------------------------------------------------
    hl_fill_mask = dilate_bool_1px(hl_uv_mask) & body_mask
    # Não sobrepor chapa branco-pérola fora da máscara exata
    hl_safe_mask = hl_uv_mask | (hl_fill_mask & (lum_clean < 0.72))
    anthracite = hex_to_srgb_rgb("#12151b")
    px0[hl_safe_mask, 0] = anthracite[0]
    px0[hl_safe_mask, 1] = anthracite[1]
    px0[hl_safe_mask, 2] = anthracite[2]
    px1[hl_safe_mask, 1] = 0.26
    px1[hl_safe_mask, 2] = 0.16

    save_image_array(img0, px0)
    save_image_array(img1, px1)

    return {
        "image_0_name": img0.name,
        "image_1_name": img1.name,
        "resolution": [w, h],
        "trunk_rgb_med_srgb": [round(float(v), 4) for v in trunk_rgb_med],
        "trunk_rough_med": round(trunk_rough_med, 4),
        "zone2_rgb_fill_srgb": [round(float(v), 4) for v in z2_rgb_fill],
        "zone1_pixels_edited": int((z1_w > 0.05).sum()),
        "zone2_pixels_edited": int((z2_w > 0.05).sum()),
        "paint_pixels_calibrated": int((paint_w > 0.5).sum()),
        "glass_pixels_calibrated": int((glass_w > 0.5).sum()),
        "taillight_pixels_calibrated": int((tail_w > 0.5).sum()),
        "headlight_cavity_pixels_painted": int(hl_safe_mask.sum()),
    }


def object_bounds_world(obj: bpy.types.Object) -> tuple[Vector, Vector]:
    pts = [obj.matrix_world @ Vector(c) for c in obj.bound_box]
    mn = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    mx = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    return mn, mx


def mesh_stats_evaluated(obj: bpy.types.Object) -> tuple[int, int]:
    depsgraph = bpy.context.evaluated_depsgraph_get()
    eval_obj = obj.evaluated_get(depsgraph)
    eval_mesh = eval_obj.to_mesh()
    eval_mesh.calc_loop_triangles()
    verts = len(eval_mesh.vertices)
    tris = len(eval_mesh.loop_triangles)
    eval_obj.to_mesh_clear()
    return verts, tris


def export_glb(path: Path, objects: list[bpy.types.Object]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]

    kwargs: dict[str, Any] = dict(
        filepath=str(path),
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_normals=True,
        export_texcoords=True,
        export_materials="EXPORT",
        export_image_format="WEBP",
        export_image_quality=88,
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
    )
    try:
        bpy.ops.export_scene.gltf(**kwargs)
    except TypeError as exc:
        print(f"[refine] aviso: export_image_quality não suportado ({exc}); a repetir sem ele")
        kwargs.pop("export_image_quality", None)
        bpy.ops.export_scene.gltf(**kwargs)


def inspect_glb_manifest(path: Path) -> dict[str, Any]:
    raw = path.read_bytes()
    magic, version, _ = struct.unpack_from("<III", raw, 0)
    if magic != 0x46546C67:
        raise RuntimeError(f"GLB inválido: magic={hex(magic)}")
    chunk_len, chunk_type = struct.unpack_from("<II", raw, 12)
    if chunk_type != 0x4E4F534A:
        raise RuntimeError("Primeiro chunk do GLB não é JSON.")
    gltf = json.loads(raw[20 : 20 + chunk_len].decode("utf-8"))

    buffer_views = gltf.get("bufferViews", [])
    images_info = []
    for img in gltf.get("images", []):
        bv_idx = img.get("bufferView")
        byte_len = buffer_views[bv_idx]["byteLength"] if bv_idx is not None and bv_idx < len(buffer_views) else None
        images_info.append(
            {
                "name": img.get("name"),
                "mimeType": img.get("mimeType"),
                "byteLength": byte_len,
            }
        )

    return {
        "gltf_version": version,
        "extensions_used": gltf.get("extensionsUsed", []),
        "materials": [
            {
                "name": m.get("name"),
                "alphaMode": m.get("alphaMode"),
                "doubleSided": bool(m.get("doubleSided", False)),
            }
            for m in gltf.get("materials", [])
        ],
        "images": images_info,
    }


def render_workbench(path: Path, eye: tuple[float, float, float], target: tuple[float, float, float], lens: float = 52.0) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    scene = bpy.context.scene
    cam_data = bpy.data.cameras.new("DiagCam")
    cam_data.lens = lens
    cam_data.clip_start = 0.05
    cam_data.clip_end = 100.0
    cam_obj = bpy.data.objects.new("DiagCam", cam_data)
    scene.collection.objects.link(cam_obj)
    cam_obj.location = Vector(eye)
    direction = Vector(target) - cam_obj.location
    cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam_obj

    scene.render.engine = "BLENDER_WORKBENCH"
    scene.display.shading.light = "STUDIO"
    scene.display.shading.color_type = "TEXTURE"
    scene.display.shading.show_backface_culling = False
    scene.render.resolution_x = 1280
    scene.render.resolution_y = 720
    scene.render.image_settings.file_format = "PNG"
    scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)

    bpy.data.objects.remove(cam_obj, do_unlink=True)
    bpy.data.cameras.remove(cam_data)


def main() -> None:
    args = parse_args()
    input_path = Path(args.input).resolve()
    output_path = Path(args.output).resolve()
    forma_dir = input_path.parent / "forma"
    projector_glb = Path(args.projector_glb).resolve() if args.projector_glb else (forma_dir / "headlight_projector.glb")
    exhaust_glb = Path(args.exhaust_glb).resolve() if args.exhaust_glb else (forma_dir / "exhaust_tip.glb")

    for p in (input_path, projector_glb, exhaust_glb):
        if not p.is_file():
            raise FileNotFoundError(f"Ficheiro não encontrado: {p}")

    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(input_path))

    body = bpy.data.objects.get("Car_Body")
    if body is None or body.type != "MESH":
        raise RuntimeError("Objeto Car_Body não encontrado no GLB de entrada.")

    # Selecionar faces das cavidades de faróis com base na textura original ANTES de editar Image_0
    img0, _ = find_body_images(body)
    px0_orig = load_image_array(img0)
    hl_L, hl_R = select_headlight_polygons(body, px0_orig)

    # 1) Edição cirúrgica de Image_0 e Image_1 (emblema, lettering, ORM global e cavidades antracite)
    tex_stats = refine_textures(body, hl_L, hl_R)

    # 2) Materiais reutilizáveis (reaproveita Alloy_Satin se já existir das rodas)
    alloy_mat = make_pbr_material(
        "Alloy_Satin",
        "#eef2f7",
        metallic=0.55,
        roughness=0.24,
        coat_weight=0.35,
        coat_roughness=0.10,
        reuse_existing=True,
    )
    glass_mat = make_pbr_material(
        "Headlight_Glass",
        "#eef5ff",
        metallic=0.05,
        roughness=0.04,
        alpha=0.22,
        coat_weight=1.0,
        coat_roughness=0.03,
        double_sided=True,
        reuse_existing=False,
    )
    drl_mat = make_pbr_material(
        "DRL_LED",
        "#f4f8ff",
        metallic=0.0,
        roughness=0.12,
        emission_color="#eef5ff",
        emission_strength=0.65,
        double_sided=False,
        reuse_existing=False,
    )
    hl_housing_mat = make_pbr_material(
        "Headlight_Housing_Dark",
        "#12151b",
        metallic=0.35,
        roughness=0.28,
        double_sided=False,
        reuse_existing=False,
    )
    exhaust_inner_mat = make_pbr_material(
        "Exhaust_Inner",
        "#0b0d10",
        metallic=0.05,
        roughness=0.92,
        double_sided=True,
        reuse_existing=False,
    )

    # 3) Faróis 3D reais: lente transparente + cavidade recuada + projetores CAD + DRL
    hl_lenses, hl_data = build_headlight_lenses_and_recess(body, hl_L, hl_R, glass_mat)
    hl_optics = build_headlight_optics(
        projector_glb,
        hl_data["info_L"],
        hl_data["info_R"],
        alloy_mat,
        drl_mat,
        hl_housing_mat,
    )

    # 4) Ponteiras de escape CAD traseiras (+ recuo suave da saliência escura dentro do tubo)
    exhaust_tips, exhaust_positions = build_exhaust_tips(exhaust_glb, alloy_mat, exhaust_inner_mat)
    exhaust_recessed = recess_exhaust_openings(body, exhaust_positions)

    # 5) Exportar todos os objetos de malha
    export_objs = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    export_glb(output_path, export_objs)

    # Métricas finais
    bpy.context.view_layer.update()
    global_mn = Vector((1e9, 1e9, 1e9))
    global_mx = Vector((-1e9, -1e9, -1e9))
    objects_report: list[dict[str, Any]] = []
    for o in sorted(export_objs, key=lambda x: x.name):
        mn, mx = object_bounds_world(o)
        global_mn = Vector((min(global_mn.x, mn.x), min(global_mn.y, mn.y), min(global_mn.z, mn.z)))
        global_mx = Vector((max(global_mx.x, mx.x), max(global_mx.y, mx.y), max(global_mx.z, mx.z)))
        verts, tris = mesh_stats_evaluated(o)
        objects_report.append(
            {
                "name": o.name,
                "verts": verts,
                "tris": tris,
                "mn": [round(mn.x, 4), round(mn.y, 4), round(mn.z, 4)],
                "mx": [round(mx.x, 4), round(mx.y, 4), round(mx.z, 4)],
            }
        )

    size_bytes = output_path.stat().st_size
    report = {
        "input": str(input_path),
        "output": str(output_path),
        "size_bytes": size_bytes,
        "size_mb": round(size_bytes / (1024.0 * 1024.0), 3),
        "mn": [round(global_mn.x, 6), round(global_mn.y, 6), round(global_mn.z, 6)],
        "mx": [round(global_mx.x, 6), round(global_mx.y, 6), round(global_mx.z, 6)],
        "objects": objects_report,
        "textures": tex_stats,
        "headlights": hl_data["stats"],
        "exhaust_recessed_verts": exhaust_recessed,
        "glb": inspect_glb_manifest(output_path),
    }

    # Renders de diagnóstico Workbench opcionais
    if args.render_front:
        render_workbench(Path(args.render_front).resolve(), (-1.15, -3.55, 0.92), (-0.15, -1.95, 0.64), lens=52.0)
    if args.render_rear:
        render_workbench(Path(args.render_rear).resolve(), (0.75, 3.65, 0.96), (0.0, 2.20, 0.68), lens=52.0)
    if args.render_rear_low:
        render_workbench(Path(args.render_rear_low).resolve(), (0.55, 3.55, 0.42), (0.0, 2.25, 0.36), lens=50.0)

    print("REFINE_REPORT_JSON=" + json.dumps(report, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
