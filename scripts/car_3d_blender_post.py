"""Car-specific Blender post for TRELLIS GLB: no humanoid rig.
- joins meshes, cleans loose verts
- optional small disconnected island removal (--drop-small)
- recenters on ground, aligns longest axis to Y (length), Z up
- optional target dimensions (mm)
- faces -Y in Blender (= +Z in glTF), detects front vs. rear by third-zone vertex height
- optional X-axis symmetrization (--symmetrize-x) and wheelbase underbody flattening (--flatten-bottom)
- optional Corrective Smooth (--smooth-iters) and planar Decimate (--planar-angle)
- clean shading for EdgesGeometry (EdgeSplit default 60.0 deg + WeightedNormal)
- exports ultra-light Draco GLB (no materials by default; keeps UVs; optional --keep-materials with WebP)
Usage:
  blender -b --factory-startup --python car_3d_blender_post.py -- --input in.glb --output out.glb [--length-mm 4500 --width-mm 1800 --height-mm 1600] [--preserve-orientation] [--decimate-target 0] [--keep-materials] [--no-draco] [--drop-small 0.01] [--symmetrize-x] [--flatten-bottom 0.015] [--smooth-iters 3] [--planar-angle 0] [--edge-split-angle 60]
"""
from __future__ import annotations
import argparse
from collections import deque
import math
import sys
from pathlib import Path

import bmesh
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
    p.add_argument("--decimate-target", type=int, default=0, help="Decimate Collapse para este número alvo de triângulos antes do shading se exceder; 0 desliga.")
    p.add_argument("--edge-split-angle", type=float, default=60.0, help="Ângulo EdgeSplit em graus; 0 desliga. 60 evita partir curvas suaves.")
    p.add_argument("--preserve-orientation", action="store_true", default=False, help="Mantém orientação original (salta heurísticas de eixos e face_front); apenas aplica transformações, escala, centra XY e assenta z=0.")
    p.add_argument("--keep-materials", action="store_true", default=False, help="Mantém materiais/texturas no GLB (export_materials=EXPORT, WEBP quality=88).")
    p.add_argument("--no-draco", action="store_true", default=False, help="Exporta GLB sem compressão Draco.")
    p.add_argument("--drop-small", type=float, default=0.0, help="Remove ilhas desconectadas menores que esta fração do total de faces (ex.: 0.01 ou 0.03); 0 desliga.")
    p.add_argument("--symmetrize-x", action="store_true", default=False, help="Corta metade -X e aplica Mirror em X após normalização.")
    p.add_argument("--flatten-bottom", type=float, default=0.0, help="Nivela vértices sob a embaleira (|y| < 0.24*length e z < value) para z=value; 0 desliga.")
    p.add_argument("--smooth-iters", type=int, default=0, help="Iterações de Corrective Smooth (LENGTH_WEIGHTED, factor=0.4) antes de EdgeSplit+WeightedNormal; 0 desliga. Recomendado 2..4.")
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


def normalize_vehicle(obj, target_l=0, target_w=0, target_h=0, preserve_orientation=False):
    # apply transforms
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    # O import glTF deixa rotation_mode="QUATERNION"; rotações por euler seriam ignoradas.
    obj.rotation_mode = "XYZ"
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)

    mn, mx, size = bounds(obj)
    if not preserve_orientation:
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
    else:
        print("[car-post] orientation=preserved (skipped axis heuristics and face_front)")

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
    if not preserve_orientation:
        face_front(obj)

    # shade smooth
    bpy.ops.object.shade_smooth()
    return obj


