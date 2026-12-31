"""Blender: orienta, escala e simetriza malha VecShape coarse (sem Draco).

Uso:
  blender -b --factory-startup --python scripts/car_3d_blender_vecshape_coarse.py -- \\
    --input geo/vecshape_raw.glb --output geo/vecshape_coarse_sym.glb \\
    --width-m 1.85 --length-m 4.50 --height-m 1.65 --target-tris 105000
"""
from __future__ import annotations

import argparse
import json
import math
import sys
from pathlib import Path

import bmesh
import bpy
TARGET_TRIS_DEFAULT = 105_000


def parse_args() -> argparse.Namespace:
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    p = argparse.ArgumentParser()
    p.add_argument("--input", required=True)
    p.add_argument("--output", required=True)
    p.add_argument("--width-m", type=float, required=True, help="Largura alvo (m), da identidade.")
    p.add_argument("--length-m", type=float, required=True, help="Comprimento alvo (m).")
    p.add_argument("--height-m", type=float, required=True, help="Altura alvo (m).")
    p.add_argument("--target-tris", type=int, default=TARGET_TRIS_DEFAULT)
    return p.parse_args(argv)


def stats_bm(obj: bpy.types.Object, tw: float, tl: float, th: float) -> dict:
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bm.verts.ensure_lookup_table()
    bm.edges.ensure_lookup_table()
    bm.faces.ensure_lookup_table()
    n_v = len(bm.verts)
    n_f = len(bm.faces)
    bnd = sum(1 for e in bm.edges if e.is_boundary)
    nm = sum(1 for e in bm.edges if not e.is_manifold)
    area = float(sum(f.calc_area() for f in bm.faces))
    vol = float(bm.calc_volume(signed=True))
    bm.free()
    return {
        "verts": n_v,
        "faces": n_f,
        "boundary_edges": bnd,
        "non_manifold_edges": nm,
        "area_m2": round(area, 4),
        "signed_vol_m3": round(vol, 4),
        "target_dims_m": [tw, tl, th],
    }


def normalize_to_target(obj: bpy.types.Object, tw: float, tl: float, th: float) -> None:
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.context.view_layer.update()
    vs = [v.co for v in obj.data.vertices]
    xs = [v.x for v in vs]
    ys = [v.y for v in vs]
    zs = [v.z for v in vs]
    cx = 0.5 * (min(xs) + max(xs))
    cy = 0.5 * (min(ys) + max(ys))
    zmin = min(zs)
    dx = max(xs) - min(xs)
    dy = max(ys) - min(ys)
    dz = max(zs) - min(zs)
    for v in obj.data.vertices:
        v.co.x = (v.co.x - cx) * (tw / dx)
        v.co.y = (v.co.y - cy) * (tl / dy)
        v.co.z = (v.co.z - zmin) * (th / dz)
    obj.data.update()


def main() -> None:
    args = parse_args()
    src = Path(args.input)
    dst = Path(args.output)
    tw, tl, th = args.width_m, args.length_m, args.height_m
    target_tris = args.target_tris

    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(src))

    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    if not meshes:
        raise RuntimeError(f"No meshes in {src}")

    bpy.ops.object.select_all(action="DESELECT")
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    if len(meshes) > 1:
        bpy.ops.object.join()
    obj = bpy.context.view_layer.objects.active
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    obj.rotation_mode = "XYZ"
    obj.rotation_euler = (0.0, 0.0, math.pi * 0.5)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.context.view_layer.update()

    dims_rot = [float(d) for d in obj.dimensions]
    if not (dims_rot[1] > dims_rot[0] and dims_rot[1] > dims_rot[2]):
        raise RuntimeError(f"Unexpected axis order after +90Z rotation: {dims_rot}")

    normalize_to_target(obj, tw, tl, th)
    print("AFTER_SCALE_RAW:", json.dumps(stats_bm(obj, tw, tl, th)), flush=True)

    cur_faces = len(obj.data.polygons)
    if cur_faces > target_tris:
        mod_dec = obj.modifiers.new(name="Decimate", type="DECIMATE")
        mod_dec.decimate_type = "COLLAPSE"
        mod_dec.ratio = float(target_tris) / float(cur_faces)
        mod_dec.use_collapse_triangulate = True
        bpy.ops.object.modifier_apply(modifier=mod_dec.name)

    print("AFTER_DECIMATE:", json.dumps(stats_bm(obj, tw, tl, th)), flush=True)

    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.bisect_plane(
        bm,
        geom=bm.verts[:] + bm.edges[:] + bm.faces[:],
        plane_co=(0.0, 0.0, 0.0),
        plane_no=(1.0, 0.0, 0.0),
        clear_inner=True,
        clear_outer=False,
        dist=1e-6,
    )
    bm.to_mesh(obj.data)
    bm.free()
    obj.data.update()

    mod_mir = obj.modifiers.new(name="MirrorX", type="MIRROR")
    mod_mir.use_axis = (True, False, False)
    mod_mir.merge_threshold = 2e-5
    bpy.ops.object.modifier_apply(modifier=mod_mir.name)

    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    vol = bm.calc_volume(signed=True)
    if vol < 0.0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    bm.to_mesh(obj.data)
    bm.free()
    obj.data.update()
    obj.data.validate(verbose=True)

    normalize_to_target(obj, tw, tl, th)
    for p in obj.data.polygons:
        p.use_smooth = True

    final_stats = stats_bm(obj, tw, tl, th)
    print("FINAL_COARSE_SYM:", json.dumps(final_stats), flush=True)

    dst.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.export_scene.gltf(
        filepath=str(dst),
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=True,
        export_materials="NONE",
        export_draco_mesh_compression_enable=False,
    )
    print(json.dumps({"ok": True, "output": str(dst), "stats": final_stats}, ensure_ascii=False), flush=True)


if __name__ == "__main__":
    main()