"""Pós-processamento geométrico Direct3D-V3 (Blender 5.3 headless, CPU only).

blender -b --factory-startup --python scripts/car_3d_post_geo.py -- --raw in.glb --out out.glb

Pipeline (all steps keep the topology closed / manifold; NO custom normals, NO edge split):
  1. import raw, weld by distance (tiny), drop floaters (< 0.5 % faces), normalise to --width-m x --length-m x --height-m (ground z=0)
  2. fill small holes (loops <= 100 edges and <= 12 cm), pick the cleaner X half (rear-corner ripple metric on the dense mesh)
  3. dense feature map from dihedral angles (shut lines, grille slats, spokes, lamps ...)
  4. bisect at X=0, keep chosen half, quadric (Collapse) decimate the half with boundary preservation
  5. snap seam vertices to X=0, mirror + weld  -> exactly symmetric, manifold seam
  6. Taubin smoothing (lambda +0.5 / mu -0.53) with feature-distance weights, boundary pinned
  7. extra Laplacian smoothing ONLY in the rear-lower-corner boxes (features protected)
  8. narrow band (|x| < 0.03) smoothing across the X=0 seam
  9. final exact re-normalisation, smooth vertex normals, GLB export without Draco
Blender coords: X width, Y length (front -Y / rear +Y), Z up.  glTF = (X, Z, -Y).
"""
from __future__ import annotations

import argparse
import json
import sys
import time
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils import kdtree

_SCRIPT_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(_SCRIPT_DIR))
import car_3d_mesh_common as C  # noqa: E402

def parse():
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    p = argparse.ArgumentParser()
    p.add_argument("--raw", required=True, help="GLB bruto Direct3D-V3 mv-geo-v11.")
    p.add_argument("--out", required=True, help="GLB pós-processado.")
    p.add_argument("--target-faces", type=int, default=250000)
    p.add_argument("--weld", type=float, default=5e-5)
    p.add_argument("--drop-frac", type=float, default=0.005)
    p.add_argument("--hole-max-edges", type=int, default=100)
    p.add_argument("--hole-max-size", type=float, default=0.12)
    p.add_argument("--half", default="auto", choices=["auto", "pos", "neg"])
    p.add_argument("--feat-deg", type=float, default=15.0, help="dihedral (dense mesh) above which an edge is a feature")
    p.add_argument("--feat-d0", type=float, default=0.008, help="distance to feature fully protected")
    p.add_argument("--feat-d1", type=float, default=0.035, help="distance to feature fully smoothed")
    p.add_argument("--taubin-passes", type=int, default=3)
    p.add_argument("--lam", type=float, default=0.5)
    p.add_argument("--mu", type=float, default=-0.53)
    p.add_argument("--corner-iters", type=int, default=40)
    p.add_argument("--corner-lam", type=float, default=0.5)
    p.add_argument("--seam-band", type=float, default=0.03)
    p.add_argument("--seam-iters", type=int, default=6)
    p.add_argument("--seam-protect", type=float, default=0.5, help="feature protection kept inside the seam band (0=ignore features)")
    p.add_argument("--report", default=None, help="JSON de métricas (por defeito: <out>.post_geo.json).")
    p.add_argument("--width-m", type=float, required=True, help="Largura alvo (m), da identidade do carro.")
    p.add_argument("--length-m", type=float, required=True, help="Comprimento alvo (m).")
    p.add_argument("--height-m", type=float, required=True, help="Altura alvo (m).")
    return p.parse_args(argv)


def smoothstep(x):
    x = np.clip(x, 0.0, 1.0)
    return x * x * (3 - 2 * x)


def log(msg, t0):
    print(f"[v4b {time.time() - t0:7.1f}s] {msg}", flush=True)


def np_to_bmesh(co, tris):
    ob = C.to_blender_object("tmp", co, tris)
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bpy.data.objects.remove(ob)
    return bm


def bmesh_to_np(bm):
    me = bpy.data.meshes.new("tmp2")
    bm.to_mesh(me)
    co, tris = C.mesh_to_np(me)
    bpy.data.meshes.remove(me)
    return co, tris


