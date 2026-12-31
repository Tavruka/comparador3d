"""Normaliza vistas Gate 0 em argila neutra 1024×1024 RGBA (BiRefNet MIT + curva de tom).

Porta a lógica de prep_views_clay_2511 para caminhos CLI — sem referências à cache exp_vecshape_2511.
"""
from __future__ import annotations

import argparse
import json
import sys
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps

SCRIPT_DIR = Path(__file__).resolve().parent
ROOT = SCRIPT_DIR.parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

import car_3d_pbr as pbr  # noqa: E402
from car_3d_run_manifest import write_run_json  # noqa: E402

CANVAS = 1024
PAD_FRAC = 0.06
BOTTOM_PAD_PX = round(CANVAS * PAD_FRAC)


def build_birefnet_mask_graph(uploaded_name: str, prefix: str) -> dict:
    graph = {
        "1": {"class_type": "LoadImage", "inputs": {"image": uploaded_name}},
        "2": {
            "class_type": "LoadBackgroundRemovalModel",
            "inputs": {"bg_removal_name": "birefnet.safetensors"},
        },
        "3": {
            "class_type": "RemoveBackground",
            "inputs": {"bg_removal_model": ["2", 0], "image": ["1", 0], "resolution": 1024},
        },
        "4": {"class_type": "MaskToImage", "inputs": {"mask": ["3", 0]}},
        "5": {"class_type": "SaveImage", "inputs": {"images": ["4", 0], "filename_prefix": prefix}},
    }
    return pbr.validate_graph_licenses(graph)


def run_birefnet_mask(img_path: Path, mask_out: Path) -> np.ndarray:
    uploaded = pbr._upload_image(img_path)
    graph = build_birefnet_mask_graph(uploaded, f"AXIS3D/clay_birefnet_{img_path.stem}")
    entry = pbr._queue_and_wait(graph, timeout_sec=300.0)
    images = entry.get("outputs", {}).get("5", {}).get("images", [])
    if not images:
        raise RuntimeError(f"BiRefNet sem máscara para {img_path.name}")
    img = images[0]
    pbr._download_view(img["filename"], img.get("subfolder", ""), img.get("type", "output"), mask_out)
    return np.asarray(Image.open(mask_out).convert("L"), dtype=np.uint8)


def keep_largest_component(mask: np.ndarray) -> tuple[np.ndarray, int]:
    h, w = mask.shape
    visited = np.zeros((h, w), dtype=bool)
    best_count = 0
    best_coords: list[tuple[int, int]] | None = None
    components = 0
    for y0 in range(h):
        for x0 in range(w):
            if not mask[y0, x0] or visited[y0, x0]:
                continue
            components += 1
            q: deque[tuple[int, int]] = deque([(y0, x0)])
            visited[y0, x0] = True
            coords: list[tuple[int, int]] = []
            while q:
                y, x = q.popleft()
                coords.append((y, x))
                for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
                    if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not visited[ny, nx]:
                        visited[ny, nx] = True
                        q.append((ny, nx))
            if len(coords) > best_count:
                best_count = len(coords)
                best_coords = coords
    out = np.zeros((h, w), dtype=bool)
    if best_coords:
        ys, xs = zip(*best_coords)
        out[np.array(ys), np.array(xs)] = True
    return out, components


def fill_holes(mask: np.ndarray) -> tuple[np.ndarray, int]:
    h, w = mask.shape
    bg = ~mask
    visited = np.zeros((h, w), dtype=bool)
    q: deque[tuple[int, int]] = deque()
    for x in range(w):
        for y in (0, h - 1):
            if bg[y, x] and not visited[y, x]:
                visited[y, x] = True
                q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if bg[y, x] and not visited[y, x]:
                visited[y, x] = True
                q.append((y, x))
    while q:
        y, x = q.popleft()
        for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
            if 0 <= ny < h and 0 <= nx < w and bg[ny, nx] and not visited[ny, nx]:
                visited[ny, nx] = True
                q.append((ny, nx))
    holes_mask = bg & (~visited)
    return mask | holes_mask, int(holes_mask.sum())