def drop_small_islands(obj, min_fraction: float):
    """Remove ilhas desconectadas menores que min_fraction das faces totais (BFS por arestas/vértices)."""
    if not min_fraction or min_fraction <= 0:
        return
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bm.faces.ensure_lookup_table()
    total_faces = len(bm.faces)
    if total_faces == 0:
        bm.free()
        return

    visited = set()
    components = []
    for face in bm.faces:
        idx = face.index
        if idx in visited:
            continue
        comp = []
        queue = deque([face])
        visited.add(idx)
        while queue:
            cur = queue.popleft()
            comp.append(cur)
            for v in cur.verts:
                for nf in v.link_faces:
                    nidx = nf.index
                    if nidx not in visited:
                        visited.add(nidx)
                        queue.append(nf)
        components.append(comp)

    threshold = total_faces * min_fraction
    largest = max(components, key=len)
    to_delete_faces = []
    removed_islands = 0
    for comp in components:
        if comp is not largest and len(comp) < threshold:
            to_delete_faces.extend(comp)
            removed_islands += 1

    if to_delete_faces:
        bmesh.ops.delete(bm, geom=to_delete_faces, context="FACES")
        # Remove eventuais arestas/vértices soltos remanescentes
        loose_edges = [e for e in bm.edges if not e.link_faces]
        if loose_edges:
            bmesh.ops.delete(bm, geom=loose_edges, context="EDGES")
        loose_verts = [v for v in bm.verts if not v.link_edges]
        if loose_verts:
            bmesh.ops.delete(bm, geom=loose_verts, context="VERTS")
        bm.to_mesh(obj.data)
        obj.data.update()

    kept_faces = len(bm.faces)
    bm.free()
    print(
        f"[car-post] drop-small fraction={min_fraction} components={len(components)} "
        f"removed_islands={removed_islands} removed_faces={len(to_delete_faces)} kept_faces={kept_faces}"
    )


def symmetrize_x(obj):
    """Corta metade -X via bisect_plane e aplica Mirror em X com merge."""
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj

    before_verts = len(obj.data.vertices)
    before_faces = len(obj.data.polygons)

    bm = bmesh.new()
    bm.from_mesh(obj.data)
    geom = list(bm.verts) + list(bm.edges) + list(bm.faces)
    bmesh.ops.bisect_plane(
        bm,
        geom=geom,
        plane_co=(0.0, 0.0, 0.0),
        plane_no=(1.0, 0.0, 0.0),
        clear_inner=True,
    )
    bm.to_mesh(obj.data)
    obj.data.update()
    bm.free()

    mir = obj.modifiers.new(name="MirrorX", type="MIRROR")
    mir.use_axis[0] = True
    mir.use_axis[1] = False
    mir.use_axis[2] = False
    mir.use_mirror_merge = True
    mir.merge_threshold = 0.0005
    bpy.ops.object.modifier_apply(modifier=mir.name)

    after_verts = len(obj.data.vertices)
    after_faces = len(obj.data.polygons)
    print(
        f"[car-post] symmetrize-x verts={before_verts}->{after_verts} "
        f"faces={before_faces}->{after_faces} merge_threshold=0.0005"
    )


def flatten_bottom(obj, value: float):
    """Nivela vértices na zona entre eixos (|y| < 0.24 * length e z < value) para z=value."""
    if not value or value <= 0:
        return
    mn, mx, size = bounds(obj)
    half_zone = 0.24 * size.y
    mw = obj.matrix_world
    mw_inv = mw.inverted()
    leveled = 0
    for v in obj.data.vertices:
        p = mw @ v.co
        if abs(p.y) < half_zone and p.z < value:
            p.z = value
            v.co = mw_inv @ p
            leveled += 1
    if leveled:
        obj.data.update()
    print(f"[car-post] flatten-bottom value={value:.4f} half_zone={half_zone:.4f} leveled_verts={leveled}")


def reground(obj):
    mn, mx, size = bounds(obj)
    if abs(mn.z) > 1e-6:
        bpy.ops.object.select_all(action="DESELECT")
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        obj.location.z -= mn.z
        bpy.ops.object.transform_apply(location=True, rotation=False, scale=False)
        print(f"[car-post] reground delta_z={-mn.z:.6f}")


def mesh_stats(obj):
    depsgraph = bpy.context.evaluated_depsgraph_get()
    eval_obj = obj.evaluated_get(depsgraph)
    eval_mesh = eval_obj.to_mesh()
    eval_mesh.calc_loop_triangles()
    verts = len(eval_mesh.vertices)
    tris = len(eval_mesh.loop_triangles)
    eval_obj.to_mesh_clear()
    return verts, tris