def drop_floaters(co, tris, frac):
    lab = C.components(tris, len(co))
    fl = lab[tris[:, 0]]
    ul, inv, fc = np.unique(fl, return_inverse=True, return_counts=True)
    keep_comp = fc >= frac * len(tris)
    keep_f = keep_comp[inv]
    _ = [(int(c), co[np.unique(tris[fl == u])].mean(0).round(3).tolist()) for u, c, k in zip(ul, fc, keep_comp) if not k]
    return keep_f, dict(components=int(len(ul)), kept=int(keep_comp.sum()), dropped=int((~keep_comp).sum()), dropped_faces=int((~keep_f).sum()), kept_sizes=fc[keep_comp].tolist())


def compact(co, tris):
    used = np.unique(tris)
    remap = -np.ones(len(co), dtype=np.int64)
    remap[used] = np.arange(len(used))
    return co[used], remap[tris]


def boundary_loops(co, tris, max_edges, max_size):
    edges, cnt, _ = C.edge_table(tris)
    be = edges[cnt == 1]
    if len(be) == 0:
        return np.zeros((0, 2), dtype=np.int64), 0
    lab = C.components(np.concatenate([be, be[:, :1]], axis=1), len(co))[be[:, 0]]
    sel = []
    n_loops = 0
    for L in np.unique(lab):
        n_loops += 1
        m = lab == L
        if m.sum() > max_edges:
            continue
        pts = co[be[m].ravel()]
        if (pts.max(0) - pts.min(0)).max() > max_size:
            continue
        sel.append(be[m])
    return (np.concatenate(sel) if sel else np.zeros((0, 2), dtype=np.int64)), n_loops


def feature_points(co, tris, deg):
    """Points (edge endpoints) where the dihedral angle between adjacent faces exceeds `deg`."""
    fn, _ = C.face_normals(co, tris)
    nf = len(tris)
    e = np.concatenate([tris[:, [0, 1]], tris[:, [1, 2]], tris[:, [2, 0]]], axis=0)
    e.sort(axis=1)
    nv = len(co)
    key = e[:, 0] * nv + e[:, 1]
    order = np.argsort(key, kind="stable")
    ks = key[order]
    same = ks[1:] == ks[:-1]
    # only keep edges with exactly two faces (reject runs of 3+)
    first = np.nonzero(same)[0]
    i0 = order[first]
    i1 = order[first + 1]
    ok = np.ones(len(first), dtype=bool)
    # reject triple edges: next element of pair also equal, or previous also equal
    ok &= ~(first + 2 < len(ks)) | (ks[np.minimum(first + 2, len(ks) - 1)] != ks[first])
    ok &= (first == 0) | (ks[np.maximum(first - 1, 0)] != ks[first])
    i0, i1, first = i0[ok], i1[ok], first[ok]
    f0, f1 = i0 % nf, i1 % nf
    d = np.degrees(np.arccos(np.clip((fn[f0] * fn[f1]).sum(1), -1, 1)))
    strong = d > deg
    ev = e[i0[strong]]
    pts = np.unique(ev.ravel())
    return co[pts], d


def kd_distance(points, queries):
    """Distance from each query to nearest point (mathutils KDTree)."""
    kd = kdtree.KDTree(len(points))
    for i, p in enumerate(points):
        kd.insert(tuple(p), i)
    kd.balance()
    out = np.empty(len(queries))
    for i, q in enumerate(queries):
        out[i] = kd.find(tuple(q))[2]
    return out


