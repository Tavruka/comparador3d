"""
Pipeline completo para um veículo (ou todos os que têm fotografias).

    python run.py <id> [opções do extract_silhouettes.py]
    python run.py --all
"""
import json
import os
import shutil
import subprocess
import sys

from common import DATA, HERE, INPUT, enable_system_trust
from extract_silhouettes import extract, parse


def find_blender():
    """BLENDER no ambiente, `blender` no PATH ou instalação típica do Windows."""
    found = os.environ.get("BLENDER") or shutil.which("blender")
    if found:
        return found
    from pathlib import Path
    bases = [os.environ.get("ProgramFiles", r"C:\Program Files"),
             os.environ.get("ProgramW6432", r"C:\Program Files")]
    candidates = []
    for base in bases:
        candidates += sorted(Path(base).glob("Blender Foundation/*/blender.exe"))
    # Pastas com nome "Blender X.Y": a última (versão mais alta) ganha.
    return str(candidates[-1]) if candidates else None


def blender_command():
    found = find_blender()
    if found:
        return [found, "--background", "--python-exit-code", "1", "--python",
                str(HERE / "fit_template_blender.py"), "--"]
    try:
        import bpy  # noqa: F401  (pip install bpy==4.5.*)
    except ImportError:
        raise SystemExit("Blender não encontrado: define BLENDER=caminho\\blender.exe ou instala bpy.")
    return [sys.executable, str(HERE / "fit_template_blender.py")]


def process(argv):
    args = parse(argv)
    extract(args)
    subprocess.run(blender_command() + [args.id, "--data", args.data], check=True)


def main():
    enable_system_trust()
    argv = sys.argv[1:]
    if "--all" not in argv:
        return process(argv)
    rest = [a for a in argv if a != "--all"]
    failed = []
    for v in json.loads(DATA.read_text(encoding="utf-8")):
        if not ((INPUT / v["id"]).is_dir() or (v.get("images") or {}).get("side")):
            continue
        print(f"== {v['id']}")
        try:
            process([v["id"], *rest])
        except (SystemExit, Exception) as error:  # um carro mau não para o lote
            print("  Falhou:", error)
            failed.append(v["id"])
    if failed:
        raise SystemExit(f"Falharam: {', '.join(failed)}")


if __name__ == "__main__":
    main()
