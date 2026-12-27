"""Merge car exterior + interior GLBs into one GLB, scaling interior to fit inside."""
from __future__ import annotations
import argparse, sys
from pathlib import Path
import bpy
from mathutils import Vector

def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    p = argparse.ArgumentParser()
    p.add_argument("--exterior", required=True)
    p.add_argument("--interior", required=True)
    p.add_argument("--output", required=True)
    p.add_argument("--interior-scale", type=float, default=0.85, help="Scale interior relative to exterior cavity")
    p.add_argument("--interior-offset-z", type=float, default=0.02, help="Lift interior (m)")
    p.add_argument("--interior-offset-y", type=float, default=-0.05, help="Shift interior forward/back (m)")
    p.add_argument("--interior-rotate-z", type=float, default=180.0, help="Rotate interior around Z (deg)")
    return p.parse_args(argv)

def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def import_glb(path):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(path))
    return [o for o in bpy.context.scene.objects if o.type == "MESH" and o.name not in {b.name for b in before}]

def join(objs, name):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1: bpy.ops.object.join()
    obj = bpy.context.view_layer.objects.active
    obj.name = name
    return obj

def bounds(obj):
    pts = [obj.matrix_world @ Vector(c) for c in obj.bound_box]
    mn = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    mx = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    return mn, mx, mx-mn

def main():
    args = parse_args()
    clear_scene()
    ext = join(import_glb(args.exterior), "Exterior")
    interior = join(import_glb(args.interior), "Interior")
    # orientar interior (condutor virado para a frente)
    import math
    interior.rotation_mode = "XYZ"
    interior.rotation_euler[2] = math.radians(args.interior_rotate_z)
    bpy.ops.object.select_all(action="DESELECT"); interior.select_set(True); bpy.context.view_layer.objects.active=interior
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=False)
    # normalize interior to fit inside exterior
    emn, emx, es = bounds(ext)
    imn, imx, isz = bounds(interior)
    # scale interior to fit within exterior (slightly smaller)
    target = Vector((es.x*args.interior_scale*0.9, es.y*args.interior_scale*0.75, es.z*args.interior_scale*0.55))
    sx = target.x/isz.x if isz.x else 1
    sy = target.y/isz.y if isz.y else 1
    sz = target.z/isz.z if isz.z else 1
    s = min(sx, sy, sz)
    interior.scale = (s,s,s)
    bpy.ops.object.select_all(action="DESELECT"); interior.select_set(True); bpy.context.view_layer.objects.active=interior
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    imn, imx, isz = bounds(interior)
    # center interior inside exterior
    ecenter = (emn+emx)/2
    icenter = (imn+imx)/2
    interior.location.x += (ecenter.x - icenter.x)
    interior.location.y += (ecenter.y - icenter.y) + args.interior_offset_y
    interior.location.z += (emn.z + es.z*0.18 - imn.z) + args.interior_offset_z
    bpy.ops.object.select_all(action="DESELECT"); interior.select_set(True); bpy.context.view_layer.objects.active=interior
    bpy.ops.object.transform_apply(location=True, rotation=False, scale=False)

    # manter Exterior e Interior como objetos separados (nomes exatos para o Three.js)
    ext.name = "Exterior"
    interior.name = "Interior"
    bpy.ops.object.select_all(action="DESELECT")
    ext.select_set(True); interior.select_set(True)
    Path(args.output).parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(args.output),
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_normals=True,
        export_texcoords=False,
        export_materials="NONE",
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
    )
    kb = Path(args.output).stat().st_size / 1024.0
    print(f"[combo] exported={args.output} objects=Exterior,Interior size_kb={kb:.1f}")

if __name__ == "__main__":
    main()
