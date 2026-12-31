"""Regras puras de confiança e plausibilidade da medição de rodas (sem Blender)."""
from __future__ import annotations

from typing import Any

# Proporções típicas: raio exterior raramente > 24 % da altura total (SUV 1,65 m → ~0,396 m).
MAX_RADIUS_HEIGHT_RATIO = 0.24
MIN_RADIUS_HEIGHT_RATIO = 0.11


def validate_radius_against_height(mean_radius_m: float, height_mm: float) -> tuple[bool, str | None]:
    if height_mm <= 0:
        return False, "height_mm_missing_or_invalid"
    height_m = height_mm / 1000.0
    max_r = height_m * MAX_RADIUS_HEIGHT_RATIO
    min_r = height_m * MIN_RADIUS_HEIGHT_RATIO
    if mean_radius_m > max_r:
        return False, f"radius_too_large_for_height={mean_radius_m:.4f}>{max_r:.4f}"
    if mean_radius_m < min_r:
        return False, f"radius_too_small_for_height={mean_radius_m:.4f}<{min_r:.4f}"
    return True, None


def assess_confidence(
    det: dict[str, Any],
    *,
    height_mm: float,
) -> tuple[float, str, list[str]]:
    issues: list[str] = []
    corners = det.get("corners_raw", {})
    raw_r = [float(corners[k]["est_radius_raw"]) for k in ("FL", "FR", "RL", "RR") if k in corners]
    if len(raw_r) != 4:
        return 0.0, "low", ["missing_corners"]

    mean_r = sum(raw_r) / 4.0
    ok_h, height_issue = validate_radius_against_height(mean_r, height_mm)
    if not ok_h and height_issue:
        issues.append(height_issue)

    spread = max(raw_r) - min(raw_r)
    if spread > 0.06:
        issues.append(f"radius_spread_high={spread:.4f}")

    for k in ("FL", "FR", "RL", "RR"):
        cr = corners[k]
        est = float(cr.get("est_radius_raw", 0))
        per_ok, per_issue = validate_radius_against_height(est, height_mm)
        if not per_ok and per_issue:
            issues.append(f"{k}_{per_issue}")
        if est <= 0.0:
            issues.append(f"{k}_radius_detect_failed")
        elif est < 0.22 or est > 0.48:
            issues.append(f"{k}_radius_abs_out_of_range={est:.4f}")

    wb = float(det.get("wheelbase", 0))
    if wb < 1.8 or wb > 3.5:
        issues.append(f"wheelbase_suspect={wb:.4f}")

    score = 1.0
    score -= min(0.5, spread * 4.0)
    score -= 0.2 * len([i for i in issues if "radius_too_large" in i or "height" in i])
    score -= 0.12 * len([i for i in issues if "out_of_range" in i])
    score -= 0.25 * len([i for i in issues if "detect_failed" in i])
    score = max(0.0, min(1.0, score))
    level = "high" if score >= 0.75 else ("medium" if score >= 0.55 else "low")
    return round(score, 4), level, issues