"""Car-specific wrapper around ComfyUI / TRELLIS.2.

- concept: generates a car concept image (3/4 view by default)
- clean: Qwen Edit limpa a imagem (clay, fundo branco, sem logo/sombra) antes do TRELLIS
- prepare: limpa a imagem e gera as 4 vistas (frente, trás, esquerda, direita)
- to3d: prepara as vistas e corre TRELLIS.2 multiview via scripts/car_3d_trellis.py

Usage:
  python scripts/car_3d_pipeline.py concept --out .cache/suv45.png
  python scripts/car_3d_pipeline.py prepare --image .cache/suv45.png --out-dir .cache/car3d/views
  python scripts/car_3d_pipeline.py to3d --image .cache/suv45.png --name SUV_45 --faces 90000 --resolution 1024 --sparse-resolution 32 --length-mm 4500 --width-mm 1850 --height-mm 1650 --out-dir .cache/car3d
"""
from __future__ import annotations
import argparse
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CAR_TRELLIS = ROOT / "scripts" / "car_3d_trellis.py"
BLENDER_EXE = (
    os.environ.get("BLENDER_EXE")
    or shutil.which("blender")
    or r"C:\Program Files\Blender Foundation\Blender 5.3\blender.exe"
)
CAR_POST = ROOT / "scripts" / "car_3d_blender_post.py"


def run(cmd: list[str]) -> None:
    print("+", " ".join(cmd), flush=True)
    r = subprocess.run(cmd)
    if r.returncode != 0:
        raise SystemExit(r.returncode)


def cmd_concept(args):
    prompt = args.prompt or (
        f"automotive design clay model render of a {args.body} car, {args.view}, "
        "matte light grey satin finish, sharp body creases, distinct wheel arches and detailed alloy rims, "
        "soft diffused studio lighting, isolated on pure solid #FFFFFF white background, zero ground shadow, "
        "no reflections, no logo, no badge, no text, orthographic-like clean proportions"
    )
    cmd = [sys.executable, str(CAR_TRELLIS), "concept", "--prompt", prompt,
           "--width", str(args.width), "--height", str(args.height),
           "--steps", str(args.steps), "--out", args.out]
    if args.seed is not None:
        cmd += ["--seed", str(args.seed)]
    run(cmd)


def cmd_clean(args):
    cmd = [sys.executable, str(CAR_TRELLIS), "clean", "--image", args.image, "--out", args.out]
    if args.prompt:
        cmd += ["--prompt", args.prompt]
    if args.seed is not None:
        cmd += ["--seed", str(args.seed)]
    run(cmd)


def _views_dir(args) -> Path:
    return Path(args.views_dir) if getattr(args, "views_dir", None) else Path(args.out_dir) / "views"


def cmd_prepare(args):
    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    cmd = [sys.executable, str(CAR_TRELLIS), "prepare", "--image", args.image, "--out-dir", str(out_dir)]
    if args.seed is not None:
        cmd += ["--seed", str(args.seed)]
    if args.no_clean:
        cmd.append("--no-clean")
    if getattr(args, "force", False):
        cmd.append("--force")
    run(cmd)


def _copy_layer(src: Path | None, dest: Path) -> bool:
    if src is None or not src.exists():
        return False
    dest.parent.mkdir(parents=True, exist_ok=True)
    if src.resolve() != dest.resolve():
        shutil.copyfile(src, dest)
    return True


