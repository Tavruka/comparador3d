"""Car-specific Blender post for TRELLIS GLB: no humanoid rig.
- joins meshes, cleans loose verts
- recenters on ground, aligns longest axis to Z (length)
- optional target dimensions (mm)
- faces -Y in Blender (= +Z in glTF), detects front vs. rear by third-zone vertex height
- clean shading for EdgesGeometry (EdgeSplit 30 deg + WeightedNormal)
- exports ultra-light Draco GLB (no materials; keeps UVs for the line texture)
Usage:
  blender -b --factory-startup --python car_3d_blender_post.py -- --input in.glb --output out.glb [--length-mm 4500 --width-mm 1800 --height-mm 1600]
"""
from __future__ import annotations
import argparse
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector


def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    p = argparse.ArgumentParser()
    p.add_argument("--input", required=True)
    p.add_argument("--output", required=True)
    p.add_argument("--length-mm", type=float, default=0)
    p.add_argument("--width-mm", type=float, default=0)
    p.add_argument("--height-mm", type=float, default=0)
    p.add_argument("--planar-angle", type=float, default=0.0, help="Decimate planar (graus) antes do shading; 0 desliga. Recomendado 3-5 para limpar superfícies planas.")
    p.add_argument("--edge-split-angle", type=float, default=60.0, help="Ângulo EdgeSplit em graus; 0 desliga. 60 evita partir curvas suaves.")
    return p.parse_args(argv)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def import_glb(path: Path):
    bpy.ops.import_scene.gltf(filepath=str(path))
    return [o for o in bpy.context.scene.objects if o.type == "MESH"]


def join_meshes(meshes):
    if not meshes:
        raise RuntimeError("No meshes imported")
    bpy.ops.object.select_all(action="DESELECT")
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    if len(meshes) > 1:
        bpy.ops.object.join()
    obj = bpy.context.view_layer.objects.active
    obj.name = "Car_Mesh"
    return obj


def cleanup(obj):
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.delete_loose()
    bpy.ops.mesh.remove_doubles(threshold=0.0002)
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")


def bounds(obj):
    pts = [obj.matrix_world @ Vector(c) for c in obj.bound_box]
    mn = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    mx = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    size = mx - mn
    return mn, mx, size


def third_zone_heights(obj):
    """Alturas médias e máximas dos vértices nos terços frontal (-Y) e traseiro (+Y)."""
    pts = [obj.matrix_world @ v.co for v in obj.data.vertices]
    if not pts:
        return None
    ys = [p.y for p in pts]
    y_min, y_max = min(ys), max(ys)
    length = y_max - y_min
    if length <= 1e-9:
        return None
    front_cut = y_min + length / 3.0
    rear_cut = y_max - length / 3.0
    front = [p.z for p in pts if p.y <= front_cut]
    rear = [p.z for p in pts if p.y >= rear_cut]
    if not front or not rear:
        return None
    return (sum(front) / len(front), max(front), sum(rear) / len(rear), max(rear))


def face_front(obj):
    """Vira o carro para -Y (frente em +Z no glTF) se o capô estiver mais alto que a traseira/tejadilho."""
    heights = third_zone_heights(obj)
    if not heights:
        return False
    f_mean, f_max, r_mean, r_max = heights
    # O capô (frente) é mais baixo que a traseira/tejadilho: média + máxima.
    inverted = (f_mean + f_max) > (r_mean + r_max)
    if inverted:
        # glTF import usa quaternions; sem isto rotation_euler é ignorado.
        obj.rotation_mode = "XYZ"
        obj.rotation_euler = (0, 0, obj.rotation_euler.z + math.pi)
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    print(
        f"[car-post] orientation={'rotated' if inverted else 'kept'} "
        f"front(-Y) mean/max=({f_mean:.3f},{f_max:.3f}) rear(+Y) mean/max=({r_mean:.3f},{r_max:.3f})"
    )
    return inverted


