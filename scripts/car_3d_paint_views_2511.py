"""Pintura PBR pixel-locked nas 4 vistas renderizadas via Qwen-Image-Edit-2511 Lightning.

Porta gate2 run_paint_ref_2511.py — apenas caminhos CLI + run.json.
"""
from __future__ import annotations

import argparse
import json
import random
import sys
import time
from pathlib import Path

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from car_3d_pbr import (  # noqa: E402
    PAINT_REF_NEGATIVE,
    PAINT_REF_PROMPT,
    QWEN_EDIT_2511_CLIP,
    QWEN_EDIT_2511_LORA,
    QWEN_EDIT_2511_UNET,
    QWEN_EDIT_2511_VAE,
    validate_graph_licenses,
)
from car_3d_run_manifest import write_run_json  # noqa: E402
from car_3d_trellis import _download_view, _fit_clean_size, _image_size, _queue_and_wait, _upload_image, exclusive_gpu_job  # noqa: E402

FRONT_PROMPT = (
    "Repaint the materials of this exact front-view car while keeping the EXACT same vehicle shape, "
    "body lines, camera angle, proportions, silhouette, and framing without changing any geometry. "
    "CRITICAL: Keep the ENTIRE roof panel strip above the windshield, BOTH A-pillars, and BOTH side "
    "mirrors painted in smooth satin-matte pearl off-white automotive paint — EXACTLY matching the hood "
    "and doors. NEVER paint the roof black and NEVER merge the roof strip with the dark windshield. "
    "CRITICAL: Keep the outer lower corners and bottom outer chin lip of the front bumper painted in "
    "smooth satin-matte pearl off-white (consistent with the side view) — do NOT paint the entire lower "
    "bumper edge black! Paint ONLY the recessed center upper grille, the narrow center lower intake grille, "
    "and the two side fog-light pockets in clean dark satin black trim. "
    "Keep the windshield glass dark smoked opaque charcoal tint STRICTLY INSIDE the window frame below "
    "the white roof header bar. Make the headlights crisp modern dark-housing clear LED projector units "
    "with NO milky haze. Plain clean front fascia with NO logo, NO emblem, NO badge, NO text, NO license "
    "plate. Make the front tires dark charcoal matte rubber. Place the car isolated on a uniform flat "
    "mid-grey studio backdrop (#7E838C) with zero ground shadow, zero contact shadow, and soft even "
    "diffused studio lighting."
)
FRONT_NEGATIVE = (
    "black roof, dark roof panel, black windshield header, roof merged with windshield, black front bumper "
    "lip, full black bottom spoiler, black lower skirt across entire front, black mirrors, logo, badge, "
    "emblem, brand mark, license plate, text, watermark, milky hazy headlights, overexposed blown-out white, "
    "pure white background, visible interior seats, steering wheel, ground shadow, contact shadow, floor "
    "reflection, different car, changed camera angle"
)
BACK_PROMPT = (
    "Repaint the materials of this exact rear-view car while keeping the EXACT same vehicle shape, "
    "body lines, camera angle, proportions, silhouette, and framing without changing any geometry. "
    "CRITICAL: Keep the ENTIRE roof panel, the top header strip above the rear window, and BOTH C-pillars "
    "painted in smooth satin-matte pearl off-white automotive paint — EXACTLY matching the trunk lid and "
    "rear bumper. NEVER paint the roof black and NEVER paint the C-pillars black! "
    "Make ONLY the rear window glass STRICTLY INSIDE its recessed glass frame dark smoked opaque charcoal "
    "tint, clearly separated underneath the bright pearl-white roof panel above it and between the two "
    "pearl-white C-pillars on the left and right. "
    "Keep the trunk lid, rear fenders, and rear bumper clean smooth satin-matte pearl off-white with NO "
    "logo, NO emblem, NO badge, NO text, NO license plate. Make the taillights crisp sharp modern red-and-dark "
    "LED units. Paint ONLY the central recessed lower rear diffuser in dark satin black with two symmetric "
    "clean brushed chrome exhaust tips inside it. Make the rear tires dark charcoal matte rubber. "
    "Place the car isolated on a uniform flat mid-grey studio backdrop (#7E838C) with zero ground shadow, "
    "zero contact shadow, and soft even diffused studio lighting."
)
BACK_NEGATIVE = (
    "black roof, dark roof panel, black C-pillars, black trunk top, black upper cabin, glass extending to "
    "top of roof, logo, badge, emblem, brand mark, license plate, text, watermark, overexposed blown-out "
    "white, pure white background, visible interior seats, ground shadow, contact shadow, floor reflection, "
    "different car, changed camera angle"
)