def store_pipeline_layers(
    out_dir: Path,
    name: str,
    source: Path,
    views_dir: Path | None,
    views: dict[str, Path],
) -> dict:
    layers = out_dir / "layers"
    layers.mkdir(parents=True, exist_ok=True)
    stored = {
        "source": _copy_layer(source, layers / "00_source.png"),
        "clean": False,
        "views": {},
        "export": (layers / "08_export.glb").exists() or _copy_layer(out_dir / f"{name}.glb", layers / "08_export.glb"),
        "car": _copy_layer(out_dir / f"{name}_car.glb", layers / "09_car.glb"),
    }
    clean = None
    if views_dir is not None:
        clean = views_dir / "clean.png"
    if clean is None or not clean.exists():
        candidate = out_dir / f"{name}_clean.png"
        clean = candidate if candidate.exists() else None
    stored["clean"] = _copy_layer(clean, layers / "01_clean.png")
    for view_name, path in views.items():
        stored["views"][view_name] = _copy_layer(path, layers / f"02_{view_name}.png")
    manifest_path = layers / "layers.json"
    current = {}
    if manifest_path.exists():
        try:
            current = json.loads(manifest_path.read_text(encoding="utf-8"))
        except json.JSONDecodeError:
            current = {}
    missing_mesh = [
        filename
        for filename in ("04_raw.glb", "05_remesh.glb", "06_simplify.glb", "07_filled.glb")
        if not (layers / filename).exists()
    ]
    current.update(
        {
            "name": name,
            "pipeline": stored,
            "missingMeshStages": missing_mesh,
            "note": (
                "04_raw = gerador; 05_remesh; 06_simplify; 07_filled; "
                "08_export = export TRELLIS; 09_car = Blender. "
                "Com --skip-simplify, o GLB de trabalho é 05_remesh."
            ),
        }
    )
    manifest_path.write_text(json.dumps(current, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return stored


def _ready_views(views_dir: Path) -> dict[str, Path]:
    found = {}
    for name in ("front", "back", "left", "right"):
        path = views_dir / f"{name}.png"
        if path.exists():
            found[name] = path
    return found


def cmd_to3d(args):
    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    source = Path(args.image)
    image = source
    views: dict[str, Path] = {}
    views_dir: Path | None = None
    if not args.single_view:
        views_dir = _views_dir(args)
        existing = _ready_views(views_dir)
        if len(existing) < 4:
            prep = argparse.Namespace(
                image=str(image),
                out_dir=str(views_dir),
                seed=args.seed,
                no_clean=args.no_clean,
                force=False,
            )
            cmd_prepare(prep)
            existing = _ready_views(views_dir)
        views = existing
        if views.get("front"):
            image = views["front"]
        elif (views_dir / "clean.png").exists():
            image = views_dir / "clean.png"
    elif not args.no_clean:
        cleaned = out_dir / f"{args.name}_clean.png"
        clean_cmd = [sys.executable, str(CAR_TRELLIS), "clean", "--image", str(image), "--out", str(cleaned)]
        if args.seed is not None:
            clean_cmd += ["--seed", str(args.seed)]
        if args.force:
            clean_cmd.append("--force")
        run(clean_cmd)
        image = cleaned
    # 1) TRELLIS: multiview quando há vistas; senão uma só imagem já limpa
    cmd = [sys.executable, str(CAR_TRELLIS), "to3d", "--image", str(image), "--name", args.name,
           "--faces", str(args.faces), "--out-dir", str(out_dir),
           "--resolution", args.resolution, "--sparse-resolution", str(args.sparse_resolution)]
    if args.seed is not None:
        cmd += ["--seed", str(args.seed)]
    if args.force:
        cmd.append("--force")
    if args.skip_simplify:
        cmd.append("--skip-simplify")
    for key in ("front", "back", "left", "right"):
        if key in views:
            cmd += [f"--{key}", str(views[key])]
    run(cmd)

    src = out_dir / f"{args.name}.glb"
    if not src.exists():
        # trellis pipeline may name differently; fallback to newest glb
        glbs = sorted(out_dir.glob("*.glb"), key=lambda p: p.stat().st_mtime)
        if not glbs:
            raise SystemExit(f"No GLB found in {out_dir}")
        src = glbs[-1]

    # 2) car-specific blender normalization (optional but recommended)
    if args.no_blender:
        # cmd_combo expects <name>.glb even when TRELLIS exported under another basename.
        expected = out_dir / f"{args.name}.glb"
        if src != expected and not expected.exists():
            expected.write_bytes(src.read_bytes())
            src = expected
        store_pipeline_layers(out_dir, args.name, source, views_dir, views)
        print(f"[car] done (raw): {src}")
        print(f"[car] layers={out_dir / 'layers'}")
        return

    dst = out_dir / f"{args.name}_car.glb"
    if dst.exists() and not args.force:
        print(f"[car] reusing blender output {dst}")
    else:
        cmd = [str(BLENDER_EXE), "-b", "--factory-startup", "--python", str(CAR_POST), "--",
               "--input", str(src), "--output", str(dst)]
        if args.length_mm: cmd += ["--length-mm", str(args.length_mm)]
        if args.width_mm:  cmd += ["--width-mm", str(args.width_mm)]
        if args.height_mm: cmd += ["--height-mm", str(args.height_mm)]
        run(cmd)
    store_pipeline_layers(out_dir, args.name, source, views_dir, views)
    print(f"[car] raw={src}")
    print(f"[car] normalized={dst}")
    print(f"[car] layers={out_dir / 'layers'}")

def cmd_combo(args):
    """Generate exterior + interior meshes (separate TRELLIS passes) and merge into one GLB.

    O merge mantém dois objetos distintos, "Exterior" e "Interior", para o Three.js
    poder ocultar o interior no modo holográfico.
    """
    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    # exterior
    ext_args = argparse.Namespace(image=args.exterior_image, name=args.name + "_ext", out_dir=str(out_dir),
        faces=args.faces, seed=args.seed, length_mm=args.length_mm, width_mm=args.width_mm, height_mm=args.height_mm,
        no_blender=False, resolution=args.resolution, sparse_resolution=args.sparse_resolution,
        no_clean=False, single_view=False, views_dir=None, force=False, skip_simplify=False)
    cmd_to3d(ext_args)
    ext = out_dir / f"{args.name}_ext_car.glb"
    if not ext.exists():
        ext = out_dir / f"{args.name}_ext.glb"
    # interior
    int_args = argparse.Namespace(image=args.interior_image, name=args.name + "_int", out_dir=str(out_dir),
        faces=args.faces_interior, seed=None, length_mm=0, width_mm=0, height_mm=0, no_blender=True,
        resolution=args.resolution, sparse_resolution=args.sparse_resolution,
        no_clean=False, single_view=True, views_dir=None, force=False, skip_simplify=False)
    cmd_to3d(int_args)
    interior = out_dir / f"{args.name}_int.glb"
    merge_script = ROOT / "scripts" / "car_3d_blender_merge.py"
    out = out_dir / f"{args.name}_combo.glb"
    cmd = [str(BLENDER_EXE), "-b", "--factory-startup", "--python", str(merge_script), "--",
           "--exterior", str(ext), "--interior", str(interior), "--output", str(out)]
    run(cmd)
    print(f"[car] combo={out}")


def main():
    p = argparse.ArgumentParser()
    sub = p.add_subparsers(dest="cmd", required=True)

    c = sub.add_parser("concept")
    c.add_argument("--out", required=True)
    c.add_argument("--body", default="compact SUV")
    c.add_argument("--view", default="3/4 front view at 40 degrees, 15 degrees elevated camera angle")
    c.add_argument("--prompt", default=None)
    c.add_argument("--width", type=int, default=1024)
    c.add_argument("--height", type=int, default=768)
    c.add_argument("--steps", type=int, default=8)
    c.add_argument("--seed", type=int, default=None)
    c.set_defaults(func=cmd_concept)

    k = sub.add_parser("clean")
    k.add_argument("--image", required=True)
    k.add_argument("--out", required=True)
    k.add_argument("--prompt", default=None)
    k.add_argument("--seed", type=int, default=None)
    k.set_defaults(func=cmd_clean)

    prep = sub.add_parser("prepare")
    prep.add_argument("--image", required=True)
    prep.add_argument("--out-dir", required=True)
    prep.add_argument("--seed", type=int, default=None)
    prep.add_argument("--no-clean", action="store_true")
    prep.add_argument("--force", action="store_true", help="volta a gerar mesmo que a camada já exista")
    prep.set_defaults(func=cmd_prepare)

    t = sub.add_parser("to3d")
    t.add_argument("--image", required=True)
    t.add_argument("--name", required=True)
    t.add_argument("--out-dir", required=True)
    t.add_argument("--faces", type=int, default=90000)
    t.add_argument("--resolution", choices=["512", "1024", "1024_cascade", "1536_cascade"], default="1024")
    t.add_argument("--sparse-resolution", type=int, default=32)
    t.add_argument("--seed", type=int, default=None)
    t.add_argument("--length-mm", type=float, default=0)
    t.add_argument("--width-mm", type=float, default=0)
    t.add_argument("--height-mm", type=float, default=0)
    t.add_argument("--no-blender", action="store_true")
    t.add_argument("--no-clean", action="store_true", help="salta o Qwen Edit; só para uma imagem já limpa")
    t.add_argument("--single-view", action="store_true", help="usa só a imagem de entrada, sem gerar as 4 vistas")
    t.add_argument("--views-dir", default=None, help="pasta com front/back/left/right.png já preparados")
    t.add_argument("--force", action="store_true", help="volta a gerar mesmo que as camadas já existam")
    t.add_argument("--skip-simplify", action="store_true", help="fica com a malha do remesh; o simplify continua gravado à parte")
    t.set_defaults(func=cmd_to3d)

    cb = sub.add_parser("combo", help="Exterior + interior (2 passes TRELLIS) e merge num GLB")
    cb.add_argument("--exterior-image", required=True)
    cb.add_argument("--interior-image", required=True)
    cb.add_argument("--name", required=True)
    cb.add_argument("--out-dir", required=True)
    cb.add_argument("--faces", type=int, default=90000)
    cb.add_argument("--faces-interior", type=int, default=12000)
    cb.add_argument("--resolution", choices=["512", "1024", "1024_cascade", "1536_cascade"], default="1024")
    cb.add_argument("--sparse-resolution", type=int, default=32)
    cb.add_argument("--seed", type=int, default=None)
    cb.add_argument("--length-mm", type=float, default=0)
    cb.add_argument("--width-mm", type=float, default=0)
    cb.add_argument("--height-mm", type=float, default=0)
    cb.set_defaults(func=cmd_combo)

    args = p.parse_args()
    args.func(args)


if __name__ == "__main__":
    main()
