"""Verifica peças Sculta/forma-3d versionadas (rim_face, brake_disc, brake_caliper)."""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path

VERSION = "forma_wheel_v2_sculta"
SCRIPT_DIR = Path(__file__).resolve().parent
DEFAULT_DIR = SCRIPT_DIR / "data" / VERSION
REQUIRED_GLB = ("rim_face.glb", "brake_disc.glb", "brake_caliper.glb")


def file_sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def verify_parts(parts_dir: Path) -> dict:
    manifest_path = parts_dir / "manifest.json"
    if not manifest_path.is_file():
        raise FileNotFoundError(f"manifest em falta: {manifest_path}")
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    expected_sha: dict[str, str] = manifest.get("sha256", {})
    results: list[dict] = []
    ok = True
    for name in REQUIRED_GLB:
        p = parts_dir / name
        if not p.is_file():
            ok = False
            results.append({"file": name, "ok": False, "error": "missing"})
            continue
        sha = file_sha256(p)
        exp = expected_sha.get(name)
        match = exp is None or sha == exp
        if not match:
            ok = False
        if p.stat().st_size < 10_000:
            ok = False
            results.append({"file": name, "ok": False, "error": "file_too_small_placeholder", "bytes": p.stat().st_size})
            continue
        results.append({"file": name, "ok": match, "sha256": sha, "bytes": p.stat().st_size})
    forma = parts_dir / "rim_face.forma"
    if forma.is_file() and "rim_face.forma" in expected_sha:
        if file_sha256(forma) != expected_sha["rim_face.forma"]:
            ok = False
            results.append({"file": "rim_face.forma", "ok": False, "error": "sha256_mismatch"})
    return {"ok": ok, "version": manifest.get("version"), "parts_dir": str(parts_dir), "checks": results}


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--parts-dir", type=Path, default=DEFAULT_DIR)
    p.add_argument("--ensure", action="store_true", help="Verifica manifesto e tamanhos (não gera placeholders).")
    args = p.parse_args()
    if not args.ensure:
        p.error("usa --ensure para validar peças versionadas")
    rep = verify_parts(args.parts_dir.resolve())
    print(json.dumps(rep, ensure_ascii=False, indent=2))
    if not rep["ok"]:
        raise SystemExit(1)


if __name__ == "__main__":
    main()