"""
Deforma o molde da carroçaria até coincidir com os perfis extraídos.

    blender --background --python fit_template_blender.py -- <id> [--data f] [--no-update]

As rodas nunca são deformadas nem escaladas: só mudam de posição.
"""
import argparse
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import bpy  # noqa: E402
import numpy as np  # noqa: E402

from common import (DATA, GENERATED, TEMPLATES_BLEND, TEMPLATES_GLB, WORK,  # noqa: E402
                    load_vehicle, script_args, set_model_url)
from create_base_templates import add_lattice, export_glb  # noqa: E402


def load_template(style):
    blend, glb = TEMPLATES_BLEND / f"{style}.blend", TEMPLATES_GLB / f"{style}.glb"
    if blend.exists():
        bpy.ops.wm.open_mainfile(filepath=str(blend))
    elif glb.exists():
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.ops.import_scene.gltf(filepath=str(glb))
    else:
        raise SystemExit(f"Sem molde {style}. Corre create_base_templates.py primeiro.")
    meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    wheels = {o.name: o for o in meshes if o.name.startswith("Wheel_")}
    bodies = [o for o in meshes if o.name not in wheels]
    if len(wheels) != 4 or len(bodies) != 1:
        raise SystemExit("O molde precisa de uma malha de carroçaria e de Wheel_FL, FR, RL e RR.")
    body = bodies[0]
    cage = next((m.object for m in body.modifiers if m.type == "LATTICE" and m.object), None)
    if cage is None:  # molde vindo só de .glb
        bpy.context.view_layer.update()
        cage = add_lattice(body)
    if any(abs(v) > 1e-6 for v in (*body.location, *body.rotation_euler)) or tuple(body.scale) != (1, 1, 1):
        raise SystemExit("Aplica as transformações da carroçaria (Ctrl+A) antes de guardar o molde.")
    return body, wheels, cage


def evaluated(body):
    bpy.context.view_layer.update()
    obj = body.evaluated_get(bpy.context.evaluated_depsgraph_get())
    mesh = obj.to_mesh()
    co = np.empty(len(mesh.vertices) * 3)
    mesh.vertices.foreach_get("co", co)
    edges = np.empty(len(mesh.edges) * 2, dtype=np.int32)
    mesh.edges.foreach_get("vertices", edges)
    obj.to_mesh_clear()
    return co.reshape(-1, 3), edges.reshape(-1, 2)


def silhouette(co, edges, axis, value_axis, samples, absolute=False):
    """Máximo de `value_axis` na interseção das arestas com cada plano axis = amostra."""
    a, b = co[edges[:, 0]], co[edges[:, 1]]
    out = np.full(len(samples), np.nan)
    for i, s in enumerate(samples):
        da, db = a[:, axis] - s, b[:, axis] - s
        hit = (da * db <= 0) & (da != db)
        if hit.any():
            t = (da[hit] / (da[hit] - db[hit]))[:, None]
            values = (a[hit] + (b[hit] - a[hit]) * t)[:, value_axis]
            out[i] = (np.abs(values) if absolute else values).max()
    ok = ~np.isnan(out)
    return np.interp(samples, samples[ok], out[ok])


class Cage:
    def __init__(self, obj):
        lat = obj.data
        self.points = lat.points
        self.nu, self.nv, self.nw = lat.points_u, lat.points_v, lat.points_w
        self.loc, self.scale = np.array(obj.location), np.array(obj.scale)
        rest = np.array([p.co for p in lat.points])
        self.rest = self.loc + rest * self.scale
        self.columns = self.rest[:, 1].reshape(self.nw, self.nv, self.nu)[0, :, 0]

    def deform(self, world):
        local = (world - self.loc) / self.scale
        self.points.foreach_set("co_deform", local.astype(np.float32).ravel())
        self.points.id_data.update_tag()


