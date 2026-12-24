"""
Teste de ponta a ponta com um carro sintético de forma conhecida (precisa de `bpy`).

    python tests/selftest.py

Gera vistas ortogonais de um fastback com medidas diferentes do molde Sedan,
corre a extração e o ajuste, e compara o resultado com a forma original.
"""
import copy
import json
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(HERE))
import bpy  # noqa: E402
import numpy as np  # noqa: E402
from PIL import Image, ImageDraw  # noqa: E402

import create_base_templates as templates  # noqa: E402
from fit_template_blender import evaluated, silhouette  # noqa: E402

ID = "teste-sintetico"


def truth():
    spec = copy.deepcopy(templates.SPECS["Sedan"])
    spec.update(L=4.72, W=1.89, H=1.42, wb=2.92, front=0.43,
                top=[(0, .66), (.05, .76), (.14, .80), (.30, .94), (.46, 1), (.58, .96),
                     (.73, .64), (.90, .53), (.97, .45), (1, .38)])
    return spec


def draw(objects, path, horizontal, sign):
    """Silhueta ortogonal em PNG com transparência (1 px = 2,5 mm)."""
    scale, size = 400, (2200, 800)
    image = Image.new("L", size)
    pen = ImageDraw.Draw(image)
    for obj in objects:
        matrix = np.array(obj.matrix_world)
        co = np.array([v.co for v in obj.data.vertices]) @ matrix[:3, :3].T + matrix[:3, 3]
        for face in obj.data.polygons:
            pen.polygon([(size[0] / 2 + sign * co[i, horizontal] * scale, size[1] - 60 - co[i, 2] * scale)
                         for i in face.vertices], fill=255)
    rgba = Image.new("RGBA", size, (120, 120, 120, 0))
    rgba.putalpha(image)
    rgba.save(path)


def main():
    tmp = Path(tempfile.mkdtemp())
    spec = truth()
    body, wheels, _ = templates.build(spec)
    bpy.context.view_layer.update()
    # Lateral vista da esquerda do carro: a frente (-Y) fica à esquerda.
    draw([body, *wheels], tmp / "side.png", 1, 1)
    draw([body, *wheels], tmp / "front.png", 0, 1)
    draw([body, *wheels], tmp / "rear.png", 0, -1)
    co, edges = evaluated(body)
    stations = np.linspace(-spec["L"] / 2 + 0.05, spec["L"] / 2 - 0.05, 120)
    expected = silhouette(co, edges, 1, 2, stations)

    height = float(co[:, 2].max())
    dims = {"lengthMm": round(float(np.ptp(co[:, 1])) * 1000), "widthMm": round(spec["W"] * 1000),
            "heightMm": round(height * 1000), "wheelbaseMm": round(spec["wb"] * 1000)}
    data = tmp / "veiculos.json"
    data.write_text(json.dumps([{"id": ID, "bodyStyle": "Sedan", "dimensions": dims}]))

    subprocess.run([sys.executable, str(HERE / "extract_silhouettes.py"), ID, "--data", str(data),
                    "--side", str(tmp / "side.png"), "--front", str(tmp / "front.png"),
                    "--rear", str(tmp / "rear.png")], check=True)
    out = tmp / "fit.glb"
    subprocess.run([sys.executable, str(HERE / "fit_template_blender.py"), ID, "--data", str(data),
                    "--out", str(out)], check=True)

    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(out))
    meshes = {o.name: o for o in bpy.context.scene.objects if o.type == "MESH"}
    result = meshes["Body"]
    bpy.context.view_layer.update()
    co, edges = evaluated(result)
    matrix = np.array(result.matrix_world)
    co = co @ matrix[:3, :3].T + matrix[:3, 3]
    error = np.abs(silhouette(co, edges, 1, 2, stations) - expected) * 1000
    size = [float(np.ptp(co[:, 1])), float(2 * np.abs(co[:, 0]).max()), float(co[:, 2].max())]
    wheelbase = meshes["Wheel_RL"].location.y - meshes["Wheel_FL"].location.y
    print(f"Perfil superior vs. original: média {error.mean():.1f} mm, p95 {np.percentile(error, 95):.1f} mm, máx {error.max():.1f} mm")
    print(f"Medidas L/W/H (m): {[round(s, 4) for s in size]}  entre eixos {wheelbase:.4f}")
    print("GLB:", out)
    want = [dims[k] / 1000 for k in ("lengthMm", "widthMm", "heightMm")]
    assert np.allclose(size, want, atol=0.002), (size, want)
    assert abs(wheelbase - spec["wb"]) < 0.001
    assert np.percentile(error, 95) < 40
    assert set(m.name.split(".")[0] for m in result.data.materials) >= {"BodyPaint", "Glass", "Lights"}
    print("OK")


if __name__ == "__main__":
    main()
