"""Estima o raio do pneu a partir de vértices laterais (sem Blender).

Evita confundir o arco alto da cava (wheel well) com o topo do pneu.
"""
from __future__ import annotations

import math
from typing import Any, NamedTuple

# Acima disto no flanco lateral tratamos como carroçaria/cava, não banda de rodagem.
TIRE_Z_MAX = 0.42
TIRE_Z_MIN = 0.10
Y_AXLE_TOL = 0.08


class Point3(NamedTuple):
    x: float
    y: float
    z: float


def estimate_corner_tire_radius(
    side_pts: list[Point3],
    y_axle: float,
    x_min_wheel: float,
    x_outer: float,
) -> tuple[float, dict[str, Any]]:
    """Devolve raio estimado (m) e metadados de diagnóstico."""
    band = [
        p
        for p in side_pts
        if abs(p.y - y_axle) < Y_AXLE_TOL
        and (x_min_wheel + 0.02) <= abs(p.x) <= (x_outer - 0.04)
        and TIRE_Z_MIN <= p.z <= TIRE_Z_MAX
    ]
    arch_pts = [
        p
        for p in side_pts
        if abs(p.y - y_axle) < Y_AXLE_TOL
        and (x_min_wheel + 0.02) <= abs(p.x) <= x_outer
        and p.z > TIRE_Z_MAX
    ]
    meta: dict[str, Any] = {
        "band_count": len(band),
        "tire_z_max": TIRE_Z_MAX,
        "arch_point_count": len(arch_pts),
        "arch_z_max": max((p.z for p in arch_pts), default=0.0),
    }

    if len(band) < 6:
        meta["method"] = "insufficient_band"
        return 0.0, meta

    x_tire = max(abs(p.x) for p in band)
    near_outer = [p for p in band if abs(abs(p.x) - x_tire) < 0.05]
    z_top = max(p.z for p in near_outer) if near_outer else max(p.z for p in band)
    x_ground = x_min_wheel

    if z_top > 0.06:
        dx = max(0.02, x_tire - x_ground)
        est_r = (dx * dx + z_top * z_top) / (2.0 * z_top)
        meta["method"] = "ground_chord"
    else:
        x_hub = x_min_wheel + 0.55 * (x_outer - x_min_wheel)
        radii = [
            math.hypot(abs(p.x) - x_hub, p.z)
            for p in band
            if 0.22 <= math.hypot(abs(p.x) - x_hub, p.z) <= 0.46
        ]
        if not radii:
            meta["method"] = "radial_empty"
            return 0.0, meta
        radii.sort()
        est_r = radii[len(radii) // 2]
        meta["method"] = "radial_median"

    meta["x_tire"] = round(x_tire, 5)
    meta["z_top_tire"] = round(z_top, 5)
    meta["x_ground"] = round(x_ground, 5)
    return est_r, meta


def clamp_radius(est_r: float, low: float = 0.28, high: float = 0.44) -> float:
    return max(low, min(high, est_r))


def synthesize_wheel_in_well(
    true_radius: float = 0.34,
    x_ground: float = 0.72,
    y_axle: float = -1.1,
    sign_x: float = 1.0,
    n_tire: int = 80,
    n_arch: int = 40,
) -> list[Point3]:
    """Pneu circular + arco de cava alto (não deve inflar o raio estimado)."""
    pts: list[Point3] = []
    cx = x_ground
    cz = true_radius
    for i in range(n_tire):
        ang = math.pi * (0.05 + 0.90 * i / max(1, n_tire - 1))
        x = cx + true_radius * math.sin(ang)
        z = cz - true_radius * math.cos(ang)
        pts.append(Point3(sign_x * x, y_axle + 0.01 * (i % 3), z))
    for i in range(12):
        pts.append(Point3(sign_x * (x_ground + 0.01 * i), y_axle, 0.02))
    x_lo = x_ground + true_radius * 0.55
    x_hi = x_ground + true_radius + 0.02
    for i in range(n_arch):
        t = i / max(1, n_arch - 1)
        # Arco da cava no mesmo intervalo X do pneu mas Z alto (heurística antiga usava max(z)/2).
        x = x_lo + (x_hi - x_lo) * t
        z = 0.62 + 0.28 * t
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
        and (x_min_wheel + 0.02) <= abs(p.x) <= (x_outer - 0.06)
        and 0.40 <= p.z <= 0.90
    ]
    return (max(tread_pts) / 2.0) if tread_pts else 0.34


def self_test_synthetic_wheel_well() -> None:
    true_r = 0.34
    side = synthesize_wheel_in_well(true_radius=true_r)
    est, meta = estimate_corner_tire_radius(side, y_axle=-1.1, x_min_wheel=0.72, x_outer=1.08)
    assert meta["band_count"] >= 6, meta
    assert abs(est - true_r) < 0.05, f"est={est:.4f} true={true_r:.4f} meta={meta}"
    bad = legacy_wheel_well_radius_bug(side, -1.1, 0.72, 1.08)
    assert bad > true_r + 0.04, f"legacy should overestimate: {bad:.4f}"


if __name__ == "__main__":
    self_test_synthetic_wheel_well()
    print("ok")