def count_edge_white(lum: np.ndarray, mask: np.ndarray, thr: int = 235) -> int:
    cnt = 0
    for y in range(mask.shape[0]):
        rxs = np.where(mask[y])[0]
        if rxs.size >= 2:
            for xx in (int(rxs[0]), int(rxs[-1])):
                if lum[y, xx] >= thr:
                    cnt += 1
    return cnt


def view_stats(lum: np.ndarray, mask: np.ndarray) -> dict:
    fg = lum[mask].astype(np.float32)
    ys, xs = np.where(mask)
    x0, x1 = int(xs.min()), int(xs.max())
    y0, y1 = int(ys.min()), int(ys.max())
    dx0 = x0 + int(0.32 * (x1 - x0))
    dx1 = x0 + int(0.68 * (x1 - x0))
    dy0 = y0 + int(0.42 * (y1 - y0))
    dy1 = y0 + int(0.68 * (y1 - y0))
    door_patch = lum[dy0:dy1, dx0:dx1][mask[dy0:dy1, dx0:dx1]].astype(np.float32)
    return {
        "mean": round(float(fg.mean()), 2),
        "std": round(float(fg.std()), 2),
        "p50": round(float(np.percentile(fg, 50)), 2),
        "pct_gt_235": round(float((fg > 235).mean() * 100.0), 4),
        "door_std": round(float(door_patch.std()), 2) if door_patch.size else 0.0,
        "max": int(fg.max()),
    }


