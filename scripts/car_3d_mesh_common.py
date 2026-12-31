"""Shared numpy/Blender helpers for the v4b geometry post pipeline (Blender 5.3 headless).

Coordinate convention in Blender (after glTF import): X = width (+/-), Y = length (front = -Y, rear = +Y),
Z = up.  glTF equivalent: X=X, Y(up)=Blender Z, Z(front +)= -Blender Y.
"""
from __future__ import annotations

import bpy
import numpy as np


def import_single_mesh(path: str):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=path)
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    if not meshes:
        raise RuntimeError(f"No meshes in {path}")
    bpy.ops.object.select_all(action="DESELECT")
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    if len(meshes) > 1:
        bpy.ops.object.join()
    obj = bpy.context.view_layer.objects.active
    obj.rotation_mode = "XYZ"
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.context.view_layer.update()
    return obj


def mesh_to_np(mesh):
    """Return (co float64 (N,3), tris int64 (F,3)) for a triangle mesh (uses loop_triangles)."""
    n = len(mesh.vertices)
    co = np.empty(n * 3, dtype=np.float32)
    mesh.vertices.foreach_get("co", co)
    co = co.reshape(-1, 3).astype(np.float64)
    mesh.calc_loop_triangles()
    nt = len(mesh.loop_triangles)
    tri = np.empty(nt * 3, dtype=np.int32)
    mesh.loop_triangles.foreach_get("vertices", tri)
    return co, tri.reshape(-1, 3).astype(np.int64)