def export_glb(path: Path, keep_materials: bool = False, no_draco: bool = False):
    path.parent.mkdir(parents=True, exist_ok=True)
    kwargs = dict(
        filepath=str(path),
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_normals=True,
        export_texcoords=True,
        export_materials="EXPORT" if keep_materials else "NONE",
        export_draco_mesh_compression_enable=not no_draco,
    )
    if not no_draco:
        kwargs["export_draco_mesh_compression_level"] = 6
    if keep_materials:
        kwargs["export_image_format"] = "WEBP"
        kwargs["export_image_quality"] = 88
        try:
            bpy.ops.export_scene.gltf(**kwargs)
            return
        except TypeError as exc:
            print(f"[car-post] warn: export_image_quality not supported ({exc}); retrying without it")
            kwargs.pop("export_image_quality", None)
    bpy.ops.export_scene.gltf(**kwargs)


def decimate_to_target(obj, target_tris: int):
    if not target_tris or target_tris <= 0:
        return
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    _, current_tris = mesh_stats(obj)
    if current_tris <= target_tris:
        print(f"[car-post] decimate-target skipped current_tris={current_tris} <= target={target_tris}")
        return
    ratio = max(0.001, min(1.0, float(target_tris) / float(current_tris)))
    dec = obj.modifiers.new(name="DecimateTarget", type="DECIMATE")
    dec.decimate_type = "COLLAPSE"
    dec.ratio = ratio
    bpy.ops.object.modifier_apply(modifier=dec.name)
    _, after_tris = mesh_stats(obj)
    print(f"[car-post] decimate-target ratio={ratio:.6f} tris={current_tris}->{after_tris} target={target_tris}")


def apply_shading(obj, planar_angle: float, edge_split_angle: float, smooth_iters: int = 0):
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
    # Opcional: suaviza micro-facetas mantendo arestas e volume antes de EdgeSplit + WeightedNormal.
    if smooth_iters and smooth_iters > 0:
        cs = obj.modifiers.new(name="CorrectiveSmooth", type="CORRECTIVE_SMOOTH")
        cs.factor = 0.4
        cs.iterations = smooth_iters
        cs.smooth_type = "LENGTH_WEIGHTED"
        bpy.ops.object.modifier_apply(modifier=cs.name)
        print(f"[car-post] corrective smooth iters={smooth_iters} factor=0.4 type=LENGTH_WEIGHTED")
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
    wheel_names = {m.name for m in meshes if m.name.startswith("Wheel_") or m.name == "Wheel_Wells"}
    if wheel_names:
        raise RuntimeError(
            "car_3d_blender_post.py junta todas as malhas num único Car_Mesh e, por omissão, exporta sem "
            f"materiais (use --keep-materials só no corpo). Detetado: {sorted(wheel_names)}. "
            "Para o export final com Wheel_FL/FR/RL/RR separados, usar a saída de car_3d_replace_wheels.py "
            "sem passar por car_3d_blender_post."
        )
    obj = join_meshes(meshes)
    cleanup(obj)
    if args.drop_small and args.drop_small > 0:
        drop_small_islands(obj, args.drop_small)
    normalize_vehicle(
        obj,
        args.length_mm,
        args.width_mm,
        args.height_mm,
        preserve_orientation=args.preserve_orientation,
    )
    if args.symmetrize_x:
        symmetrize_x(obj)
    if args.flatten_bottom and args.flatten_bottom > 0:
        flatten_bottom(obj, args.flatten_bottom)
    if args.decimate_target and args.decimate_target > 0:
        decimate_to_target(obj, args.decimate_target)
    apply_shading(obj, args.planar_angle, args.edge_split_angle, args.smooth_iters)
    if args.symmetrize_x or (args.smooth_iters and args.smooth_iters > 0) or (args.flatten_bottom and args.flatten_bottom > 0):
        reground(obj)
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    export_glb(Path(args.output), keep_materials=args.keep_materials, no_draco=args.no_draco)
    mn, mx, size = bounds(obj)
    verts, tris = mesh_stats(obj)
    out_bytes = Path(args.output).stat().st_size
    kb = out_bytes / 1024.0
    print(
        f"[car-post] exported={args.output} "
        f"mn=({mn.x:.6f},{mn.y:.6f},{mn.z:.6f}) mx=({mx.x:.6f},{mx.y:.6f},{mx.z:.6f}) "
        f"size_m=({size.x:.4f},{size.y:.4f},{size.z:.4f}) "
        f"verts={verts} tris={tris} bytes={out_bytes} size_kb={kb:.1f}"
    )


if __name__ == "__main__":
    main()