def process_views(
    raw_paths: dict[str, Path],
    out_dir: Path,
    prefix: str,
    *,
    use_gpu: bool,
    mask_dir: Path,
) -> dict:
    out_dir.mkdir(parents=True, exist_ok=True)
    mask_dir.mkdir(parents=True, exist_ok=True)
    raw_gray: dict[str, np.ndarray] = {}
    clean_masks: dict[str, np.ndarray] = {}
    mask_meta: dict[str, dict] = {}

    def gpu_masks() -> None:
        with pbr.exclusive_gpu_job():
            for view, src_path in raw_paths.items():
                mask_tmp = mask_dir / f"{view}_birefnet_mask.png"
                biref = run_birefnet_mask(src_path, mask_tmp)
                rgb = np.asarray(Image.open(src_path).convert("RGB"), dtype=np.float32)
                if biref.shape != rgb.shape[:2]:
                    biref = np.asarray(
                        Image.fromarray(biref, mode="L").resize(
                            (rgb.shape[1], rgb.shape[0]), Image.Resampling.BILINEAR
                        ),
                        dtype=np.uint8,
                    )
                lum = np.round(0.299 * rgb[:, :, 0] + 0.587 * rgb[:, :, 1] + 0.114 * rgb[:, :, 2]).astype(np.uint8)
                raw_gray[view] = lum
                bmask = biref >= 128
                largest, n_comp = keep_largest_component(bmask)
                filled, holes_px = fill_holes(largest)
                eroded = np.asarray(
                    Image.fromarray(filled.astype(np.uint8) * 255, mode="L").filter(ImageFilter.MinFilter(3)),
                    dtype=np.uint8,
                ) > 127
                final_mask, _ = keep_largest_component(eroded)
                edge_raw = count_edge_white(lum, final_mask, thr=235)
                erode_iters = 1
                while edge_raw > 0 and erode_iters < 3:
                    final_mask = np.asarray(
                        Image.fromarray(final_mask.astype(np.uint8) * 255, mode="L").filter(ImageFilter.MinFilter(3)),
                        dtype=np.uint8,
                    ) > 127
                    final_mask, _ = keep_largest_component(final_mask)
                    edge_raw = count_edge_white(lum, final_mask, thr=235)
                    erode_iters += 1
                clean_masks[view] = final_mask
                mask_meta[view] = {
                    "n_comp_raw": int(n_comp),
                    "holes_filled_px": int(holes_px),
                    "erode_iters": int(erode_iters),
                    "edge_white_raw_gt235": int(edge_raw),
                }

    if use_gpu:
        gpu_masks()
    else:
        raise RuntimeError("process_views requer use_gpu=True")

    params = {
        "front": dict(gamma=1.18, contrast=1.08, usm_radius=6.0, usm_percent=100),
        "back": dict(gamma=1.10, contrast=1.08, usm_radius=6.0, usm_percent=100),
        "left": dict(gamma=1.05, contrast=1.20, usm_radius=12.0, usm_percent=160),
    }
    adj_lums: dict[str, np.ndarray] = {}
    medians_pre: dict[str, float] = {}
    before_stats: dict[str, dict] = {}
    for view in ("front", "left", "back"):
        if view not in raw_gray:
            continue
        lum = raw_gray[view].astype(np.float32)
        m = clean_masks[view]
        before_stats[view] = view_stats(lum, m)
        kw = params[view]
        norm = np.clip(lum / 255.0, 0.0, 1.0)
        mapped = np.power(norm, kw["gamma"]) * 226.0
        fg_med = float(np.median(mapped[m]))
        pad_u8 = np.where(m, mapped, fg_med).astype(np.uint8)
        usm = np.asarray(
            Image.fromarray(pad_u8, mode="L").filter(
                ImageFilter.UnsharpMask(radius=kw["usm_radius"], percent=kw["usm_percent"], threshold=2)
            ),
            dtype=np.float32,
        )
        med2 = float(np.median(usm[m]))
        adj_lums[view] = med2 + (usm - med2) * kw["contrast"]
        medians_pre[view] = float(np.median(adj_lums[view][m]))

    target_med = float(np.clip(np.median(list(medians_pre.values())), 150.0, 168.0))
    metrics: dict = {"target_median": round(target_med, 2), "views": {}}
    saved: dict[str, Image.Image] = {}

    for view in ("front", "left", "back"):
        m = clean_masks[view]
        arr = adj_lums[view].copy()
        cur_med = float(np.median(arr[m]))
        arr = arr + (target_med - cur_med)
        hi_mask = arr > 210.0
        arr[hi_mask] = 210.0 + 20.0 * np.tanh((arr[hi_mask] - 210.0) / 30.0)
        final_lum = np.where(m, np.clip(np.round(arr), 14.0, 230.0), 0.0).astype(np.uint8)
        ys, xs = np.where(m)
        x0, x1 = int(xs.min()), int(xs.max())
        y0, y1 = int(ys.min()), int(ys.max())
        crop_lum = final_lum[y0 : y1 + 1, x0 : x1 + 1]
        crop_a = (m[y0 : y1 + 1, x0 : x1 + 1].astype(np.uint8) * 255)
        cw, ch = crop_a.shape[1], crop_a.shape[0]
        max_span = CANVAS - 2 * BOTTOM_PAD_PX
        scale = float(max_span) / float(max(cw, ch))
        nw = max(1, int(round(cw * scale)))
        nh = max(1, int(round(ch * scale)))
        fg_med_u8 = int(round(float(np.median(crop_lum[crop_a > 127]))))
        pad_crop = np.where(crop_a > 127, crop_lum, fg_med_u8).astype(np.uint8)
        rgb_rs = Image.fromarray(pad_crop, mode="L").resize((nw, nh), Image.Resampling.LANCZOS)
        a_rs = Image.fromarray(crop_a, mode="L").resize((nw, nh), Image.Resampling.LANCZOS)
        a_np = np.asarray(a_rs, dtype=np.uint8)
        l_np = np.where(a_np > 0, np.clip(np.asarray(rgb_rs, dtype=np.uint8), 14, 230), 0).astype(np.uint8)
        resized = Image.fromarray(np.dstack([l_np, l_np, l_np, a_np]), mode="RGBA")
        canvas = Image.new("RGBA", (CANVAS, CANVAS), (0, 0, 0, 0))
        px = (CANVAS - nw) // 2
        py = (CANVAS - BOTTOM_PAD_PX) - nh
        canvas.paste(resized, (px, py))
        out_path = out_dir / f"{prefix}_{view}_clay.png"
        canvas.save(out_path)
        saved[view] = canvas
        c_np = np.asarray(canvas, dtype=np.uint8)
        cm = c_np[:, :, 3] > 127
        after_st = view_stats(c_np[:, :, 0], cm)
        metrics["views"][view] = {"path": str(out_path), "before": before_stats[view], "after": after_st}

    left_im = saved["left"]
    right_im = ImageOps.mirror(left_im)
    right_path = out_dir / f"{prefix}_right_clay.png"
    right_im.save(right_path)
    metrics["left_equals_fliplr_right"] = bool(
        np.array_equal(np.asarray(left_im), np.fliplr(np.asarray(right_im)))
    )
    metrics_path = out_dir / f"{prefix}_clay_metrics.json"
    metrics_path.write_text(json.dumps(metrics, indent=2), encoding="utf-8")

    if args_make_sheet:
        _write_sheet(saved, right_im, metrics, out_dir / f"{prefix}_clay_sheet.png")

    return {
        "metrics_path": str(metrics_path),
        "clay_views": {v: str(out_dir / f"{prefix}_{v}_clay.png") for v in ("front", "left", "back", "right")},
        "metrics": metrics,
    }


