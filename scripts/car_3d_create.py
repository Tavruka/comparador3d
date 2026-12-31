"""Ponto de entrada versionado: conceito → vistas → VecShape → Direct3D → PBR → rodas.

Caminho canónico (premissas): VecShape como base curva coarse; visual hull só alternativa não aprovada.
Entrada canónica independente da cache experimental de provas.
"""
from __future__ import annotations

import argparse
import json
import subprocess
import sys
import urllib.error
import urllib.request
from pathlib import Path

SCRIPT_DIR = Path(__file__).resolve().parent
ROOT = SCRIPT_DIR.parent
PBR = SCRIPT_DIR / "car_3d_pbr.py"
PREP_CLAY = SCRIPT_DIR / "car_3d_prep_clay_views.py"
VECSHAPE = SCRIPT_DIR / "car_3d_vecshape.py"
PAINT_2511 = SCRIPT_DIR / "car_3d_paint_views_2511.py"
POST_GEO = SCRIPT_DIR / "car_3d_post_geo.py"
BLENDER_VECSHAPE = SCRIPT_DIR / "car_3d_blender_vecshape_coarse.py"
CALIBRATE_ORM = SCRIPT_DIR / "car_3d_calibrate_orm.py"
REPLACE_WHEELS = SCRIPT_DIR / "car_3d_replace_wheels.py"
BLENDER_POST = SCRIPT_DIR / "car_3d_blender_post.py"
MEASURE_WHEELS = SCRIPT_DIR / "car_3d_measure_wheels.py"
GLB_CONTRACT = SCRIPT_DIR / "car_3d_glb_contract.py"
VISUAL_HULL = SCRIPT_DIR / "car_3d_visual_hull.py"

DECIMATE_TARGET_TRIS = 250_000
RETEX_TEX_SIZE = 2048

if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from car_3d_run_manifest import (  # noqa: E402
    assert_clean_run_dir,
    scan_versioned_scripts,
    validate_artifact_chain,
    write_example_run_manifest,
    write_run_json,
    write_run_root_manifest,
)

PIPELINE_STEPS: tuple[tuple[str, str], ...] = (
    ("concept", "carro.png via Z-Image-Turbo (`car_3d_pbr.py concept`)."),
    ("views-gate0", "Vistas ortográficas Qwen-2511 (`car_3d_pbr.py views-gate0`)."),
    ("prep-clay-views", "Argila RGBA 1024 (`car_3d_prep_clay_views.py`)."),
    ("vecshape-coarse", "Base curva VecShape_int8 MIT (`car_3d_vecshape.py coarse`)."),
    ("vecshape-coarse-sym", "Orientar/escalar/simetrizar VecShape (`car_3d_blender_vecshape_coarse.py`)."),
    ("mv-geo-v11", "Refino multivista Direct3D-V3 1.1 + `--coarse-mesh` VecShape (`car_3d_pbr.py mv-geo-v11`)."),
    ("post-geo", "Pós geométrico CPU (`car_3d_post_geo.py` via Blender)."),
    (
        "decimate-pre-retexture",
        "Decimate pré-UV (`car_3d_blender_post.py --decimate-target 250000 --preserve-orientation --no-draco --drop-small 0`).",
    ),
    ("retexture", "UV + PBR (`car_3d_pbr.py retexture`; UVs em Trellis2MeshTexturing)."),
    (
        "post-retexture-normalize",
        "Normalização pós-retexture (`car_3d_blender_post.py --keep-materials --no-draco --drop-small 0`).",
    ),
    ("render-views", "Vistas do GLB (`car_3d_pbr.py render-views`)."),
    ("paint-views-2511", "Pintura referência Qwen-2511 (`car_3d_paint_views_2511.py`)."),
    ("bake-views", "Bake UV (`car_3d_pbr.py bake-views`)."),
    ("calibrate-orm", "Calibra roughness ORM (`car_3d_calibrate_orm.py`)."),
    ("measure-wheels", "Medição raio/largura (`car_3d_measure_wheels.py`; para se confiança baixa)."),
    ("replace-wheels", "Rodas Sculta/forma-3d — export final (`car_3d_replace_wheels.py`; sem blender_post)."),
    ("validate-export", "Contrato GLB (`car_3d_glb_contract.py --assert-final`)."),
)

