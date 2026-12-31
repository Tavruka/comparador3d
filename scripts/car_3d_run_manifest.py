"""Proveniência e run.json por passo da pipeline de criação de carros."""
from __future__ import annotations

import hashlib
import json
import platform
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
SCRIPT_DIR = Path(__file__).resolve().parent

HISTORICAL_CACHE_MARKERS: tuple[str, ...] = (
    "exp_vecshape_2511",
    "gate2_v4b",
    "gate2_v4b_sedan_path",
)


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def file_sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def is_historical_proof_cache(path: Path) -> bool:
    """Verdadeiro se o caminho cair na cache experimental usada só como prova."""
    try:
        resolved = path.resolve()
    except OSError:
        resolved = path
    parts = {p.lower() for p in resolved.parts}
    if "exp_vecshape_2511" in parts:
        return True
    if "suv_clean_v1" in parts and "runs" not in parts:
        return True
    for marker in HISTORICAL_CACHE_MARKERS:
        if marker.lower() in parts:
            return True
    return False


def assert_clean_run_dir(run_dir: Path) -> Path:
    run_dir = run_dir.resolve()
    if is_historical_proof_cache(run_dir):
        raise ValueError(
            f"Pasta de execução recusa cache histórica/prova: {run_dir}. "
            "Usa uma pasta nova, por exemplo .cache/runs/<id>/."
        )
    return run_dir


def git_head_short() -> str | None:
    full = git_commit_full()
    return full[:7] if full else None


def git_commit_full() -> str | None:
    try:
        out = subprocess.run(
            ["git", "rev-parse", "HEAD"],
            cwd=ROOT,
            capture_output=True,
            text=True,
            check=False,
        )
        if out.returncode == 0:
            return out.stdout.strip() or None
    except OSError:
        pass
    return None


def python_version() -> str:
    return sys.version.split()[0]


