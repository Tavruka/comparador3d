"""
Gera os 5 moldes base.

    blender --background --python create_base_templates.py

Saídas por carroçaria:
  templates/{Style}.blend                  molde editável, com o Lattice configurado
  public/models/templates/{Style}.glb      cópia para o browser (glTF não guarda Lattice)

Eixos no Blender: -Y = frente, +Z = cima. No .glb ficam +Z = frente, +Y = cima.
"""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import bpy  # noqa: E402

from common import STYLES, TEMPLATES_BLEND, TEMPLATES_GLB  # noqa: E402

# Metros. u: 0 = traseira, 1 = frente. top/belt: (u, fração da altura).
SPECS = {
    "Sedan": dict(L=4.75, W=1.84, H=1.44, wb=2.85, front=0.46, wheel=0.66,
                  top=[(0, .60), (.04, .70), (.17, .73), (.33, .95), (.45, 1), (.57, .96), (.72, .67), (.90, .58), (.97, .50), (1, .42)],
                  belt=[(0, .55), (.2, .68), (.5, .65), (.72, .63), (.9, .54), (1, .38)],
                  side=(.27, .68), rear=(.18, .32), screen=(.58, .71)),
    "SUV": dict(L=4.55, W=1.88, H=1.67, wb=2.72, front=0.48, wheel=0.72,
                top=[(0, .60), (.03, .86), (.12, .97), (.36, 1), (.56, .97), (.71, .68), (.92, .60), (.98, .52), (1, .42)],
                belt=[(0, .55), (.1, .66), (.5, .63), (.71, .62), (.92, .55), (1, .38)],
                side=(.11, .68), rear=(.03, .11), screen=(.57, .70)),
    "Hatchback": dict(L=4.28, W=1.79, H=1.47, wb=2.65, front=0.51, wheel=0.63,
                      top=[(0, .55), (.03, .72), (.09, .88), (.22, .99), (.46, 1), (.56, .96), (.72, .68), (.91, .59), (.97, .51), (1, .41)],
                      belt=[(0, .55), (.1, .68), (.5, .65), (.72, .63), (.91, .55), (1, .38)],
                      side=(.14, .68), rear=(.04, .19), screen=(.58, .71)),
    "Estate": dict(L=4.78, W=1.84, H=1.46, wb=2.83, front=0.46, wheel=0.66,
                   top=[(0, .58), (.03, .80), (.09, .94), (.25, .99), (.46, 1), (.57, .96), (.72, .67), (.90, .58), (.97, .50), (1, .41)],
                   belt=[(0, .55), (.1, .67), (.5, .65), (.72, .63), (.9, .54), (1, .38)],
                   side=(.09, .68), rear=(.02, .09), screen=(.58, .71)),
    "Coupe": dict(L=4.60, W=1.86, H=1.36, wb=2.75, front=0.47, wheel=0.67,
                  top=[(0, .58), (.04, .69), (.14, .74), (.32, .92), (.46, 1), (.56, .96), (.71, .69), (.90, .58), (.97, .50), (1, .41)],
                  belt=[(0, .55), (.14, .68), (.5, .68), (.71, .65), (.9, .55), (1, .38)],
                  side=(.30, .67), rear=(.15, .32), screen=(.57, .70)),
}

FLOOR = 0.17
TYRE_W = 0.23
# Ordem fixa dos materiais da carroçaria.
BODY_MATERIALS = ["BodyPaint", "Glass", "Lights", "Lights_Rear", "Trim"]
PAINT, GLASS, LIGHT, TAIL, TRIM = range(5)
COLORS = {
    "BodyPaint": ((.16, .19, .25), .65, .18), "Glass": ((.003, .004, .007), .9, .05),
    "Lights": ((.85, .9, 1), 0, .2), "Lights_Rear": ((.45, .01, .01), 0, .25),
    "Trim": ((.012, .012, .014), 0, .8), "Wheels": ((.006, .006, .007), 0, .85),
    "Wheels_Rim": ((.55, .58, .62), .85, .25),
}


def lerp(a, b, t):
    return a + (b - a) * t


def smooth(t):
    t = min(1, max(0, t))
    return t * t * (3 - 2 * t)


def curve(points, u):
    """Interpolação cúbica monótona (não ultrapassa os pontos de controlo)."""
    xs, ys = zip(*points)
    n = len(xs)
    d = [(ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]) for i in range(n - 1)]
    m = [d[0]] + [0 if d[i - 1] * d[i] <= 0 else 2 / (1 / d[i - 1] + 1 / d[i]) for i in range(1, n - 1)] + [d[-1]]
    i = max(0, min(n - 2, sum(1 for x in xs if x <= u) - 1))
    h = xs[i + 1] - xs[i]
    t = min(1, max(0, (u - xs[i]) / h))
    return ((2 * t**3 - 3 * t**2 + 1) * ys[i] + (t**3 - 2 * t**2 + t) * h * m[i]
            + (-2 * t**3 + 3 * t**2) * ys[i + 1] + (t**3 - t**2) * h * m[i + 1])


