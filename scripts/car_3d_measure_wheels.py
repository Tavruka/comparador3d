"""Mede raio e largura do pneu no GLB PBR (Blender). Para se confiança for baixa.

Uso:
  blender -b --factory-startup --python scripts/car_3d_measure_wheels.py -- \\
    --input base_pbr.glb --out wheel_measurements.json --height-mm 1650 --min-confidence 0.65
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

import car_3d_replace_wheels as rw  # noqa: E402
from car_3d_measure_wheels_logic import assess_confidence, validate_radius_against_height  # noqa: E402


def parse_args() -> argparse.Namespace:
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    p = argparse.ArgumentParser()
    p.add_argument("--input", required=True)
    p.add_argument("--out", required=True)
    p.add_argument("--height-mm", type=float, required=True, help="Altura do veículo (identity.dimensions_mm.height_mm).")
    p.add_argument("--min-confidence", type=float, default=0.65)
    p.add_argument(
        "--force",
        action="store_true",
        help="Ignorado: confiança baixa pára sempre e mostra as medições.",
    )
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
            and abs(p.y - y_ax) < 0.09
            and x_min + 0.01 <= abs(p.x) <= x_outer - 0.02
            and 0.18 <= p.z <= 0.55
        ]
        if band:
            widths.append(max(band) - min(band))

    mean_r = sum(raw_r) / 4.0
    height_mm = float(args.height_mm)
    conf_score, conf_level, issues = assess_confidence(det, height_mm=height_mm)
    profile_ok, profile_issue = validate_radius_against_height(mean_r, height_mm)
    if not profile_ok and profile_issue:
        issues.append(profile_issue)
        conf_score = min(conf_score, 0.4)
        conf_level = "low"

    doc: dict[str, Any] = {
        "radius_autodetect_clamped": round(det["radius"], 6),
        "radius_mean_raw": round(mean_r, 6),
        "radius_mean_clamped_corners": round(sum(clamp_r) / 4, 6),
        "radius_recommended": round(mean_r, 6),
        "tire_width_measured": round(sum(widths) / len(widths), 6) if widths else None,
        "per_corner_radius_raw": {k: round(det["corners_raw"][k]["est_radius_raw"], 6) for k in det["corners_raw"]},
        "symmetrized": {k: round(v, 6) for k, v in det["symmetrized"].items()},
        "confidence_score": conf_score,
        "confidence_level": conf_level,
        "confidence_issues": issues,
        "wheelbase_m": round(det["wheelbase"], 6),
        "height_mm": height_mm,
        "radius_height_ok": profile_ok,
    }

    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(doc, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"ok": True, "out": str(out), **doc}, ensure_ascii=False))

    if args.force:
        print("[measure-wheels] --force ignorado: confiança baixa não autoriza um raio.", flush=True)
    if conf_score < args.min_confidence:
        raise SystemExit(
            f"Confiança da medição de rodas insuficiente ({conf_score} < {args.min_confidence}): {issues}. "
            f"Medições: {json.dumps(doc, ensure_ascii=False)}"
        )


if __name__ == "__main__":
    main()