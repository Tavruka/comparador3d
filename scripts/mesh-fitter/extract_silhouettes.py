"""
Silhuetas e perfis a partir das fotografias side / front / rear.

    python extract_silhouettes.py <id> [--side f] [--front f] [--rear f] [--nose left|right]

Fontes, por ordem: os argumentos; input/<id>/{side,front,rear}.*; `images` no veiculos.json
(URL https ou caminho relativo à raiz do projeto).
"""
import argparse
import io
import json
import re
import urllib.parse
import urllib.request

import numpy as np
from PIL import Image, ImageOps
from scipy import ndimage

from common import DATA, INPUT, ROOT, WORK, enable_cuda_dll_dirs, enable_system_trust, load_vehicle, script_args

VIEWS = ("side", "front", "rear")


def find_source(vehicle, view, explicit):
    if explicit:
        return explicit
    local = sorted(p for p in (INPUT / vehicle["id"]).glob(f"{view}.*")
                   if p.suffix.lower() in (".png", ".jpg", ".jpeg", ".webp"))
    if local:
        return str(local[0])
    named = (vehicle.get("images") or {}).get(view)
    if named:
        return named

    # O crawler recolhe URLs, mas nem todos os fabricantes incluem a vista no nome.
    hints = {
        "side": {"side", "lateral", "profile", "profil", "seite"},
        "front": {"front", "frontal", "frente", "vorder"},
        "rear": {"rear", "traseira", "traseiro", "back", "heck"},
    }
    for source in vehicle.get("imageUrls") or []:
        tokens = set(re.split(r"[^a-z0-9]+", urllib.parse.unquote(source).lower()))
        if tokens & hints[view]:
            return source
    return None


def open_image(source):
    if source.startswith(("http://", "https://")):
        request = urllib.request.Request(source, headers={"User-Agent": "Mozilla/5.0 mesh-fitter"})
        with urllib.request.urlopen(request, timeout=30) as response:
            data = response.read(30_000_000)
        image = Image.open(io.BytesIO(data))
    else:
        # Caminhos relativos: primeiro a partir da raiz do projeto, depois da pasta atual.
        image = Image.open(ROOT / source if (ROOT / source).exists() else source)
    return ImageOps.exif_transpose(image)


def flatten_alpha(image):
    """Compõe sobre branco qualquer transparência existente.

    Os renders do configurador (WebP com alfa) trazem a sombra do chão no canal
    alfa; confiar nesse alfa junta a sombra ao carro e estraga o teste dos eixos.
    Segmentar sempre a partir de uma imagem opaca sobre branco evita isso.
    """
    rgba = image.convert("RGBA")
    if (np.asarray(rgba)[..., 3] < 128).mean() > 0.05:
        canvas = Image.new("RGB", rgba.size, "white")
        canvas.paste(rgba, mask=rgba.split()[3])
        return canvas
    return rgba.convert("RGB")


class Segmenter:
    """Segmenta com rembg (carregado só na primeira utilização), sempre sobre imagem opaca.

    Por omissão tenta o CUDA (com fallback para CPU se o provider não estiver
    disponível); `cpu=True` força o CPU.
    """

    def __init__(self, model, cpu=False):
        self.model, self.cpu, self.session = model, cpu, None

    def alpha(self, image):
        opaque = flatten_alpha(image)
        from rembg import new_session, remove
        if self.session is None:
            if self.cpu:
                self.session = new_session(self.model, providers=["CPUExecutionProvider"])
            else:
                import onnxruntime as ort
                enable_cuda_dll_dirs()  # PATH com os bin/ dos wheels nvidia-* (cuDNN)
                if hasattr(ort, "preload_dlls"):
                    ort.preload_dlls()  # CUDA/cuDNN instalados pelo pip
                self.session = new_session(self.model, providers=["CUDAExecutionProvider", "CPUExecutionProvider"])
                used = self.session.inner_session.get_providers()
                if "CUDAExecutionProvider" not in used:
                    print("Aviso: CUDA indisponível; rembg a correr no CPU.")
        return np.array(remove(opaque, session=self.session, only_mask=True))


def clean_mask(alpha):
    mask = alpha >= 128
    labels, count = ndimage.label(mask)
    if not count:
        raise SystemExit("A segmentação não encontrou nenhum veículo.")
    sizes = np.bincount(labels.ravel())
    sizes[0] = 0
    mask = ndimage.binary_fill_holes(labels == sizes.argmax())
    # Abertura circular: remove antenas e outros fios, que falseavam a altura.
    r = max(2, round(mask.shape[1] * 0.004))
    yy, xx = np.ogrid[-r:r + 1, -r:r + 1]
    mask = ndimage.binary_opening(mask, structure=xx * xx + yy * yy <= r * r)
    rows, cols = np.where(mask)
    if (rows.min() <= r or cols.min() <= r or rows.max() >= mask.shape[0] - 1 - r
            or cols.max() >= mask.shape[1] - 1 - r):
        print("  Aviso: o veículo toca na margem da fotografia; pode estar cortado.")
    return mask[rows.min():rows.max() + 1, cols.min():cols.max() + 1]


def column_profile(mask):
    """Para cada coluna: altura (0 = chão, 1 = topo) do limite superior e inferior."""
    h = mask.shape[0]
    top = 1 - mask.argmax(axis=0) / h
    bottom = mask[::-1].argmax(axis=0) / h
    return top, bottom