ALT_VISUAL_HULL = (
    "Alternativa não aprovada nas premissas: `car_3d_visual_hull.py` (CPU) em vez de VecShape — não usada no caminho canónico."
)

COMFY_URL = "http://127.0.0.1:8188"
BLENDER_EXE = Path(r"C:\Program Files\Blender Foundation\Blender 5.3\blender.exe")


def run_py(cmd: list[str], *, step_dir: Path, step: str, status_ok: str = "ok") -> dict:
    print("+", " ".join(cmd), flush=True)
    proc = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True)
    write_run_json(
        step_dir,
        step=step,
        status=status_ok if proc.returncode == 0 else "error",
        command=cmd,
        error=None if proc.returncode == 0 else (proc.stderr or proc.stdout)[-4000:],
        extra={"returncode": proc.returncode, "stdout_tail": (proc.stdout or "")[-2000:]},
    )
    if proc.returncode != 0:
        raise SystemExit(proc.returncode)
    try:
        return json.loads(proc.stdout.strip().splitlines()[-1])
    except (json.JSONDecodeError, IndexError):
        return {"stdout": proc.stdout}


def comfy_reachable() -> bool:
    try:
        urllib.request.urlopen(COMFY_URL + "/system_stats", timeout=3)
        return True
    except (urllib.error.URLError, TimeoutError, OSError):
        return False


def ensure_placeholder_png(path: Path, source: Path | None = None) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    if path.is_file():
        return
    if source and source.is_file():
        path.write_bytes(source.read_bytes())
        return
    try:
        from PIL import Image

        Image.new("RGB", (4, 4), (200, 200, 200)).save(path)
    except ImportError:
        path.write_bytes(
            b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x02\x00\x00\x00\x90wS\xde"
            b"\x00\x00\x00\x0cIDATx\x9cc\xf8\x0f\x00\x01\x01\x01\x00\x18\xdd\x8d\xb4\x00\x00\x00\x00IEND\xaeB`\x82"
        )


def cmd_plan(_args: argparse.Namespace) -> None:
    print("Caminho canónico (car_3d_create):\n")
    for i, (name, desc) in enumerate(PIPELINE_STEPS, 1):
        print(f"  {i:02d}. {name}\n      {desc}")
    print(f"\nNota: {ALT_VISUAL_HULL}\n")


def cmd_init(args: argparse.Namespace) -> None:
    run_dir = assert_clean_run_dir(Path(args.run_dir))
    run_dir.mkdir(parents=True, exist_ok=True)
    identity = {
        "body": args.body,
        "seed": args.seed,
        "run_id": run_dir.name,
        "mode": args.mode,
        "coarse_base": "vecshape",
    }
    (run_dir / "identity.json").write_text(json.dumps(identity, indent=2) + "\n", encoding="utf-8")
    step_dir = run_dir / "steps" / "00_init"
    write_run_json(
        step_dir,
        step="init",
        status="ok",
        command=[sys.executable, str(Path(__file__).resolve()), "init", "--run-dir", str(run_dir)],
        extra={"identity": identity, "comfy_reachable": comfy_reachable()},
    )
    write_run_root_manifest(run_dir, identity, [{"step": "init", "status": "ok", "dir": str(step_dir)}])
    print(json.dumps({"ok": True, "run_dir": str(run_dir), "identity": identity}, ensure_ascii=False))


def cmd_prove_start(args: argparse.Namespace) -> None:
    """Verifica que os scripts versionados não referenciam caminhos da cache de prova."""
    scan = scan_versioned_scripts()
    step_dir = Path(args.run_dir) / "steps" / "00_prove_no_cache"
    if not args.run_dir:
        step_dir = ROOT / ".cache" / "runs" / "_prove_scan" / "steps" / "00_prove_no_cache"
    write_run_json(
        step_dir,
        step="prove-no-historical-cache",
        status="ok" if scan["ok"] else "error",
        extra=scan,
    )
    if not scan["ok"]:
        print(json.dumps(scan, indent=2, ensure_ascii=False))
        raise SystemExit(1)
    print(json.dumps({"ok": True, "scan": scan}, ensure_ascii=False))


