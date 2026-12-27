"""Regista (ou atualiza) um GLB — e, opcionalmente, os seus sprites — no manifesto data/models.json.

Copia o GLB para public/models/<brand>/<id>.glb (se ainda não estiver em public/) e faz upsert
da entrada pelo id. Com --sprites-dir copia as vistas (00.webp…, ou nome_00.png… do exportSprites.ts)
para public/sprites/<brand>/<id>/; com --render-sprites gera-as primeiro em Blender
(scripts/car_3d_sprites_blender.py). Ver docs/3d-pipeline.md.

Exemplos:
  python scripts/car_3d_register.py --id kia-ev3 --glb .cache/car3d_ev3/EV3_car.glb --brand kia \
      --car-id cat-kia-ev3 --largura-corpo 0.92 --length-mm 4300 --width-mm 1850 --height-mm 1560 --render-sprites
  python scripts/car_3d_register.py --id generic-citadino --glb .cache/citadino_car.glb --brand generic \
      --fallback-for citadino --largura-corpo 0.85 --sprites-dir .cache/sprites/citadino --dry-run
"""
from __future__ import annotations
import argparse
import datetime as dt
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = ROOT / "data" / "models.json"
PUBLIC = ROOT / "public"
TYPES = ["citadino", "compacto", "berlina", "carrinha", "suv", "coupe"]
BODY_STYLES = ["Sedan", "SUV", "Hatchback", "Estate", "Coupe", "Van", "Cabrio"]
BLENDER_EXE = Path(r"C:\Program Files\Blender Foundation\Blender 5.3\blender.exe")
SPRITES_SCRIPT = ROOT / "scripts" / "car_3d_sprites_blender.py"
FRAME_RE = re.compile(r"(?:^|_)(\d{2,3})\.(webp|png)$", re.IGNORECASE)


def find_frames(folder: Path, count: int) -> tuple[list[Path], str]:
    """Vistas 00..count-1 numa pasta (aceita "00.webp" e "nome_00.png")."""
    found: dict[int, Path] = {}
    exts: set[str] = set()
    for f in folder.iterdir():
        m = FRAME_RE.search(f.name)
        if m and int(m.group(1)) < count:
            found[int(m.group(1))] = f
            exts.add(m.group(2).lower())
    missing = [i for i in range(count) if i not in found]
    if missing:
        sys.exit(f"Faltam vistas em {folder}: {missing}")
    if len(exts) != 1:
        sys.exit(f"Vistas com extensões misturadas em {folder}: {sorted(exts)}")
    return [found[i] for i in range(count)], exts.pop()


