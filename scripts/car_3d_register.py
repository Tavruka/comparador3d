"""Regista (ou atualiza) um GLB no manifesto data/models.json usado pela app.

Copia o GLB para public/models/<brand>/<id>.glb (se ainda não estiver em public/) e faz upsert
da entrada pelo id. Ver docs/3d-pipeline.md.

Exemplos:
  python scripts/car_3d_register.py --id kia-ev3 --glb .cache/car3d_ev3/EV3_car.glb --brand kia \
      --car-id cat-kia-ev3 --largura-corpo 0.92 --source-image "conceito 3/4 40°" \
      --length-mm 4300 --width-mm 1850 --height-mm 1560
  python scripts/car_3d_register.py --id generic-citadino --glb .cache/citadino_car.glb --brand generic \
      --fallback-for citadino --largura-corpo 0.85 --dry-run
"""
from __future__ import annotations
import argparse
import datetime as dt
import json
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = ROOT / "data" / "models.json"
PUBLIC = ROOT / "public"
TYPES = ["citadino", "compacto", "berlina", "carrinha", "suv", "coupe"]


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--id", required=True, help="id do modelo no manifesto (único)")
    p.add_argument("--glb", required=True, help="GLB normalizado (*_car.glb, Draco)")
    p.add_argument("--brand", default="generic", help="pasta em public/models/")
    p.add_argument("--car-id", action="append", default=[], help="id do carro na app (ex.: cat-bmw-ix3); repetível")
    p.add_argument("--fallback-for", action="append", default=[], choices=TYPES, help="tipo de carroçaria; repetível")
    p.add_argument("--largura-corpo", type=float, required=True, help="fração da largura sem espelhos (0-1]")
    p.add_argument("--dev-only", action="store_true", help="só em npm run dev (ex.: foto sem licença)")
    p.add_argument("--source-image", default=None)
    p.add_argument("--quality", default="prototype", choices=["prototype", "reviewed", "final"])
    p.add_argument("--length-mm", type=float, default=0)
    p.add_argument("--width-mm", type=float, default=0)
    p.add_argument("--height-mm", type=float, default=0)
    p.add_argument("--dry-run", action="store_true", help="mostra a entrada sem escrever nada")
    a = p.parse_args()

    if not a.car_id and not a.fallback_for:
        sys.exit("Indica pelo menos um --car-id ou --fallback-for.")
    if not 0 < a.largura_corpo <= 1:
        sys.exit("--largura-corpo tem de estar entre 0 e 1.")
    src = Path(a.glb).resolve()
    if not src.exists() or src.suffix.lower() != ".glb":
        sys.exit(f"GLB não encontrado: {src}")

    try:
        rel = src.relative_to(PUBLIC.resolve())
        dst = src
    except ValueError:
        dst = PUBLIC / "models" / a.brand / f"{a.id}.glb"
        rel = dst.relative_to(PUBLIC)

    entry: dict = {"id": a.id, "path": rel.as_posix(), "larguraCorpo": round(a.largura_corpo, 3)}
    if a.car_id:
        entry["carIds"] = sorted(set(a.car_id))
    if a.fallback_for:
        entry["fallbackFor"] = sorted(set(a.fallback_for))
    if a.dev_only:
        entry["devOnly"] = True
    if a.source_image:
        entry["sourceImage"] = a.source_image
    if a.length_mm and a.width_mm and a.height_mm:
        entry["dimsMm"] = {"length": a.length_mm, "width": a.width_mm, "height": a.height_mm}
    entry["generatedAt"] = dt.date.today().isoformat()
    entry["quality"] = a.quality

    data = json.loads(MANIFEST.read_text(encoding="utf-8")) if MANIFEST.exists() else {"version": 1, "models": []}
    models = [m for m in data.get("models", []) if m.get("id") != a.id]
    models.append(entry)
    data["models"] = models

    print(json.dumps(entry, ensure_ascii=False, indent=2))
    if a.dry_run:
        print(f"[dry-run] copiaria {src} -> {dst} e escreveria {MANIFEST}")
        return
    if dst != src:
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(src, dst)
    MANIFEST.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"[models.json] {a.id} -> /{rel.as_posix()} ({src.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
