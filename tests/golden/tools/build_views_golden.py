"""Regenera os goldens de imagens (`tests/golden/views` e `tests/golden/silhouettes`).

    scripts\\mesh-fitter\\.venv\\Scripts\\python.exe tests\\golden\\tools\\build_views_golden.py

Requer o trabalho já feito para `bmw-ix3` (`work/bmw-ix3/candidatas.json`,
`candidatas/nnn.png`, `front_mask.png`, `rear_mask.png`, `profiles.json`) e
`.cache/diagnose/bmw-ix3.json`. Corre o rembg no CPU (o modelo é o
`isnet-general-use`, guardado em `~/.u2net/`). A pasta `work/` e `.cache/` estão
ignoradas pelo git, por isso este script só serve para reproduzir os goldens
noutra máquina com esses artefactos locais.
"""
import datetime
import json
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
MESH = ROOT / "scripts" / "mesh-fitter"
sys.path.insert(0, str(MESH))

import numpy as np
from PIL import Image

from common import load_vehicle
from extract_silhouettes import Segmenter, analyse_end, analyse_side, aspect_error, clean_mask, flatten_alpha
from rank_views import judge, unique_urls

vehicle = load_vehicle("bmw-ix3")
dims = vehicle["dimensions"]
work = MESH / "work" / "bmw-ix3"
records = {r["n"]: r for r in json.loads((work / "candidatas.json").read_text(encoding="utf-8"))}

selected = [12, 59, 15, 1, 34, 49, 54, 2, 7, 17]
views_out = ROOT / "tests" / "golden" / "views"
(views_out / "bmw-ix3").mkdir(parents=True, exist_ok=True)
sil_out = ROOT / "tests" / "golden" / "silhouettes"
sil_out.mkdir(parents=True, exist_ok=True)

# CPU forçado: os goldens têm de ser determinísticos (GPU/CPU diferem em ~1 px
# de binarização em 3,7 M).
segmenter = Segmenter("isnet-general-use", cpu=True)
views = []
side_clean = None
for n in selected:
    image = Image.open(work / "candidatas" / f"{n:03}.png")
    alpha = segmenter.alpha(flatten_alpha(image))
    view, error, reason = judge(alpha, dims)
    record = records.get(n)
    match = record and record["view"] == view and record["reason"] == reason and (
        (error is None and record["error"] is None)
        or (error is not None and record["error"] is not None and abs(error - record["error"]) < 1e-9)
    )
    print(f"#{n:03} {view:12} {error if error is None else f'{error:+.6f}'} | {reason} | confere={bool(match)}")
    if not match:
        print("  registo anterior:", record)
    mask_bool = alpha >= 128
    if n == 12:
        side_clean = clean_mask(alpha)
    Image.fromarray(mask_bool.astype(np.uint8) * 255, "L").save(views_out / "bmw-ix3" / f"{n:03}.mask.png", optimize=True)
    views.append({
        "n": n, "file": f"bmw-ix3/{n:03}.mask.png", "view": view, "error": error, "reason": reason,
    })

# Relatório de diagnóstico original (149 candidatas → 78 URLs únicas; 77 classificadas).
shutil.copyfile(ROOT / ".cache" / "diagnose" / "bmw-ix3.json", views_out / "bmw-ix3-diagnose.json")
diagnose = json.loads((views_out / "bmw-ix3-diagnose.json").read_text(encoding="utf-8"))
hints = {}
for candidate in diagnose["candidates"]:
    hints[candidate["hint"]] = hints.get(candidate["hint"], 0) + 1
manifest = {
    "description": (
        "Máscaras binárias (0/255) das candidatas do bmw-ix3 para validar rank_views.judge sem rede, "
        "sem rembg e sem browser. O resultado esperado veio de work/bmw-ix3/candidatas.json; "
        "as máscaras foram recalculadas com rembg isnet-general-use (CPU) sobre a imagem achatada."
    ),
    "generatedAt": datetime.date.today().isoformat(),
    "vehicle": "bmw-ix3",
    "dimensions": dims,
    "diagnose": {
        "file": "bmw-ix3-diagnose.json",
        "url": diagnose["url"],
        "candidates": len(diagnose["candidates"]),
        "hints": hints,
        "uniqueUrls": len(unique_urls(diagnose["candidates"])),
        "classified": len(records),
        "note": (
            "149 candidatas no diagnóstico; 78 URLs únicas após unique_urls; "
            "77 imagens classificadas (uma falhou o descarregamento)."
        ),
    },
    "views": views,
}
(views_out / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

# Perfil lateral: máscara limpa da candidata #012 + expected de profiles.json.
Image.fromarray(side_clean.astype(np.uint8) * 255, "L").save(sil_out / "bmw-ix3-side-clean.png", optimize=True)
err, low, high = aspect_error("side", side_clean, dims)
_, side_profile, notes = analyse_side(side_clean, dims, "right")
profiles = json.loads((work / "profiles.json").read_text(encoding="utf-8"))
diffs = {}
for key in ("u", "top", "bottom"):
    a = np.asarray(side_profile[key], dtype=float)
    b = np.asarray(profiles["side"][key], dtype=float)
    diffs[key] = float(np.max(np.abs(a - b))) if a.shape == b.shape else "shape"
diffs["axles.rear_u"] = abs(side_profile["axles"]["rear_u"] - profiles["side"]["axles"]["rear_u"])
diffs["axles.front_u"] = abs(side_profile["axles"]["front_u"] - profiles["side"]["axles"]["front_u"])
diffs["clearance"] = abs(side_profile["clearance"] - profiles["side"]["clearance"])
print(f"side: erro {err:+.6f}; nose={side_profile['nose_detected']}; notes={notes}; diffs={diffs}")

# Vistas frontal/traseira: máscaras normalizadas do trabalho + expected de analyse_end.
shutil.copyfile(work / "front_mask.png", sil_out / "bmw-ix3-front.png")
shutil.copyfile(work / "rear_mask.png", sil_out / "bmw-ix3-rear.png")
end_expected = {}
for view in ("front", "rear"):
    mask = np.asarray(Image.open(sil_out / f"bmw-ix3-{view}.png").convert("L")) >= 128
    v, half = analyse_end(mask, dims)
    end_expected[view] = {"mask": f"bmw-ix3-{view}.png", "v": v, "half": half}
    print(view, "shape", mask.shape)

mean_half = (np.asarray(end_expected["front"]["half"]) + np.asarray(end_expected["rear"]["half"])) / 2
width_diff = float(np.max(np.abs(mean_half - np.asarray(profiles["width"]["half"]))))
print("diferença média frente/traseira vs profiles.width:", width_diff)

shutil.copyfile(work / "profiles.json", sil_out / "bmw-ix3-profiles.json")
side_expected = {
    "description": "Golden de extract_silhouettes: máscara lateral limpa de #012 e perfis esperados (bmw-ix3).",
    "vehicle": "bmw-ix3",
    "dimensions": dims,
    "nose": "right",
    "mask": "bmw-ix3-side-clean.png",
    "aspectError": err,
    "gate": [low, high],
    "side": side_profile,
    "warnings": notes,
    "end": end_expected,
    "widthMaxDiffVsProfiles": width_diff,
    "profilesReference": "bmw-ix3-profiles.json",
}
(sil_out / "expected.json").write_text(json.dumps(side_expected, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print("goldens gravados em", views_out, "e", sil_out)
