"""Substitui as 4 rodas de um GLB de carro por cavas escuras e rodas CAD paramétricas.

Fluxo (Blender 5.3):
  1. Importa o GLB preservando materiais e UVs originais; junta a carroçaria como `Car_Body`.
  2. Deteta eixos (`y_front`, `y_rear`), limites laterais (`x_outer`, `x_min_wheel`) e
     opcionalmente o raio da roda (`--wheel-radius 0`).
  3. Remove as faces das 4 rodas antigas via `bmesh` sem recriar UVs nem re-normalizar o corpo.
  4. Cria um objeto `Wheel_Wells` com cavas cilíndricas escuras recuadas (`#0f1115`).
  5. Gera 4 rodas CAD independentes (`Wheel_FL`, `Wheel_FR`, `Wheel_RL`, `Wheel_RR`) com
     pneu sulcado, jante de raios duplos em Y, barril escuro, cubo + 5 parafusos, disco e
     pinça de travão (virada para o centro do carro).
  6. Exporta o GLB com Draco nível 6 e imagens WebP (q=88) e imprime JSON de métricas.

Exemplo:
  blender -b --factory-startup --python scripts/car_3d_replace_wheels.py -- \\
    --input in.glb --output out.glb --wheel-radius 0.338 --tire-width 0.232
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
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

_SCRIPT_DIR = Path(__file__).resolve().parent
if str(_SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(_SCRIPT_DIR))
from car_3d_wheel_radius_detect import Point3, clamp_radius, estimate_corner_tire_radius  # noqa: E402


def parse_args() -> argparse.Namespace:
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    p = argparse.ArgumentParser(description="Substitui rodas de um GLB por rodas CAD paramétricas.")
    p.add_argument("--input", required=True, help="Caminho do GLB de entrada.")
    p.add_argument("--output", required=True, help="Caminho do GLB de saída.")
    p.add_argument("--wheel-radius", type=float, default=0.0, help="Raio exterior do pneu em m (0 = autodetect).")
    p.add_argument("--tire-width", type=float, default=0.235, help="Largura total do pneu em m.")
    p.add_argument("--wheel-inset", type=float, default=0.006, help="Recuo da face exterior da roda face a x_outer em m.")
    p.add_argument("--spokes", type=int, default=5, help="Número de pares de raios duplos em Y.")
    p.add_argument("--segments", type=int, default=48, help="Segmentos de revolução do pneu e aros.")
    p.add_argument(
        "--forma-parts-dir",
        type=str,
        default=None,
        help="Pasta opcional com rim_face.glb, brake_disc.glb e brake_caliper.glb gerados por forma-3d.",
    )
    p.add_argument(
        "--rim-two-tone",
        action="store_true",
        help="Atribui acabamento two-tone (face maquinada clara + barril/flancos grafite escuro) à jante forma-3d.",
    )
    return p.parse_args(argv)


def srgb_channel_to_linear(c: float) -> float:
    if c <= 0.04045:
        return c / 12.92
    return ((c + 0.055) / 1.055) ** 2.4


def hex_to_linear_rgba(hex_color: str, alpha: float = 1.0) -> tuple[float, float, float, float]:
    h = hex_color.lstrip("#")
    if len(h) != 6:
        raise ValueError(f"Cor hex inválida: {hex_color}")
    r = srgb_channel_to_linear(int(h[0:2], 16) / 255.0)
    g = srgb_channel_to_linear(int(h[2:4], 16) / 255.0)
    b = srgb_channel_to_linear(int(h[4:6], 16) / 255.0)
    return (r, g, b, alpha)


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
    specular_ior_level: float | None = None,
    coat_weight: float | None = None,
    coat_roughness: float = 0.12,
    double_sided: bool = False,
) -> bpy.types.Material:
    mat = bpy.data.materials.get(name)
    if mat is None:
        mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    mat.use_backface_culling = not double_sided
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    out.location = (300, 0)
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (0, 0)
    set_bsdf_input(bsdf, ("Base Color",), hex_to_linear_rgba(hex_color))
    set_bsdf_input(bsdf, ("Metallic",), metallic)
    set_bsdf_input(bsdf, ("Roughness",), roughness)
    if specular_ior_level is not None:
        set_bsdf_input(bsdf, ("Specular IOR Level", "Specular"), specular_ior_level)
    if coat_weight is not None:
        set_bsdf_input(bsdf, ("Coat Weight", "Clearcoat"), coat_weight)
        set_bsdf_input(bsdf, ("Coat Roughness", "Clearcoat Roughness"), coat_roughness)
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def clear_scene() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)


def import_body_glb(path: Path) -> bpy.types.Object:
    bpy.ops.import_scene.gltf(filepath=str(path))
    meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    if not meshes:
        raise RuntimeError(f"Nenhuma malha encontrada em {path}")

    # Remove empties ou outros objetos auxiliares sem afetar as malhas.
    bpy.ops.object.select_all(action="DESELECT")
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    if len(meshes) > 1:
        bpy.ops.object.join()
    body = bpy.context.view_layer.objects.active
    body.name = "Car_Body"
    body.data.name = "Car_Body_Mesh"
    body.rotation_mode = "XYZ"
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    # Limpar objetos não-mesh importados (e.g. empties/cameras/lights).
    for o in list(bpy.context.scene.objects):
        if o != body:
            bpy.data.objects.remove(o, do_unlink=True)
    return body


def kmeans_1d_two(values: list[float], iters: int = 30) -> tuple[float, float]:
    if not values:
        raise RuntimeError("Sem vértices de contacto (z <= 0.05) para detetar eixos.")
    c0 = min(values)
    c1 = max(values)
    if abs(c1 - c0) < 1e-6:
        raise RuntimeError("Vértices de contacto não formam dois eixos distintos.")
    for _ in range(iters):
        g0: list[float] = []
        g1: list[float] = []
        for v in values:
            if abs(v - c0) <= abs(v - c1):
                g0.append(v)
            else:
                g1.append(v)
        if not g0 or not g1:
            break
        n0 = sum(g0) / len(g0)
        n1 = sum(g1) / len(g1)
        if abs(n0 - c0) < 1e-7 and abs(n1 - c1) < 1e-7:
            c0, c1 = n0, n1
            break
        c0, c1 = n0, n1
    return (c0, c1) if c0 <= c1 else (c1, c0)


def detect_wheel_geometry(body: bpy.types.Object, forced_radius: float) -> dict[str, Any]:
    coords = [body.matrix_world @ v.co for v in body.data.vertices]
    contact_ys = [p.y for p in coords if p.z <= 0.05]
    y_front, y_rear = kmeans_1d_two(contact_ys)
    if not (y_front < 0.0 < y_rear):
        print(f"[wheels] aviso: eixos inesperados y_front={y_front:.4f}, y_rear={y_rear:.4f}")

    corners_raw: dict[str, dict[str, float]] = {}
    auto_radii: list[float] = []
    corner_defs = (
        ("FL", -1.0, y_front),
        ("FR", 1.0, y_front),
        ("RL", -1.0, y_rear),
        ("RR", 1.0, y_rear),
    )

    for label, sign_x, y_axle in corner_defs:
        side_pts = [p for p in coords if p.x * sign_x > 0.0]
        outer_pts = [abs(p.x) for p in side_pts if abs(p.y - y_axle) < 0.16 and 0.15 <= p.z <= 0.55]
        min_pts = [abs(p.x) for p in side_pts if p.z <= 0.05 and abs(p.y - y_axle) < 0.20]
        if not outer_pts:
            raise RuntimeError(f"Sem vértices para x_outer no canto {label}.")
        if not min_pts:
            raise RuntimeError(f"Sem vértices para x_min_wheel no canto {label}.")
        x_outer = max(outer_pts)
        x_min_wheel = min(min_pts)

        side_tuple = [Point3(p.x, p.y, p.z) for p in side_pts]
        est_r, radius_meta = estimate_corner_tire_radius(side_tuple, y_axle, x_min_wheel, x_outer)
        est_r_clamped = clamp_radius(est_r)
        auto_radii.append(est_r_clamped)

        corners_raw[label] = {
            "sign_x": sign_x,
            "y_axle": y_axle,
            "x_outer": x_outer,
            "x_min_wheel": x_min_wheel,
            "est_radius_raw": est_r,
            "est_radius_clamped": est_r_clamped,
            "contact_count": len(min_pts),
            "outer_count": len(outer_pts),
            "radius_detect": radius_meta,
        }

    # Simetriza x_outer e x_min_wheel por eixo para garantir simetria L/R.
    front_x_outer = 0.5 * (corners_raw["FL"]["x_outer"] + corners_raw["FR"]["x_outer"])
    rear_x_outer = 0.5 * (corners_raw["RL"]["x_outer"] + corners_raw["RR"]["x_outer"])
    front_x_min = 0.5 * (corners_raw["FL"]["x_min_wheel"] + corners_raw["FR"]["x_min_wheel"])
    rear_x_min = 0.5 * (corners_raw["RL"]["x_min_wheel"] + corners_raw["RR"]["x_min_wheel"])

    if forced_radius > 0.0:
        radius = forced_radius
        radius_source = "cli"
    else:
        if any(r <= 0.0 for r in auto_radii):
            radius = 0.0
            radius_source = "autodetect_failed"
        else:
            radius = sum(auto_radii) / len(auto_radii)
            radius_source = "autodetect"

    return {
        "y_front": y_front,
        "y_rear": y_rear,
        "wheelbase": y_rear - y_front,
        "radius": radius,
        "radius_source": radius_source,
        "corners_raw": corners_raw,
        "symmetrized": {
            "front_x_outer": front_x_outer,
            "rear_x_outer": rear_x_outer,
            "front_x_min": front_x_min,
            "rear_x_min": rear_x_min,
        },
        "corners": {
            "FL": {"sign_x": -1.0, "y_axle": y_front, "x_outer": front_x_outer, "x_min_wheel": front_x_min},
            "FR": {"sign_x": 1.0, "y_axle": y_front, "x_outer": front_x_outer, "x_min_wheel": front_x_min},
            "RL": {"sign_x": -1.0, "y_axle": y_rear, "x_outer": rear_x_outer, "x_min_wheel": rear_x_min},
            "RR": {"sign_x": 1.0, "y_axle": y_rear, "x_outer": rear_x_outer, "x_min_wheel": rear_x_min},
        },
    }


def remove_old_wheels(body: bpy.types.Object, corners: dict[str, dict[str, float]], radius: float) -> dict[str, int]:
    bm = bmesh.new()
    bm.from_mesh(body.data)
    bm.faces.ensure_lookup_table()
    bm.edges.ensure_lookup_table()
    bm.verts.ensure_lookup_table()

    z_max_cut = radius * 2.02
    initial_faces = len(bm.faces)
    removed_per_corner: dict[str, int] = {}
    faces_to_delete_set = set()

    for label, c in corners.items():
        y_axle = c["y_axle"]
        sign_x = c["sign_x"]
        x_inner_cut = c["x_min_wheel"] - 0.02
        count = 0
        for f in bm.faces:
            fc = f.calc_center_median()
            if (fc.x * sign_x) <= x_inner_cut:
                continue
            if fc.z >= z_max_cut:
                continue
            dist = math.hypot(fc.y - y_axle, fc.z - radius)
            r_dir = radius * 1.015 if fc.z > radius else radius * 1.06
            if dist < r_dir:
                if f not in faces_to_delete_set:
                    faces_to_delete_set.add(f)
                    count += 1
        removed_per_corner[label] = count

    if faces_to_delete_set:
        bmesh.ops.delete(bm, geom=list(faces_to_delete_set), context="FACES")

    loose_edges = [e for e in bm.edges if not e.link_faces]
    if loose_edges:
        bmesh.ops.delete(bm, geom=loose_edges, context="EDGES")
    loose_verts = [v for v in bm.verts if not v.link_edges and not v.link_faces]
    if loose_verts:
        bmesh.ops.delete(bm, geom=loose_verts, context="VERTS")

    bm.to_mesh(body.data)
    body.data.update()
    remaining_faces = len(bm.faces)
    bm.free()

    return {
        "initial_faces": initial_faces,
        "removed_total": len(faces_to_delete_set),
        "removed_loose_edges": len(loose_edges),
        "removed_loose_verts": len(loose_verts),
        "remaining_faces": remaining_faces,
        **{f"removed_{k}": v for k, v in removed_per_corner.items()},
    }


def _find_base_color_image(body: bpy.types.Object) -> bpy.types.Image | None:
    for mat in body.data.materials:
        if mat is None or not getattr(mat, "node_tree", None):
            continue
        for node in mat.node_tree.nodes:
            if node.type == "TEX_IMAGE" and node.image is not None:
                for link in mat.node_tree.links:
                    if link.from_node == node and link.to_socket.name == "Base Color":
                        return node.image
    return None


def fill_front_fender_holes(
    body: bpy.types.Object,
    corners: dict[str, dict[str, float]],
    radius: float,
) -> dict[str, Any]:
    """Fecha furos pequenos e planos na chapa exterior acima da cava dianteira (ex.: Direct3D-V3 1.1).

    Deteta loops de arestas de bordo reais numa cópia soldada (`remove_doubles` 1e-4)
    para ignorar costuras UV, sem tocar nas UVs nem nas normais das faces existentes.
    Os triângulos criados recebem a UV do ponto médio da face exterior brilhante vizinha
    e normal orientada para fora (`n.x * sign_x > 0`).
    """
    bm_w = bmesh.new()
    bm_w.from_mesh(body.data)
    bmesh.ops.remove_doubles(bm_w, verts=bm_w.verts, dist=1e-4)
    bm_w.edges.ensure_lookup_table()
    bm_w.faces.ensure_lookup_table()

    all_boundary = {e for e in bm_w.edges if len(e.link_faces) == 1}
    visited: set[bmesh.types.BMEdge] = set()
    hole_loops_coords: list[tuple[str, float, list[Vector]]] = []

    for label in ("FL", "FR"):
        c = corners[label]
        sx = float(c["sign_x"])
        y_axle = float(c["y_axle"])
        x_outer = float(c["x_outer"])
        seed_edges = [
            e
            for e in all_boundary
            if (0.5 * (e.verts[0].co + e.verts[1].co)).x * sx > x_outer - 0.025
            and -0.08 <= (0.5 * (e.verts[0].co + e.verts[1].co)).y - y_axle <= 0.22
            and radius * 2.02 <= (0.5 * (e.verts[0].co + e.verts[1].co)).z <= radius * 2.40
        ]
        for se in seed_edges:
            if se in visited:
                continue
            comp: list[bmesh.types.BMEdge] = []
            stack = [se]
            visited.add(se)
            while stack:
                ce = stack.pop()
                comp.append(ce)
                for v in ce.verts:
                    for ne in v.link_edges:
                        if ne in all_boundary and ne not in visited:
                            visited.add(ne)
                            stack.append(ne)
            verts_comp = {v for e in comp for v in e.verts}
            is_closed = len(comp) >= 3 and all(sum(1 for e in comp if v in e.verts) == 2 for v in verts_comp)
            xs = [v.co.x for v in verts_comp]
            dys = [v.co.y - y_axle for v in verts_comp]
            zs = [v.co.z for v in verts_comp]
            if (
                is_closed
                and len(comp) <= 120
                and (max(xs) - min(xs)) < 0.04
                and (max(dys) - min(dys)) < 0.25
                and (max(zs) - min(zs)) < 0.15
            ):
                # Ordena os vértices ao longo do loop fechado
                adj: dict[bmesh.types.BMVert, list[bmesh.types.BMVert]] = {}
                for e in comp:
                    a, b = e.verts[0], e.verts[1]
                    adj.setdefault(a, []).append(b)
                    adj.setdefault(b, []).append(a)
                start_v = next(iter(adj))
                ordered = [start_v]
                prev_v: bmesh.types.BMVert | None = None
                cur_v = start_v
                for _ in range(len(comp) - 1):
                    nxt_cands = [nb for nb in adj[cur_v] if nb != prev_v]
                    if not nxt_cands:
                        break
                    nxt_v = nxt_cands[0]
                    ordered.append(nxt_v)
                    prev_v, cur_v = cur_v, nxt_v
                if len(ordered) >= 3:
                    hole_loops_coords.append((label, sx, [v.co.copy() for v in ordered]))

    bm_w.free()
    if not hole_loops_coords:
        return {"holes_found": 0, "holes_filled": 0, "faces_added": 0, "details": []}

    img0 = _find_base_color_image(body)
    px0: list[float] | None = None
    w0 = h0 = 0
    if img0 is not None and img0.size[0] > 0 and img0.size[1] > 0:
        w0, h0 = int(img0.size[0]), int(img0.size[1])
        px0 = list(img0.pixels)

    bm = bmesh.new()
    bm.from_mesh(body.data)
    bm.faces.ensure_lookup_table()
    bm.normal_update()
    uv_layer = bm.loops.layers.uv.active

    def pick_neighbor_uv(sx: float, y_axle: float, x_outer: float, z_max: float, y_min: float, y_max: float) -> tuple[float, float] | None:
        if uv_layer is None:
            return None
        candidates: list[tuple[float, float, float]] = []
        for f in bm.faces:
            fc = f.calc_center_median()
            if (
                fc.x * sx > x_outer - 0.02
                and (y_min - 0.06) <= fc.y <= (y_max + 0.06)
                and (z_max - 0.01) <= fc.z <= (z_max + 0.06)
                and f.normal.x * sx > 0.65
            ):
                u = sum(l[uv_layer].uv.x for l in f.loops) / len(f.loops)
                v = sum(l[uv_layer].uv.y for l in f.loops) / len(f.loops)
                lum = 0.5
                if px0 is not None:
                    ix = int(max(0.0, min(0.9999, u)) * w0)
                    iy = int(max(0.0, min(0.9999, v)) * h0)
                    ii = (iy * w0 + ix) * 4
                    lum = 0.2126 * px0[ii] + 0.7152 * px0[ii + 1] + 0.0722 * px0[ii + 2]
                candidates.append((lum, u, v))
        if not candidates:
            return None
        candidates.sort(key=lambda t: -t[0])
        chosen = candidates[min(len(candidates) - 1, max(0, len(candidates) // 4))]
        return (chosen[1], chosen[2])

    faces_added = 0
    holes_filled = 0
    details: list[dict[str, Any]] = []

    for label, sx, coords in hole_loops_coords:
        c = corners[label]
        y_axle = float(c["y_axle"])
        x_outer = float(c["x_outer"])
        ys = [p.y for p in coords]
        zs = [p.z for p in coords]
        xs = [p.x for p in coords]
        mat_idx = 0
        # Escolhe UV segura do guarda-lamas branco-pérola imediatamente acima do furo
        sample_uv = pick_neighbor_uv(sx, y_axle, x_outer, max(zs), min(ys), max(ys))

        loop_verts = [bm.verts.new(p) for p in coords]
        loop_edges: list[bmesh.types.BMEdge] = []
        n = len(loop_verts)
        for i in range(n):
            v0, v1 = loop_verts[i], loop_verts[(i + 1) % n]
            if v0 != v1:
                try:
                    loop_edges.append(bm.edges.new((v0, v1)))
                except ValueError:
                    pass
        if len(loop_edges) < 3:
            continue
        res = bmesh.ops.triangle_fill(bm, use_beauty=True, use_dissolve=False, edges=loop_edges)
        new_faces = [g for g in res.get("geom", []) if isinstance(g, bmesh.types.BMFace)]
        for f in new_faces:
            f.material_index = mat_idx
            f.smooth = True
            f.normal_update()
            if f.normal.x * sx < 0.0:
                f.normal_flip()
            if uv_layer is not None and sample_uv is not None:
                for l in f.loops:
                    l[uv_layer].uv = sample_uv
        if new_faces:
            holes_filled += 1
            faces_added += len(new_faces)
            details.append(
                {
                    "side": label,
                    "loop_edges": len(coords),
                    "faces_added": len(new_faces),
                    "x_range": [round(min(xs), 4), round(max(xs), 4)],
                    "dy_range": [round(min(ys) - y_axle, 4), round(max(ys) - y_axle, 4)],
                    "z_range": [round(min(zs), 4), round(max(zs), 4)],
                    "uv_used": [round(sample_uv[0], 5), round(sample_uv[1], 5)] if sample_uv else None,
                }
            )

    if faces_added > 0:
        bm.normal_update()
        bm.to_mesh(body.data)
        body.data.update()
    bm.free()

    return {
        "holes_found": len(hole_loops_coords),
        "holes_filled": holes_filled,
        "faces_added": faces_added,
        "details": details,
    }


def add_face_safe(bm: bmesh.types.BMesh, verts: list[bmesh.types.BMVert], mat_index: int, smooth: bool = True) -> None:
    if len(verts) < 3 or len(set(verts)) < 3:
        return
    try:
        f = bm.faces.new(verts)
        f.material_index = mat_index
        f.smooth = smooth
    except ValueError:
        pass


def build_wheel_wells(
    corners: dict[str, dict[str, float]],
    radius: float,
    arc_segments: int = 44,
    body: bpy.types.Object | None = None,
) -> bpy.types.Object:
    mesh = bpy.data.meshes.new("Wheel_Wells_Mesh")
    obj = bpy.data.objects.new("Wheel_Wells", mesh)
    bpy.context.scene.collection.objects.link(obj)
    mat_well = make_pbr_material(
        "Wheel_Well_Dark",
        "#0f1115",
        metallic=0.0,
        roughness=0.92,
        double_sided=True,
    )
    obj.data.materials.append(mat_well)

    body_bvh: BVHTree | None = None
    if body is not None:
        b_verts = [body.matrix_world @ v.co for v in body.data.vertices]
        b_polys = [list(p.vertices) for p in body.data.polygons]
        body_bvh = BVHTree.FromPolygons(b_verts, b_polys)

    bm = bmesh.new()
    # Raio e topo mais justos para não perfurar guarda-lamas curvos no topo da cava.
    r_well = radius * 1.018
    z_well_max = radius * 2.012
    z_cut_bottom = 0.14
    sin_min = max(-0.99, min(0.99, (z_cut_bottom - radius) / r_well))
    theta_start = math.asin(sin_min)
    theta_end = math.pi - theta_start

    for label, c in corners.items():
        sign_x = c["sign_x"]
        y_axle = c["y_axle"]
        x_inner_abs = c["x_min_wheel"] - 0.03
        x_inner_wall = sign_x * x_inner_abs
        x_outer_default = c["x_outer"] - 0.038
        x_outer_min_safe = c["x_min_wheel"] + 0.025

        # Calcula x_outer_abs por ângulo fazendo raycast contra o Car_Body real
        # para garantir que nenhum vértice da cava aflora à frente da pintura.
        outer_radii_abs: list[float] = []
        raw_pts: list[tuple[float, float]] = []
        for i in range(arc_segments + 1):
            t = i / arc_segments
            th = theta_start + t * (theta_end - theta_start)
            y = y_axle + r_well * math.cos(th)
            z = min(z_well_max, radius + r_well * math.sin(th))
            raw_pts.append((y, z))

            x_lim = x_outer_default
            if body_bvh is not None:
                hits: list[float] = []
                for dth in (-0.06, 0.0, 0.06):
                    th_s = th + dth
                    for dr in (-0.008, 0.0, 0.012, 0.026):
                        rr = r_well + dr
                        ys = y_axle + rr * math.cos(th_s)
                        zs = min(z_well_max + 0.01, radius + rr * math.sin(th_s))
                        if zs < z_cut_bottom:
                            continue
                        origin = Vector((sign_x * (c["x_outer"] + 0.5), ys, zs))
                        direction = Vector((-sign_x, 0.0, 0.0))
                        loc, _norm, _idx, _dist = body_bvh.ray_cast(origin, direction)
                        if loc is not None:
                            hx = abs(loc.x)
                            # Ignora apenas acertos na parede interna distante do chassis.
                            if hx > c["x_outer"] - 0.14:
                                hits.append(hx)
                if hits:
                    x_lim = min(x_lim, min(hits) - 0.016)
            outer_radii_abs.append(max(x_outer_min_safe, x_lim))

        # Suavização leve + proteção conservadora (usa mínimo com vizinhos imediatos
        # para evitar afloramento nas arestas dos quads entre vértices adjacentes).
        clamped_abs: list[float] = []
        n_pts = len(outer_radii_abs)
        for i in range(n_pts):
            lo = max(0, i - 1)
            hi = min(n_pts - 1, i + 1)
            clamped_abs.append(min(outer_radii_abs[lo : hi + 1]))

        inner_arc: list[bmesh.types.BMVert] = []
        outer_arc: list[bmesh.types.BMVert] = []
        for (y, z), x_out_abs in zip(raw_pts, clamped_abs):
            inner_arc.append(bm.verts.new((x_inner_wall, y, z)))
            outer_arc.append(bm.verts.new((sign_x * x_out_abs, y, z)))

        # Parede curva cilíndrica (normais orientadas para o interior da cava).
        for i in range(arc_segments):
            v0, v1 = inner_arc[i], inner_arc[i + 1]
            v2, v3 = outer_arc[i + 1], outer_arc[i]
            if sign_x > 0:
                add_face_safe(bm, [v0, v3, v2, v1], 0, smooth=True)
            else:
                add_face_safe(bm, [v0, v1, v2, v3], 0, smooth=True)

        # Tampa traseira plana fechada em x_inner_wall (normal virada para a roda).
        center_back = bm.verts.new((x_inner_wall, y_axle, z_cut_bottom))
        for i in range(arc_segments):
            if sign_x > 0:
                add_face_safe(bm, [center_back, inner_arc[i], inner_arc[i + 1]], 0, smooth=False)
            else:
                add_face_safe(bm, [center_back, inner_arc[i + 1], inner_arc[i]], 0, smooth=False)

    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bm.normal_update()
    bm.to_mesh(mesh)
    mesh.update()
    bm.free()

    return obj


def check_wheel_well_poke(
    body: bpy.types.Object,
    wheel_wells: bpy.types.Object,
    corners: dict[str, dict[str, float]],
    radius: float,
) -> dict[str, int]:
    """Verifica via raycast se algum vértice de Wheel_Wells sai para fora do Car_Body."""
    b_verts = [body.matrix_world @ v.co for v in body.data.vertices]
    b_polys = [list(p.vertices) for p in body.data.polygons]
    body_bvh = BVHTree.FromPolygons(b_verts, b_polys)

    x_check_min = min(c["x_min_wheel"] for c in corners.values()) + 0.02
    x_outer_skin_min = min(c["x_outer"] for c in corners.values()) - 0.14
    x_ray_start = max(c["x_outer"] for c in corners.values()) + 0.5
    poke_total = 0
    poke_upper_front = 0
    for v in wheel_wells.data.vertices:
        p = wheel_wells.matrix_world @ v.co
        if abs(p.x) <= x_check_min or p.z < 0.16:
            continue
        sx = 1.0 if p.x > 0.0 else -1.0
        origin = Vector((sx * x_ray_start, p.y, p.z))
        direction = Vector((-sx, 0.0, 0.0))
        loc, _norm, _idx, _dist = body_bvh.ray_cast(origin, direction)
        # Ignora raios que passam pelo vão aberto da cava (loc is None) ou atingem só o chassis interno.
        if loc is not None and abs(loc.x) > x_outer_skin_min and abs(p.x) > abs(loc.x) + 0.001:
            poke_total += 1
            if p.y < 0.0 and p.z > radius * 1.55:
                poke_upper_front += 1
    return {
        "poke_total": poke_total,
        "poke_upper_front": poke_upper_front,
    }


def signed_volume_of_faces(faces: list[bmesh.types.BMFace]) -> float:
    vol = 0.0
    for f in faces:
        verts = f.verts
        if len(verts) < 3:
            continue
        p0 = verts[0].co
        for i in range(1, len(verts) - 1):
            p1 = verts[i].co
            p2 = verts[i + 1].co
            vol += p0.dot(p1.cross(p2)) / 6.0
    return vol


def add_revolved_profile(
    bm: bmesh.types.BMesh,
    profile: list[tuple[float, float]],
    segments: int,
    sign_x: float,
    mat_index: int,
    *,
    closed: bool = True,
    smooth: bool = True,
) -> list[bmesh.types.BMFace]:
    """Revolve um perfil 2D `(x_outward, radius)` em torno do eixo local X.

    `x_outward > 0` aponta para fora do carro (`+sign_x` em mundo).
    """
    n_pts = len(profile)
    if n_pts < 2:
        return []
    rings: list[list[bmesh.types.BMVert]] = []
    for s in range(segments):
        ang = 2.0 * math.pi * s / segments
        ca = math.cos(ang)
        sa = math.sin(ang)
        ring: list[bmesh.types.BMVert] = []
        for x_out, rad in profile:
            ring.append(bm.verts.new((sign_x * x_out, rad * ca, rad * sa)))
        rings.append(ring)

    new_faces: list[bmesh.types.BMFace] = []
    limit = n_pts if closed else (n_pts - 1)
    for s in range(segments):
        r0 = rings[s]
        r1 = rings[(s + 1) % segments]
        for i in range(limit):
            j = (i + 1) % n_pts
            verts = [r0[i], r0[j], r1[j], r1[i]]
            try:
                f = bm.faces.new(verts)
                f.material_index = mat_index
                f.smooth = smooth
                new_faces.append(f)
            except ValueError:
                pass

    if closed and new_faces:
        bmesh.ops.recalc_face_normals(bm, faces=new_faces)
        if signed_volume_of_faces(new_faces) < 0.0:
            bmesh.ops.reverse_faces(bm, faces=new_faces)
    return new_faces


def add_lofted_solid(
    bm: bmesh.types.BMesh,
    sections: list[list[Vector]],
    mat_index: int,
    *,
    smooth: bool = True,
    cap_start: bool = True,
    cap_end: bool = True,
) -> list[bmesh.types.BMFace]:
    if len(sections) < 2:
        return []
    n_ring = len(sections[0])
    rings: list[list[bmesh.types.BMVert]] = []
    for sec in sections:
        rings.append([bm.verts.new(p) for p in sec])

    new_faces: list[bmesh.types.BMFace] = []
    for s in range(len(rings) - 1):
        r0 = rings[s]
        r1 = rings[s + 1]
        for i in range(n_ring):
            j = (i + 1) % n_ring
            try:
                f = bm.faces.new([r0[i], r0[j], r1[j], r1[i]])
                f.material_index = mat_index
                f.smooth = smooth
                new_faces.append(f)
            except ValueError:
                pass

    if cap_start:
        try:
            f = bm.faces.new(list(reversed(rings[0])))
            f.material_index = mat_index
            f.smooth = False
            new_faces.append(f)
        except ValueError:
            pass
    if cap_end:
        try:
            f = bm.faces.new(rings[-1])
            f.material_index = mat_index
            f.smooth = False
            new_faces.append(f)
        except ValueError:
            pass

    if new_faces:
        bmesh.ops.recalc_face_normals(bm, faces=new_faces)
        if signed_volume_of_faces(new_faces) < 0.0:
            bmesh.ops.reverse_faces(bm, faces=new_faces)
    return new_faces


def add_hex_bolt(
    bm: bmesh.types.BMesh,
    center: Vector,
    sign_x: float,
    radius: float,
    length: float,
    mat_index: int,
    sides: int = 6,
) -> list[bmesh.types.BMFace]:
    x0 = center.x - sign_x * (length * 0.5)
    x1 = center.x + sign_x * (length * 0.30)
    x2 = center.x + sign_x * (length * 0.50)
    r_chamfer = radius * 0.78
    sections: list[list[Vector]] = []
    for xx, rr in ((x0, radius), (x1, radius), (x2, r_chamfer)):
        ring: list[Vector] = []
        for k in range(sides):
            a = 2.0 * math.pi * k / sides
            ring.append(Vector((xx, center.y + rr * math.cos(a), center.z + rr * math.sin(a))))
        sections.append(ring)
    return add_lofted_solid(bm, sections, mat_index, smooth=False, cap_start=True, cap_end=True)


def add_hub_cap(
    bm: bmesh.types.BMesh,
    sign_x: float,
    x_back: float,
    x_front: float,
    r_cap: float,
    mat_index: int,
    segments: int = 32,
) -> list[bmesh.types.BMFace]:
    sections: list[list[Vector]] = []
    specs = (
        (x_back, r_cap),
        (x_front - 0.004, r_cap),
        (x_front, r_cap * 0.88),
        (x_front + 0.0025, r_cap * 0.45),
    )
    for x_out, rr in specs:
        ring: list[Vector] = []
        for k in range(segments):
            a = 2.0 * math.pi * k / segments
            ring.append(Vector((sign_x * x_out, rr * math.cos(a), rr * math.sin(a))))
        sections.append(ring)
    return add_lofted_solid(bm, sections, mat_index, smooth=True, cap_start=True, cap_end=True)


def build_tire_profile(R: float, W: float, r_bead_ratio: float = 0.69) -> list[tuple[float, float]]:
    """Perfil fechado `(x_outward, radius)` do pneu com 3 sulcos circunferenciais (prof. 5 mm)."""
    half_w = 0.5 * W
    r_bead = max(0.66, min(0.75, r_bead_ratio)) * R
    r_inner = r_bead - 0.022 * R
    r_groove = R - 0.005

    # Meia-largura plana da banda de rodagem (de -0.36W a +0.36W)
    gw = 0.0055  # meia-largura de cada sulco (~11 mm)
    g_lip = 0.0018
    g_centers = (-0.215 * W, 0.0, 0.215 * W)

    # Banda de rodagem da esquerda (-x) para a direita (+x)
    tread: list[tuple[float, float]] = []
    tread.append((-0.375 * W, R - 0.0035))
    tread.append((-0.345 * W, R))
    for gc in g_centers:
        tread.append((gc - gw - g_lip, R))
        tread.append((gc - gw * 0.72, r_groove))
        tread.append((gc + gw * 0.72, r_groove))
        tread.append((gc + gw + g_lip, R))
    tread.append((0.345 * W, R))
    tread.append((0.375 * W, R - 0.0035))

    def sw_r(frac: float) -> float:
        return r_bead + frac * ((R - 0.014) - r_bead)

    # Flanco exterior (+x) até ao talão (escala proporcional para jantes maiores/perfil mais baixo)
    outer_sidewall = [
        (0.425 * W, R - 0.014),
        (0.468 * W, sw_r(0.78)),
        (0.494 * W, sw_r(0.60)),
        (0.500 * W, sw_r(0.44)),
        (0.488 * W, sw_r(0.28)),
        (0.465 * W, sw_r(0.14)),
        (0.448 * W, sw_r(0.05)),
        (0.438 * W, r_bead),
        (0.405 * W, r_inner),
    ]

    # Interior da cavidade do pneu (fecha o sólido para normais impecáveis)
    inner_cavity = [
        (-0.405 * W, r_inner),
        (-0.438 * W, r_bead),
    ]

    # Flanco interior (-x) subindo até ao ombro esquerdo
    inner_sidewall = [
        (-0.448 * W, sw_r(0.05)),
        (-0.465 * W, sw_r(0.14)),
        (-0.488 * W, sw_r(0.28)),
        (-0.500 * W, sw_r(0.44)),
        (-0.494 * W, sw_r(0.60)),
        (-0.468 * W, sw_r(0.78)),
        (-0.425 * W, R - 0.014),
    ]

    # Segurança: garante que nada excede R nem ±half_w
    profile = tread + outer_sidewall + inner_cavity + inner_sidewall
    clamped = [(max(-half_w, min(half_w, x)), min(R, r)) for x, r in profile]
    return clamped


FORMA_REF_WHEEL_RADIUS = 0.338
FORMA_BRAKE_AXIAL_OFFSET = -0.010  # recua disco+pinça para folga livre atrás dos raios de rim_face.glb
FORMA_BRAKE_XY_SCALE = 0.93  # garante folga livre entre pinça (r<=0.221) e barril interior (r=0.207)
FORMA_PCD_RADIUS = 0.05715  # 5x114.3 mm em rim_face.glb


def load_forma_parts(parts_dir: Path) -> dict[str, bpy.types.Mesh]:
    """Importa rim_face.glb, brake_disc.glb e brake_caliper.glb para malhas reutilizáveis.

    Se rim_face.glb contiver nós/materiais separados para barril grafite escuro e face
    maquinada (e.g. `rim_barrel` / `alloy_graphite` e `rim_machined` / `alloy_machined`),
    expõe também `rim_barrel` e `rim_machined` preservando `rim_face` combinado.
    """
    required = {
        "rim_face": parts_dir / "rim_face.glb",
        "brake_disc": parts_dir / "brake_disc.glb",
        "brake_caliper": parts_dir / "brake_caliper.glb",
    }
    for key, p in required.items():
        if not p.is_file():
            raise FileNotFoundError(f"Peça forma-3d em falta ({key}): {p}")

    def _to_mesh(objs: list[bpy.types.Object], mesh_name: str) -> bpy.types.Mesh:
        bm_part = bmesh.new()
        depsgraph = bpy.context.evaluated_depsgraph_get()
        for o in objs:
            eval_obj = o.evaluated_get(depsgraph)
            eval_mesh = eval_obj.to_mesh()
            bm_tmp = bmesh.new()
            bm_tmp.from_mesh(eval_mesh)
            bm_tmp.transform(o.matrix_world)
            temp_mesh = bpy.data.meshes.new(f"_tmp_{mesh_name}")
            bm_tmp.to_mesh(temp_mesh)
            bm_tmp.free()
            eval_obj.to_mesh_clear()
            bm_part.from_mesh(temp_mesh)
            bpy.data.meshes.remove(temp_mesh)
        if bm_part.calc_volume(signed=True) < 0.0:
            bmesh.ops.recalc_face_normals(bm_part, faces=bm_part.faces)
        for f in bm_part.faces:
            f.smooth = True
        bm_part.normal_update()
        reusable = bpy.data.meshes.new(mesh_name)
        bm_part.to_mesh(reusable)
        bm_part.free()
        return reusable

    loaded: dict[str, bpy.types.Mesh] = {}
    for key, part_path in required.items():
        before_objs = set(bpy.data.objects)
        before_meshes = set(bpy.data.meshes)
        before_mats = set(bpy.data.materials)

        bpy.ops.import_scene.gltf(filepath=str(part_path))

        new_objs = [o for o in bpy.data.objects if o not in before_objs]
        new_meshes_objs = [o for o in new_objs if o.type == "MESH"]
        if not new_meshes_objs:
            raise RuntimeError(f"Nenhuma malha encontrada em {part_path}")

        loaded[key] = _to_mesh(new_meshes_objs, f"Forma_{key}_Mesh")

        if key == "rim_face" and len(new_meshes_objs) >= 2:
            dark_objs: list[bpy.types.Object] = []
            machined_objs: list[bpy.types.Object] = []
            for o in new_meshes_objs:
                mat_names = " ".join(m.name.lower() for m in o.data.materials if m)
                tag = f"{o.name.lower()} {mat_names}"
                if any(tok in tag for tok in ("machined", "bright", "face", "lip", "silver")):
                    machined_objs.append(o)
                elif any(tok in tag for tok in ("barrel", "graphite", "dark", "inner")):
                    dark_objs.append(o)
            if dark_objs and machined_objs:
                loaded["rim_barrel"] = _to_mesh(dark_objs, "Forma_rim_barrel_Mesh")
                loaded["rim_machined"] = _to_mesh(machined_objs, "Forma_rim_machined_Mesh")

        # Limpa objetos, malhas e materiais temporários importados pelo glTF.
        for o in new_objs:
            bpy.data.objects.remove(o, do_unlink=True)
        for m in set(bpy.data.meshes) - before_meshes:
            if m not in loaded.values() and m.users == 0:
                bpy.data.meshes.remove(m)
        for mat in set(bpy.data.materials) - before_mats:
            if mat.users == 0:
                bpy.data.materials.remove(mat)

    return loaded


def append_mesh_transformed(
    bm_dst: bmesh.types.BMesh,
    src_mesh: bpy.types.Mesh,
    xform: Matrix,
    mat_index: int,
    *,
    smooth: bool = True,
) -> list[bmesh.types.BMFace]:
    bm_tmp = bmesh.new()
    bm_tmp.from_mesh(src_mesh)
    bm_tmp.transform(xform)
    for f in bm_tmp.faces:
        f.material_index = mat_index
        f.smooth = smooth

    tmp_mesh = bpy.data.meshes.new("_tmp_append")
    bm_tmp.to_mesh(tmp_mesh)
    bm_tmp.free()

    before_count = len(bm_dst.faces)
    bm_dst.from_mesh(tmp_mesh)
    bpy.data.meshes.remove(tmp_mesh)

    bm_dst.faces.ensure_lookup_table()
    return list(bm_dst.faces)[before_count:]


def build_wheel_object(
    name: str,
    location: Vector,
    sign_x: float,
    is_front: bool,
    R: float,
    W: float,
    spokes: int,
    segments: int,
    materials: dict[str, bpy.types.Material],
    forma_parts: dict[str, bpy.types.Mesh] | None = None,
    rim_two_tone: bool = False,
) -> bpy.types.Object:
    mesh = bpy.data.meshes.new(f"{name}_Mesh")
    obj = bpy.data.objects.new(name, mesh)
    obj.location = location
    bpy.context.scene.collection.objects.link(obj)

    use_two_tone = forma_parts is not None and (
        rim_two_tone or ("rim_barrel" in forma_parts and "rim_machined" in forma_parts)
    )

    if use_two_tone:
        mat_order = (
            "Tire_Rubber",
            "Alloy_Machined",
            "Alloy_Barrel_Dark",
            "Hub_Dark",
            "Lug_Chrome",
            "Brake_Disc",
            "Brake_Caliper",
        )
    else:
        mat_order = (
            "Tire_Rubber",
            "Alloy_Satin",
            "Alloy_Inner",
            "Hub_Dark",
            "Lug_Chrome",
            "Brake_Disc",
            "Brake_Caliper",
        )
    mat_idx = {k: i for i, k in enumerate(mat_order)}
    for k in mat_order:
        obj.data.materials.append(materials[k])

    bm = bmesh.new()

    # Detecta raio exterior da jante forma-3d para assentar o talão do pneu sem folga.
    r_bead_ratio = 0.69
    if forma_parts is not None:
        rim_ref = forma_parts["rim_face"]
        max_rim_xy = max((math.hypot(v.co.x, v.co.y) for v in rim_ref.vertices), default=0.236)
        rim_ratio = max_rim_xy / FORMA_REF_WHEEL_RADIUS
        if rim_ratio > 0.702:
            r_bead_ratio = min(0.75, rim_ratio - 0.004)

    # 1) Pneu sulcado
    tire_prof = build_tire_profile(R, W, r_bead_ratio=r_bead_ratio)
    add_revolved_profile(bm, tire_prof, segments, sign_x, mat_idx["Tire_Rubber"], closed=True, smooth=True)

    if forma_parts is not None:
        wheel_scale = R / FORMA_REF_WHEEL_RADIUS
        scale_iso = Matrix.Scale(wheel_scale, 4)
        rot_y = Matrix.Rotation(sign_x * math.pi / 2.0, 4, "Y")

        # Orientação da pinça: +X local -> (0, 0, -sign_x) após rot_y.
        # RotX(theta) envia (0, 0, z) -> (0, -z*sin(theta), z*cos(theta)).
        # Queremos +Y à frente (is_front=True) e -Y atrás (is_front=False).
        target_y = 1.0 if is_front else -1.0
        rot_x_caliper = Matrix.Rotation(sign_x * target_y * math.pi / 2.0, 4, "X")

        brake_xy_scale = FORMA_BRAKE_XY_SCALE
        brake_axial = sign_x * (FORMA_BRAKE_AXIAL_OFFSET * wheel_scale)
        brake_scale_mat = Matrix.Diagonal((brake_xy_scale, brake_xy_scale, 1.0, 1.0))

        # 2) Jante forma-3d centrada em x = 0 (z in [-0.103, +0.103] -> recuada 13 mm de cada borda)
        m_rim = scale_iso @ rot_y
        if "rim_barrel" in forma_parts and "rim_machined" in forma_parts:
            append_mesh_transformed(bm, forma_parts["rim_barrel"], m_rim, mat_idx["Alloy_Barrel_Dark"], smooth=True)
            append_mesh_transformed(bm, forma_parts["rim_machined"], m_rim, mat_idx["Alloy_Machined"], smooth=True)
        else:
            rim_faces = append_mesh_transformed(
                bm,
                forma_parts["rim_face"],
                m_rim,
                mat_idx["Alloy_Machined" if use_two_tone else "Alloy_Satin"],
                smooth=True,
            )
            if use_two_tone:
                for f in rim_faces:
                    fc = f.calc_center_median()
                    rad_yz = math.hypot(fc.y, fc.z)
                    out_x = fc.x * sign_x
                    out_n = f.normal.x * sign_x
                    # Face maquinada apenas em faces exteriores dos raios/rebordo frontal.
                    is_machined = (out_n > 0.72 and out_x > 0.068 * wheel_scale and rad_yz > 0.072 * wheel_scale) or (
                        out_x > 0.094 * wheel_scale and rad_yz > 0.224 * wheel_scale
                    )
                    f.material_index = mat_idx["Alloy_Machined"] if is_machined else mat_idx["Alloy_Barrel_Dark"]

        # 3) Disco de travão forma-3d logo atrás da face dos raios/cubo (sem atravessar raios)
        m_disc = Matrix.Translation((brake_axial, 0.0, 0.0)) @ scale_iso @ rot_y @ brake_scale_mat
        append_mesh_transformed(bm, forma_parts["brake_disc"], m_disc, mat_idx["Brake_Disc"], smooth=True)

        # 4) Pinça de travão forma-3d centrada sobre o disco e virada para o centro do carro
        m_cal = Matrix.Translation((brake_axial, 0.0, 0.0)) @ scale_iso @ rot_x_caliper @ rot_y @ brake_scale_mat
        append_mesh_transformed(bm, forma_parts["brake_caliper"], m_cal, mat_idx["Brake_Caliper"], smooth=True)

        # 5) Cubo central liso rebaixado (encaixa no alojamento r=0.031 m em z=0.072) + espaçador até ao disco
        add_hub_cap(
            bm,
            sign_x,
            0.060 * wheel_scale,
            0.0715 * wheel_scale,
            0.0306 * wheel_scale,
            mat_idx["Hub_Dark"],
            segments=32,
        )
        spacer_prof = [
            (0.0125 * wheel_scale, 0.076 * wheel_scale),
            (0.0125 * wheel_scale, 0.033 * wheel_scale),
            ((FORMA_BRAKE_AXIAL_OFFSET - 0.008) * wheel_scale, 0.033 * wheel_scale),
            ((FORMA_BRAKE_AXIAL_OFFSET - 0.008) * wheel_scale, 0.076 * wheel_scale),
        ]
        add_revolved_profile(bm, spacer_prof, 32, sign_x, mat_idx["Hub_Dark"], closed=True, smooth=True)

        # 6) 5 parafusos hexagonais metálicos (PCD r = 0.05715 m, alinhados com os alojamentos de rim_face.glb)
        pcd_r = FORMA_PCD_RADIUS * wheel_scale
        z_lug = 0.058 * wheel_scale
        for i in range(5):
            ang = math.radians(i * 72 + 36)
            pos = m_rim @ Vector((pcd_r * math.cos(ang), pcd_r * math.sin(ang), z_lug))
            add_hex_bolt(
                bm,
                pos,
                sign_x,
                radius=0.0088 * wheel_scale,
                length=0.020 * wheel_scale,
                mat_index=mat_idx["Lug_Chrome"],
                sides=6,
            )

        # Garante smooth shading nas faces antes do modificador EdgeSplit/WeightedNormal.
        bm.normal_update()
        bm.to_mesh(mesh)
        mesh.update()
        bm.free()

        for poly in mesh.polygons:
            poly.use_smooth = True
        mesh.update()

        edge = obj.modifiers.new(name="EdgeSplit", type="EDGE_SPLIT")
        edge.use_edge_angle = True
        edge.use_edge_sharp = True
        edge.split_angle = math.radians(45.0)
        weighted = obj.modifiers.new(name="WeightedNormal", type="WEIGHTED_NORMAL")
        weighted.keep_sharp = True

        return obj

    # 2) Barril interior escuro (width ≈ 0.84 * W)
    r_barrel_out = 0.692 * R
    r_barrel_in = 0.652 * R
    barrel_prof = [
        (0.365 * W, r_barrel_out),
        (0.365 * W, r_barrel_in),
        (0.280 * W, r_barrel_in),
        (0.240 * W, r_barrel_in - 0.004),
        (-0.435 * W, r_barrel_in - 0.004),
        (-0.470 * W, r_barrel_in + 0.006),
        (-0.470 * W, r_barrel_out + 0.006),
        (-0.435 * W, r_barrel_out),
    ]
    add_revolved_profile(bm, barrel_prof, segments, sign_x, mat_idx["Alloy_Inner"], closed=True, smooth=True)

    # 3) Lábio exterior torneado da jante (R_rim = 0.70 * R)
    r_rim = 0.70 * R
    rim_lip_prof = [
        (0.456 * W, r_rim - 0.004),
        (0.464 * W, r_rim - 0.011),
        (0.460 * W, 0.674 * R),
        (0.442 * W, 0.656 * R),
        (0.398 * W, 0.648 * R),
        (0.355 * W, 0.648 * R),
        (0.355 * W, 0.674 * R),
        (0.415 * W, 0.684 * R),
        (0.444 * W, r_rim),
    ]
    add_revolved_profile(bm, rim_lip_prof, segments, sign_x, mat_idx["Alloy_Satin"], closed=True, smooth=True)

    # 4) Anel do cubo (Alloy_Satin) para receber os raios e os 5 parafusos
    r_hub = 0.16 * R
    hub_ring_prof = [
        (0.315 * W, r_hub + 0.010),
        (0.332 * W, r_hub),
        (0.332 * W, 0.112 * R),
        (0.308 * W, 0.104 * R),
        (0.205 * W, 0.104 * R),
        (0.205 * W, r_hub + 0.020),
        (0.275 * W, r_hub + 0.022),
    ]
    add_revolved_profile(bm, hub_ring_prof, max(32, segments), sign_x, mat_idx["Alloy_Satin"], closed=True, smooth=True)

    # 5) 5 raios duplos em Y (10 raios esculturais chanfrados com ligeira concavidade)
    r_start = r_hub * 0.78
    r_end = 0.668 * R
    # Estações (t, ângulo_offset_graus, x_front_frac, x_back_frac, half_width_front, half_width_back)
    spoke_stations = (
        (0.00, 1.4, 0.305, 0.212, 0.0132, 0.0168),
        (0.18, 4.0, 0.320, 0.228, 0.0128, 0.0160),
        (0.42, 8.6, 0.346, 0.262, 0.0120, 0.0150),
        (0.70, 13.0, 0.382, 0.310, 0.0112, 0.0140),
        (0.90, 15.8, 0.412, 0.346, 0.0108, 0.0132),
        (1.00, 16.8, 0.426, 0.360, 0.0116, 0.0142),
    )

    for i in range(spokes):
        base_theta = 2.0 * math.pi * i / spokes
        for side_s in (-1.0, 1.0):
            sections: list[list[Vector]] = []
            for t, ang_deg, xf_frac, xb_frac, hw_f, hw_b in spoke_stations:
                rad = r_start + t * (r_end - r_start)
                theta = base_theta + side_s * math.radians(ang_deg)
                dir_yz = Vector((0.0, math.cos(theta), math.sin(theta)))
                tan_yz = Vector((0.0, -math.sin(theta), math.cos(theta)))
                xf = sign_x * (xf_frac * W)
                xb = sign_x * (xb_frac * W)
                xm = sign_x * ((0.70 * xf_frac + 0.30 * xb_frac) * W)
                # Secção octogonal chanfrada (face exterior mais nítida e ligeiramente abaulada)
                center = dir_yz * rad
                ring = [
                    Vector((xf, 0.0, 0.0)) + center + tan_yz * (hw_f * 0.72),
                    Vector((xm, 0.0, 0.0)) + center + tan_yz * hw_f,
                    Vector((xb, 0.0, 0.0)) + center + tan_yz * hw_b,
                    Vector((xb, 0.0, 0.0)) + center - tan_yz * hw_b,
                    Vector((xm, 0.0, 0.0)) + center - tan_yz * hw_f,
                    Vector((xf, 0.0, 0.0)) + center - tan_yz * (hw_f * 0.72),
                ]
                sections.append(ring)
            add_lofted_solid(bm, sections, mat_idx["Alloy_Satin"], smooth=True, cap_start=True, cap_end=True)

        # Ponte escultural no pé do Y para ligar os dois braços com robustez visual
        bridge_sections: list[list[Vector]] = []
        for t, xf_frac, xb_frac, hh in ((0.0, 0.314, 0.214, 0.015), (0.55, 0.326, 0.226, 0.013), (1.0, 0.334, 0.238, 0.010)):
            rad = r_hub * (0.90 + 0.48 * t)
            dir_yz = Vector((0.0, math.cos(base_theta), math.sin(base_theta)))
            tan_yz = Vector((0.0, -math.sin(base_theta), math.cos(base_theta)))
            xf = sign_x * (xf_frac * W)
            xb = sign_x * (xb_frac * W)
            center = dir_yz * rad
            ring = [
                Vector((xf, 0.0, 0.0)) + center + tan_yz * (hh * 0.85),
                Vector((xb, 0.0, 0.0)) + center + tan_yz * hh,
                Vector((xb, 0.0, 0.0)) + center - tan_yz * hh,
                Vector((xf, 0.0, 0.0)) + center - tan_yz * (hh * 0.85),
            ]
            bridge_sections.append(ring)
        add_lofted_solid(bm, bridge_sections, mat_idx["Alloy_Satin"], smooth=True, cap_start=True, cap_end=True)

    # 6) Cubo central liso rebaixado (Hub_Dark)
    add_hub_cap(bm, sign_x, 0.205 * W, 0.312 * W, 0.106 * R, mat_idx["Hub_Dark"], segments=32)

    # 7) 5 parafusos hexagonais metálicos (Lug_Chrome) entre os pares de raios
    r_bolt = 0.132 * R
    bolt_x = sign_x * (0.326 * W)
    for i in range(spokes):
        th = 2.0 * math.pi * (i + 0.5) / spokes
        pos = Vector((bolt_x, r_bolt * math.cos(th), r_bolt * math.sin(th)))
        add_hex_bolt(bm, pos, sign_x, radius=0.0085, length=0.022, mat_index=mat_idx["Lug_Chrome"], sides=6)

    # 8) Disco de travão (R_disc = 0.54 * R, espessura = 0.024 m) + chapéu central escuro
    r_disc = 0.54 * R
    x_disc = 0.04 * W
    disc_half = 0.012
    disc_prof = [
        (x_disc + disc_half, r_disc),
        (x_disc + disc_half, 0.255 * R),
        (x_disc - disc_half, 0.255 * R),
        (x_disc - disc_half, r_disc),
    ]
    add_revolved_profile(bm, disc_prof, segments, sign_x, mat_idx["Brake_Disc"], closed=True, smooth=True)

    # Chapéu central do disco (Hub_Dark), ligando até perto da face do cubo
    hat_prof = [
        (0.205 * W, 0.215 * R),
        (0.205 * W, 0.085 * R),
        (x_disc - 0.018, 0.085 * R),
        (x_disc - 0.018, 0.265 * R),
        (x_disc + 0.022, 0.265 * R),
        (x_disc + 0.032, 0.242 * R),
        (0.185 * W, 0.228 * R),
    ]
    add_revolved_profile(bm, hat_prof, max(32, segments), sign_x, mat_idx["Hub_Dark"], closed=True, smooth=True)

    # 9) Pinça de travão virada para o centro do carro (+Y à frente, -Y atrás)
    caliper_angle = math.radians(10.0) if is_front else math.radians(170.0)
    cal_span = math.radians(52.0)
    cal_steps = 8
    r_cal_in = 0.365 * R
    r_cal_out = 0.585 * R
    x_cal_front = sign_x * (x_disc + 0.036)
    x_cal_back = sign_x * (x_disc - 0.034)
    x_cal_mid_f = sign_x * (x_disc + 0.032)
    x_cal_mid_b = sign_x * (x_disc - 0.030)

    cal_sections: list[list[Vector]] = []
    for k in range(cal_steps + 1):
        t = k / cal_steps
        th = caliper_angle + (t - 0.5) * cal_span
        end_taper = 1.0 - 0.14 * ((2.0 * t - 1.0) ** 4)
        rin = r_cal_in
        rout = r_cal_in + (r_cal_out - r_cal_in) * end_taper
        dir_yz = Vector((0.0, math.cos(th), math.sin(th)))
        ring = [
            Vector((x_cal_mid_f, 0.0, 0.0)) + dir_yz * (rin + 0.008),
            Vector((x_cal_front, 0.0, 0.0)) + dir_yz * (rin + 0.022),
            Vector((x_cal_front, 0.0, 0.0)) + dir_yz * (rout - 0.012),
            Vector((x_cal_mid_f, 0.0, 0.0)) + dir_yz * rout,
            Vector((x_cal_mid_b, 0.0, 0.0)) + dir_yz * rout,
            Vector((x_cal_back, 0.0, 0.0)) + dir_yz * (rout - 0.012),
            Vector((x_cal_back, 0.0, 0.0)) + dir_yz * (rin + 0.022),
            Vector((x_cal_mid_b, 0.0, 0.0)) + dir_yz * (rin + 0.008),
        ]
        cal_sections.append(ring)
    add_lofted_solid(bm, cal_sections, mat_idx["Brake_Caliper"], smooth=True, cap_start=True, cap_end=True)

    bm.normal_update()
    bm.to_mesh(mesh)
    mesh.update()
    bm.free()

    # Shading limpo: EdgeSplit 45° + WeightedNormal
    edge = obj.modifiers.new(name="EdgeSplit", type="EDGE_SPLIT")
    edge.use_edge_angle = True
    edge.use_edge_sharp = True
    edge.split_angle = math.radians(45.0)
    weighted = obj.modifiers.new(name="WeightedNormal", type="WEIGHTED_NORMAL")
    weighted.keep_sharp = True

    return obj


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
        print(f"[wheels] aviso: export_image_quality não suportado ({exc}); a repetir sem ele")
        kwargs.pop("export_image_quality", None)
        bpy.ops.export_scene.gltf(**kwargs)


def inspect_glb_manifest(path: Path) -> dict[str, Any]:
    raw = path.read_bytes()
    magic, version, total_len = struct.unpack_from("<III", raw, 0)
    if magic != 0x46546C67:
        raise RuntimeError(f"GLB inválido: magic={hex(magic)}")
    chunk_len, chunk_type = struct.unpack_from("<II", raw, 12)
    if chunk_type != 0x4E4F534A:
        raise RuntimeError("Primeiro chunk do GLB não é JSON.")
    gltf = json.loads(raw[20 : 20 + chunk_len].decode("utf-8"))

    buffer_views = gltf.get("bufferViews", [])
    images_info: list[dict[str, Any]] = []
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

    materials_info = [
        {
            "name": m.get("name"),
            "doubleSided": bool(m.get("doubleSided", False)),
            "hasBaseColorTexture": "baseColorTexture" in (m.get("pbrMetallicRoughness") or {}),
            "metallicFactor": (m.get("pbrMetallicRoughness") or {}).get("metallicFactor"),
            "roughnessFactor": (m.get("pbrMetallicRoughness") or {}).get("roughnessFactor"),
        }
        for m in gltf.get("materials", [])
    ]

    return {
        "gltf_version": version,
        "glb_nodes": [n.get("name") for n in gltf.get("nodes", [])],
        "extensions_used": gltf.get("extensionsUsed", []),
        "materials": materials_info,
        "images": images_info,
    }


def main() -> None:
    args = parse_args()
    input_path = Path(args.input).resolve()
    output_path = Path(args.output).resolve()

    if not input_path.is_file():
        raise FileNotFoundError(f"GLB de entrada não encontrado: {input_path}")

    clear_scene()
    body = import_body_glb(input_path)
    detection = detect_wheel_geometry(body, args.wheel_radius)
    radius = float(detection["radius"])
    if radius <= 0.0:
        raise SystemExit(
            "Deteção do raio do pneu falhou; medições: "
            + json.dumps(detection.get("corners_raw", {}), ensure_ascii=False)
        )
    tire_width = float(args.tire_width)
    wheel_inset = float(args.wheel_inset)
    corners = detection["corners"]

    cut_stats = remove_old_wheels(body, corners, radius)
    fender_hole_patch = fill_front_fender_holes(body, corners, radius)
    wheel_wells = build_wheel_wells(corners, radius, body=body)
    wheel_well_check = check_wheel_well_poke(body, wheel_wells, corners, radius)

    wheel_materials = {
        "Tire_Rubber": make_pbr_material("Tire_Rubber", "#17191d", metallic=0.0, roughness=0.86, specular_ior_level=0.22),
        "Alloy_Satin": make_pbr_material("Alloy_Satin", "#eef2f7", metallic=0.55, roughness=0.24, coat_weight=0.35, coat_roughness=0.10),
        "Alloy_Machined": make_pbr_material("Alloy_Machined", "#f0f4f8", metallic=0.52, roughness=0.20, coat_weight=0.45, coat_roughness=0.08),
        "Alloy_Barrel_Dark": make_pbr_material("Alloy_Barrel_Dark", "#20242c", metallic=0.55, roughness=0.38),
        "Alloy_Inner": make_pbr_material("Alloy_Inner", "#22262e", metallic=0.75, roughness=0.38),
        "Hub_Dark": make_pbr_material("Hub_Dark", "#272b33", metallic=0.55, roughness=0.36),
        "Lug_Chrome": make_pbr_material("Lug_Chrome", "#f2f5fa", metallic=0.68, roughness=0.16),
        "Brake_Disc": make_pbr_material("Brake_Disc", "#c4ccd6", metallic=0.62, roughness=0.28),
        "Brake_Caliper": make_pbr_material("Brake_Caliper", "#636c7a", metallic=0.45, roughness=0.32),
    }

    forma_parts: dict[str, bpy.types.Mesh] | None = None
    forma_parts_dir_str: str | None = None
    if args.forma_parts_dir:
        forma_parts_dir = Path(args.forma_parts_dir).resolve()
        if not forma_parts_dir.is_dir():
            raise FileNotFoundError(f"Pasta --forma-parts-dir não encontrada: {forma_parts_dir}")
        forma_parts = load_forma_parts(forma_parts_dir)
        forma_parts_dir_str = str(forma_parts_dir)

    wheel_objs: list[bpy.types.Object] = []
    wheel_centers: dict[str, list[float]] = {}
    for label in ("FL", "FR", "RL", "RR"):
        c = corners[label]
        sign_x = float(c["sign_x"])
        y_axle = float(c["y_axle"])
        x_outer = float(c["x_outer"])
        x_center = x_outer - tire_width / 2.0 - wheel_inset
        loc = Vector((sign_x * x_center, y_axle, radius))
        wheel_centers[label] = [round(loc.x, 6), round(loc.y, 6), round(loc.z, 6)]
        w_obj = build_wheel_object(
            name=f"Wheel_{label}",
            location=loc,
            sign_x=sign_x,
            is_front=label.startswith("F"),
            R=radius,
            W=tire_width,
            spokes=args.spokes,
            segments=args.segments,
            materials=wheel_materials,
            forma_parts=forma_parts,
            rim_two_tone=bool(args.rim_two_tone),
        )
        wheel_objs.append(w_obj)

    if forma_parts is not None:
        for m in forma_parts.values():
            if m.users == 0:
                bpy.data.meshes.remove(m)

    # Verifica interseções BVH entre Car_Body e as 4 rodas finais
    depsgraph_bvh = bpy.context.evaluated_depsgraph_get()
    b_verts_bvh = [body.matrix_world @ v.co for v in body.data.vertices]
    b_polys_bvh = [list(p.vertices) for p in body.data.polygons]
    body_bvh_check = BVHTree.FromPolygons(b_verts_bvh, b_polys_bvh)
    bvh_overlaps: dict[str, int] = {}
    for w_obj in wheel_objs:
        ev = w_obj.evaluated_get(depsgraph_bvh)
        em = ev.to_mesh()
        wv = [w_obj.matrix_world @ v.co for v in em.vertices]
        wp = [list(p.vertices) for p in em.polygons]
        wbvh = BVHTree.FromPolygons(wv, wp)
        bvh_overlaps[w_obj.name] = len(body_bvh_check.overlap(wbvh))
        ev.to_mesh_clear()

    all_objs = [body, wheel_wells, *wheel_objs]
    export_glb(output_path, all_objs)

    # Métricas globais e por objeto
    bpy.context.view_layer.update()
    global_mn = Vector((1e9, 1e9, 1e9))
    global_mx = Vector((-1e9, -1e9, -1e9))
    obj_stats: dict[str, dict[str, Any]] = {}
    for o in all_objs:
        mn, mx = object_bounds_world(o)
        global_mn = Vector((min(global_mn.x, mn.x), min(global_mn.y, mn.y), min(global_mn.z, mn.z)))
        global_mx = Vector((max(global_mx.x, mx.x), max(global_mx.y, mx.y), max(global_mx.z, mx.z)))
        verts, tris = mesh_stats_evaluated(o)
        obj_stats[o.name] = {
            "verts": verts,
            "tris": tris,
            "mn": [round(mn.x, 6), round(mn.y, 6), round(mn.z, 6)],
            "mx": [round(mx.x, 6), round(mx.y, 6), round(mx.z, 6)],
        }

    size = global_mx - global_mn
    size_bytes = output_path.stat().st_size
    glb_info = inspect_glb_manifest(output_path)

    report = {
        "input": str(input_path),
        "output": str(output_path),
        "size_bytes": size_bytes,
        "size_mb": round(size_bytes / (1024.0 * 1024.0), 3),
        "mn": [round(global_mn.x, 6), round(global_mn.y, 6), round(global_mn.z, 6)],
        "mx": [round(global_mx.x, 6), round(global_mx.y, 6), round(global_mx.z, 6)],
        "size": [round(size.x, 6), round(size.y, 6), round(size.z, 6)],
        "params": {
            "wheel_radius": round(radius, 6),
            "radius_source": detection["radius_source"],
            "tire_width": round(tire_width, 6),
            "wheel_inset": round(wheel_inset, 6),
            "spokes": args.spokes,
            "segments": args.segments,
            "forma_parts_dir": forma_parts_dir_str,
            "forma_brake_axial_offset": FORMA_BRAKE_AXIAL_OFFSET if forma_parts_dir_str else None,
            "forma_brake_xy_scale": FORMA_BRAKE_XY_SCALE if forma_parts_dir_str else None,
        },
        "detection": {
            "y_front": round(detection["y_front"], 6),
            "y_rear": round(detection["y_rear"], 6),
            "wheelbase": round(detection["wheelbase"], 6),
            "symmetrized": {k: round(v, 6) for k, v in detection["symmetrized"].items()},
            "wheel_centers": wheel_centers,
            "corners_raw": {
                k: {ck: round(cv, 6) if isinstance(cv, float) else cv for ck, cv in v.items()}
                for k, v in detection["corners_raw"].items()
            },
        },
        "cut_stats": cut_stats,
        "fender_hole_patch": fender_hole_patch,
        "wheel_well_check": wheel_well_check,
        "bvh_overlaps": bvh_overlaps,
        "objects": obj_stats,
        "glb": glb_info,
    }
    print("[wheels] RESULT_JSON=" + json.dumps(report, ensure_ascii=False))
    print(json.dumps(report, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