def cmd_verify_offline(args: argparse.Namespace) -> None:
    run_dir = assert_clean_run_dir(Path(args.run_dir))
    identity_path = run_dir / "identity.json"
    if not identity_path.is_file():
        raise SystemExit(f"Corre init primeiro: falta {identity_path}")
    identity = json.loads(identity_path.read_text(encoding="utf-8"))
    body = identity.get("body", "suv")
    seed = identity.get("seed", 9001)
    prefix = args.prefix
    py = sys.executable
    steps_log: list[dict] = []

    scan = scan_versioned_scripts()
    scan_dir = run_dir / "steps" / "00b_scan_scripts"
    write_run_json(scan_dir, step="scan-scripts", status="ok" if scan["ok"] else "error", extra=scan)
    if not scan["ok"]:
        raise SystemExit(f"Scripts referenciam cache histórica: {scan['violations']}")
    steps_log.append({"step": "scan-scripts", "status": "ok", "dir": str(scan_dir)})

    st_dir = run_dir / "steps" / "01_self_test"
    for script, extra_args in ((PBR, ["--self-test"]), (VECSHAPE, ["--self-test"])):
        proc = subprocess.run([py, str(script), *extra_args], cwd=ROOT, capture_output=True, text=True)
        if proc.returncode != 0:
            write_run_json(st_dir, step="self-test", status="error", error=proc.stderr)
            raise SystemExit(proc.returncode)
    write_run_json(
        st_dir,
        step="self-test",
        status="ok",
        command=[py, str(PBR), "--self-test", ";", py, str(VECSHAPE), "--self-test"],
    )
    steps_log.append({"step": "self-test", "status": "ok", "dir": str(st_dir)})

    concept_path = run_dir / "carro.png"
    ensure_placeholder_png(concept_path)
    geo = run_dir / "geo"
    geo.mkdir(parents=True, exist_ok=True)
    vec_raw = geo / f"{prefix}_vecshape_raw.glb"
    vec_sym = geo / f"{prefix}_vecshape_coarse_sym.glb"
    vec_raw.write_bytes(b"glTF")  # placeholder mínimo para path checks

    c_dir = run_dir / "steps" / "02_concept_dry"
    run_py(
        [py, str(PBR), "concept", "--body", body, "--out", str(concept_path), "--seed", str(seed), "--dry-run-graph"],
        step_dir=c_dir,
        step="concept",
        status_ok="dry_run",
    )
    steps_log.append({"step": "concept", "status": "dry_run", "dir": str(c_dir)})

    views_dir = run_dir / "views_raw"
    v_dir = run_dir / "steps" / "03_views_gate0_dry"
    run_py(
        [
            py,
            str(PBR),
            "views-gate0",
            "--concept",
            str(concept_path),
            "--out-dir",
            str(views_dir),
            "--prefix",
            prefix,
            "--body",
            body,
            "--seed",
            str(seed),
            "--run-step-dir",
            str(v_dir),
            "--dry-run-graph",
        ],
        step_dir=v_dir,
        step="views-gate0",
        status_ok="dry_run",
    )
    steps_log.append({"step": "views-gate0", "status": "dry_run", "dir": str(v_dir)})

    clay_dir = run_dir / "views_clay"
    for name in ("front", "left", "back"):
        ensure_placeholder_png(views_dir / f"{prefix}_{name}_raw.png", concept_path)
    pc_dir = run_dir / "steps" / "04_prep_clay_dry"
    run_py(
        [
            py,
            str(PREP_CLAY),
            "--front",
            str(views_dir / f"{prefix}_front_raw.png"),
            "--left",
            str(views_dir / f"{prefix}_left_raw.png"),
            "--back",
            str(views_dir / f"{prefix}_back_raw.png"),
            "--out-dir",
            str(clay_dir),
            "--prefix",
            prefix,
            "--run-step-dir",
            str(pc_dir),
            "--dry-run-graph",
        ],
        step_dir=pc_dir,
        step="prep-clay-views",
        status_ok="dry_run",
    )
    steps_log.append({"step": "prep-clay-views", "status": "dry_run", "dir": str(pc_dir)})

    vs_dir = run_dir / "steps" / "05_vecshape_dry"
    run_py(
        [
            py,
            str(VECSHAPE),
            "coarse",
            "--image",
            str(concept_path),
            "--out",
            str(vec_raw),
            "--seed",
            str(seed),
            "--run-step-dir",
            str(vs_dir),
            "--dry-run-graph",
        ],
        step_dir=vs_dir,
        step="vecshape-coarse",
        status_ok="dry_run",
    )
    steps_log.append({"step": "vecshape-coarse", "status": "dry_run", "dir": str(vs_dir)})

    sym_dir = run_dir / "steps" / "05b_vecshape_sym_script"
    write_run_json(
        sym_dir,
        step="vecshape-coarse-sym",
        status="ok",
        artifacts={"blender_script": str(BLENDER_VECSHAPE)},
        extra={"blender_required": True, "note": "Validação Blender só em corrida GPU/local."},
    )
    steps_log.append({"step": "vecshape-coarse-sym", "status": "script_ready", "dir": str(sym_dir)})

    for name in ("front", "left", "back", "right"):
        ensure_placeholder_png(clay_dir / f"{prefix}_{name}_clay.png", concept_path)

    mv_dir = run_dir / "steps" / "06_mv_geo_v11_dry"
    ensure_placeholder_png(vec_sym, concept_path)
    mv_out = run_dir / "geo_mv"
    run_py(
        [
            py,
            str(PBR),
            "mv-geo-v11",
            "--front",
            str(clay_dir / f"{prefix}_front_clay.png"),
            "--left",
            str(clay_dir / f"{prefix}_left_clay.png"),
            "--back",
            str(clay_dir / f"{prefix}_back_clay.png"),
            "--right",
            str(clay_dir / f"{prefix}_right_clay.png"),
            "--coarse-mesh",
            str(vec_sym),
            "--name",
            prefix,
            "--out-dir",
            str(mv_out),
            "--dry-run-graph",
        ],
        step_dir=mv_dir,
        step="mv-geo-v11",
        status_ok="dry_run",
    )
    steps_log.append({"step": "mv-geo-v11", "status": "dry_run", "dir": str(mv_dir)})

    post_dir = run_dir / "steps" / "07_post_geo_script"
    write_run_json(
        post_dir,
        step="post-geo",
        status="ok",
        artifacts={"blender_script": str(POST_GEO)},
        extra={"usage": f'blender -b --python {POST_GEO.name} -- --raw <d3d_raw.glb> --out <geo.glb>'},
    )
    steps_log.append({"step": "post-geo", "status": "script_ready", "dir": str(post_dir)})

    from car_3d_glb_contract import (  # noqa: E402
        write_synthetic_body_mesh_glb,
        write_synthetic_contract_glb,
        write_synthetic_pbr_with_uv,
    )

    post_mesh = geo / f"{prefix}_post.glb"
    decimated = geo / f"{prefix}_decimated.glb"
    retex_pbr = geo / f"{prefix}_retex_pbr.glb"
    base_pbr = geo / f"{prefix}_base_pbr.glb"
    final_glb = geo / f"{prefix}_final.glb"
    write_synthetic_body_mesh_glb(post_mesh)
    write_synthetic_body_mesh_glb(decimated)
    write_synthetic_body_mesh_glb(vec_sym, name="VecShape_Coarse")
    write_synthetic_pbr_with_uv(retex_pbr)
    write_synthetic_pbr_with_uv(base_pbr)
    write_synthetic_contract_glb(final_glb)

    dec_dir = run_dir / "steps" / "07b_decimate_script"
    write_run_json(
        dec_dir,
        step="decimate-pre-retexture",
        status="ok",
        artifacts={"blender_script": str(BLENDER_POST), "input": str(post_mesh), "output": str(decimated)},
        extra={"decimate_target": DECIMATE_TARGET_TRIS, "drop_small": 0},
    )
    steps_log.append({"step": "decimate-pre-retexture", "status": "script_ready", "dir": str(dec_dir)})

    rt_dir = run_dir / "steps" / "07c_retexture_dry"
    run_py(
        [
            py,
            str(PBR),
            "retexture",
            "--mesh",
            str(decimated),
            "--image",
            str(concept_path),
            "--name",
            prefix,
            "--out-dir",
            str(geo),
            "--tex-size",
            str(RETEX_TEX_SIZE),
            "--tex-seed",
            str(seed + 1),
            "--dry-run-graph",
        ],
        step_dir=rt_dir,
        step="retexture",
        status_ok="dry_run",
    )
    manifest = json.loads((rt_dir / "run.json").read_text(encoding="utf-8"))
    manifest["uv_creation"] = (
        "Trellis2MeshTexturing no grafo retexture cria UVs e texturas WEBP embutidas."
    )
    (rt_dir / "run.json").write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    steps_log.append({"step": "retexture", "status": "dry_run", "dir": str(rt_dir)})

    pn_dir = run_dir / "steps" / "07d_post_retexture_script"
    write_run_json(
        pn_dir,
        step="post-retexture-normalize",
        status="ok",
        artifacts={"input": str(retex_pbr), "output": str(base_pbr), "blender_script": str(BLENDER_POST)},
        extra={"keep_materials": True, "no_draco": True},
    )
    steps_log.append({"step": "post-retexture-normalize", "status": "script_ready", "dir": str(pn_dir)})

    gc_proc = subprocess.run([py, str(GLB_CONTRACT), "--self-test"], cwd=ROOT, capture_output=True, text=True)
    gc_dir = run_dir / "steps" / "07e_glb_contract_selftest"
    write_run_json(
        gc_dir,
        step="glb-contract-self-test",
        status="ok" if gc_proc.returncode == 0 else "error",
        error=None if gc_proc.returncode == 0 else gc_proc.stderr,
    )
    if gc_proc.returncode != 0:
        raise SystemExit(gc_proc.returncode)
    steps_log.append({"step": "glb-contract-self-test", "status": "ok", "dir": str(gc_dir)})

    mw_dir = run_dir / "steps" / "12b_measure_wheels_script"
    write_run_json(mw_dir, step="measure-wheels", status="ok", artifacts={"blender_script": str(MEASURE_WHEELS)})
    steps_log.append({"step": "measure-wheels", "status": "script_ready", "dir": str(mw_dir)})

    render_dir = run_dir / "rendered_views"
    render_dir.mkdir(parents=True, exist_ok=True)
    fake_mesh = base_pbr
    rv_dir = run_dir / "steps" / "08_render_views_dry"
    run_py(
        [
            py,
            str(PBR),
            "render-views",
            "--mesh",
            str(fake_mesh),
            "--out-dir",
            str(render_dir),
            "--dry-run-graph",
        ],
        step_dir=rv_dir,
        step="render-views",
        status_ok="dry_run",
    )
    steps_log.append({"step": "render-views", "status": "dry_run", "dir": str(rv_dir)})

    painted = run_dir / "painted_views"
    for n in ("front", "back", "left"):
        ensure_placeholder_png(render_dir / f"{n}.png", concept_path)
    p_dir = run_dir / "steps" / "09_paint_2511_dry"
    run_py(
        [
            py,
            str(PAINT_2511),
            "--render-dir",
            str(render_dir),
            "--out-dir",
            str(painted),
            "--seed",
            str(seed),
            "--run-step-dir",
            str(p_dir),
            "--dry-run-graph",
        ],
        step_dir=p_dir,
        step="paint-views-2511",
        status_ok="dry_run",
    )
    steps_log.append({"step": "paint-views-2511", "status": "dry_run", "dir": str(p_dir)})

    for n in ("front", "back", "left", "right"):
        ensure_placeholder_png(painted / f"{n}_edited.png", concept_path)
    baked = geo / f"{prefix}_baked.glb"
    bv_dir = run_dir / "steps" / "10_bake_views_dry"
    run_py(
        [
            py,
            str(PBR),
            "bake-views",
            "--mesh",
            str(fake_mesh),
            "--front",
            str(painted / "front_edited.png"),
            "--left",
            str(painted / "left_edited.png"),
            "--back",
            str(painted / "back_edited.png"),
            "--right",
            str(painted / "right_edited.png"),
            "--out",
            str(baked),
            "--dry-run-graph",
        ],
        step_dir=bv_dir,
        step="bake-views",
        status_ok="dry_run",
    )
    steps_log.append({"step": "bake-views", "status": "dry_run", "dir": str(bv_dir)})

    orm_dir = run_dir / "steps" / "11_calibrate_orm_script"
    write_run_json(
        orm_dir,
        step="calibrate-orm",
        status="ok",
        artifacts={"blender_script": str(CALIBRATE_ORM)},
    )
    steps_log.append({"step": "calibrate-orm", "status": "script_ready", "dir": str(orm_dir)})

    wh_dir = run_dir / "steps" / "12_replace_wheels_script"
    write_run_json(
        wh_dir,
        step="replace-wheels",
        status="ok",
        artifacts={"blender_script": str(REPLACE_WHEELS)},
    )
    steps_log.append({"step": "replace-wheels", "status": "script_ready", "dir": str(wh_dir)})

    ve_dir = run_dir / "steps" / "13_validate_export"
    run_py([py, str(GLB_CONTRACT), "--assert-final", str(final_glb)], step_dir=ve_dir, step="validate-export")
    steps_log.append({"step": "validate-export", "status": "ok", "dir": str(ve_dir)})

    chain = validate_artifact_chain(run_dir, prefix)
    chain_dir = run_dir / "steps" / "14_artifact_chain"
    write_run_json(chain_dir, step="artifact-chain", status="ok" if chain["ok"] else "error", extra=chain)
    steps_log.append({"step": "artifact-chain", "status": "ok" if chain["ok"] else "error", "dir": str(chain_dir)})
    if not chain["ok"]:
        raise SystemExit(f"Cadeia de artefactos inválida: {chain}")

    tex_seed = seed + 1
    example_path = write_example_run_manifest(
        run_dir,
        identity=identity,
        seed=seed,
        tex_seed=tex_seed,
        parameters={
            "decimate_target_tris": DECIMATE_TARGET_TRIS,
            "retex_tex_size": RETEX_TEX_SIZE,
            "body": body,
            "prefix": prefix,
        },
        artifact_chain=chain,
    )
    steps_log.append({"step": "example-run-manifest", "status": "ok", "dir": str(example_path)})

    write_run_root_manifest(run_dir, identity, steps_log)
    print(
        json.dumps(
            {
                "ok": True,
                "run_dir": str(run_dir),
                "historical_cache_read": False,
                "gpu_path_proven": False,
                "coarse_base": "vecshape",
                "comfy_reachable": comfy_reachable(),
                "steps": steps_log,
                "alternative_unapproved": ALT_VISUAL_HULL,
            },
            indent=2,
            ensure_ascii=False,
        )
    )


