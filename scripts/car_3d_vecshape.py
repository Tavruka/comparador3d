"""VecShape_int8 (MIT) — base curva coarse a partir de carro.png via ComfyUI.

Sem dependência da cache experimental de provas (ver car_3d_run_manifest).
"""
from __future__ import annotations

import argparse
import json
import random
import re
import sys
import time
from pathlib import Path
from typing import Any

SCRIPT_DIR = Path(__file__).resolve().parent
ROOT = SCRIPT_DIR.parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from car_3d_pbr import _find_exported_glb, validate_graph_licenses  # noqa: E402
from car_3d_run_manifest import write_run_json  # noqa: E402
from car_3d_trellis import _queue_and_wait, _upload_image, exclusive_gpu_job  # noqa: E402

VECSHAPE_MODEL = "VecShape_int8"
DINOV2_BACKBONE = "facebook/dinov2-large"
BIREFNET = "birefnet.safetensors"


def build_vecshape_graph(
    uploaded_image: str,
    *,
    seed: int = 2026,
    steps: int = 50,
    guidance_scale: float = 5.0,
    num_latents: int = 4096,
    decode_resolution: int = 512,
    prefix: str = "AXIS3D/vecshape",
) -> dict[str, Any]:
    graph: dict[str, Any] = {
        "1": {"class_type": "LoadImage", "inputs": {"image": uploaded_image}},
        "2": {
            "class_type": "LoadBackgroundRemovalModel",
            "inputs": {"bg_removal_name": BIREFNET},
        },
        "3": {
            "class_type": "RemoveBackground",
            "inputs": {"bg_removal_model": ["2", 0], "image": ["1", 0], "resolution": 1024},
        },
        "4": {
            "class_type": "VecShapeModelLoader",
            "inputs": {
                "model": VECSHAPE_MODEL,
                "dit_attention": "auto",
                "decoder_attention": "auto",
                "dit_matmul": "fp16_accum",
                "decoder_matmul": "fp16_accum",
                "dinov2": DINOV2_BACKBONE,
            },
        },
        "5": {
            "class_type": "VecShapeSampler",
            "inputs": {
                "vecshape_model": ["4", 0],
                "image": ["1", 0],
                "mask": ["3", 0],
                "seed": seed,
                "steps": steps,
                "guidance_scale": guidance_scale,
                "num_latents": num_latents,
                "mask_mode": "foreground is white (RemoveBackground)",
                "keep_on_gpu": False,
            },
        },
        "6": {
            "class_type": "VecShapeDecode",
            "inputs": {
                "vecshape_model": ["4", 0],
                "latents": ["5", 0],
                "resolution": decode_resolution,
                "chunk_size": 32768,
                "band_width": 0.95,
                "marching_cubes": "auto",
                "keep_on_gpu": False,
            },
        },
        "7": {
            "class_type": "SaveGLB",
            "inputs": {"mesh": ["6", 0], "filename_prefix": prefix},
        },
    }
    return validate_graph_licenses(graph)


def _export_glb_from_entry(entry: dict[str, Any], prefix_glob: str, dest: Path) -> Path:
    try:
        src = _find_exported_glb(entry, "7", prefix_glob)
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(src.read_bytes())
        return dest
    except Exception:
        node7 = entry.get("outputs", {}).get("7", {})
        for key in ("3d", "glb", "meshes", "images", "files"):
            items = node7.get(key) or []
            if items:
                from car_3d_trellis import _download_view

                info = items[0]
                return _download_view(
                    info["filename"],
                    info.get("subfolder", ""),
                    info.get("type", "output"),
                    dest,
                )
        raise


def run_self_test() -> None:
    g = build_vecshape_graph("concept.png", prefix="AXIS3D/test_vecshape")
    assert g["4"]["inputs"]["model"] == VECSHAPE_MODEL
    assert g["2"]["inputs"]["bg_removal_name"] == BIREFNET
    print(json.dumps({"ok": True, "self_test": "car_3d_vecshape passed"}, ensure_ascii=False))


def cmd_vecshape(args: argparse.Namespace) -> None:
    image_path = Path(args.image)
    out_path = Path(args.out)
    seed = args.seed if args.seed is not None else (2026 if args.dry_run_graph else random.randint(1, 2**31 - 1))
    safe = re.sub(r"[^A-Za-z0-9_.-]", "_", out_path.stem) or "vecshape"
    prefix = f"AXIS3D/{safe}"
    run_step = Path(args.run_step_dir) if args.run_step_dir else out_path.parent / "steps" / "vecshape"
    cmd_argv = [sys.executable, str(Path(__file__).resolve()), *sys.argv[1:]]

    graph = build_vecshape_graph(
        image_path.name,
        seed=seed,
        steps=args.steps,
        guidance_scale=args.guidance,
        num_latents=args.num_latents,
        decode_resolution=args.decode_res,
        prefix=prefix,
    )

    if args.dry_run_graph:
        write_run_json(
            run_step,
            step="vecshape-coarse",
            status="dry_run",
            command=cmd_argv,
            graph_summary={"model": VECSHAPE_MODEL, "dinov2": DINOV2_BACKBONE},
            extra={"seed": seed},
        )
        print(json.dumps({"ok": True, "dry_run": True, "graph_nodes": len(graph)}, ensure_ascii=False))
        return

    if not image_path.is_file():
        raise FileNotFoundError(image_path)

    t0 = time.perf_counter()
    with exclusive_gpu_job():
        uploaded = _upload_image(image_path)
        graph["1"]["inputs"]["image"] = uploaded
        entry = _queue_and_wait(graph, timeout_sec=3600.0)
        prompt_id = str(entry.get("prompt_id", ""))
        dest = _export_glb_from_entry(entry, f"{prefix}*.glb", out_path)

    write_run_json(
        run_step,
        step="vecshape-coarse",
        status="ok",
        command=cmd_argv,
        artifacts={"vecshape_raw": str(dest)},
        prompt_id=prompt_id,
        metrics={"elapsed_sec": round(time.perf_counter() - t0, 2)},
        extra={"seed": seed, "model": VECSHAPE_MODEL},
    )
    print(json.dumps({"ok": True, "glb": str(dest), "seed": seed, "prompt_id": prompt_id}, ensure_ascii=False))


def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(description="VecShape coarse (ComfyUI, licença MIT).")
    p.add_argument("--self-test", action="store_true")
    sub = p.add_subparsers(dest="cmd")
    vs = sub.add_parser("coarse", help="Gera GLB VecShape a partir de carro.png / conceito.")
    vs.add_argument("--image", required=True)
    vs.add_argument("--out", required=True, help="GLB bruto (ex.: geo/vecshape_raw.glb).")
    vs.add_argument("--seed", type=int, default=None)
    vs.add_argument("--steps", type=int, default=50)
    vs.add_argument("--guidance", type=float, default=5.0)
    vs.add_argument("--num-latents", type=int, default=4096)
    vs.add_argument("--decode-res", type=int, default=512)
    vs.add_argument("--run-step-dir", default=None)
    vs.add_argument("--dry-run-graph", action="store_true")
    return p


def main() -> None:
    parser = build_parser()
    args = parser.parse_args()
    if args.self_test:
        run_self_test()
        return
    if args.cmd == "coarse":
        cmd_vecshape(args)
        return
    parser.error("usa --self-test ou: coarse --image ... --out ...")


if __name__ == "__main__":
    main()