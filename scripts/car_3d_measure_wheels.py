"""Mede raio e largura do pneu no GLB PBR (Blender). Para se confiança for baixa.

Uso:
  blender -b --factory-startup --python scripts/car_3d_measure_wheels.py -- \\
    --input base_pbr.glb --out wheel_measurements.json --min-confidence 0.65
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Any

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

import bpy  # noqa: E402

import car_3d_replace_wheels as rw  # noqa: E402


def assess_confidence(det: dict[str, Any]) -> tuple[float, str, list[str]]:
    issues: list[str] = []
    corners = det.get("corners_raw", {})
    raw_r = [float(corners[k]["est_radius_raw"]) for k in ("FL", "FR", "RL", "RR") if k in corners]
    if len(raw_r) != 4:
        return 0.0, "low", ["missing_corners"]

    spread = max(raw_r) - min(raw_r)
    if spread > 0.06:
        issues.append(f"radius_spread_high={spread:.4f}")

    zero_tread = 0
    for k in ("FL", "FR", "RL", "RR"):
        cr = corners[k]
        est = float(cr.get("est_radius_raw", 0))
        if est < 0.22 or est > 0.48:
            issues.append(f"{k}_radius_out_of_range={est:.4f}")
        if float(cr.get("est_radius_raw", 0)) == float(cr.get("est_radius_clamped", est)) and est in (0.28, 0.44):
            zero_tread += 1

    wb = float(det.get("wheelbase", 0))
    if wb < 1.8 or wb > 3.5:
        issues.append(f"wheelbase_suspect={wb:.4f}")

    score = 1.0
    score -= min(0.5, spread * 4.0)
    score -= 0.15 * len([i for i in issues if "out_of_range" in i])
    score -= 0.1 * zero_tread
    score = max(0.0, min(1.0, score))
    level = "high" if score >= 0.75 else ("medium" if score >= 0.55 else "low")
    return round(score, 4), level, issues


def parse_args() -> argparse.Namespace:
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    p = argparse.ArgumentParser()
    p.add_argument("--input", required=True)
    p.add_argument("--out", required=True)
    p.add_argument("--min-confidence", type=float, default=0.65)
    p.add_argument("--force", action="store_true", help="Grava medições mesmo com confiança baixa.")
    return p.parse_args(argv)


def main() -> None:
    args = parse_args()
    inp = Path(args.input)
    out = Path(args.out)
    if not inp.is_file():
        raise FileNotFoundError(inp)

    rw.clear_scene()
    body = rw.import_body_glb(inp)
    det = rw.detect_wheel_geometry(body, forced_radius=0.0)

    raw_r = [det["corners_raw"][k]["est_radius_raw"] for k in ("FL", "FR", "RL", "RR")]
    clamp_r = [det["corners_raw"][k]["est_radius_clamped"] for k in ("FL", "FR", "RL", "RR")]
    coords = [body.matrix_world @ v.co for v in body.data.vertices]
    widths = []
    for label in ("FL", "FR", "RL", "RR"):
        c = det["corners"][label]
        sx, y_ax = c["sign_x"], c["y_axle"]
        x_outer, x_min = c["x_outer"], c["x_min_wheel"]
        band = [
            abs(p.x)
            for p in coords
            if p.x * sx > 0
            and abs(p.y - y_axle) < 0.09
            and x_min + 0.01 <= abs(p.x) <= x_outer - 0.02
            and 0.18 <= p.z <= 0.55
        ]
        if band:
            widths.append(max(band) - min(band))

    conf_score, conf_level, issues = assess_confidence(det)
    doc = {
        "radius_autodetect_clamped": round(det["radius"], 6),
        "radius_mean_raw": round(sum(raw_r) / 4, 6),
        "radius_mean_clamped_corners": round(sum(clamp_r) / 4, 6),
        "radius_recommended": round(sum(raw_r) / 4, 6),
        "tire_width_measured": round(sum(widths) / len(widths), 6) if widths else None,
        "per_corner_radius_raw": {k: round(det["corners_raw"][k]["est_radius_raw"], 6) for k in det["corners_raw"]},
        "symmetrized": {k: round(v, 6) for k, v in det["symmetrized"].items()},
        "confidence_score": conf_score,
        "confidence_level": conf_level,
        "confidence_issues": issues,
        "wheelbase_m": round(det["wheelbase"], 6),
    }

    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(doc, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"ok": True, "out": str(out), **doc}, ensure_ascii=False))

    if conf_score < args.min_confidence and not args.force:
        raise SystemExit(
            f"Confiança da medição de rodas insuficiente ({conf_score} < {args.min_confidence}): {issues}. "
            "Corrigir deteção ou passar --wheel-radius manualmente; não usar valor automático."
        )


if __name__ == "__main__":
    main()