def analyse_side(mask, dims, nose):
    top, bottom = column_profile(mask)
    n = max(4, mask.shape[1] // 8)
    if nose == "auto":
        nose = "left" if top[:n].mean() < top[-n:].mean() else "right"
    if nose == "left":  # normaliza: frente sempre à direita (u = 1)
        mask, top, bottom = mask[:, ::-1], top[::-1], bottom[::-1]

    u = np.linspace(0, 1, mask.shape[1])
    axles, notes = {}, []
    contact = bottom < 0.025
    rear, front = u[contact & (u < 0.5)], u[contact & (u >= 0.5)]
    real = dims["wheelbaseMm"] / dims["lengthMm"]
    if len(rear) and len(front):
        ur, uf = float(rear.mean()), float(front.mean())
        if abs((uf - ur) / real - 1) <= 0.08:
            axles = {"rear_u": ur, "front_u": uf}
        else:
            notes.append(f"Distância entre rodas na foto ({uf - ur:.3f} do comprimento) não bate com a ficha ({real:.3f}).")
    if not axles:
        notes.append("Rodas não detetadas: os balanços vêm do molde. Há sombra ou chão na máscara?")
    lo, hi = (axles["rear_u"] + 0.12, axles["front_u"] - 0.12) if axles else (0.35, 0.65)
    samples = np.linspace(0, 1, 101)
    return mask, {
        "nose_detected": nose,
        "u": samples.tolist(),
        "top": np.interp(samples, u, top).tolist(),
        "bottom": np.interp(samples, u, bottom).tolist(),
        "axles": axles,
        "clearance": float(np.median(bottom[(u > lo) & (u < hi)])),
    }, notes


def analyse_end(mask, dims):
    h, w = mask.shape
    mm_per_px = dims["heightMm"] / h
    any_row = mask.any(axis=1)
    left = mask.argmax(axis=1)
    right = w - mask[:, ::-1].argmax(axis=1)
    half = np.where(any_row, (right - left) / 2 * mm_per_px, 0)
    half = np.minimum(half, dims["widthMm"] / 2)[::-1]  # recorta os espelhos; v = 0 no chão
    v = np.linspace(0, 1, 51)
    return v.tolist(), np.interp(v, np.linspace(0, 1, h), half / (dims["widthMm"] / 2)).tolist()


def aspect_error(view, mask, dims):
    ratio = mask.shape[1] / mask.shape[0]
    if view == "side":
        return ratio / (dims["lengthMm"] / dims["heightMm"]) - 1, -0.08, 0.08
    # Frente e traseira: os espelhos podem alargar a silhueta.
    return ratio / (dims["widthMm"] / dims["heightMm"]) - 1, -0.08, 0.32


def normalised_png(view, mask, dims):
    image = Image.fromarray(mask.astype(np.uint8) * 255)
    if view == "side":
        return image.resize((1600, round(1600 * dims["heightMm"] / dims["lengthMm"])), Image.NEAREST)
    h = 800
    image = image.resize((round(h * mask.shape[1] / mask.shape[0]), h), Image.NEAREST)
    width = round(h * dims["widthMm"] / dims["heightMm"])
    canvas = Image.new("L", (width, h))
    canvas.paste(image, ((width - image.width) // 2, 0))
    return canvas


def parse(argv=None):
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("id")
    for view in VIEWS:
        p.add_argument(f"--{view}")
    p.add_argument("--data", default=str(DATA))
    p.add_argument("--nose", choices=("auto", "left", "right"), default="auto", help="para onde aponta a frente na foto lateral")
    p.add_argument("--model", default="isnet-general-use", help="modelo rembg, ex.: birefnet-general")
    p.add_argument("--cpu", action="store_true", help="força o CPU (por omissão tenta CUDA com fallback)")
    p.add_argument("--force", action="store_true", help="aceita fotos com proporções erradas")
    return p.parse_args(argv)


def extract(args):
    vehicle = load_vehicle(args.id, args.data)
    dims = vehicle["dimensions"]
    out = WORK / args.id
    out.mkdir(parents=True, exist_ok=True)
    segmenter = Segmenter(args.model, args.cpu)
    result = {"id": args.id, "warnings": []}
    widths = []
    for view in VIEWS:
        source = find_source(vehicle, view, getattr(args, view))
        if not source:
            if view == "side":
                raise SystemExit(f"Falta a vista lateral: põe-na em {INPUT / args.id}/side.jpg ou usa --side.")
            result["warnings"].append(f"Sem vista '{view}'.")
            continue
        mask = clean_mask(segmenter.alpha(open_image(source)))
        error, low, high = aspect_error(view, mask, dims)
        print(f"  {view}: desvio de proporção {error:+.1%}")
        if not low <= error <= high and not args.force:
            Image.fromarray(mask.astype(np.uint8) * 255).save(out / f"{view}_rejeitada.png")
            raise SystemExit(f"A vista '{view}' não é ortogonal ou a máscara está suja ({error:+.1%}). "
                             f"Vê {out / f'{view}_rejeitada.png'}; --force para aceitar.")
        if view == "side":
            mask, result["side"], notes = analyse_side(mask, dims, args.nose)
            result["warnings"] += notes
        else:
            v, half = analyse_end(mask, dims)
            widths.append(half)
        normalised_png(view, mask, dims).save(out / f"{view}_mask.png")
    if widths:
        result["width"] = {"v": v, "half": np.mean(widths, axis=0).tolist()}
    path = out / "profiles.json"
    path.write_text(json.dumps(result), encoding="utf-8")
    for warning in result["warnings"]:
        print("  Aviso:", warning)
    print(f"  Perfis em {path}")
    return path


if __name__ == "__main__":
    enable_system_trust()
    extract(parse(script_args()))