def image_size(path: Path) -> tuple[int, int] | None:
    data = path.read_bytes()[:64]
    if data[:8] == b"\x89PNG\r\n\x1a\n":
        return int.from_bytes(data[16:20], "big"), int.from_bytes(data[20:24], "big")
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        kind = data[12:16]
        if kind == b"VP8X":
            return 1 + int.from_bytes(data[24:27], "little"), 1 + int.from_bytes(data[27:30], "little")
        if kind == b"VP8 ":
            return int.from_bytes(data[26:28], "little") & 0x3FFF, int.from_bytes(data[28:30], "little") & 0x3FFF
        if kind == b"VP8L":
            b = data[21:25]
            return 1 + (((b[1] & 0x3F) << 8) | b[0]), 1 + (((b[3] & 0xF) << 10) | (b[2] << 2) | ((b[1] & 0xC0) >> 6))
    return None


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--id", required=True, help="id do modelo no manifesto (único)")
    p.add_argument("--glb", required=True, help="GLB normalizado (*_car.glb, Draco)")
    p.add_argument("--brand", default="generic", help="pasta em public/models/ e public/sprites/")
    p.add_argument("--linhas", default=None, help="textura de linhas (webp) cozida para os UVs deste GLB")
    p.add_argument("--car-id", action="append", default=[], help="id do carro na app (ex.: cat-bmw-ix3); repetível")
    p.add_argument("--fallback-for", action="append", default=[], choices=TYPES, help="tipo de carroçaria; repetível")
    p.add_argument("--body-style", action="append", default=[], choices=BODY_STYLES, help="carroçaria do catálogo (prioridade sobre --fallback-for); repetível")
    p.add_argument("--largura-corpo", type=float, required=True, help="fração da largura sem espelhos (0-1]")
    p.add_argument("--dev-only", action="store_true", help="só em npm run dev (ex.: foto sem licença)")
    p.add_argument("--source-image", default=None)
    p.add_argument("--quality", default="prototype", choices=["prototype", "reviewed", "final"])
    p.add_argument("--length-mm", type=float, default=0)
    p.add_argument("--width-mm", type=float, default=0)
    p.add_argument("--height-mm", type=float, default=0)
    p.add_argument("--sprites-dir", default=None, help="pasta com as vistas exportadas (00.webp… ou nome_00.png…)")
    p.add_argument("--render-sprites", action="store_true", help="gera as vistas em Blender antes de registar")
    p.add_argument("--sprites-count", type=int, default=16)
    p.add_argument("--sprites-default-frame", type=int, default=None, help="vista dos cartões (por omissão 3/4 = count/8)")
    p.add_argument("--dry-run", action="store_true", help="mostra a entrada sem escrever nada")
    a = p.parse_args()

    if not a.car_id and not a.fallback_for and not a.body_style:
        sys.exit("Indica pelo menos um --car-id, --body-style ou --fallback-for.")
    if not 0 < a.largura_corpo <= 1:
        sys.exit("--largura-corpo tem de estar entre 0 e 1.")
    if not 1 <= a.sprites_count <= 72:
        sys.exit("--sprites-count tem de estar entre 1 e 72.")
    src = Path(a.glb).resolve()
    if not src.exists() or src.suffix.lower() != ".glb":
        sys.exit(f"GLB não encontrado: {src}")

    try:
        rel = src.relative_to(PUBLIC.resolve())
        dst = src
    except ValueError:
        dst = PUBLIC / "models" / a.brand / f"{a.id}.glb"
        rel = dst.relative_to(PUBLIC)

    lines_src = Path(a.linhas).resolve() if a.linhas else None
    if lines_src:
        if not lines_src.exists():
            sys.exit(f"Textura não encontrada: {lines_src}")
        raw = src.read_bytes()
        gltf = json.loads(raw[20:20 + int.from_bytes(raw[12:16], "little")])
        if not all("TEXCOORD_0" in prim["attributes"] for mesh in gltf["meshes"] for prim in mesh["primitives"]):
            sys.exit("O GLB não tem UVs (TEXCOORD_0): exporta-o com export_texcoords=True.")

    entry: dict = {"id": a.id, "path": rel.as_posix(), "larguraCorpo": round(a.largura_corpo, 3)}
    if lines_src:
        lines_dst = dst.with_name(f"{a.id}_linhas{lines_src.suffix.lower()}")
        entry["linhas"] = lines_dst.relative_to(PUBLIC).as_posix()
    if a.car_id:
        entry["carIds"] = sorted(set(a.car_id))
    if a.fallback_for:
        entry["fallbackFor"] = sorted(set(a.fallback_for))
    if a.body_style:
        entry["bodyStyles"] = sorted(set(a.body_style))
    if a.dev_only:
        entry["devOnly"] = True
    if a.source_image:
        entry["sourceImage"] = a.source_image
    if a.length_mm and a.width_mm and a.height_mm:
        entry["dimsMm"] = {"length": a.length_mm, "width": a.width_mm, "height": a.height_mm}
    entry["generatedAt"] = dt.date.today().isoformat()
    entry["quality"] = a.quality

    sprites_src: Path | None = Path(a.sprites_dir).resolve() if a.sprites_dir else None
    if a.render_sprites:
        sprites_src = sprites_src or (ROOT / ".cache" / "sprites" / a.id)
        cmd = [str(BLENDER_EXE), "-b", "--factory-startup", "--python", str(SPRITES_SCRIPT), "--",
               "--input", str(src), "--out-dir", str(sprites_src), "--count", str(a.sprites_count)]
        if a.length_mm:
            cmd += ["--length-mm", str(a.length_mm)]
        print("+", " ".join(cmd), flush=True)
        if a.dry_run:
            print("[dry-run] render dos sprites não executado")
            sprites_src = None
        elif subprocess.run(cmd, stdout=subprocess.DEVNULL).returncode != 0:
            sys.exit("Falhou o render dos sprites em Blender.")

    copies: list[tuple[Path, Path]] = []
    if sprites_src:
        frames, ext = find_frames(sprites_src, a.sprites_count)
        sprite_dir = Path("sprites") / a.brand / a.id
        copies = [(f, PUBLIC / sprite_dir / f"{i:02d}.{ext}") for i, f in enumerate(frames)]
        sprites: dict = {"dir": sprite_dir.as_posix(), "count": a.sprites_count, "ext": ext}
        default = a.sprites_default_frame if a.sprites_default_frame is not None else round(a.sprites_count / 8) % a.sprites_count
        if not 0 <= default < a.sprites_count:
            sys.exit("--sprites-default-frame fora do intervalo.")
        sprites["defaultFrame"] = default
        size = image_size(frames[0])
        if size:
            sprites["width"], sprites["height"] = size
        entry["sprites"] = sprites

    data = json.loads(MANIFEST.read_text(encoding="utf-8")) if MANIFEST.exists() else {"version": 1, "models": []}
    models = data.get("models", [])
    index = next((i for i, m in enumerate(models) if m.get("id") == a.id), None)
    if index is None:
        models.append(entry)
    else:
        models[index] = entry
    data["models"] = models

    print(json.dumps(entry, ensure_ascii=False, indent=2))
    if a.dry_run:
        print(f"[dry-run] copiaria {src} -> {dst}, {len(copies)} sprites e escreveria {MANIFEST}")
        return
    if dst != src:
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(src, dst)
    if lines_src and lines_src != lines_dst:
        lines_dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(lines_src, lines_dst)
    if copies:
        target = copies[0][1].parent
        if target.exists():
            for old in target.iterdir():
                if FRAME_RE.search(old.name):
                    old.unlink()
        target.mkdir(parents=True, exist_ok=True)
        for f, to in copies:
            shutil.copyfile(f, to)
    MANIFEST.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    kb = sum(to.stat().st_size for _, to in copies) // 1024
    print(f"[models.json] {a.id} -> /{rel.as_posix()} ({src.stat().st_size // 1024} KB){f' + {len(copies)} sprites ({kb} KB)' if copies else ''}")


if __name__ == "__main__":
    main()