def axles(s):
    """Posição Y (Blender) dos eixos dianteiro e traseiro."""
    front = -s["L"] / 2 + (s["L"] - s["wb"]) * s["front"]
    return front, front + s["wb"]


def material(name):
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.use_nodes = True
    color, metallic, roughness = COLORS[name]
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*color, 1)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    return mat


def add_mesh(name, verts, faces, mats, materials, location=(0, 0, 0)):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    for m in materials:
        mesh.materials.append(material(m))
    mesh.polygons.foreach_set("material_index", mats)
    mesh.polygons.foreach_set("use_smooth", [True] * len(faces))
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = location
    bpy.context.scene.collection.objects.link(obj)
    return obj


def section(s, u, y):
    """10 pontos (x, z) da meia secção direita, do centro do fundo ao centro do topo."""
    H, edge = s["H"], abs(2 * u - 1)
    w = s["W"] / 2 * (1 - 0.14 * edge**6)
    arch_r = s["wheel"] / 2 * 1.14
    za = FLOOR + 0.012
    for axle in axles(s):
        d = abs(y - axle)
        if d < arch_r:
            za = max(za, s["wheel"] / 2 + math.sqrt(arch_r**2 - d**2))
    top = curve(s["top"], u) * H
    belt = max(min(curve(s["belt"], u) * H, top - 0.04), za + 0.09)
    top = max(top, belt + 0.04)
    cab = smooth((top - belt) / (0.3 * H))
    roof_w = lerp(w * 0.90, w * 0.70, cab)
    green = top - belt
    well = s["W"] / 2 - 0.30
    return [(0, FLOOR), (well, FLOOR), (well, za), (w * 0.965, za + 0.004),
            (w, lerp(za, belt, 0.55)), (w * 0.965, belt), (w * 0.91, belt + green * 0.10),
            (roof_w, belt + green * 0.82), (roof_w * 0.82, belt + green * 0.95), (0, top)], cab


def band_material(s, u, band, cab):
    """Material da banda `band` (entre os pontos band e band+1) na posição u."""
    if band <= 2:
        return TRIM
    if band == 4 and u > 0.962:
        return LIGHT
    if band == 4 and u < 0.035:
        return TAIL
    in_range = lambda r: r[0] < u < r[1]
    if band == 6 and cab > 0.45 and in_range(s["side"]) and abs(u - 0.455) > 0.012:
        return GLASS
    if band >= 7 and (in_range(s["screen"]) or in_range(s["rear"])):
        return GLASS
    return PAINT


def build_body(s, stations=140):
    N, RING = 10, 18
    verts, faces, mats, cabs = [], [], [], []
    for i in range(stations):
        u = i / (stations - 1)
        y = s["L"] / 2 - u * s["L"]  # u=1 (frente) em -Y
        pts, cab = section(s, u, y)
        cabs.append(cab)
        ring = pts + [(-x, z) for x, z in pts[-2:0:-1]]
        verts += [(x, y, z) for x, z in ring]
    for i in range(stations - 1):
        u = (i + 0.5) / (stations - 1)
        for k in range(RING):
            a, b = i * RING + k, i * RING + (k + 1) % RING
            faces.append((a, b, b + RING, a + RING))
            band = k if k < N - 1 else RING - 1 - k
            mats.append(band_material(s, u, band, (cabs[i] + cabs[i + 1]) / 2))

    # Tampas em quads, com um ponto a meia largura para separar as óticas.
    for end, light in ((0, TAIL), (stations - 1, LIGHT)):
        base = end * RING
        right = [base + k for k in range(N)]
        left = [base + (RING - k) % RING if 0 < k < N - 1 else base + k for k in range(N)]
        def mid(row):
            out = []
            for idx in row:
                x, y, z = verts[idx]
                if x == 0:
                    out.append(idx)
                else:
                    out.append(len(verts))
                    verts.append((x * 0.5, y, z))
            return out
        rm, lm = mid(right), mid(left)
        for k in range(N - 1):
            for p, q, is_outer in ((right, rm, True), (rm, lm, False), (lm, left, True)):
                face = list(dict.fromkeys((p[k], p[k + 1], q[k + 1], q[k])))
                if len(face) < 3:
                    continue
                if end:
                    face.reverse()
                faces.append(tuple(face))
                mats.append(TRIM if k <= 1 else light if k == 4 and is_outer else PAINT)
    obj = add_mesh("Body", verts, faces, mats, BODY_MATERIALS)
    # Normais para fora, independentemente da ordem dos vértices.
    import bmesh
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(obj.data)
    bm.free()
    return obj


