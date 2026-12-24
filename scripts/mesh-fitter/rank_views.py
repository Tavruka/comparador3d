"""
Procura, entre as imagens do diagnóstico, as que servem ao mesh-fitter.

    python rank_views.py <id> [--report ficheiro.json] [--cpu]

Descarrega cada imagem, segmenta-a e compara a silhueta com a ficha do veículo.
Usa `.cache/diagnose/<id>.json` ou, sem esse relatório, as `imageUrls` da ficha.
Não altera o catálogo nem corre o Blender. Vê work/<id>/candidatas.png antes de usar um resultado.
"""
import argparse
import json
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

import numpy as np
from PIL import Image, ImageDraw

from common import DATA, ROOT, WORK, enable_system_trust, load_vehicle, script_args
from extract_silhouettes import Segmenter, analyse_side, aspect_error, clean_mask, flatten_alpha, open_image


def unique_urls(candidates):
    """Uma entrada por imagem: das variantes de largura (`wid=`) fica a maior."""
    best = {}
    for item in candidates:
        url, alt = item["url"], item.get("alt", "")
        parts = urlsplit(url)
        if "interior" in alt.lower() or parts.path in ("", "/") or "/footer/" in parts.path:
            continue
        query = parse_qs(parts.query)
        if "scene7.com" in parts.netloc:
            key, width = parts.path, int(query.get("wid", ["0"])[0] or 0)
        else:
            key, width = url, 0
        if key not in best or width > best[key][0]:
            best[key] = (width, url)
    return [url for _, url in best.values()]


def judge(alpha, dims):
    """(vista, desvio de proporção lateral, motivo)"""
    solid = alpha >= 128
    if solid.mean() < 0.03:
        return "-", None, "sem veículo"
    edges = np.concatenate([solid[0], solid[-1], solid[:, 0], solid[:, -1]])
    if edges.mean() > 0.01:
        return "-", None, "toca na margem"
    mask = clean_mask(alpha)
    error = aspect_error("side", mask, dims)[0]
    if abs(error) <= 0.08:
        if analyse_side(mask, dims, "auto")[1]["axles"]:
            return "lateral", error, "proporção e rodas certas"
        return "-", error, "rodas não batem certo"
    end_error, low, high = aspect_error("front", mask, dims)
    # Frente e traseira são simétricas; uma vista a 3/4 não é.
    mirrored = mask[:, ::-1]
    symmetry = (mask & mirrored).sum() / (mask | mirrored).sum()
    if low <= end_error <= high and symmetry > 0.93:
        return "frente/trás", error, f"simetria {symmetry:.2f}"
    return "-", error, "proporção errada"


def load_candidates(args, vehicle):
    """Candidatas do diagnóstico ou, sem relatório, as `imageUrls` arquivadas na ficha."""
    report = Path(args.report) if args.report else ROOT / ".cache" / "diagnose" / f"{args.id}.json"
    if report.exists():
        candidates = json.loads(report.read_text(encoding="utf-8")).get("candidates") or []
        if candidates:
            return candidates
    return [{"url": url, "alt": ""} for url in (vehicle.get("imageUrls") or [])]


def main(argv=None):
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("id")
    p.add_argument("--report")
    p.add_argument("--data", default=str(DATA))
    p.add_argument("--model", default="isnet-general-use")
    p.add_argument("--cpu", action="store_true", help="força o CPU (por omissão tenta CUDA com fallback)")
    args = p.parse_args(script_args() if argv is None else argv)
    enable_system_trust()

    vehicle = load_vehicle(args.id, args.data)
    dims = vehicle["dimensions"]
    urls = unique_urls(load_candidates(args, vehicle))
    if not urls:
        raise SystemExit(
            f"Sem imagens candidatas para {args.id}: recolhe o veículo com imagens "
            f"ou corre `npm run diagnosticar -- {args.id}`."
        )
    out = WORK / args.id
    folder = out / "candidatas"
    folder.mkdir(parents=True, exist_ok=True)
    segmenter = Segmenter(args.model, args.cpu)

    results = []
    for number, url in enumerate(urls, 1):
        try:
            image = open_image(url)
            image.load()
            view, error, reason = judge(segmenter.alpha(flatten_alpha(image)), dims)
        except Exception as problem:  # uma imagem má não para as restantes
            print(f"{number:3}/{len(urls)} falhou: {problem}")
            continue
        file = folder / f"{number:03}.png"
        image.convert("RGBA").save(file)
        results.append({"n": number, "view": view, "error": error, "reason": reason, "url": url, "file": str(file)})
        print(f"{number:3}/{len(urls)} {view:12} {reason}")

    order = {"lateral": 0, "frente/trás": 1, "-": 2}
    results.sort(key=lambda r: (order[r["view"]], abs(r["error"]) if r["error"] is not None else 9))
    (out / "candidatas.json").write_text(json.dumps(results, indent=2, ensure_ascii=False), encoding="utf-8")

    columns, cell = 5, (320, 230)
    sheet = Image.new("RGB", (columns * cell[0], max(1, -(-len(results) // columns)) * cell[1]), "white")
    pen = ImageDraw.Draw(sheet)
    for i, r in enumerate(results):
        x, y = i % columns * cell[0], i // columns * cell[1]
        thumb = Image.open(r["file"]).convert("RGBA")
        thumb.thumbnail((cell[0] - 10, cell[1] - 30))
        sheet.paste(thumb, (x + 5, y + 25), thumb)
        label = r["view"].replace("á", "a")
        pen.text((x + 5, y + 6), f"#{r['n']:03}  {label}", fill="red" if r["view"] != "-" else "gray")
    sheet.save(out / "candidatas.png")

    sides = [r for r in results if r["view"] == "lateral"]
    print(f"\n{len(sides)} lateral(is) possível(is). Folha de contacto: {out / 'candidatas.png'}")
    for r in sides[:3]:
        print(f"  #{r['n']:03} desvio {r['error']:+.1%}\n      {r['url']}")


if __name__ == "__main__":
    main()
