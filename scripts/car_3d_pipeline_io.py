"""Caminhos de artefactos e comandos resume partilhados por verify-offline e resume-help."""
from __future__ import annotations

import sys
from pathlib import Path
from typing import Any

SCRIPT_DIR = Path(__file__).resolve().parent
DECIMATE_TARGET_TRIS = 250_000
RETEX_TEX_SIZE = 2048
FORMA_WHEEL_PARTS_DIR = SCRIPT_DIR / "data" / "forma_wheel_v2_sculta"

BODY_TARGET_DIMENSIONS_MM: dict[str, dict[str, int]] = {
    "suv": {"length_mm": 4500, "width_mm": 1850, "height_mm": 1650, "wheelbase_mm": 2700},
    "sedan": {"length_mm": 4700, "width_mm": 1820, "height_mm": 1450, "wheelbase_mm": 2850},
    "hatchback": {"length_mm": 4050, "width_mm": 1750, "height_mm": 1500, "wheelbase_mm": 2600},
    "estate": {"length_mm": 4750, "width_mm": 1850, "height_mm": 1480, "wheelbase_mm": 2850},
    "coupe": {"length_mm": 4600, "width_mm": 1850, "height_mm": 1380, "wheelbase_mm": 2750},
    "cabrio": {"length_mm": 4350, "width_mm": 1820, "height_mm": 1380, "wheelbase_mm": 2650},
    "van": {"length_mm": 4950, "width_mm": 1950, "height_mm": 1880, "wheelbase_mm": 3100},
}


_DIM_KEYS = ("length_mm", "width_mm", "height_mm", "wheelbase_mm")


def target_dims_cli_args(dims: dict[str, int]) -> list[str]:
    """Argumentos --*-m para post-geo e vecshape-coarse-sym a partir da identidade."""
    return [
        "--width-m",
        f"{dims['width_mm'] / 1000:.6f}",
        "--length-m",
        f"{dims['length_mm'] / 1000:.6f}",
        "--height-m",
        f"{dims['height_mm'] / 1000:.6f}",
    ]


def dimensions_from_identity(identity: dict[str, Any]) -> dict[str, int]:
    if "dimensions_mm" in identity and isinstance(identity["dimensions_mm"], dict):
        return {k: int(identity["dimensions_mm"][k]) for k in _DIM_KEYS if k in identity["dimensions_mm"]}
    body = str(identity.get("body", "suv"))
    return dict(BODY_TARGET_DIMENSIONS_MM.get(body, BODY_TARGET_DIMENSIONS_MM["suv"]))


def enrich_identity(
    body: str,
    *,
    seed: int,
    run_id: str,
    mode: str,
    length_mm: int | None = None,
    width_mm: int | None = None,
    height_mm: int | None = None,
    wheelbase_mm: int | None = None,
) -> dict[str, Any]:
    defaults = BODY_TARGET_DIMENSIONS_MM.get(body, BODY_TARGET_DIMENSIONS_MM["suv"])
    cli = {
        "length_mm": length_mm,
        "width_mm": width_mm,
        "height_mm": height_mm,
        "wheelbase_mm": wheelbase_mm,
    }
    dimensions_mm: dict[str, int] = {}
    fallback_from_body: list[str] = []
    for key in _DIM_KEYS:
        if cli[key] is not None:
            dimensions_mm[key] = int(cli[key])
        else:
            dimensions_mm[key] = int(defaults[key])
            fallback_from_body.append(key)
    identity: dict[str, Any] = {
        "body": body,
        "seed": seed,
        "run_id": run_id,
        "mode": mode,
        "coarse_base": "vecshape",
        "dimensions_mm": dimensions_mm,
    }
    if fallback_from_body:
        identity["dimensions_fallback"] = fallback_from_body
        identity["dimensions_source"] = "mixed" if len(fallback_from_body) < len(_DIM_KEYS) else "body_table_fallback"
    else:
        identity["dimensions_source"] = "cli"
    return identity