def build_wheel(name, radius, location, side, segments=36):
    """Sólido de revolução em torno de X: pneu, jante côncava e 5 raios."""
    verts, faces, mats = [], [], []
    hw, rim = TYRE_W / 2, radius * 0.68

    def revolve(profile, mat):
        base = len(verts)
        for i in range(segments):
            a = 2 * math.pi * i / segments
            verts.extend((x * side, r * math.cos(a), r * math.sin(a)) for x, r in profile)
        n = len(profile)
        for i in range(segments):
            for k in range(n - 1):
                a, b = base + i * n + k, base + ((i + 1) % segments) * n + k
                faces.append((a, b, b + 1, a + 1) if side > 0 else (a, a + 1, b + 1, b))
                mats.append(mat)

    revolve([(-hw, rim), (-hw, radius * .93), (-hw * .7, radius), (hw * .7, radius), (hw, radius * .93), (hw, rim)], 0)
    revolve([(hw, rim), (hw * .55, rim * .92), (hw * .45, rim * .25), (hw * .8, rim * .18), (hw * .8, 0.001)], 1)
    for i in range(5):
        a = 2 * math.pi * i / 5 + math.pi / 2
        ca, sa = math.cos(a), math.sin(a)
        base = len(verts)
        for x in (hw * .55, hw * .88):
            for r, t in ((rim * .15, -.022), (rim * .95, -.032), (rim * .95, .032), (rim * .15, .022)):
                verts.append((x * side, r * ca - t * sa, r * sa + t * ca))
        for f in ((0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)):
            face = [base + j for j in f]
            faces.append(tuple(face if side > 0 else face[::-1]))
            mats.append(1)
    return add_mesh(name, verts, faces, mats, ["Wheels", "Wheels_Rim"], location)


def add_lattice(body, name="BodyCage", points=(5, 41, 13)):
    """Lattice justo à carroçaria, com interpolação linear (deformação previsível)."""
    co = [v.co for v in body.data.vertices]
    lo = [min(c[i] for c in co) for i in range(3)]
    hi = [max(c[i] for c in co) for i in range(3)]
    lat = bpy.data.lattices.new(name)
    lat.points_u, lat.points_v, lat.points_w = points
    lat.interpolation_type_u = lat.interpolation_type_v = lat.interpolation_type_w = "KEY_LINEAR"
    cage = bpy.data.objects.new(name, lat)
    cage.location = [(a + b) / 2 for a, b in zip(lo, hi)]
    # Os pontos de um Lattice estão espaçados de 1 unidade local, centrados na origem.
    cage.scale = [(b - a) / (n - 1) for a, b, n in zip(lo, hi, points)]
    bpy.context.scene.collection.objects.link(cage)
    body.modifiers.new("Cage", "LATTICE").object = cage
    return cage


def build(spec):
    """Constrói um molde completo numa cena vazia e devolve (carroçaria, rodas, cage)."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    body = build_body(spec)
    r = spec["wheel"] / 2
    front, rear = axles(spec)
    x = spec["W"] / 2 - TYRE_W / 2 - 0.02
    wheels = [build_wheel(f"Wheel_{end}{lr}", r, (side * x, y, r), side)
              for end, y in (("F", front), ("R", rear)) for lr, side in (("L", 1), ("R", -1))]
    return body, wheels, add_lattice(body)


def export_glb(path, objects):
    path.parent.mkdir(parents=True, exist_ok=True)
    for o in bpy.context.scene.objects:
        o.select_set(o in objects)
    bpy.ops.export_scene.gltf(filepath=str(path), export_format="GLB", use_selection=True,
                              export_apply=True, export_yup=True, export_animations=False)


def main():
    TEMPLATES_BLEND.mkdir(parents=True, exist_ok=True)
    force = "--force" in sys.argv
    for style in STYLES:
        blend = TEMPLATES_BLEND / f"{style}.blend"
        if blend.exists() and not force:
            # Nunca apaga um molde que possas ter esculpido: exporta-o como está.
            bpy.ops.wm.open_mainfile(filepath=str(blend))
            objects = [o for o in bpy.context.scene.objects if o.type == "MESH"]
            print(f"{style}: já existe, só exportado (usa --force para regenerar)")
        else:
            body, wheels, _ = build(SPECS[style])
            objects = [body, *wheels]
            bpy.ops.wm.save_as_mainfile(filepath=str(blend))
            print(f"{style}: criado")
        export_glb(TEMPLATES_GLB / f"{style}.glb", objects)


if __name__ == "__main__":
    main()
