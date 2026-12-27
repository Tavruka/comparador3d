"""Car-specific wrapper around trellis2_pipeline.py.

- concept: generates a car concept image (3/4 view by default)
- to3d: runs TRELLIS.2 via existing pipeline (no humanoid post), then applies car Blender post

Usage:
  python scripts/car_3d_pipeline.py concept --out .cache/suv45.png
  python scripts/car_3d_pipeline.py to3d --image .cache/suv45.png --name SUV_45 --faces 18000 --length-mm 4500 --width-mm 1850 --height-mm 1650 --out-dir .cache/car3d
"""
from __future__ import annotations
import argparse
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TRELLIS = Path(r"D:\codex\export\tools\trellis2_pipeline.py")
BLENDER_EXE = Path(r"C:\Program Files\Blender Foundation\Blender 5.3\blender.exe")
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
    cmd = [sys.executable, str(TRELLIS), "concept", "--prompt", prompt,
           "--width", str(args.width), "--height", str(args.height),
           "--steps", str(args.steps), "--out", args.out]
    if args.seed is not None:
        cmd += ["--seed", str(args.seed)]
    run(cmd)


def cmd_to3d(args):
    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    # 1) generic TRELLIS generation (no humanoid blender post)
    cmd = [sys.executable, str(TRELLIS), "to3d", "--image", args.image, "--name", args.name,
           "--faces", str(args.faces), "--out-dir", str(out_dir)]
    if args.seed is not None:
        cmd += ["--seed", str(args.seed)]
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
        print(f"[car] done (raw): {src}")
        return

    dst = out_dir / f"{args.name}_car.glb"
    cmd = [str(BLENDER_EXE), "-b", "--factory-startup", "--python", str(CAR_POST), "--",
           "--input", str(src), "--output", str(dst)]
    if args.length_mm: cmd += ["--length-mm", str(args.length_mm)]
    if args.width_mm:  cmd += ["--width-mm", str(args.width_mm)]
    if args.height_mm: cmd += ["--height-mm", str(args.height_mm)]
    run(cmd)
    print(f"[car] raw={src}")
    print(f"[car] normalized={dst}")

def cmd_combo(args):
    """Generate exterior + interior meshes (separate TRELLIS passes) and merge into one GLB.

    O merge mantém dois objetos distintos, "Exterior" e "Interior", para o Three.js
    poder ocultar o interior no modo holográfico.
    """
    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    # exterior
    ext_args = argparse.Namespace(image=args.exterior_image, name=args.name + "_ext", out_dir=str(out_dir),
        faces=args.faces, seed=args.seed, length_mm=args.length_mm, width_mm=args.width_mm, height_mm=args.height_mm, no_blender=False)
    cmd_to3d(ext_args)
    ext = out_dir / f"{args.name}_ext_car.glb"
    if not ext.exists():
        ext = out_dir / f"{args.name}_ext.glb"
    # interior
    int_args = argparse.Namespace(image=args.interior_image, name=args.name + "_int", out_dir=str(out_dir),
        faces=args.faces_interior, seed=None, length_mm=0, width_mm=0, height_mm=0, no_blender=True)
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

    t = sub.add_parser("to3d")
    t.add_argument("--image", required=True)
    t.add_argument("--name", required=True)
    t.add_argument("--out-dir", required=True)
    t.add_argument("--faces", type=int, default=18000)
    t.add_argument("--seed", type=int, default=None)
    t.add_argument("--length-mm", type=float, default=0)
    t.add_argument("--width-mm", type=float, default=0)
    t.add_argument("--height-mm", type=float, default=0)
    t.add_argument("--no-blender", action="store_true")
    t.set_defaults(func=cmd_to3d)

    cb = sub.add_parser("combo", help="Exterior + interior (2 passes TRELLIS) e merge num GLB")
    cb.add_argument("--exterior-image", required=True)
    cb.add_argument("--interior-image", required=True)
    cb.add_argument("--name", required=True)
    cb.add_argument("--out-dir", required=True)
    cb.add_argument("--faces", type=int, default=18000)
    cb.add_argument("--faces-interior", type=int, default=6000)
    cb.add_argument("--seed", type=int, default=None)
    cb.add_argument("--length-mm", type=float, default=0)
    cb.add_argument("--width-mm", type=float, default=0)
    cb.add_argument("--height-mm", type=float, default=0)
    cb.set_defaults(func=cmd_combo)

    args = p.parse_args()
    args.func(args)


if __name__ == "__main__":
    main()
