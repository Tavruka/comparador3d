"""Blender: calibra canal roughness (Image_1) no GLB baked (pintura G≈0.34, vidro/óticas G≈0.06).

Uso:
  blender -b --factory-startup --python scripts/car_3d_calibrate_orm.py -- in.glb out.glb
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import bpy
import numpy as np

argv = sys.argv
args = argv[argv.index("--") + 1 :] if "--" in argv else []
if len(args) < 2:
    raise SystemExit("usage: blender -b --python calibrate_orm_sedan_path.py -- in.glb out.glb")
inp, outp = Path(args[0]), Path(args[1])

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(inp))
objs = [o for o in bpy.context.scene.objects if o.type == "MESH"]
body = objs[0]
for o in objs[1:]:
    bpy.data.objects.remove(o, unlink=True)

img0 = bpy.data.images.get("Image_0")
img1 = bpy.data.images.get("Image_1")
if not img0 or not img1:
    raise RuntimeError("Image_0/Image_1 em falta")

w, h = img0.size
px0 = np.array(img0.pixels[:], dtype=np.float32).reshape(h, w, 4)
px1 = np.array(img1.pixels[:], dtype=np.float32).reshape(h, w, 4)

lum = 0.2126 * px0[..., 0] + 0.7152 * px0[..., 1] + 0.0722 * px0[..., 2]
sat = px0[..., :3].max(axis=-1) - px0[..., :3].min(axis=-1)

paint_w = np.clip((lum - 0.70) / 0.08, 0, 1) * np.clip((0.14 - sat) / 0.06, 0, 1)
glass_w = np.clip((0.20 - lum) / 0.07, 0, 1) * np.clip((0.12 - sat) / 0.05, 0, 1)
opt_w = np.clip((0.35 - lum) / 0.20, 0, 1) * np.clip((0.18 - sat) / 0.10, 0, 1)
dark_trim = np.clip((0.12 - lum) / 0.05, 0, 1) * np.clip((0.10 - sat) / 0.05, 0, 1)

rough = px1[..., 1].copy()
rough = rough * (1 - paint_w) + np.minimum(rough, 0.34) * paint_w
glass_opt = np.maximum(glass_w, opt_w)
rough = rough * (1 - glass_opt) + 0.06 * glass_opt
rough = rough * (1 - dark_trim * 0.35) + 0.06 * (dark_trim * 0.35)
px1[..., 1] = rough

img1.pixels[:] = px1.reshape(-1)
img1.update()
img0.update()

for mat in bpy.data.materials:
    if not mat.use_nodes:
        continue
    if mat.node_tree:
        for n in mat.node_tree.nodes:
            if n.type == "BSDF_PRINCIPLED":
                n.inputs["Metallic"].default_value = 1.0
                n.inputs["Roughness"].default_value = 1.0

bpy.ops.export_scene.gltf(
    filepath=str(outp),
    export_format="GLB",
    export_apply=False,
    export_image_format="WEBP",
    export_image_quality=88,
    export_materials="EXPORT",
)

stats = {
    "paint_pixels": int((paint_w > 0.5).sum()),
    "glass_pixels": int((glass_opt > 0.5).sum()),
    "out_bytes": outp.stat().st_size,
}
print("[orm] RESULT_JSON=" + json.dumps(stats))