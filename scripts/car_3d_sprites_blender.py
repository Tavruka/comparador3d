"""Renderiza N vistas (sprites) de um GLB em Blender, sem browser.

Mesma convenção que src/utils/exportSprites.ts: índice 00 = frente (nariz virado para a câmara),
cada passo roda 360/N graus no sentido anti-horário visto de cima (04 = lateral com a frente à
direita, com N = 16). Escala fixa em metros (--ortho-m) para todos os carros ficarem à mesma escala.

  blender -b --factory-startup --python scripts/car_3d_sprites_blender.py -- \
      --input public/models/generic/suv_concept_45.glb --out-dir .cache/sprites/suv_concept_45 --length-mm 4500
Saída: <out-dir>/00.webp … 15.webp (RGBA, fundo transparente).
"""
import argparse
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector


def parse():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    p = argparse.ArgumentParser()
    p.add_argument("--input", required=True)
    p.add_argument("--out-dir", required=True)
    p.add_argument("--count", type=int, default=16)
    p.add_argument("--width", type=int, default=480)
    p.add_argument("--height", type=int, default=270)
    p.add_argument("--ortho-m", type=float, default=6.0, help="largura da imagem em metros (igual para todos os carros)")
    p.add_argument("--elevation", type=float, default=12.0)
    p.add_argument("--format", default="WEBP", choices=["WEBP", "PNG"])
    p.add_argument("--length-mm", type=float, default=4500, help="comprimento real; os GLBs da pipeline vêm normalizados a 1")
    p.add_argument("--color", default="0.78,0.84,0.90", help="cor RGB 0-1 do modelo")
    return p.parse_args(argv)


def main():
    a = parse()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(Path(a.input).resolve()))
    scene = bpy.context.scene
    meshes = [o for o in scene.objects if o.type == "MESH"]
    # O GLB combinado traz o Interior separado: nos sprites só interessa o exterior.
    for o in list(scene.objects):
        if o.name.startswith("Interior"):
            for child in [o, *o.children_recursive]:
                child.hide_render = True
    meshes = [o for o in meshes if not o.hide_render]
    if not meshes:
        sys.exit("GLB sem malhas visíveis")

    # Pivot no centro (X/Y) e rodas no chão (Z = 0).
    pts = [o.matrix_world @ Vector(c) for o in meshes for c in o.bound_box]
    lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    pivot = bpy.data.objects.new("pivot", None)
    scene.collection.objects.link(pivot)
    roots = [o for o in scene.objects if o.parent is None and o is not pivot]
    offset = Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z))
    for o in roots:
        o.parent = pivot
        o.location -= offset
    # Escala ao comprimento real (o lado horizontal maior), para a escala ser igual entre carros.
    k = (a.length_mm / 1000) / max(hi.x - lo.x, hi.y - lo.y)
    pivot.scale = (k, k, k)
    height = (hi.z - lo.z) * k

    # Câmara ortográfica do lado -Y (o nariz glTF +Z fica em -Y no Blender), elevada.
    cam_data = bpy.data.cameras.new("cam")
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = a.ortho_m
    cam = bpy.data.objects.new("cam", cam_data)
    scene.collection.objects.link(cam)
    tilt = math.radians(a.elevation)
    target = Vector((0, 0, height * 0.45))
    cam.location = target + Vector((0, -math.cos(tilt), math.sin(tilt))) * 20
    cam.rotation_euler = (math.pi / 2 - tilt, 0, 0)
    scene.camera = cam

    scene.render.engine = "BLENDER_WORKBENCH"
    shading = scene.display.shading
    shading.light = "STUDIO"
    shading.color_type = "SINGLE"
    shading.single_color = tuple(float(c) for c in a.color.split(","))
    shading.show_cavity = True
    shading.cavity_type = "BOTH"
    shading.show_object_outline = True
    shading.object_outline_color = (0.02, 0.03, 0.05)
    shading.show_specular_highlight = True
    scene.render.film_transparent = True
    scene.render.resolution_x = a.width
    scene.render.resolution_y = a.height
    scene.render.resolution_percentage = 100
    scene.display.render_aa = "16"
    scene.view_settings.view_transform = "Standard"
    img = scene.render.image_settings
    img.file_format = a.format
    img.color_mode = "RGBA"
    if a.format == "WEBP":
        img.quality = 88

    out = Path(a.out_dir).resolve()
    out.mkdir(parents=True, exist_ok=True)
    ext = "webp" if a.format == "WEBP" else "png"
    for i in range(a.count):
        pivot.rotation_euler = (0, 0, 2 * math.pi * i / a.count)
        scene.render.filepath = str(out / f"{i:02d}.{ext}")
        bpy.ops.render.render(write_still=True)
    print(f"[sprites] {a.count} vistas em {out}")


main()