def mv_geo_v11_output_path(run_dir: Path, asset_name: str) -> Path:
    return (run_dir / "geo_mv" / f"{asset_name}_d3dv3_1_1_raw.glb").resolve()


def retexture_output_path(geo_dir: Path, asset_name: str) -> Path:
    return (geo_dir / f"{asset_name}_retex_pbr_raw.glb").resolve()


def cmd_flag(cmd: list[str], flag: str) -> str | None:
    for i, tok in enumerate(cmd):
        if tok == flag and i + 1 < len(cmd):
            return cmd[i + 1]
    return None


def artifact_paths(run_dir: Path, prefix: str) -> dict[str, Path]:
    run_dir = run_dir.resolve()
    geo = run_dir / "geo"
    mv = run_dir / "geo_mv"
    return {
        "carro_png": run_dir / "carro.png",
        "mv_geo_v11_raw": mv / f"{prefix}_d3dv3_1_1_raw.glb",
        "post_geo": geo / f"{prefix}_post.glb",
        "decimated": geo / f"{prefix}_decimated.glb",
        "retexture_out": geo / f"{prefix}_retex_pbr_raw.glb",
        "base_pbr": geo / f"{prefix}_base_pbr.glb",
        "baked": geo / f"{prefix}_baked.glb",
        "orm": geo / f"{prefix}_orm.glb",
        "wheel_measurements": geo / "wheel_measurements.json",
        "final_glb": geo / f"{prefix}_final.glb",
        "final_geo_clay": geo / f"{prefix}_final_geo.glb",
        "vecshape_raw": geo / f"{prefix}_vecshape_raw.glb",
        "vecshape_coarse_sym": geo / f"{prefix}_vecshape_coarse_sym.glb",
    }