def cmd_resume_help(args: argparse.Namespace) -> None:
    run_dir = Path(args.run_dir)
    identity = json.loads((run_dir / "identity.json").read_text(encoding="utf-8"))
    body = identity.get("body", "suv")
    seed = identity.get("seed", 9001)
    prefix = args.prefix
    py, bl = sys.executable, str(BLENDER_EXE)
    geo = run_dir / "geo"
    clay = run_dir / "views_clay"
    cmds = {
        "concept": [py, str(PBR), "concept", "--body", body, "--prompt", "<PROMPT_EXPLICITO>", "--out", str(run_dir / "carro.png"), "--seed", str(seed)],
        "views-gate0": [py, str(PBR), "views-gate0", "--concept", str(run_dir / "carro.png"), "--out-dir", str(run_dir / "views_raw"), "--prefix", prefix, "--body", body, "--seed", str(seed)],
        "prep-clay-views": [py, str(PREP_CLAY), "--front", str(run_dir / "views_raw" / f"{prefix}_front_raw.png"), "--left", str(run_dir / "views_raw" / f"{prefix}_left_raw.png"), "--back", str(run_dir / "views_raw" / f"{prefix}_back_raw.png"), "--out-dir", str(clay), "--prefix", prefix],
        "vecshape-coarse": [py, str(VECSHAPE), "coarse", "--image", str(run_dir / "carro.png"), "--out", str(geo / f"{prefix}_vecshape_raw.glb"), "--seed", str(seed)],
        "vecshape-coarse-sym": [bl, "-b", "--factory-startup", "--python", str(BLENDER_VECSHAPE), "--", "--input", str(geo / f"{prefix}_vecshape_raw.glb"), "--output", str(geo / f"{prefix}_vecshape_coarse_sym.glb")],
        "mv-geo-v11": [py, str(PBR), "mv-geo-v11", "--front", str(clay / f"{prefix}_front_clay.png"), "--left", str(clay / f"{prefix}_left_clay.png"), "--back", str(clay / f"{prefix}_back_clay.png"), "--right", str(clay / f"{prefix}_right_clay.png"), "--coarse-mesh", str(geo / f"{prefix}_vecshape_coarse_sym.glb"), "--name", prefix, "--out-dir", str(run_dir / "geo_mv")],
        "post-geo": [bl, "-b", "--factory-startup", "--python", str(POST_GEO), "--", "--raw", str(run_dir / "geo_mv" / f"{prefix}_mv_v11_raw.glb"), "--out", str(geo / f"{prefix}_post.glb")],
        "decimate-pre-retexture": [bl, "-b", "--factory-startup", "--python", str(BLENDER_POST), "--", "--input", str(geo / f"{prefix}_post.glb"), "--output", str(geo / f"{prefix}_decimated.glb"), "--preserve-orientation", "--no-draco", "--drop-small", "0", f"--decimate-target", str(DECIMATE_TARGET_TRIS)],
        "retexture": [py, str(PBR), "retexture", "--mesh", str(geo / f"{prefix}_decimated.glb"), "--image", str(run_dir / "carro.png"), "--name", prefix, "--out-dir", str(geo), "--tex-size", str(RETEX_TEX_SIZE), "--tex-seed", str(seed + 1), "--no-post"],
        "post-retexture-normalize": [bl, "-b", "--factory-startup", "--python", str(BLENDER_POST), "--", "--input", str(geo / f"{prefix}_retex_pbr.glb"), "--output", str(geo / f"{prefix}_base_pbr.glb"), "--keep-materials", "--no-draco", "--drop-small", "0", "--length-mm", "4500", "--width-mm", "1850", "--height-mm", "1650"],
        "render-views": [py, str(PBR), "render-views", "--mesh", str(geo / f"{prefix}_base_pbr.glb"), "--out-dir", str(run_dir / "rendered_views")],
        "paint-views-2511": [py, str(PAINT_2511), "--render-dir", str(run_dir / "rendered_views"), "--out-dir", str(run_dir / "painted_views"), "--seed", str(seed)],
        "bake-views": [py, str(PBR), "bake-views", "--mesh", str(geo / f"{prefix}_base_pbr.glb"), "--front", str(run_dir / "painted_views" / "front_edited.png"), "--left", str(run_dir / "painted_views" / "left_edited.png"), "--back", str(run_dir / "painted_views" / "back_edited.png"), "--right", str(run_dir / "painted_views" / "right_edited.png"), "--out", str(geo / f"{prefix}_baked.glb")],
        "calibrate-orm": [bl, "-b", "--factory-startup", "--python", str(CALIBRATE_ORM), "--", str(geo / f"{prefix}_baked.glb"), str(geo / f"{prefix}_orm.glb")],
        "measure-wheels": [bl, "-b", "--factory-startup", "--python", str(MEASURE_WHEELS), "--", "--input", str(geo / f"{prefix}_base_pbr.glb"), "--out", str(geo / "wheel_measurements.json"), "--min-confidence", "0.65"],
        "replace-wheels": [bl, "-b", "--factory-startup", "--python", str(REPLACE_WHEELS), "--", "--input", str(geo / f"{prefix}_orm.glb"), "--output", str(geo / f"{prefix}_final.glb"), "--wheel-radius", "<DE_measurements.json_ou_manual>"],
        "validate-export": [py, str(GLB_CONTRACT), "--assert-final", str(geo / f"{prefix}_final.glb")],
        "fase1_stop": "Parar após clay + holograma na app — não correr retexture até PBR sem aprovação Tiago.",
    }
    print(json.dumps({"run_dir": str(run_dir), "coarse_base": "vecshape", "resume_commands": cmds}, indent=2, ensure_ascii=False))