args_make_sheet = True


def _write_sheet(saved: dict[str, Image.Image], right_im: Image.Image, metrics: dict, path: Path) -> None:
    PW, PH, HDR, FTR = 512, 512, 46, 56
    sheet = Image.new("RGB", (PW * 4, HDR + PH + FTR), (18, 22, 30))
    draw = ImageDraw.Draw(sheet)
    order = ["front", "back", "left"]
    imgs = {**saved, "right": right_im}
    for i, v in enumerate(order + ["right"]):
        im = imgs[v]
        bg = Image.new("RGBA", im.size, (0x6E, 0x74, 0x80, 255))
        bg.alpha_composite(im)
        tile = bg.convert("RGB").resize((PW, PH), Image.Resampling.LANCZOS)
        sheet.paste(tile, (i * PW, HDR))
        draw.text((i * PW + 12, 14), f"CLAY: {v.upper()}", fill=(235, 240, 248))
    sheet.save(path)


def main() -> None:
    global args_make_sheet
    p = argparse.ArgumentParser(description="Prepara vistas Gate 0 em argila RGBA 1024.")
    p.add_argument("--front", required=True)
    p.add_argument("--left", required=True)
    p.add_argument("--back", required=True)
    p.add_argument("--out-dir", required=True)
    p.add_argument("--prefix", default="car")
    p.add_argument("--run-step-dir", default=None)
    p.add_argument("--no-sheet", action="store_true")
    p.add_argument("--dry-run-graph", action="store_true", help="Só valida grafo BiRefNet e grava run.json.")
    args = p.parse_args()
    args_make_sheet = not args.no_sheet

    out_dir = Path(args.out_dir)
    run_step = Path(args.run_step_dir) if args.run_step_dir else out_dir / "steps" / "prep_clay_views"
    cmd = [sys.executable, str(Path(__file__).resolve()), *sys.argv[1:]]
    raw_paths = {
        "front": Path(args.front),
        "left": Path(args.left),
        "back": Path(args.back),
    }

    if args.dry_run_graph:
        write_run_json(
            run_step,
            step="prep-clay-views",
            status="dry_run",
            command=cmd,
            graph_summary={"birefnet_mask_graph": build_birefnet_mask_graph("sample.png", "AXIS3D/dry")},
        )
        print(json.dumps({"ok": True, "dry_run": True}, ensure_ascii=False))
        return

    for label, path in raw_paths.items():
        if not path.is_file():
            raise FileNotFoundError(f"Vista em falta ({label}): {path}")

    try:
        result = process_views(
            raw_paths,
            out_dir,
            args.prefix,
            use_gpu=True,
            mask_dir=out_dir / "masks_raw",
        )
        write_run_json(
            run_step,
            step="prep-clay-views",
            status="ok",
            command=cmd,
            artifacts=result["clay_views"],
            metrics={"clay": result["metrics"]},
        )
        print(json.dumps({"ok": True, **result}, ensure_ascii=False))
    except Exception as exc:
        write_run_json(run_step, step="prep-clay-views", status="error", command=cmd, error=str(exc))
        raise


if __name__ == "__main__":
    main()