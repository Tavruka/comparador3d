"""Estima o raio do pneu a partir de vértices laterais (sem Blender).

O topo do pneu é a coroa circular junto ao solo. O arco da cava fica acima
dessa coroa e não entra no raio. Sem coroa fiável devolve 0 — não inventa valor.
"""
from __future__ import annotations

import math
from typing import Any, NamedTuple

Y_AXLE_TOL = 0.08
SIDEWALL_Z_MIN = 0.12
SIDEWALL_Z_MAX = 0.50
CIRCLE_TOL_M = 0.045
MIN_INLIERS = 8


class Point3(NamedTuple):
    x: float
    y: float
    z: float


def _median(values: list[float]) -> float:
    ordered = sorted(values)
    return ordered[len(ordered) // 2]


def estimate_corner_tire_radius(
    side_pts: list[Point3],
    y_axle: float,
    x_min_wheel: float,
    x_outer: float,
) -> tuple[float, dict[str, Any]]:
    """Devolve raio estimado (m) e metadados. Raio 0 significa deteção falhada."""
    near = [
        p
        for p in side_pts
        if abs(p.y - y_axle) < Y_AXLE_TOL and (x_min_wheel - 0.01) <= abs(p.x) <= (x_outer + 0.02)
    ]
    sidewall = [p for p in near if SIDEWALL_Z_MIN <= p.z <= SIDEWALL_Z_MAX]
    meta: dict[str, Any] = {
        "near_count": len(near),
        "sidewall_count": len(sidewall),
        "arch_point_count": 0,
        "arch_z_max": 0.0,
    }
    if len(sidewall) < 6:
        meta["method"] = "insufficient_sidewall"
        return 0.0, meta

    x_tire = max(abs(p.x) for p in sidewall)
    equator = [p.z for p in sidewall if abs(abs(p.x) - x_tire) < 0.035]
    if len(equator) < 2:
        meta["method"] = "insufficient_equator"
        return 0.0, meta

    r0 = _median(equator)
    if r0 < 0.18 or r0 > 0.50:
        meta["method"] = "equator_implausible"
        meta["r0"] = round(r0, 5)
        return 0.0, meta

    x_hub = x_tire - r0
    inliers: list[Point3] = []
    for p in near:
        if p.z < 0.0 or p.z > (2.0 * r0 + 0.08):
            continue
        radial = math.hypot(abs(p.x) - x_hub, p.z - r0)
        if abs(radial - r0) <= CIRCLE_TOL_M:
            inliers.append(p)

    arch_pts = [p for p in near if p.z > (2.0 * r0 + 0.03)]
    meta["arch_point_count"] = len(arch_pts)
    meta["arch_z_max"] = max((p.z for p in arch_pts), default=0.0)
    meta["inlier_count"] = len(inliers)
    meta["x_tire"] = round(x_tire, 5)
    meta["x_hub"] = round(x_hub, 5)
    meta["r0"] = round(r0, 5)

    if len(inliers) < MIN_INLIERS:
        meta["method"] = "insufficient_inliers"
        return 0.0, meta

    z_top = max(p.z for p in inliers)
    z_bot = min(p.z for p in inliers)
    # Coroa tem de estar claramente acima do equador; senão só vimos o flanco.
    if z_top < (r0 + 0.12):
        meta["method"] = "crown_not_seen"
        meta["z_top_tire"] = round(z_top, 5)
        meta["z_bot_tire"] = round(z_bot, 5)
        return 0.0, meta

    est_r = 0.5 * (z_top - min(z_bot, 0.02))
    if z_bot <= 0.04:
        est_r = 0.5 * z_top

    meta["method"] = "circle_crown"
    meta["z_top_tire"] = round(z_top, 5)
    meta["z_bot_tire"] = round(z_bot, 5)
    meta["est_radius"] = round(est_r, 5)
    return est_r, meta


def clamp_radius(est_r: float, low: float = 0.28, high: float = 0.44) -> float:
    if est_r <= 0.0:
        return 0.0
    return max(low, min(high, est_r))


def synthesize_wheel_in_well(
    true_radius: float = 0.34,
    x_ground: float = 0.72,
    y_axle: float = -1.1,
    sign_x: float = 1.0,
    n_tire: int = 96,
    n_arch: int = 48,
) -> list[Point3]:
    """Pneu circular completo, pousado no solo, dentro de uma cava mais alta."""
    pts: list[Point3] = []
    cx = x_ground + true_radius
    cz = true_radius
    for i in range(n_tire):
        ang = 2.0 * math.pi * i / n_tire
        x = cx + true_radius * math.cos(ang)
        z = cz + true_radius * math.sin(ang)
        if z < -1e-6:
            continue
        pts.append(Point3(sign_x * x, y_axle + 0.008 * (i % 3), max(0.0, z)))
    for i in range(16):
        pts.append(Point3(sign_x * (cx - 0.04 + 0.005 * i), y_axle, 0.0))

    arch_r = true_radius + 0.10
    for i in range(n_arch):
        t = i / max(1, n_arch - 1)
        ang = math.pi * (0.12 + 0.76 * t)
        x = cx + arch_r * math.cos(ang)
        z = cz + arch_r * math.sin(ang)
        pts.append(Point3(sign_x * x, y_axle + 0.02, z))
    return pts


def legacy_wheel_well_radius_bug(
    side_pts: list[Point3],
    y_axle: float,
    x_min_wheel: float,
    x_outer: float,
) -> float:
    """Heurística antiga: max(z) na banda 0.40–0.90 / 2 (confunde cava)."""
    tread_pts = [
        p.z
        for p in side_pts
        if abs(p.y - y_axle) < 0.08
        and (x_min_wheel + 0.02) <= abs(p.x) <= (x_outer - 0.02)
        and 0.40 <= p.z <= 0.90
    ]
    return (max(tread_pts) / 2.0) if tread_pts else 0.0


def self_test_synthetic_wheel_well() -> dict[str, Any]:
    true_r = 0.34
    x_min = 0.72
    x_outer = x_min + 2.0 * true_r + 0.12
    side = synthesize_wheel_in_well(true_radius=true_r, x_ground=x_min)
    est, meta = estimate_corner_tire_radius(side, y_axle=-1.1, x_min_wheel=x_min, x_outer=x_outer)
    crown = 2.0 * true_r
    assert meta.get("method") == "circle_crown", meta
    assert abs(est - true_r) < 0.03, f"est={est:.4f} true={true_r:.4f} meta={meta}"
    assert meta["z_top_tire"] >= crown - 0.04, meta
    assert meta["z_top_tire"] < crown + 0.05, meta
    assert meta["arch_z_max"] > crown + 0.05, meta
    bad = legacy_wheel_well_radius_bug(side, -1.1, x_min, x_outer)
    assert bad > true_r + 0.04, f"legacy should overestimate: {bad:.4f}"
    return {
        "true_radius_m": true_r,
        "est_radius_m": round(est, 5),
        "legacy_radius_m": round(bad, 5),
        "z_top_tire_m": meta["z_top_tire"],
        "arch_z_max_m": meta["arch_z_max"],
        "meta": meta,
    }


if __name__ == "__main__":
    import json

    print(json.dumps(self_test_synthetic_wheel_well(), indent=2))