def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(description="Pipeline versionada de criação de carros.")
    sub = p.add_subparsers(dest="cmd", required=True)
    sub.add_parser("plan", help="Lista passos canónicos.").set_defaults(func=cmd_plan)
    i = sub.add_parser("init")
    i.add_argument("--run-dir", required=True)
    i.add_argument("--body", default="suv", choices=["sedan", "suv", "hatchback", "estate", "coupe", "cabrio", "van"])
    i.add_argument("--seed", type=int, default=9001)
    i.add_argument("--mode", default="generic", choices=["generic", "reference"])
    i.set_defaults(func=cmd_init)
    ps = sub.add_parser("prove-start", help="Verifica scripts sem literais da cache histórica.")
    ps.add_argument("--run-dir", default=".cache/runs/_prove_scan")
    ps.set_defaults(func=cmd_prove_start)
    v = sub.add_parser("verify-offline")
    v.add_argument("--run-dir", required=True)
    v.add_argument("--prefix", default="car")
    v.set_defaults(func=cmd_verify_offline)
    r = sub.add_parser("resume-help")
    r.add_argument("--run-dir", required=True)
    r.add_argument("--prefix", default="car")
    r.set_defaults(func=cmd_resume_help)
    return p


def main() -> None:
    args = build_parser().parse_args()
    args.func(args)


if __name__ == "__main__":
    main()