def edge_table(tris: np.ndarray):
    """Unique undirected edges and incident-face count. Returns (edges (E,2) sorted, counts (E,), inverse (3F,))."""
    e = np.concatenate([tris[:, [0, 1]], tris[:, [1, 2]], tris[:, [2, 0]]], axis=0)
    e.sort(axis=1)
    nv = int(tris.max()) + 1
    key = e[:, 0] * nv + e[:, 1]
    uk, inv, cnt = np.unique(key, return_inverse=True, return_counts=True)
    edges = np.stack([uk // nv, uk % nv], axis=1)
    return edges, cnt, inv


def components(tris: np.ndarray, nverts: int):
    """Connected-component labels per vertex via min-label hooking + pointer jumping."""
    lab = np.arange(nverts, dtype=np.int64)
    a = tris[:, 0]
    b = tris[:, 1]
    c = tris[:, 2]
    for _ in range(200):
        m = np.minimum(np.minimum(lab[a], lab[b]), lab[c])
        old = lab.copy()
        # hook roots
        np.minimum.at(lab, lab[a], m)
        np.minimum.at(lab, lab[b], m)
        np.minimum.at(lab, lab[c], m)
        # pointer jump
        for _ in range(30):
            nl = lab[lab]
            if np.array_equal(nl, lab):
                break
            lab = nl
        if np.array_equal(old, lab):
            break
    return lab


def face_normals(co: np.ndarray, tris: np.ndarray):
    p0, p1, p2 = co[tris[:, 0]], co[tris[:, 1]], co[tris[:, 2]]
    n = np.cross(p1 - p0, p2 - p0)
    ln = np.linalg.norm(n, axis=1)
    area = 0.5 * ln
    n = n / np.maximum(ln, 1e-30)[:, None]
    return n, area


def vertex_normals(co: np.ndarray, tris: np.ndarray):
    p0, p1, p2 = co[tris[:, 0]], co[tris[:, 1]], co[tris[:, 2]]
    fn = np.cross(p1 - p0, p2 - p0)  # area weighted
    vn = np.zeros_like(co)
    for k in range(3):
        np.add.at(vn, tris[:, k], fn)
    ln = np.linalg.norm(vn, axis=1)
    return vn / np.maximum(ln, 1e-30)[:, None]


def adjacency_edges(tris: np.ndarray):
    edges, cnt, _ = edge_table(tris)
    return edges, cnt


def laplacian_step(co, edges, deg, lam, weight, fixed_mask=None):
    """Uniform Laplacian: v += lam*weight*(mean(neigh)-v)."""
    s = np.zeros_like(co)
    np.add.at(s, edges[:, 0], co[edges[:, 1]])
    np.add.at(s, edges[:, 1], co[edges[:, 0]])
    lap = s / np.maximum(deg, 1)[:, None] - co
    w = weight * lam
    if fixed_mask is not None:
        w = np.where(fixed_mask, 0.0, w)
    return co + lap * w[:, None]


def to_blender_object(name: str, co: np.ndarray, tris: np.ndarray):
    """Build a Blender mesh object from arrays (triangles)."""
    me = bpy.data.meshes.new(name)
    me.vertices.add(len(co))
    me.vertices.foreach_set("co", co.astype(np.float32).ravel())
    nt = len(tris)
    me.loops.add(nt * 3)
    me.polygons.add(nt)
    me.loops.foreach_set("vertex_index", tris.astype(np.int32).ravel())
    me.polygons.foreach_set("loop_start", np.arange(nt, dtype=np.int32) * 3)
    try:
        me.polygons.foreach_set("loop_total", np.full(nt, 3, dtype=np.int32))
    except Exception:
        pass
    me.update(calc_edges=True)
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob



# ----------------------------------------------------------------------------------------------
# Metrics shared between the post pipeline and the audit
# ----------------------------------------------------------------------------------------------
def weld_np(co: np.ndarray, tris: np.ndarray, tol: float = 1e-4):
    """Merge coincident vertices (grid-rounded) for normal computations only. Returns (co, tris)."""
    key = np.round(co / tol).astype(np.int64)
    _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    inv = inv.reshape(-1)
    nt = inv[tris]
    ok = (nt[:, 0] != nt[:, 1]) & (nt[:, 1] != nt[:, 2]) & (nt[:, 0] != nt[:, 2])
    return co[first], nt[ok]


REAR_BOX = dict(abs_x_min=0.40, y_min=1.60, z_min=0.30, z_max=0.90)



def rear_corner_ripple(co: np.ndarray, tris: np.ndarray, sign: int, radius: float = 0.06, nsample: int = 4000):
    """Ripple metric in the rear-lower-corner box (Blender coords: rear=+Y, sign selects +X/-X side).

    For every sampled vertex of the box whose neighbourhood (radius) is smooth (resultant of neighbour normals
    >= cos(30deg), i.e. no real crease / lamp edge / recess):
      offset d = n_v . (p_v - centroid(neighbours))   (mm)  -> high-pass surface height, ~0 on a smooth surface
      dev   = angle(n_v, mean neighbour normal)       (deg)
    Returns robust std of d (1.4826*MAD), p90 |d| and dev p50/p90/std.  Lower = smoother.
    """
    from mathutils import kdtree

    b = REAR_BOX
    vn = vertex_normals(co, tris)
    sel = (sign * co[:, 0] > b["abs_x_min"]) & (co[:, 1] > b["y_min"]) & (co[:, 2] > b["z_min"]) & (co[:, 2] < b["z_max"])
    ext = (
        (sign * co[:, 0] > b["abs_x_min"] - radius)
        & (co[:, 1] > b["y_min"] - radius)
        & (co[:, 2] > b["z_min"] - radius)
        & (co[:, 2] < b["z_max"] + radius)
    )
    idx_ext = np.nonzero(ext)[0]
    idx_sel = np.nonzero(sel)[0]
    if len(idx_sel) == 0:
        return {"count": 0}
    rs = np.random.RandomState(0)
    idx_q = rs.choice(idx_sel, nsample, replace=False) if len(idx_sel) > nsample else idx_sel
    kd = kdtree.KDTree(len(idx_ext))
    for k, i in enumerate(idx_ext):
        kd.insert(tuple(co[i]), k)
    kd.balance()
    devs, offs, nsm = [], [], 0
    for i in idx_q:
        hits = kd.find_range(tuple(co[i]), radius)
        if len(hits) < 6:
            continue
        ids = idx_ext[[h[1] for h in hits]]
        m = vn[ids].sum(0)
        resultant = np.linalg.norm(m) / len(ids)
        if resultant < 0.866:  # crease / strongly curved -> not a "smooth" sample
            continue
        m /= np.linalg.norm(m)
        nsm += 1
        devs.append(np.degrees(np.arccos(np.clip(np.dot(vn[i], m), -1, 1))))
        offs.append(float(np.dot(vn[i], co[i] - co[ids].mean(0))) * 1000.0)
    d = np.array(devs)
    o = np.array(offs)
    if len(d) == 0:
        return {"count": 0}
    mad = 1.4826 * np.median(np.abs(o - np.median(o)))
    return {
        "sampled": int(len(idx_q)),
        "used_smooth": int(nsm),
        "verts_in_box": int(len(idx_sel)),
        "offset_robust_std_mm": round(float(mad), 4),
        "offset_p90_abs_mm": round(float(np.percentile(np.abs(o), 90)), 4),
        "dev_p50": round(float(np.percentile(d, 50)), 3),
        "dev_p90": round(float(np.percentile(d, 90)), 3),
        "dev_std": round(float(d.std()), 3),
    }