def normalize_vehicle(obj, target_l=0, target_w=0, target_h=0):
    # apply transforms
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    # O import glTF deixa rotation_mode="QUATERNION"; rotações por euler seriam ignoradas.
    obj.rotation_mode = "XYZ"
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)

    mn, mx, size = bounds(obj)
    # Align longest horizontal dimension to Y as length (Blender Y forward-ish) then keep Z up.
    dims = {"x": size.x, "y": size.y, "z": size.z}
    # assume Z is height if it's the smallest of (x,y,z) or close; otherwise pick smallest as height
    # heuristic: height is usually smallest among length/width/height in meters? not always. use min as height.
    height_axis = min(dims, key=dims.get)
    # rotate so height axis becomes Z
    if height_axis == "x":
        obj.rotation_euler = (0, 1.5707963267948966, 0)
    elif height_axis == "y":
        obj.rotation_euler = (1.5707963267948966, 0, 0)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)

    mn, mx, size = bounds(obj)
    # now Z is height; make the longer of X/Y be length (Y)
    if size.x > size.y:
        obj.rotation_euler = (0, 0, 1.5707963267948966)
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        mn, mx, size = bounds(obj)

    # scale to target if provided (mm -> m)
    if target_l > 0 and target_w > 0 and target_h > 0:
        sx = (target_w / 1000.0) / size.x if size.x else 1
        sy = (target_l / 1000.0) / size.y if size.y else 1
        sz = (target_h / 1000.0) / size.z if size.z else 1
        obj.scale = (sx, sy, sz)
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        mn, mx, size = bounds(obj)

    # center XY and put on ground
    center = (mn + mx) / 2
    obj.location.x -= center.x
    obj.location.y -= center.y
    obj.location.z -= mn.z
    bpy.ops.object.transform_apply(location=True, rotation=False, scale=False)

    # ensure all cars face the same way on Y (front = -Y in Blender -> +Z in glTF)
    face_front(obj)

    # shade smooth
    bpy.ops.object.shade_smooth()
    return obj


def export_glb(path: Path):
    path.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(path),
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_normals=True,
        export_texcoords=True,
        export_materials="NONE",
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
    )


def apply_shading(obj, planar_angle: float, edge_split_angle: float):
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    # Opcional: limpa triângulos inúteis em superfícies quase planas antes do shading.
    if planar_angle and planar_angle > 0:
        dec = obj.modifiers.new(name="DecimatePlanar", type="DECIMATE")
        dec.decimate_type = "DISSOLVE"
        dec.angle_limit = math.radians(planar_angle)
        bpy.ops.object.modifier_apply(modifier=dec.name)
        print(f"[car-post] planar decimate angle={planar_angle}°")
    # Normais: WeightedNormal suaviza; EdgeSplit só se ângulo alto (evita partir curvas suaves).
    if edge_split_angle and edge_split_angle > 0:
        edge = obj.modifiers.new(name="EdgeSplit", type="EDGE_SPLIT")
        edge.use_edge_angle = True
        edge.use_edge_sharp = True
        edge.split_angle = math.radians(edge_split_angle)
    weighted = obj.modifiers.new(name="WeightedNormal", type="WEIGHTED_NORMAL")
    weighted.keep_sharp = True


def main():
    args = parse_args()
    clear_scene()
    meshes = import_glb(Path(args.input))
    obj = join_meshes(meshes)
    cleanup(obj)
    normalize_vehicle(obj, args.length_mm, args.width_mm, args.height_mm)
    apply_shading(obj, args.planar_angle, args.edge_split_angle)
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    export_glb(Path(args.output))
    mn, mx, size = bounds(obj)
    kb = Path(args.output).stat().st_size / 1024.0
    print(f"[car-post] exported={args.output} size_m=({size.x:.4f},{size.y:.4f},{size.z:.4f}) size_kb={kb:.1f}")


if __name__ == "__main__":
    main()