def build_resume_commands(
    *,
    run_dir: Path,
    prefix: str,
    identity: dict[str, Any],
    py: str,
    pbr: Path,
    prep_clay: Path,
    vecshape: Path,
    blender_vecshape: Path,
    post_geo: Path,
    blender_post: Path,
    paint_2511: Path,
    calibrate_orm: Path,
    replace_wheels: Path,
    measure_wheels: Path,
    glb_contract: Path,
    blender_exe: str,
    forma_parts_dir: Path | None = None,
) -> dict[str, Any]:
    body = identity.get("body", "suv")
    seed = int(identity.get("seed", 9001))
    dims = dimensions_from_identity(identity)
    paths = artifact_paths(run_dir, prefix)
    forma_dir = forma_parts_dir or FORMA_WHEEL_PARTS_DIR
    L, W, H = dims["length_mm"], dims["width_mm"], dims["height_mm"]
    if str(SCRIPT_DIR) not in sys.path:
        sys.path.insert(0, str(SCRIPT_DIR))
    from car_3d_pbr import build_fase1_suv_concept_prompt, build_neutral_concept_prompt

    concept_prompt = build_fase1_suv_concept_prompt() if body == "suv" else build_neutral_concept_prompt(body)

    cmds: dict[str, Any] = {
        "concept": [
            py,
            str(pbr),
            "concept",
            "--body",
            body,
            "--prompt",
            concept_prompt,
            "--out",
            str(paths["carro_png"]),
            "--seed",
            str(seed),
        ],
        "views-gate0": [
            py,
            str(pbr),
            "views-gate0",
            "--concept",
            str(paths["carro_png"]),
            "--out-dir",
            str(run_dir / "views_raw"),
            "--prefix",
            prefix,
            "--body",
            body,
            "--seed",
            str(seed),
        ],
        "prep-clay-views": [
            py,
            str(prep_clay),
            "--front",
            str(run_dir / "views_raw" / f"{prefix}_front_raw.png"),
            "--left",
            str(run_dir / "views_raw" / f"{prefix}_left_raw.png"),
            "--back",
            str(run_dir / "views_raw" / f"{prefix}_back_raw.png"),
            "--out-dir",
            str(run_dir / "views_clay"),
            "--prefix",
            prefix,
        ],
        "vecshape-coarse": [py, str(vecshape), "coarse", "--image", str(paths["carro_png"]), "--out", str(paths["vecshape_raw"]), "--seed", str(seed)],
        "vecshape-coarse-sym": [
            blender_exe,
            "-b",
            "--factory-startup",
            "--python",
            str(blender_vecshape),
            "--",
            "--input",
            str(paths["vecshape_raw"]),
            "--output",
            str(paths["vecshape_coarse_sym"]),
            *target_dims_cli_args(dims),
        ],
        "mv-geo-v11": [
            py,
            str(pbr),
            "mv-geo-v11",
            "--front",
            str(run_dir / "views_clay" / f"{prefix}_front_clay.png"),
            "--left",
            str(run_dir / "views_clay" / f"{prefix}_left_clay.png"),
            "--back",
            str(run_dir / "views_clay" / f"{prefix}_back_clay.png"),
            "--right",
            str(run_dir / "views_clay" / f"{prefix}_right_clay.png"),
            "--coarse-mesh",
            str(paths["vecshape_coarse_sym"]),
            "--name",
            prefix,
            "--out-dir",
            str(run_dir / "geo_mv"),
        ],
        "post-geo": [
            blender_exe,
            "-b",
            "--factory-startup",
            "--python",
            str(post_geo),
            "--",
            "--raw",
            str(paths["mv_geo_v11_raw"]),
            "--out",
            str(paths["post_geo"]),
            *target_dims_cli_args(dims),
        ],
        "decimate-pre-retexture": [
            blender_exe,
            "-b",
            "--factory-startup",
            "--python",
            str(blender_post),
            "--",
            "--input",
            str(paths["post_geo"]),
            "--output",
            str(paths["decimated"]),
            "--preserve-orientation",
            "--no-draco",
            "--drop-small",
            "0",
            "--decimate-target",
            str(DECIMATE_TARGET_TRIS),
        ],
        "retexture": [
            py,
            str(pbr),
            "retexture",
            "--mesh",
            str(paths["decimated"]),
            "--image",
            str(paths["carro_png"]),
            "--name",
            prefix,
            "--out-dir",
            str(run_dir / "geo"),
            "--tex-size",
            str(RETEX_TEX_SIZE),
            "--tex-seed",
            str(seed + 1),
            "--no-post",
        ],
        "post-retexture-normalize": [
            blender_exe,
            "-b",
            "--factory-startup",
            "--python",
            str(blender_post),
            "--",
            "--input",
            str(paths["retexture_out"]),
            "--output",
            str(paths["base_pbr"]),
            "--keep-materials",
            "--no-draco",
            "--drop-small",
            "0",
            "--length-mm",
            str(L),
            "--width-mm",
            str(W),
            "--height-mm",
            str(H),
        ],
        "render-views": [py, str(pbr), "render-views", "--mesh", str(paths["base_pbr"]), "--out-dir", str(run_dir / "rendered_views")],
        "paint-views-2511": [py, str(paint_2511), "--render-dir", str(run_dir / "rendered_views"), "--out-dir", str(run_dir / "painted_views"), "--seed", str(seed)],
        "bake-views": [
            py,
            str(pbr),
            "bake-views",
            "--mesh",
            str(paths["base_pbr"]),
            "--front",
            str(run_dir / "painted_views" / "front_edited.png"),
            "--left",
            str(run_dir / "painted_views" / "left_edited.png"),
            "--back",
            str(run_dir / "painted_views" / "back_edited.png"),
            "--right",
            str(run_dir / "painted_views" / "right_edited.png"),
            "--out",
            str(paths["baked"]),
        ],
        "calibrate-orm": [blender_exe, "-b", "--factory-startup", "--python", str(calibrate_orm), "--", str(paths["baked"]), str(paths["orm"])],
        "measure-wheels": [
            blender_exe,
            "-b",
            "--factory-startup",
            "--python",
            str(measure_wheels),
            "--",
            "--input",
            str(paths["base_pbr"]),
            "--out",
            str(paths["wheel_measurements"]),
            "--height-mm",
            str(H),
            "--min-confidence",
            "0.65",
        ],
        "replace-wheels": [
            blender_exe,
            "-b",
            "--factory-startup",
            "--python",
            str(replace_wheels),
            "--",
            "--input",
            str(paths["orm"]),
            "--output",
            str(paths["final_glb"]),
            "--wheel-radius",
            "<DE_wheel_measurements.json:radius_recommended>",
            "--tire-width",
            "<DE_wheel_measurements.json:tire_width_measured>",
            "--forma-parts-dir",
            str(forma_dir),
            "--rim-two-tone",
        ],
        "validate-export": [py, str(glb_contract), "--assert-final", str(paths["final_glb"])],
        "fase1_geo_measure-wheels": [
            blender_exe,
            "-b",
            "--factory-startup",
            "--python",
            str(measure_wheels),
            "--",
            "--input",
            str(paths["post_geo"]),
            "--out",
            str(paths["wheel_measurements"]),
            "--height-mm",
            str(H),
            "--min-confidence",
            "0.65",
        ],
        "fase1_geo_replace-wheels": [
            blender_exe,
            "-b",
            "--factory-startup",
            "--python",
            str(replace_wheels),
            "--",
            "--input",
            str(paths["post_geo"]),
            "--output",
            str(paths["final_geo_clay"]),
            "--wheel-radius",
            "<DE_wheel_measurements.json:radius_recommended>",
            "--tire-width",
            "<DE_wheel_measurements.json:tire_width_measured>",
            "--forma-parts-dir",
            str(forma_dir),
            "--rim-two-tone",
        ],
        "fase1_app": "Atmosfera clay na app (Scene3D look=clay) + holograma; GLB alvo fase1_geo_replace-wheels.",
        "fase1_stop": "Parar antes de retexture/bake/PBR GPU.",
    }
    return cmds