def write_run_json(
    step_dir: Path,
    *,
    step: str,
    status: str,
    command: list[str] | None = None,
    artifacts: dict[str, str | None] | None = None,
    metrics: dict[str, Any] | None = None,
    prompt_id: str | None = None,
    graph_summary: dict[str, Any] | None = None,
    error: str | None = None,
    extra: dict[str, Any] | None = None,
) -> Path:
    """Grava run.json num diretório de passo; devolve o caminho do ficheiro."""
    step_dir.mkdir(parents=True, exist_ok=True)
    doc: dict[str, Any] = {
        "step": step,
        "status": status,
        "recorded_at": utc_now_iso(),
        "python": python_version(),
        "platform": platform.platform(),
        "git_head": git_head_short(),
        "git_commit": git_commit_full(),
    }
    if command is not None:
        doc["command"] = command
    if artifacts:
        enriched: dict[str, Any] = {}
        for key, rel in artifacts.items():
            if rel is None:
                enriched[key] = None
                continue
            p = Path(rel)
            entry: dict[str, Any] = {"path": str(p)}
            if p.is_file():
                entry["sha256"] = file_sha256(p)
                entry["bytes"] = p.stat().st_size
            enriched[key] = entry
        doc["artifacts"] = enriched
    if metrics:
        doc["metrics"] = metrics
    if prompt_id:
        doc["prompt_id"] = prompt_id
    if graph_summary:
        doc["graph"] = graph_summary
    if error:
        doc["error"] = error
    if extra:
        doc.update(extra)
    out = step_dir / "run.json"
    out.write_text(json.dumps(doc, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return out


HISTORICAL_PATH_LITERALS: tuple[str, ...] = (
    "exp_vecshape_2511",
    "gate2_v4b_sedan_path",
    "suv_vecshape_concept_5201",
    "suv_clean_v1\\exp",
    "suv_clean_v1/exp",
)


def scan_versioned_scripts(scripts_dir: Path | None = None) -> dict[str, Any]:
    """Procura literais de caminhos da cache de prova nos scripts car_3d_*.py."""
    scripts_dir = scripts_dir or SCRIPT_DIR
    violations: list[str] = []
    scanned: list[str] = []
    for py in sorted(scripts_dir.glob("car_3d*.py")):
        scanned.append(py.name)
        lines = py.read_text(encoding="utf-8", errors="replace").splitlines()
        for i, line in enumerate(lines, 1):
            stripped = line.strip()
            if stripped.startswith("#"):
                continue
            if "assert_clean_run_dir" in line or "is_historical" in line or "HISTORICAL_CACHE" in line:
                continue
            if stripped.startswith(('"""', "'''")) or stripped.endswith(('"""', "'''")):
                continue
            if "Não lê" in line or "Não usa" in line or "não lê" in line.lower():
                continue
            for marker in HISTORICAL_PATH_LITERALS:
                if marker not in line:
                    continue
                if "Path(" in line or ("default=" in line and "EXP" in line):
                    violations.append(f"{py.name}:{i}:{stripped[:120]}")
                    break
                if ".cache/generic/suv_clean" in line.replace("\\", "/"):
                    violations.append(f"{py.name}:{i}:{stripped[:120]}")
                    break
    return {"ok": len(violations) == 0, "scanned": scanned, "violations": violations}


def write_run_root_manifest(run_dir: Path, identity: dict[str, Any], steps: list[dict[str, Any]]) -> Path:
    run_dir.mkdir(parents=True, exist_ok=True)
    doc = {
        "pipeline": "car_3d_create",
        "recorded_at": utc_now_iso(),
        "git_head": git_head_short(),
        "git_commit": git_commit_full(),
        "identity": identity,
        "steps": steps,
    }
    path = run_dir / "run.json"
    path.write_text(json.dumps(doc, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return path


def validate_artifact_chain(run_dir: Path, prefix: str = "car") -> dict[str, Any]:
    """Confirma que cada artefacto intermédio existe e satisfaz o contrato esperado pelo passo seguinte."""
    from car_3d_glb_contract import any_mesh_has_texcoord, read_glb_json

    run_dir = run_dir.resolve()
    geo = run_dir / "geo"
    clay = run_dir / "views_clay"
    checks: list[dict[str, Any]] = []

    def check(name: str, path: Path, *, must_exist: bool = True, texcoord: bool | None = None) -> None:
        entry: dict[str, Any] = {"check": name, "path": str(path), "ok": True}
        if must_exist and not path.is_file():
            entry["ok"] = False
            entry["error"] = "missing_file"
            checks.append(entry)
            return
        if path.is_file() and path.suffix.lower() == ".glb":
            entry["sha256"] = file_sha256(path)
            if texcoord is not None:
                has_uv = any_mesh_has_texcoord(read_glb_json(path))
                entry["has_texcoord"] = has_uv
                if texcoord and not has_uv:
                    entry["ok"] = False
                    entry["error"] = "missing_texcoord"
                if texcoord is False and has_uv:
                    entry["ok"] = False
                    entry["error"] = "unexpected_texcoord"
        checks.append(entry)

    check("carro_png", run_dir / "carro.png")
    for v in ("front", "left", "back"):
        check(f"views_raw_{v}", run_dir / "views_raw" / f"{prefix}_{v}_raw.png")
    for v in ("front", "left", "back", "right"):
        check(f"views_clay_{v}", clay / f"{prefix}_{v}_clay.png")
    check("vecshape_coarse_sym", geo / f"{prefix}_vecshape_coarse_sym.glb", texcoord=False)
    check("post_geo", geo / f"{prefix}_post.glb", texcoord=False)
    check("decimated_pre_retex", geo / f"{prefix}_decimated.glb", texcoord=False)
    check("retexture_pbr_raw", geo / f"{prefix}_retex_pbr_raw.glb", texcoord=True)
    check("base_pbr_norm", geo / f"{prefix}_base_pbr.glb", texcoord=True)
    check("final_wheels", geo / f"{prefix}_final.glb", texcoord=None)

    ok = all(c.get("ok", False) for c in checks)
    return {"ok": ok, "checks": checks}


def write_example_run_manifest(
    run_dir: Path,
    *,
    identity: dict[str, Any],
    seed: int,
    tex_seed: int,
    parameters: dict[str, Any],
    artifact_chain: dict[str, Any] | None = None,
) -> Path:
    """run.example.json com seeds, hashes e commit (não sobrescreve run.json da corrida)."""
    run_dir.mkdir(parents=True, exist_ok=True)
    carro = run_dir / "carro.png"
    sha_carro = file_sha256(carro) if carro.is_file() else None
    doc = {
        "pipeline": "car_3d_create",
        "recorded_at": utc_now_iso(),
        "git_head": git_head_short(),
        "git_commit": git_commit_full(),
        "identity": identity,
        "seeds": {"concept": seed, "views_gate0": seed, "vecshape": seed, "mv_geo_v11": seed, "retexture_tex": tex_seed},
        "parameters": parameters,
        "artifacts": {
            "carro_png": {"path": str(carro), "sha256": sha_carro},
        },
        "uv_creation": {
            "step": "retexture",
            "tool": "scripts/car_3d_pbr.py retexture",
            "comfy_nodes": ["Trellis2LoadMesh", "Trellis2SimplifyTrimesh", "Trellis2MeshTexturing", "Trellis2ExportMesh"],
            "note": "Trellis2MeshTexturing gera UVs e mapas PBR (Image_0 / Image_1).",
        },
        "final_export": {
            "step": "replace-wheels",
            "tool": "scripts/car_3d_replace_wheels.py",
            "nodes": ["Car_Body", "Wheel_Wells", "Wheel_FL", "Wheel_FR", "Wheel_RL", "Wheel_RR"],
            "blender_post_warning": "car_3d_blender_post.py junta malhas; não usar no GLB final com rodas.",
        },
        "gpu_path_proven": False,
    }
    if artifact_chain is not None:
        doc["artifact_chain"] = artifact_chain
    path = run_dir / "run.example.json"
    path.write_text(json.dumps(doc, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return path