def fit(vehicle, profiles):
    dims = {k: v / 1000 for k, v in vehicle["dimensions"].items() if k.endswith("Mm")}
    L, W, H, WB = (dims[k] for k in ("lengthMm", "widthMm", "heightMm", "wheelbaseMm"))
    body, wheels, cage_obj = load_template(vehicle["bodyStyle"])
    co0, edges = evaluated(body)
    lo, hi = co0.min(0), co0.max(0)
    L0, W0, H0, floor0 = hi[1] - lo[1], 2 * np.abs(co0[:, 0]).max(), hi[2], lo[2]
    front0 = wheels["Wheel_FL"].location.y
    rear0 = wheels["Wheel_RL"].location.y
    radius = wheels["Wheel_FL"].location.z
    side = profiles["side"]

    # --- comprimento: balanços medidos na foto, entre eixos da ficha ---
    overhang = L - WB
    share = (front0 - lo[1]) / (L0 - (rear0 - front0))
    u_front, u_rear = None, None
    if side["axles"]:
        u_front, u_rear = side["axles"]["front_u"], side["axles"]["rear_u"]
        share = (1 - u_front) / ((1 - u_front) + u_rear)
    share = float(np.clip(share, 0.34, 0.66))
    front = -L / 2 + overhang * share
    rear = front + WB
    if u_front is None:
        u_front, u_rear = 1 - (front + L / 2) / L, 1 - (rear + L / 2) / L

    # A zona de cada cava move-se rígida, para continuar redonda à volta da roda.
    reach = min(radius * 1.18, (front - (-L / 2)) * 0.85, (L / 2 - rear) * 0.85,
                (front0 - lo[1]) * 0.9, (hi[1] - rear0) * 0.9)
    knots0 = [lo[1], front0 - reach, front0 + reach, rear0 - reach, rear0 + reach, hi[1]]
    knots1 = [-L / 2, front - reach, front + reach, rear - reach, rear + reach, L / 2]

    # --- topo: perfil da foto, com os eixos da imagem alinhados aos reais ---
    stations = np.linspace(-L / 2 + 0.02, L / 2 - 0.02, 140)
    u_of_y = np.interp(stations, [-L / 2, front, rear, L / 2], [1, u_front, u_rear, 0])
    top = np.array(side["top"]) * H
    target = np.interp(u_of_y, side["u"], top)

    floor = float(np.clip(side["clearance"] * H, 0.09, 0.28))
    lock = radius * 1.35  # abaixo disto a carroçaria não estica em altura

    # --- largura em função da altura (frente/traseira) ---
    z_samples = np.linspace(floor0 + 0.01, H0 - 0.01, 60)
    half0 = silhouette(co0, edges, 2, 0, z_samples, absolute=True)

    cage = Cage(cage_obj)
    columns = np.interp(cage.columns, knots0, knots1)
    x, y, z = cage.rest.T
    y1 = np.interp(y, knots0, knots1)
    ratio = np.ones_like(z)
    if "width" in profiles:
        v = np.clip(z / H0, 0, 1)
        photo = np.interp(v, profiles["width"]["v"], profiles["width"]["half"])
        mould = np.interp(z, z_samples, half0) / (W0 / 2)
        ramp = np.clip((v - 0.42) / 0.13, 0, 1)  # só acima das rodas
        ratio = 1 + (np.clip(photo / np.maximum(mould, 0.2), 0.86, 1.14) - 1) * ramp
    x1 = x * (W / W0) * ratio
    k = np.full(cage.nv, H / H0)
    point_column = np.tile(np.repeat(np.arange(cage.nv), cage.nu), cage.nw)

    def apply():
        above = lock + (z - lock) * k[point_column]
        below = lock - (lock - z) * (lock - floor) / (lock - floor0)
        cage.deform(np.stack([x1, y1, np.where(z > lock, above, below)], axis=1))

    # Malha fechada: mede a silhueta deformada e corrige cada coluna por mínimos quadrados.
    hats = np.stack([np.interp(stations, columns, row) for row in np.eye(cage.nv)], axis=1)
    smoothing = np.diff(np.eye(cage.nv), 2, axis=0) * 0.04
    for _ in range(5):
        apply()
        co, _e = evaluated(body)
        measured = silhouette(co, edges, 1, 2, stations)
        A = hats * np.maximum(measured - lock, 0.05)[:, None]
        step = np.linalg.lstsq(np.vstack([A, smoothing]),
                               np.concatenate([target - measured, -smoothing @ k]), rcond=None)[0]
        k = np.clip(k + step, 0.6, 1.6)
    apply()
    co, _e = evaluated(body)

    # --- medidas exatas ---
    before = np.array([np.ptp(co[:, 1]), 2 * np.abs(co[:, 0]).max(), co[:, 2].max()])
    co[:, 1] = (co[:, 1] - (co[:, 1].max() + co[:, 1].min()) / 2) * (L / before[0])
    co[:, 0] *= W / before[1]
    high = co[:, 2] > lock
    co[high, 2] = lock + (co[high, 2] - lock) * (H - lock) / (before[2] - lock)

    # A chapa nunca atravessa os pneus.
    pushed = 0
    for axle in (front, rear):
        dy, dz = co[:, 1] - axle, co[:, 2] - radius
        dist = np.hypot(dy, dz)
        hit = (dist < radius * 1.05) & (np.abs(co[:, 0]) > W / 2 - 0.31) & (co[:, 2] > radius * 0.9)
        grow = radius * 1.05 / np.maximum(dist[hit], 1e-6)
        co[hit, 1], co[hit, 2] = axle + dy[hit] * grow, radius + dz[hit] * grow
        pushed += int(hit.sum())

    body.modifiers.clear()
    body.data = body.data.copy()
    body.data.vertices.foreach_set("co", co.astype(np.float32).ravel())
    body.data.update()

    tyre = wheels["Wheel_FL"].dimensions.x
    for name, wheel in wheels.items():
        lateral = W / 2 - tyre / 2 - 0.02
        wheel.location = (lateral if name.endswith("L") else -lateral,
                          front if name[-2] == "F" else rear, radius)

    measured = silhouette(co, edges, 1, 2, stations)
    error = (measured - target) * 1000
    report = {
        "rmsTopoMm": round(float(np.sqrt(np.mean(error**2))), 1),
        "p95TopoMm": round(float(np.percentile(np.abs(error), 95)), 1),
        "balancoDianteiroMm": round(float(front + L / 2) * 1000),
        "balancoTraseiroMm": round(float(L / 2 - rear) * 1000),
        "alturaAoSoloMm": round(floor * 1000),
        "correcaoFinalPct": [round(float(p), 2) for p in (np.array([L, W, H]) / before - 1) * 100],
        "verticesAfastadosDosPneus": pushed,
    }
    return [body, *wheels.values()], report


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("id")
    parser.add_argument("--data", default=str(DATA))
    parser.add_argument("--out", help="caminho do .glb (implica --no-update)")
    parser.add_argument("--no-update", action="store_true")
    args = parser.parse_args(script_args())

    vehicle = load_vehicle(args.id, args.data)
    path = WORK / args.id / "profiles.json"
    if not path.exists():
        raise SystemExit("Corre extract_silhouettes.py primeiro.")
    objects, report = fit(vehicle, json.loads(path.read_text(encoding="utf-8")))
    out = Path(args.out) if args.out else GENERATED / f"{args.id}.glb"
    export_glb(out.resolve(), objects)
    (WORK / args.id / "report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    print("Relatório:", json.dumps(report, ensure_ascii=False))
    if not (args.no_update or args.out):
        set_model_url(args.id, f"/models/generated/{args.id}.glb", args.data)
    print("Exportado:", out)


if __name__ == "__main__":
    main()