def main():
    a = parse()
    t0 = time.time()
    rep: dict = {"args": vars(a)}

    # ---------------------------------------------------------------- 1. import / weld / floaters / normalise
    obj = C.import_single_mesh(a.raw)
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    nv0 = len(bm.verts)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=a.weld)
    co, tris = bmesh_to_np(bm)
    bm.free()
    bpy.data.objects.remove(obj)
    rep["raw_faces"] = int(len(tris))
    log(f"imported+welded verts {nv0}->{len(co)} faces {len(tris)}", t0)

    keep_f, floater = drop_floaters(co, tris, a.drop_frac)
    tris = tris[keep_f]
    co, tris = compact(co, tris)
    rep["floaters"] = floater
    log(f"floaters {floater['dropped']} comps / {floater['dropped_faces']} faces dropped; kept sizes {floater['kept_sizes']}", t0)

    mn, mx = co.min(0), co.max(0)
    target = np.array([a.width_m, a.length_m, a.height_m])
    sc = target / (mx - mn)
    co = (co - np.array([(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, mn[2]])) * sc
    rep["normalise_scale"] = sc.round(5).tolist()
    rep["target_dims_m"] = target.round(5).tolist()
    log(f"normalised scale {sc.round(4)}", t0)

    # ---------------------------------------------------------------- 2. holes + half choice
    sel_edges, n_loops = boundary_loops(co, tris, a.hole_max_edges, a.hole_max_size)
    bm = np_to_bmesh(co, tris)
    bm.verts.ensure_lookup_table()
    fill_edges = []
    for v0, v1 in sel_edges:
        e = bm.edges.get((bm.verts[int(v0)], bm.verts[int(v1)]))
        if e is not None:
            fill_edges.append(e)
    nf_before = len(bm.faces)
    if fill_edges:
        bmesh.ops.holes_fill(bm, edges=fill_edges, sides=a.hole_max_edges)
    bmesh.ops.dissolve_degenerate(bm, dist=1e-7, edges=bm.edges)
    co, tris = bmesh_to_np(bm)
    bm.free()
    rep["holes"] = {"boundary_loops_before": int(n_loops), "filled_edges": int(len(sel_edges)), "faces_added": int(len(tris) - nf_before)}
    log(f"holes: loops {n_loops}, filled edge-count {len(sel_edges)}, faces +{len(tris) - nf_before}", t0)

    ripple = {}
    for name, sgn in (("pos", 1), ("neg", -1)):
        r8 = C.rear_corner_ripple(co, tris, sgn, 0.06, 4000)
        r4 = C.rear_corner_ripple(co, tris, sgn, 0.03, 4000)
        ripple[name] = {"r08": r8, "r04": r4}
    rep["dense_rear_corner_ripple"] = ripple
    half = a.half
    if half == "auto":
        sp, sn = ripple["pos"]["r08"]["offset_robust_std_mm"], ripple["neg"]["r08"]["offset_robust_std_mm"]
        half = "pos" if sp <= sn * 1.03 else "neg"
    sign = 1 if half == "pos" else -1
    rep["half"] = half
    log(f"rear ripple dense pos={ripple['pos']} neg={ripple['neg']} -> keep half {half}", t0)

    # ---------------------------------------------------------------- 3. bisect, keep half
    bm = np_to_bmesh(co, tris)
    geom = list(bm.verts) + list(bm.edges) + list(bm.faces)
    bmesh.ops.bisect_plane(bm, geom=geom, plane_co=(0, 0, 0), plane_no=(1, 0, 0), dist=1e-5)
    co, tris = bmesh_to_np(bm)
    bm.free()
    cx = co[tris][:, :, 0].mean(1)
    keep = (sign * cx) > 0
    tris = tris[keep]
    co, tris = compact(co, tris)
    co[np.abs(co[:, 0]) < 3e-5, 0] = 0.0
    p0, p1, p2 = co[tris[:, 0]], co[tris[:, 1]], co[tris[:, 2]]
    ar = 0.5 * np.linalg.norm(np.cross(p1 - p0, p2 - p0), axis=1)
    tris = tris[ar > 1e-12]
    co, tris = compact(co, tris)
    # Orient so that mirrored result is x symmetric regardless of half: work in "positive half" space
    if sign < 0:
        co[:, 0] *= -1.0
        tris = tris[:, ::-1].copy()
    seam_mask = np.abs(co[:, 0]) < 1e-9
    log(f"half faces {len(tris)} verts {len(co)} seam verts {int(seam_mask.sum())}", t0)

    # ---------------------------------------------------------------- 4. dense features + decimate half
    fpts, dih = feature_points(co, tris, a.feat_deg)
    log(f"features: {len(fpts)} points (dihedral>{a.feat_deg} deg) ; dense dihedral p50/p90/p99 = {np.percentile(dih, [50, 90, 99]).round(2)}", t0)
    rep["feature_points_half"] = int(len(fpts))

    half_target = a.target_faces // 2
    ratio = half_target / len(tris)
    ob = C.to_blender_object("half", co, tris)
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    dec = ob.modifiers.new("Collapse", "DECIMATE")
    dec.decimate_type = "COLLAPSE"
    dec.ratio = ratio
    dec.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier=dec.name)
    co, tris = C.mesh_to_np(ob.data)
    bpy.data.objects.remove(ob)
    log(f"decimated half -> {len(tris)} faces (target {half_target}, ratio {ratio:.5f})", t0)

    # ---------------------------------------------------------------- 5. seam snap + mirror + weld
    edges, cnt, _ = C.edge_table(tris)
    bnd = edges[cnt == 1]
    bv = np.unique(bnd.ravel())
    near = bv[np.abs(co[bv, 0]) < 0.02]
    far_boundary_edges = int((np.abs(co[bnd[:, 0], 0]) >= 0.02).sum())
    co[near, 0] = 0.0
    seam = np.abs(co[:, 0]) < 1e-9
    # any interior (non-boundary) vertex that drifted exactly onto x<=0 would break the mirror: push out
    interior_bad = (co[:, 0] < 0) & ~seam
    log(f"seam verts {int(seam.sum())}; interior verts with x<0: {int(interior_bad.sum())}; non-seam boundary edges {far_boundary_edges}", t0)
    co[interior_bad, 0] = 1e-5
    nv = len(co)
    new_idx = -np.ones(nv, dtype=np.int64)
    ns = ~seam
    new_idx[ns] = nv + np.arange(int(ns.sum()))
    new_idx[seam] = np.nonzero(seam)[0]
    co_m = co[ns] * np.array([-1.0, 1.0, 1.0])
    co_full = np.concatenate([co, co_m], axis=0)
    tris_m = new_idx[tris][:, ::-1]
    tris_full = np.concatenate([tris, tris_m], axis=0)
    # keep half-space labels for symmetric weighting
    fpts_full = np.concatenate([fpts, fpts * np.array([-1.0, 1.0, 1.0])], axis=0)
    log(f"mirrored: verts {len(co_full)} faces {len(tris_full)}", t0)
    co, tris = co_full, tris_full

    edges, cnt, _ = C.edge_table(tris)
    rep["after_mirror"] = {"boundary_edges": int((cnt == 1).sum()), "nonmanifold_gt2": int((cnt > 2).sum())}
    log(f"after mirror: boundary {rep['after_mirror']['boundary_edges']} nm>2 {rep['after_mirror']['nonmanifold_gt2']}", t0)

    # ---------------------------------------------------------------- 6. weights
    nv = len(co)
    deg = np.bincount(edges.ravel(), minlength=nv).astype(np.float64)
    bnd_v = np.zeros(nv, dtype=bool)
    bnd_v[np.unique(edges[cnt != 2].ravel())] = True
    dfeat = kd_distance(fpts_full, co)
    w_feat = smoothstep((dfeat - a.feat_d0) / max(1e-9, a.feat_d1 - a.feat_d0))
    log(f"feature weight: mean {w_feat.mean():.3f}, fraction fully protected(<0.05) {(w_feat < 0.05).mean():.3f}", t0)

    orig = co.copy()
    # Taubin passes
    for _ in range(a.taubin_passes):
        co = C.laplacian_step(co, edges, deg, a.lam, w_feat, bnd_v)
        co = C.laplacian_step(co, edges, deg, a.mu, w_feat, bnd_v)
    taubin_disp = np.linalg.norm(co - orig, axis=1)
    log(f"taubin x{a.taubin_passes}: disp mean {taubin_disp.mean() * 1000:.2f} mm, max {taubin_disp.max() * 1000:.2f} mm", t0)

    # ---------------------------------------------------------------- 7. rear lower corners (both sides identical by symmetry)
    ax = np.abs(co[:, 0])
    bx = C.REAR_BOX
    # soft box (fade over 0.06 m on each side), restricted to rear face region y>1.6, z in [0.3, 0.9], |x|>0.4
    fx = smoothstep((ax - bx["abs_x_min"]) / 0.06)
    fy = smoothstep((co[:, 1] - bx["y_min"]) / 0.06)
    fz = smoothstep(np.minimum(co[:, 2] - bx["z_min"], bx["z_max"] - co[:, 2]) / 0.08)
    w_corner = fx * fy * fz * w_feat
    pre = co.copy()
    for _ in range(a.corner_iters):
        co = C.laplacian_step(co, edges, deg, a.corner_lam, w_corner, bnd_v)
    cd = np.linalg.norm(co - pre, axis=1)
    log(f"corner smoothing x{a.corner_iters}: verts w>0.05 {(w_corner > 0.05).sum()}, disp mean(in box) {cd[w_corner > 0.05].mean() * 1000:.2f} mm max {cd.max() * 1000:.2f} mm", t0)
    rep["corner"] = {"verts": int((w_corner > 0.05).sum()), "max_disp_mm": float(cd.max() * 1000)}

    # ---------------------------------------------------------------- 8. seam band
    band = smoothstep(1.0 - np.abs(co[:, 0]) / a.seam_band)
    w_seam = band * (1.0 - a.seam_protect * (1.0 - w_feat))
    pre = co.copy()
    for _ in range(a.seam_iters):
        co = C.laplacian_step(co, edges, deg, 0.5, w_seam, bnd_v)
        co = C.laplacian_step(co, edges, deg, -0.53, w_seam, bnd_v)  # volume keeping pair
        co = C.laplacian_step(co, edges, deg, 0.5, w_seam, bnd_v)
    sd = np.linalg.norm(co - pre, axis=1)
    log(f"seam smoothing x{a.seam_iters}: verts in band {(band > 0.05).sum()}, disp max {sd.max() * 1000:.2f} mm", t0)
    # enforce exact symmetry numerically (average mirror partners): seam verts stay on X=0
    co[np.abs(co[:, 0]) < 2e-4, 0] = 0.0

    # ---------------------------------------------------------------- 9. normalise + export
    mn, mx = co.min(0), co.max(0)
    target = np.array([a.width_m, a.length_m, a.height_m])
    sc = target / (mx - mn)
    co = (co - np.array([(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, mn[2]])) * sc
    rep["final_scale"] = sc.round(6).tolist()
    ob = C.to_blender_object("SUV_v4b", co, tris)
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bm.normal_update()
    bm.to_mesh(ob.data)
    bm.free()
    for p in ob.data.polygons:
        p.use_smooth = True
    ob.data.update()
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.select_all(action="DESELECT")
    ob.select_set(True)
    out = Path(a.out)
    bpy.ops.export_scene.gltf(
        filepath=str(out),
        export_format="GLB",
        use_selection=True,
        export_apply=False,
        export_normals=True,
        export_texcoords=False,
        export_materials="NONE",
        export_draco_mesh_compression_enable=False,
    )
    rep["out"] = str(out)
    rep["out_bytes"] = out.stat().st_size
    rep["out_faces"] = int(len(ob.data.polygons))
    rep["out_verts"] = int(len(ob.data.vertices))
    log(f"exported {out} faces {rep['out_faces']} verts {rep['out_verts']} bytes {rep['out_bytes']}", t0)
    report_path = Path(a.report) if a.report else Path(a.out).with_suffix(".post_geo.json")
    report_path.write_text(json.dumps(rep, indent=2, default=str), encoding="utf-8")
    print(json.dumps({"ok": True, "out": str(out), "report": str(report_path)}, ensure_ascii=False), flush=True)


if __name__ == "__main__":
    main()