STEP_OUTPUT_KEYS: dict[str, str] = {
    "concept": "carro_png",
    "vecshape-coarse": "vecshape_raw",
    "vecshape-coarse-sym": "vecshape_coarse_sym",
    "mv-geo-v11": "mv_geo_v11_raw",
    "post-geo": "post_geo",
    "decimate-pre-retexture": "decimated",
    "retexture": "retexture_out",
    "post-retexture-normalize": "base_pbr",
    "bake-views": "baked",
    "calibrate-orm": "orm",
    "replace-wheels": "final_glb",
    "fase1_geo_replace-wheels": "final_geo_clay",
}


def validate_resume_io_chain(cmds: dict[str, Any], paths: dict[str, Path], prefix: str = "car") -> dict[str, Any]:
    """Confirma que cada --input/--mesh/--raw aponta ao artefacto do passo anterior."""
    checks: list[dict[str, Any]] = []

    def path_strs(cmd: list[str]) -> list[str]:
        out: list[str] = []
        i = 0
        while i < len(cmd):
            if cmd[i] in ("--input", "--mesh", "--raw", "--out", "--output", "--out-dir") and i + 1 < len(cmd):
                out.append(str(Path(cmd[i + 1]).resolve()))
                i += 2
                continue
            i += 1
        if "--" in cmd:
            for tok in cmd[cmd.index("--") + 1 :]:
                if tok.endswith((".glb", ".json", ".png")):
                    out.append(str(Path(tok).resolve()))
        return out

    def out_dir_from_cmd(cmd: list[str]) -> Path | None:
        for i, a in enumerate(cmd):
            if a == "--out-dir" and i + 1 < len(cmd):
                return Path(cmd[i + 1]).resolve()
        return None

    expectations = [
        ("post-geo", paths["mv_geo_v11_raw"]),
        ("decimate-pre-retexture", paths["post_geo"]),
        ("retexture", paths["decimated"]),
        ("post-retexture-normalize", paths["retexture_out"]),
        ("bake-views", paths["base_pbr"]),
        ("calibrate-orm", paths["baked"]),
        ("measure-wheels", paths["base_pbr"]),
        ("replace-wheels", paths["orm"]),
        ("fase1_geo_measure-wheels", paths["post_geo"]),
        ("fase1_geo_replace-wheels", paths["post_geo"]),
    ]
    for step, expected_input in expectations:
        cmd = cmds.get(step)
        if not isinstance(cmd, list):
            checks.append({"step": step, "ok": False, "error": "missing_command"})
            continue
        ok = str(expected_input.resolve()) in path_strs(cmd)
        checks.append(
            {
                "step": step,
                "ok": ok,
                "expected_input": str(expected_input),
                "command_inputs": path_strs(cmd),
            }
        )

    producer_consumer: list[dict[str, Any]] = []
    run_resolved = paths["mv_geo_v11_raw"].parent.parent

    mv_cmd = cmds.get("mv-geo-v11")
    post_cmd = cmds.get("post-geo")
    if isinstance(mv_cmd, list) and isinstance(post_cmd, list):
        mv_name = cmd_flag(mv_cmd, "--name") or prefix
        producer_file = mv_geo_v11_output_path(run_resolved, mv_name)
        consumer_file = Path(cmd_flag(post_cmd, "--raw") or "").resolve()
        producer_consumer.append(
            {
                "producer": "mv-geo-v11",
                "consumer": "post-geo",
                "producer_writes": str(producer_file),
                "consumer_reads": str(consumer_file),
                "ok": producer_file == consumer_file == paths["mv_geo_v11_raw"].resolve(),
            }
        )

    rt_cmd = cmds.get("retexture")
    pn_cmd = cmds.get("post-retexture-normalize")
    if isinstance(rt_cmd, list) and isinstance(pn_cmd, list):
        rt_name = cmd_flag(rt_cmd, "--name") or prefix
        rt_out_dir = Path(cmd_flag(rt_cmd, "--out-dir") or paths["retexture_out"].parent)
        producer_file = retexture_output_path(rt_out_dir, rt_name)
        consumer_file = Path(cmd_flag(pn_cmd, "--input") or "").resolve()
        producer_consumer.append(
            {
                "producer": "retexture",
                "consumer": "post-retexture-normalize",
                "producer_writes": str(producer_file),
                "consumer_reads": str(consumer_file),
                "ok": producer_file == consumer_file == paths["retexture_out"].resolve(),
            }
        )

    out_checks: list[dict[str, Any]] = []
    for step, key in STEP_OUTPUT_KEYS.items():
        cmd = cmds.get(step)
        if not isinstance(cmd, list):
            continue
        expected_out = paths[key]
        ps = path_strs(cmd)
        ok = str(expected_out.resolve()) in ps or any(Path(p).resolve() == expected_out.resolve() for p in ps)
        if step == "mv-geo-v11":
            mv_name = cmd_flag(cmd, "--name") or prefix
            computed = mv_geo_v11_output_path(run_resolved, mv_name)
            ok = computed == expected_out.resolve()
        if step == "retexture":
            rt_name = cmd_flag(cmd, "--name") or prefix
            rt_out_dir = Path(cmd_flag(cmd, "--out-dir") or expected_out.parent)
            computed = retexture_output_path(rt_out_dir, rt_name)
            ok = computed == expected_out.resolve()
        out_checks.append({"step": step, "output_key": key, "ok": ok, "expected": str(expected_out)})

    ok = all(c.get("ok") for c in checks) and all(c.get("ok") for c in out_checks)
    ok = ok and all(c.get("ok") for c in producer_consumer)
    return {
        "ok": ok,
        "input_chain": checks,
        "outputs": out_checks,
        "producer_consumer": producer_consumer,
    }