def build_edit_graph(uploaded: str, prompt: str, negative: str, width: int, height: int, seed: int, prefix: str) -> dict:
    graph = {
        "1": {"class_type": "LoadImage", "inputs": {"image": uploaded}},
        "2": {"class_type": "UNETLoader", "inputs": {"unet_name": QWEN_EDIT_2511_UNET, "weight_dtype": "default"}},
        "3": {"class_type": "LoraLoaderModelOnly", "inputs": {"model": ["2", 0], "lora_name": QWEN_EDIT_2511_LORA, "strength_model": 1.0}},
        "4": {"class_type": "ModelSamplingAuraFlow", "inputs": {"model": ["3", 0], "shift": 3.0}},
        "5": {"class_type": "CLIPLoader", "inputs": {"clip_name": QWEN_EDIT_2511_CLIP, "type": "qwen_image", "device": "default"}},
        "6": {"class_type": "VAELoader", "inputs": {"vae_name": QWEN_EDIT_2511_VAE}},
        "7": {
            "class_type": "TextEncodeQwenImageEditPlus",
            "inputs": {"clip": ["5", 0], "vae": ["6", 0], "image1": ["1", 0], "prompt": prompt},
        },
        "8": {
            "class_type": "TextEncodeQwenImageEditPlus",
            "inputs": {"clip": ["5", 0], "vae": ["6", 0], "image1": ["1", 0], "prompt": negative},
        },
        "9": {
            "class_type": "ImageScale",
            "inputs": {"image": ["1", 0], "upscale_method": "lanczos", "width": width, "height": height, "crop": "disabled"},
        },
        "10": {"class_type": "VAEEncode", "inputs": {"pixels": ["9", 0], "vae": ["6", 0]}},
        "11": {
            "class_type": "KSampler",
            "inputs": {
                "model": ["4", 0],
                "positive": ["7", 0],
                "negative": ["8", 0],
                "latent_image": ["10", 0],
                "seed": seed,
                "steps": 8,
                "cfg": 1.0,
                "sampler_name": "euler",
                "scheduler": "simple",
                "denoise": 1.0,
            },
        },
        "12": {"class_type": "VAEDecode", "inputs": {"samples": ["11", 0], "vae": ["6", 0]}},
        "13": {"class_type": "SaveImage", "inputs": {"images": ["12", 0], "filename_prefix": prefix}},
    }
    return validate_graph_licenses(graph)


def run_view(label: str, src: Path, dst: Path, prompt: str, negative: str, seed: int, *, dry_run: bool) -> dict:
    if dry_run and not src.is_file():
        w, h = 1024, 768
    else:
        w, h = _fit_clean_size(*_image_size(src))
    prefix = f"AXIS3D/paint2511_{label}"
    graph = build_edit_graph(src.name, prompt, negative, w, h, seed, prefix)
    if dry_run:
        return {"ok": True, "dry_run": True, "view": label, "width": w, "height": h}
    uploaded = _upload_image(src)
    graph["1"]["inputs"]["image"] = uploaded
    graph["9"]["inputs"]["width"] = w
    graph["9"]["inputs"]["height"] = h
    t0 = time.perf_counter()
    entry = _queue_and_wait(graph, timeout_sec=900.0)
    imgs = entry.get("outputs", {}).get("13", {}).get("images", [])
    if not imgs:
        raise RuntimeError(f"{label}: sem SaveImage")
    info = imgs[0]
    _download_view(info["filename"], info.get("subfolder", ""), info.get("type", "output"), dst)
    return {
        "ok": True,
        "image": str(dst),
        "view": label,
        "elapsed_sec": round(time.perf_counter() - t0, 2),
        "prompt_id": entry.get("prompt_id"),
    }


def main() -> None:
    p = argparse.ArgumentParser(description="Pinta vistas renderizadas com Qwen-2511 Lightning.")
    p.add_argument("--render-dir", required=True, help="Pasta com front.png, back.png, left.png, right.png.")
    p.add_argument("--out-dir", required=True)
    p.add_argument("--prefix", default="car")
    p.add_argument("--seed", type=int, default=None)
    p.add_argument("--run-step-dir", default=None)
    p.add_argument("--dry-run-graph", action="store_true")
    args = p.parse_args()

    render_dir = Path(args.render_dir)
    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    seed = args.seed if args.seed is not None else (2029 if args.dry_run_graph else random.randint(1, 2**31 - 1))
    run_step = Path(args.run_step_dir) if args.run_step_dir else out_dir / "steps" / "paint_views_2511"
    cmd = [sys.executable, str(Path(__file__).resolve()), *sys.argv[1:]]

    views = {
        "front": (render_dir / "front.png", FRONT_PROMPT, FRONT_NEGATIVE),
        "back": (render_dir / "back.png", BACK_PROMPT, BACK_NEGATIVE),
        "left": (render_dir / "left.png", PAINT_REF_PROMPT, PAINT_REF_NEGATIVE),
    }
    logs: dict[str, object] = {"model": "Qwen-Image-Edit-2511 + Lightning 8-step", "seed": seed}

    if args.dry_run_graph:
        for label, (src, pr, neg) in views.items():
            logs[label] = run_view(label, src, out_dir / f"{label}_edited.png", pr, neg, seed, dry_run=True)
        from PIL import Image, ImageOps

        left_edited = out_dir / "left_edited.png"
        right_dst = out_dir / "right_edited.png"
        if left_edited.is_file():
            ImageOps.mirror(Image.open(left_edited).convert("RGBA")).save(right_dst)
            logs["right"] = {"ok": True, "mirrored_from_left": str(right_dst)}
        write_run_json(run_step, step="paint-views-2511", status="dry_run", command=cmd, extra=logs)
        print(json.dumps({"ok": True, "dry_run": True, "views": list(views.keys()) + ["right"]}, ensure_ascii=False))
        return

    with exclusive_gpu_job():
        for label, (src, pr, neg) in views.items():
            if not src.is_file():
                raise FileNotFoundError(src)
            dst = out_dir / f"{label}_edited.png"
            logs[label] = run_view(label, src, dst, pr, neg, seed, dry_run=False)
        from PIL import Image, ImageOps

        left_edited = out_dir / "left_edited.png"
        right_dst = out_dir / "right_edited.png"
        if left_edited.is_file():
            ImageOps.mirror(Image.open(left_edited).convert("RGBA")).save(right_dst)
            logs["right"] = {"ok": True, "mirrored_from_left": str(right_dst)}
        else:
            raise FileNotFoundError(f"Falta {left_edited} para espelhar right_edited")

    write_run_json(run_step, step="paint-views-2511", status="ok", command=cmd, extra=logs)
    print(json.dumps({"ok": True, "out_dir": str(out_dir), "log": logs}, ensure_ascii=False))


if __name__ == "__main__":
    main()