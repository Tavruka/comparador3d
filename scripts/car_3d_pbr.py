"""Pipeline hard-surface PBR para carros (ComfyUI + TRELLIS.2 + Direct3D-V3).

Baseado em `scripts/workflows/car_hard_surface_pbr.json` (RTX 3060 12 GB).
Política comercial estrita: bloqueia Qwen-Image 2.1, RMBG-2.0/briaai, Hunyuan3D,
FLUX.1-dev e quaisquer modelos não-comerciais (NC).

Subcomandos:
  concept    Gera imagem de estúdio neutra via Z-Image-Turbo (Apache 2.0).
  to3d-pbr     TRELLIS.2 (coarse) -> Direct3D-V3 (dual_contouring) -> Simplify 60k -> PBR.
  retexture    Re-texturiza um GLB existente via Trellis2LoadMesh -> Simplify -> Texturing.
  mv-geo       Gera geometria multi-vista (TRELLIS.2 MV -> Direct3D-V3 MV -> Simplify -> GLB).
  mv-geo-v11   Gera geometria multi-vista nativa Direct3D-V3 1.1 (cascata 512->1024->1536 -> GLB).
  mv-retexture Re-texturiza um GLB existente com 4 vistas (Trellis2MeshTexturingMultiView).
  render-views Renderiza 4 vistas ortogonais (front, left, back, right) + máscaras via ComfyUI 0.49.
  bake-views   Reprojeta 4 vistas (front, left, back, right) na UV do GLB via BakeTextureFromViews.
  --self-test  Valida os grafos e a guarda de licenças offline (sem rede).
"""
from __future__ import annotations

import argparse
import json
import random
import re
import subprocess
import sys
import time
from pathlib import Path
from typing import Any

SCRIPT_DIR = Path(__file__).resolve().parent
ROOT = SCRIPT_DIR.parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from car_3d_trellis import (  # noqa: E402
    COMFY_OUTPUT_DIR,
    _download_view,
    _fit_clean_size,
    _image_size,
    _queue_and_wait,
    _upload_image,
    exclusive_gpu_job,
)

BLENDER_EXE_DEFAULT = Path(r"C:\Program Files\Blender Foundation\Blender 5.3\blender.exe")
CAR_POST = SCRIPT_DIR / "car_3d_blender_post.py"
WORKFLOW_JSON = SCRIPT_DIR / "workflows" / "car_hard_surface_pbr.json"

BODY_TYPES: tuple[str, ...] = (
    "sedan",
    "suv",
    "hatchback",
    "estate",
    "coupe",
    "cabrio",
    "van",
)

BODY_DESCRIPTIONS: dict[str, str] = {
    "sedan": "generic four-door sedan notchback saloon with clean three-box proportions",
    "suv": "generic five-door compact-to-midsize SUV crossover with upright stance and pronounced wheel arches",
    "hatchback": "generic five-door compact hatchback with short rear overhang and angled rear hatch",
    "estate": "generic five-door estate station wagon with elongated flat roofline and cargo rear",
    "coupe": "generic two-door sporty coupe with sweeping fastback roofline and low stance",
    "cabrio": "generic two-door cabriolet convertible with open top, sleek beltline and clean windscreen frame",
    "van": "generic compact commercial passenger van MPV with tall boxy cargo silhouette and flat roof",
}

# Regras de licença comercial. `nc` usa limites não-alfanuméricos para evitar falsos
# positivos em palavras como `concept`, `instance`, `reference`, `connected`.
FORBIDDEN_LICENSE_PATTERNS: tuple[tuple[str, re.Pattern[str]], ...] = (
    ("qwen-image-2.1", re.compile(r"qwen[\s_-]*image[\s_-]*2[._-]*1", re.IGNORECASE)),
    ("qwen2.1", re.compile(r"qwen[\s_-]*2[._-]*1", re.IGNORECASE)),
    ("hunyuan", re.compile(r"hunyuan", re.IGNORECASE)),
    ("rmbg-2.0", re.compile(r"rmbg[\s_-]*2(?:[._-]*0)?", re.IGNORECASE)),
    ("briaai", re.compile(r"briaai", re.IGNORECASE)),
    ("flux.1-dev", re.compile(r"flux[._-]*1[._-]*dev", re.IGNORECASE)),
    ("non-commercial", re.compile(r"non[\s_-]*commercial", re.IGNORECASE)),
    ("nc", re.compile(r"(?<![a-z0-9])nc(?![a-z0-9])", re.IGNORECASE)),
)

# Campos de texto livre onde o utilizador pode descrever um carro sem referenciar modelos.
_PROMPT_TEXT_FIELDS: set[tuple[str, str]] = {
    ("CLIPTextEncode", "text"),
    ("TextEncodeQwenImageEditPlus", "prompt"),
}

# Prompts comerciais (Qwen-Image-Edit 2509, Apache 2.0) para pintura PBR de referência sobre argila.
PAINT_REF_PROMPT = (
    "Repaint the materials of this exact car while keeping the EXACT same vehicle shape, body lines, "
    "camera angle, proportions, wheels, and silhouette without changing any geometry. Paint the entire "
    "body panels in smooth satin-matte pearl off-white ceramic automotive paint (clean light neutral "
    "white-silver tone, NEVER blown-out pure white, with clearly visible subtle door seams, hood creases, "
    "pillar lines, and gentle studio shading across the roof, hood, and fenders). Make the windshield and "
    "all side and rear windows dark smoked tinted glass (opaque dark charcoal tint, no visible interior "
    "seats or steering wheel). Make the tires dark charcoal matte rubber and the wheel rims clean brushed "
    "satin silver metallic alloy. Make the headlights clean modern clear-and-dark-housing generic LED units "
    "and the front grille plain dark satin horizontal trim with NO brand logo, NO emblem, NO badge, NO text, "
    "NO license plate. Place the car isolated on a uniform flat mid-grey studio backdrop (#7E838C) for crisp "
    "edge separation around the white roof and mirrors, with zero ground shadow, zero contact shadow, and "
    "soft even diffused studio lighting."
)

PAINT_REF_NEGATIVE = (
    "logo, badge, emblem, brand mark, Mercedes star, Tesla logo, Honda logo, BMW kidney grille, license "
    "plate, text, watermark, overexposed white, blown-out highlights, pure white background merging with "
    "roof, grey clay tires, unpainted clay, visible interior seats, steering wheel, ground shadow, contact "
    "shadow, floor reflection, different car, changed camera angle"
)


def assert_commercial_model_allowed(value: str, *, context: str = "model") -> str:
    """Rejeita identificadores de modelos com licença não-comercial ou proibida."""
    if not isinstance(value, str):
        raise TypeError(f"Esperava string para validação de licença ({context}), recebeu {type(value).__name__}")
    for label, pattern in FORBIDDEN_LICENSE_PATTERNS:
        if pattern.search(value):
            raise ValueError(
                f"Modelo/valor bloqueado pela política de licenças comerciais ({context}): "
                f"correspondência '{label}' em '{value}'."
            )
    return value


def validate_graph_licenses(graph: dict[str, Any]) -> dict[str, Any]:
    """Valida recursivamente todos os nodes e valores de modelo num grafo ComfyUI."""
    for node_id, node in graph.items():
        if not isinstance(node, dict):
            continue
        class_type = str(node.get("class_type", ""))
        assert_commercial_model_allowed(class_type, context=f"node[{node_id}].class_type")
        inputs = node.get("inputs", {})
        if not isinstance(inputs, dict):
            continue
        if class_type == "Trellis2PreProcessImage" and bool(inputs.get("remove_background")) is True:
            raise ValueError(
                f"node[{node_id}] Trellis2PreProcessImage(remove_background=True) está bloqueado pela política "
                "de licenças comerciais porque rembg 2.0.88 usa bria-rmbg-2.0.onnx (BRIA RMBG-2.0, não-comercial) "
                "por defeito; usa bg_mode=\"birefnet\" (LoadBackgroundRemovalModel + RemoveBackground + InvertMask + "
                "JoinImageWithAlpha com birefnet.safetensors, MIT) ou bg_mode=\"alpha\" (JoinImageWithAlpha)."
            )
        for key, val in inputs.items():
            if (class_type, key) in _PROMPT_TEXT_FIELDS:
                continue
            if isinstance(val, str):
                assert_commercial_model_allowed(val, context=f"node[{node_id}].inputs.{key}")
            elif isinstance(val, list):
                for idx, item in enumerate(val):
                    if isinstance(item, str):
                        # Ignora referências de link `[node_id, output_slot]` quando só contêm dígitos.
                        if len(val) == 2 and idx == 0 and isinstance(val[1], int) and item.isdigit():
                            continue
                        assert_commercial_model_allowed(item, context=f"node[{node_id}].inputs.{key}[{idx}]")
    return graph


def _build_bg_node(bg_mode: str, birefnet_model: str) -> dict[str, dict[str, Any]]:
    """Constrói os nodes de preparação de fundo/alpha (saída RGBA em \"12\") sem usar rembg/RMBG-2.0."""
    if bg_mode == "birefnet":
        assert_commercial_model_allowed(birefnet_model, context="birefnet_model")
        # RemoveBackground devolve máscara de foreground (1.0 = objeto);
        # JoinImageWithAlpha faz alpha = 1.0 - mask, logo InvertMask é obrigatório.
        return {
            "13": {
                "class_type": "LoadBackgroundRemovalModel",
                "inputs": {
                    "bg_removal_name": birefnet_model,
                },
            },
            "14": {
                "class_type": "RemoveBackground",
                "inputs": {
                    "bg_removal_model": ["13", 0],
                    "image": ["1", 0],
                    "resolution": 1024,
                },
            },
            "15": {
                "class_type": "InvertMask",
                "inputs": {
                    "mask": ["14", 0],
                },
            },
            "12": {
                "class_type": "JoinImageWithAlpha",
                "inputs": {
                    "image": ["1", 0],
                    "alpha": ["15", 0],
                },
            },
        }
    if bg_mode == "alpha":
        return {
            "12": {
                "class_type": "JoinImageWithAlpha",
                "inputs": {
                    "image": ["1", 0],
                    "alpha": ["1", 1],
                },
            }
        }
    raise ValueError(f"bg_mode inválido: '{bg_mode}'. Usa 'birefnet' ou 'alpha'.")


# Restrições extra do piloto (Tiago): sem matrícula, cava, emblema, antena; admissão rasa sem ripas.
CONCEPT_SURFACE_CONSTRAINTS = (
    "no number plate, no plate recess, no badge or emblem, smooth roof without antenna, "
    "simple smooth shallow lower air intake without slats, shallow side vents"
)


def build_neutral_concept_prompt(body: str, view: str = "front three-quarter view") -> str:
    """Prompt neutro de estúdio para conceito comercializável sem marcas nem logótipos."""
    if body not in BODY_DESCRIPTIONS:
        raise ValueError(f"Tipo de carroçaria inválido: '{body}'. Usa um de: {', '.join(BODY_TYPES)}")
    desc = BODY_DESCRIPTIONS[body]
    return (
        f"studio automotive product render of a {desc}, {view}, "
        "ceramic matte-satin pure white painted body panels, dark tinted smoked glass windows, "
        "opaque dark charcoal rubber tires, clean brushed metallic alloy wheels with simple symmetric spokes, "
        "crisp hard-surface body creases, distinct wheel arches, neutral generic front bumper with plain flat fascia, "
        "NO brand logo, NO emblem, NO badge, NO text, NO license plate, NO signature brand grille, NO kidney grille, "
        "NO watermark, soft even diffused studio lighting, isolated on pure solid #FFFFFF white background, "
        "zero ground shadow, zero contact shadow, clean orthographic-like proportions, single vehicle centered, "
        f"{CONCEPT_SURFACE_CONSTRAINTS}"
    )


def build_fase1_suv_concept_prompt() -> str:
    """Prompt explícito do piloto SUV (premissas §2 + restrições de superfície)."""
    return (
        "Full-size automotive design study of one original unbranded five-door family SUV, upright cabin, "
        "gently rising beltline, short front overhang, clearly defined rear hatch volume, subtle integrated roof spoiler, "
        "smooth uninterrupted roof without rails. Balanced road-going proportions, moderately sized wheels, "
        "realistic tire sidewalls, two distinct round wheel openings on the visible side. Front three-quarter view, "
        "nose pointing left, camera about 40 degrees off the front axis and 12 degrees above horizontal, "
        "long-lens product photography with minimal perspective, level horizon. Full vehicle including mirrors and tires, "
        "centered with generous clear margins. Both visible wheels pointing straight, resting on the same level plane. "
        "All doors and hatch closed. Continuous smooth panels with fine door shut lines, distinct pillars, "
        "clearly outlined opaque medium-grey glazing, slim headlamp housings, simple unmarked fascia. "
        "Light neutral grey satin clay body, plain grey wheel discs, charcoal tires. Broad soft studio lighting "
        "revealing curvature, seamless white background, clean separation around the tires, shadow-free floor, "
        "no reflections on the ground. No branding, lettering, number plates, people or props. "
        f"{CONCEPT_SURFACE_CONSTRAINTS}."
    )


def build_concept_pbr_graph(
    prompt: str,
    width: int = 1024,
    height: int = 768,
    steps: int = 8,
    seed: int = 2026,
    prefix: str = "AXIS3D/concept",
) -> dict[str, Any]:
    """Grafo Z-Image-Turbo (Apache 2.0) compatível com RTX 3060 12 GB."""
    graph: dict[str, Any] = {
        "1": {
            "class_type": "UNETLoader",
            "inputs": {
                "unet_name": "z_image_turbo_bf16.safetensors",
                "weight_dtype": "default",
            },
        },
        "2": {
            "class_type": "CLIPLoader",
            "inputs": {
                "clip_name": "qwen_3_4b.safetensors",
                "type": "lumina2",
                "device": "default",
            },
        },
        "3": {
            "class_type": "VAELoader",
            "inputs": {"vae_name": "ae.safetensors"},
        },
        "4": {
            "class_type": "ModelSamplingAuraFlow",
            "inputs": {"model": ["1", 0], "shift": 3.0},
        },
        "5": {
            "class_type": "CLIPTextEncode",
            "inputs": {"clip": ["2", 0], "text": prompt},
        },
        "6": {
            "class_type": "ConditioningZeroOut",
            "inputs": {"conditioning": ["5", 0]},
        },
        "7": {
            "class_type": "EmptySD3LatentImage",
            "inputs": {"width": width, "height": height, "batch_size": 1},
        },
        "8": {
            "class_type": "KSampler",
            "inputs": {
                "model": ["4", 0],
                "positive": ["5", 0],
                "negative": ["6", 0],
                "latent_image": ["7", 0],
                "seed": seed,
                "steps": steps,
                "cfg": 1.0,
                "sampler_name": "dpmpp_sde",
                "scheduler": "beta",
                "denoise": 1.0,
            },
        },
        "9": {
            "class_type": "VAEDecode",
            "inputs": {"samples": ["8", 0], "vae": ["3", 0]},
        },
        "10": {
            "class_type": "SaveImage",
            "inputs": {"images": ["9", 0], "filename_prefix": prefix},
        },
    }
    return validate_graph_licenses(graph)


def build_paint_ref_graph(
    uploaded_image: str,
    *,
    prompt: str = PAINT_REF_PROMPT,
    negative: str = PAINT_REF_NEGATIVE,
    width: int = 1024,
    height: int = 768,
    steps: int = 28,
    cfg: float = 4.0,
    seed: int = 2026,
    prefix: str = "AXIS3D/paint_ref",
) -> dict[str, Any]:
    """Grafo Qwen-Image-Edit 2509 (Apache 2.0) para repintar materiais de referência sobre argila."""
    graph: dict[str, Any] = {
        "1": {
            "class_type": "LoadImage",
            "inputs": {"image": uploaded_image},
        },
        "4": {
            "class_type": "UNETLoader",
            "inputs": {
                "unet_name": "qwen_image_edit_2509_fp8_e4m3fn.safetensors",
                "weight_dtype": "default",
            },
        },
        "5": {
            "class_type": "CLIPLoader",
            "inputs": {
                "clip_name": "qwen_2.5_vl_7b_fp8_scaled.safetensors",
                "type": "qwen_image",
                "device": "default",
            },
        },
        "6": {
            "class_type": "VAELoader",
            "inputs": {"vae_name": "qwen_image_vae.safetensors"},
        },
        "7": {
            "class_type": "TextEncodeQwenImageEditPlus",
            "inputs": {
                "clip": ["5", 0],
                "prompt": prompt,
                "vae": ["6", 0],
                "image1": ["1", 0],
            },
        },
        "8": {
            "class_type": "TextEncodeQwenImageEditPlus",
            "inputs": {
                "clip": ["5", 0],
                "prompt": negative,
                "vae": ["6", 0],
                "image1": ["1", 0],
            },
        },
        "9": {
            "class_type": "ModelSamplingAuraFlow",
            "inputs": {"model": ["4", 0], "shift": 3.0},
        },
        "10": {
            "class_type": "ImageScale",
            "inputs": {
                "image": ["1", 0],
                "upscale_method": "lanczos",
                "width": width,
                "height": height,
                "crop": "disabled",
            },
        },
        "11": {
            "class_type": "VAEEncode",
            "inputs": {"pixels": ["10", 0], "vae": ["6", 0]},
        },
        "12": {
            "class_type": "KSampler",
            "inputs": {
                "model": ["9", 0],
                "positive": ["7", 0],
                "negative": ["8", 0],
                "latent_image": ["11", 0],
                "seed": seed,
                "steps": steps,
                "cfg": cfg,
                "sampler_name": "euler",
                "scheduler": "simple",
                "denoise": 1.0,
            },
        },
        "13": {
            "class_type": "VAEDecode",
            "inputs": {"samples": ["12", 0], "vae": ["6", 0]},
        },
        "14": {
            "class_type": "SaveImage",
            "inputs": {"images": ["13", 0], "filename_prefix": prefix},
        },
    }
    return validate_graph_licenses(graph)


# Qwen-Image-Edit-2511 + Lightning 8-step (Apache 2.0) — vistas ortográficas Gate 0
QWEN_EDIT_2511_UNET = "qwen_image_edit_2511_fp8mixed.safetensors"
QWEN_EDIT_2511_LORA = "Qwen-Image-Edit-2511-Lightning-8steps-V1.0-bf16.safetensors"
QWEN_EDIT_2511_CLIP = "qwen_2.5_vl_7b_fp8_scaled.safetensors"
QWEN_EDIT_2511_VAE = "qwen_image_vae.safetensors"

GATE0_VIEW_NEG = (
    "text, logo, emblem, badge, license plate, letters, numbers, watermark, "
    "shark fin antenna, roof rack, rear window wiper, exhaust pipe, bumper vents, "
    "perspective distortion, turned wheels, drop shadow, cast shadow, dark shadows, "
    "glossy reflections, shiny paint, colored background, grey background, studio floor, horizon line"
)


def build_gate0_prompts(body: str) -> tuple[str, str, str]:
    if body not in BODY_TYPES:
        raise ValueError(f"Tipo de carroçaria inválido: '{body}'. Usa um de: {', '.join(BODY_TYPES)}")
    """Prompts ortho left / front / back derivados da ficha de carroçaria (sem nomes de provas)."""
    label = body.upper() if len(body) <= 5 else body.replace("_", " ")
    vehicle = f"the {label} in image 1"
    left = (
        f"Convert {vehicle} into a strict orthographic left-side profile elevation view, "
        "facing left, perfectly level horizontally with zero perspective distortion. "
        "Smooth uniform neutral matte-grey automotive clay surface (sculptor clay model), "
        "matching the exact silhouette, wheelbase, wheel arch proportions, hood slope, roofline, "
        "greenhouse shape, curved rear overhang, subtle rear roof spoiler, and clean lower bumper of image 1. "
        "Very soft, even, shadowless diffuse studio lighting from all directions so all panels read cleanly "
        "without harsh highlights or dark shadows. "
        "NO shark-fin antenna, NO roof antenna, NO roof rails, NO rear window wiper, NO brand logos, NO emblems, "
        "NO badge, NO text, NO number plate, NO plate recess, NO door handle recesses or distracting badges. "
        "Smooth roof without antenna. Shallow side vents only, no deep scoops. "
        "Centered with comfortable margin, completely isolated on a pure solid #FFFFFF white background "
        "with NO ground shadow or floor line."
    )
    front = (
        "Generate a strict orthographic straight-on front elevation view of the EXACT same vehicle shown in image 1 and image 2. "
        "Match BOTH the front styling cues of image 1 (headlights, smooth clean nose/grille area, lower bumper silhouette, "
        "hood contours, side mirrors, windshield) AND the EXACT vertical proportions of image 2: identical overall roof height, "
        "hood leading-edge height, beltline height, headlight height, bumper height, ground clearance, and tire bottom ground line. "
        "Zero perspective distortion: front wheels straight ahead and perfectly parallel, symmetric left-to-right. "
        "Smooth uniform neutral matte-grey automotive clay surface, very soft even shadowless diffuse studio lighting. "
        "NO shark-fin antenna, NO roof antenna, NO brand logos, NO emblems, NO badge, NO license plate, "
        "NO number plate, NO plate recess, NO text, NO harsh shadows or glossy reflections. "
        "Simple smooth shallow lower air intake without slats. Smooth roof without antenna. "
        "Centered at matching scale with comfortable margin, completely isolated on a pure solid #FFFFFF white background "
        "with NO ground shadow or floor line."
    )
    back = (
        "Generate a strict orthographic straight-on rear elevation view of the EXACT same vehicle shown in image 1 and image 2. "
        "Match the EXACT curved rear overhang, roof height, subtle rear roof spoiler, rear glass angle, beltline height, "
        "sleek horizontal taillight band height, rear fender width, ground clearance, and tire bottom ground line of image 2. "
        "Keep the lower rear bumper completely smooth, clean, and symmetric left-to-right: "
        "NO corner bumper cutouts or vents, NO asymmetric exhaust pipe, NO exhaust tips, NO rear window wiper, "
        "NO shark-fin antenna, NO roof antenna, NO brand logos, NO emblems, NO badge, NO license plate, "
        "NO number plate, NO plate recess, NO text. Smooth roof without antenna. "
        "Zero perspective distortion: rear wheels straight ahead and perfectly parallel, symmetric left-to-right. "
        "Smooth uniform neutral matte-grey automotive clay surface, very soft even shadowless diffuse studio lighting. "
        "Centered at matching scale with comfortable margin, completely isolated on a pure solid #FFFFFF white background "
        "with NO ground shadow or floor line."
    )
    return left, front, back


def build_qwen_2511_edit_graph(
    prompt_text: str,
    *,
    image1: str,
    image2: str | None = None,
    width: int = 1024,
    height: int = 768,
    steps: int = 8,
    cfg: float = 1.0,
    seed: int = 2026,
    prefix: str = "AXIS3D/gate0",
) -> dict[str, Any]:
    graph: dict[str, Any] = {
        "1": {
            "class_type": "UNETLoader",
            "inputs": {"unet_name": QWEN_EDIT_2511_UNET, "weight_dtype": "default"},
        },
        "2": {
            "class_type": "LoraLoaderModelOnly",
            "inputs": {"model": ["1", 0], "lora_name": QWEN_EDIT_2511_LORA, "strength_model": 1.0},
        },
        "3": {
            "class_type": "ModelSamplingAuraFlow",
            "inputs": {"model": ["2", 0], "shift": 3.0},
        },
        "4": {
            "class_type": "CLIPLoader",
            "inputs": {"clip_name": QWEN_EDIT_2511_CLIP, "type": "qwen_image", "device": "default"},
        },
        "5": {
            "class_type": "VAELoader",
            "inputs": {"vae_name": QWEN_EDIT_2511_VAE},
        },
        "6": {
            "class_type": "LoadImage",
            "inputs": {"image": image1},
        },
        "8": {
            "class_type": "TextEncodeQwenImageEditPlus",
            "inputs": {
                "clip": ["4", 0],
                "vae": ["5", 0],
                "image1": ["6", 0],
                "prompt": prompt_text,
            },
        },
        "9": {
            "class_type": "TextEncodeQwenImageEditPlus",
            "inputs": {
                "clip": ["4", 0],
                "vae": ["5", 0],
                "image1": ["6", 0],
                "prompt": GATE0_VIEW_NEG,
            },
        },
        "10": {
            "class_type": "EmptySD3LatentImage",
            "inputs": {"width": width, "height": height, "batch_size": 1},
        },
        "11": {
            "class_type": "KSampler",
            "inputs": {
                "model": ["3", 0],
                "positive": ["8", 0],
                "negative": ["9", 0],
                "latent_image": ["10", 0],
                "seed": seed,
                "steps": steps,
                "cfg": cfg,
                "sampler_name": "euler",
                "scheduler": "simple",
                "denoise": 1.0,
            },
        },
        "12": {
            "class_type": "VAEDecode",
            "inputs": {"samples": ["11", 0], "vae": ["5", 0]},
        },
        "13": {
            "class_type": "SaveImage",
            "inputs": {"images": ["12", 0], "filename_prefix": prefix},
        },
    }
    if image2 is not None:
        graph["7"] = {"class_type": "LoadImage", "inputs": {"image": image2}}
        graph["8"]["inputs"]["image2"] = ["7", 0]
        graph["9"]["inputs"]["image2"] = ["7", 0]
    return validate_graph_licenses(graph)


def build_hard_surface_pbr_graph(
    uploaded_image: str,
    asset_name: str = "car_pbr",
    *,
    seed: int = 2026,
    tex_seed: int = 2027,
    faces: int = 60000,
    tex_size: int = 2048,
    tex_resolution: int = 1024,
    bg_mode: str = "birefnet",
    birefnet_model: str = "birefnet.safetensors",
    padding: int = 32,
    preprocess_res: int = 1024,
    coarse_steps: int = 20,
    refine_steps: int = 12,
    tex_steps: int = 24,
    model_trellis: str = "microsoft/TRELLIS.2-4B",
    model_direct3d: str = "wushuang98/Direct3D-V3",
) -> dict[str, Any]:
    """Grafo completo `car_hard_surface_pbr`: TRELLIS.2 -> Direct3D-V3 -> Simplify 60k -> PBR."""
    if tex_size not in (1024, 2048):
        raise ValueError(f"tex_size deve ser 1024 ou 2048 (recebeu {tex_size}).")
    bg_nodes = _build_bg_node(bg_mode, birefnet_model)
    assert_commercial_model_allowed(model_trellis, context="model_trellis")
    assert_commercial_model_allowed(model_direct3d, context="model_direct3d")
    safe_prefix = re.sub(r"[^A-Za-z0-9_.-]", "_", asset_name).strip("._-") or "car_pbr"
    graph: dict[str, Any] = {
        "1": {
            "class_type": "LoadImage",
            "inputs": {"image": uploaded_image},
        },
        "2": {
            "class_type": "Trellis2PreProcessImage",
            "inputs": {
                "image": ["12", 0],
                "padding": padding,
                "remove_background": False,
                "max_size": preprocess_res,
            },
        },
        "10": {
            "class_type": "ImageColorToMask",
            "inputs": {
                "image": ["2", 0],
                "color": 0,
            },
        },
        "11": {
            "class_type": "InvertMask",
            "inputs": {
                "mask": ["10", 0],
            },
        },
        "3": {
            "class_type": "Trellis2LoadModel",
            "inputs": {
                "modelname": model_trellis,
                "backend": "flash_attn",
                "device": "cuda",
                "low_vram": True,
                "keep_models_loaded": False,
                "conv_backend": "flex_gemm",
                "sparse_backend": "flash_attn",
                "use_reconviagen": False,
                "pixal3d_multiview": False,
            },
        },
        "4": {
            "class_type": "Trellis2MeshWithVoxelGenerator",
            "inputs": {
                "pipeline": ["3", 0],
                "image": ["2", 0],
                "seed": seed,
                "pipeline_type": "1024_cascade",
                "sparse_structure_steps": coarse_steps,
                "shape_steps": coarse_steps,
                "texture_steps": tex_steps,
                "max_num_tokens": 49152,
                "max_views": 1,
                "sparse_structure_resolution": 32,
                "generate_texture_slat": False,
                "use_tiled_decoder": True,
                "sampler": "euler",
                "fill_holes": True,
                "hole_iterations": 1,
                "hole_fill_algorithm": "flood_fill",
                "keep_only_shell": True,
            },
        },
        "5": {
            "class_type": "Direct3DRefineConnectedClean",
            "inputs": {
                "coarse_mesh": ["4", 0],
                "image": ["2", 0],
                "foreground_mask": ["11", 0],
                "resolution": 1024,
                "steps": refine_steps,
                "guidance": 4.0,
                "max_tokens": 80000,
                "token_fit": "shrink_to_fit",
                "seed": seed,
                "model": model_direct3d,
                "dtype": "fp16",
                "offline": True,
                "use_alpha": True,
                "output_prefix": f"{safe_prefix}_HardSurface_Geo",
                "file_format": "glb",
                "stage_mode": "single_stage",
                "attention_backend": "efficient",
                "accel_mode": "lossless",
                "start_resolution": "auto",
                "guidance_mode": "cfg",
                "apg_eta": 0.0,
                "apg_norm_threshold": 0.0,
                "fdg_high_scale": 6.0,
                "cfg_skip_last_steps": 0,
                "surface_extraction": "dual_contouring",
            },
        },
        "6": {
            "class_type": "Trellis2LoadMesh",
            "inputs": {
                "glb_path": ["5", 1],
                "only_vertices_and_faces": True,
            },
        },
        "7": {
            "class_type": "Trellis2SimplifyTrimesh",
            "inputs": {
                "trimesh": ["6", 0],
                "target_face_num": int(faces),
                "method": "Cumesh",
            },
        },
        "8": {
            "class_type": "Trellis2MeshTexturing",
            "inputs": {
                "pipeline": ["3", 0],
                "image": ["2", 0],
                "trimesh": ["7", 0],
                "seed": tex_seed,
                "texture_steps": tex_steps,
                "texture_guidance_strength": 3.0,
                "texture_guidance_rescale": 0.2,
                "texture_rescale_t": 3.0,
                "resolution": int(tex_resolution),
                "texture_size": int(tex_size),
                "texture_alpha_mode": "OPAQUE",
                "double_side_material": False,
                "texture_guidance_interval_start": 0.0,
                "texture_guidance_interval_end": 0.9,
                "max_views": 4,
                "bake_on_vertices": False,
                "use_custom_normals": False,
                "mesh_cluster_threshold_cone_half_angle_rad": 60.0,
                "sampler": "euler",
                "inpainting": "telea",
                "verbose": False,
                "dino_lock": 0.0,
                "dino_substeps": 4,
                "dino_foundation_cap": 1.0,
            },
        },
        "9": {
            "class_type": "Trellis2ExportMesh",
            "inputs": {
                "trimesh": ["8", 0],
                "filename_prefix": f"AXIS3D/{safe_prefix}_HardSurface_PBR",
                "file_format": "glb",
            },
        },
    }
    graph.update(bg_nodes)
    return validate_graph_licenses(graph)


def build_retexture_graph(
    mesh_path: str,
    uploaded_image: str,
    asset_name: str = "car_retex",
    *,
    tex_seed: int = 2027,
    faces: int = 60000,
    tex_size: int = 2048,
    tex_resolution: int = 1024,
    tex_steps: int = 24,
    bg_mode: str = "birefnet",
    birefnet_model: str = "birefnet.safetensors",
    padding: int = 32,
    preprocess_res: int = 1024,
    model_trellis: str = "microsoft/TRELLIS.2-4B",
) -> dict[str, Any]:
    """Grafo leve só de re-texturização PBR: LoadMesh -> Simplify -> Texturing -> Export."""
    if tex_size not in (1024, 2048):
        raise ValueError(f"tex_size deve ser 1024 ou 2048 (recebeu {tex_size}).")
    bg_nodes = _build_bg_node(bg_mode, birefnet_model)
    assert_commercial_model_allowed(model_trellis, context="model_trellis")
    safe_prefix = re.sub(r"[^A-Za-z0-9_.-]", "_", asset_name).strip("._-") or "car_retex"
    graph: dict[str, Any] = {
        "1": {
            "class_type": "LoadImage",
            "inputs": {"image": uploaded_image},
        },
        "2": {
            "class_type": "Trellis2PreProcessImage",
            "inputs": {
                "image": ["12", 0],
                "padding": padding,
                "remove_background": False,
                "max_size": preprocess_res,
            },
        },
        "3": {
            "class_type": "Trellis2LoadModel",
            "inputs": {
                "modelname": model_trellis,
                "backend": "flash_attn",
                "device": "cuda",
                "low_vram": True,
                "keep_models_loaded": False,
                "conv_backend": "flex_gemm",
                "sparse_backend": "flash_attn",
                "use_reconviagen": False,
                "pixal3d_multiview": False,
            },
        },
        "6": {
            "class_type": "Trellis2LoadMesh",
            "inputs": {
                "glb_path": mesh_path,
                "only_vertices_and_faces": True,
            },
        },
        "7": {
            "class_type": "Trellis2SimplifyTrimesh",
            "inputs": {
                "trimesh": ["6", 0],
                "target_face_num": int(faces),
                "method": "Cumesh",
            },
        },
        "8": {
            "class_type": "Trellis2MeshTexturing",
            "inputs": {
                "pipeline": ["3", 0],
                "image": ["2", 0],
                "trimesh": ["7", 0],
                "seed": tex_seed,
                "texture_steps": tex_steps,
                "texture_guidance_strength": 3.0,
                "texture_guidance_rescale": 0.2,
                "texture_rescale_t": 3.0,
                "resolution": int(tex_resolution),
                "texture_size": int(tex_size),
                "texture_alpha_mode": "OPAQUE",
                "double_side_material": False,
                "texture_guidance_interval_start": 0.0,
                "texture_guidance_interval_end": 0.9,
                "max_views": 4,
                "bake_on_vertices": False,
                "use_custom_normals": False,
                "mesh_cluster_threshold_cone_half_angle_rad": 60.0,
                "sampler": "euler",
                "inpainting": "telea",
                "verbose": False,
                "dino_lock": 0.0,
                "dino_substeps": 4,
                "dino_foundation_cap": 1.0,
            },
        },
        "9": {
            "class_type": "Trellis2ExportMesh",
            "inputs": {
                "trimesh": ["8", 0],
                "filename_prefix": f"AXIS3D/{safe_prefix}_Retex_PBR",
                "file_format": "glb",
            },
        },
    }
    graph.update(bg_nodes)
    return validate_graph_licenses(graph)


def _build_mv_view_nodes(
    view_key: str,
    base_id: int,
    uploaded_name: str,
    *,
    birefnet_model: str,
    padding: int = 32,
    preprocess_res: int = 1024,
    make_fg_mask: bool = False,
) -> tuple[dict[str, dict[str, Any]], dict[str, str | None]]:
    """Constrói os nodes nativos do ComfyUI para uma vista multi-view (sem rembg/RMBG-2.0).

    `birefnet_model` é o ID numérico do node `LoadBackgroundRemovalModel` partilhado
    (ex.: `"13"`). Devolve `(nodes, refs)` com `refs["pre"]` e `refs["fg_mask"]`.
    """
    if view_key not in ("front", "back", "left", "right"):
        raise ValueError(f"view_key inválido: '{view_key}'. Usa front, back, left ou right.")
    birefnet_node_id = str(birefnet_model)
    if not birefnet_node_id.isdigit():
        raise ValueError(
            f"birefnet_model deve ser o ID numérico do node LoadBackgroundRemovalModel partilhado (recebeu '{birefnet_model}')."
        )
    load_id = str(base_id)
    rmbg_id = str(base_id + 1)
    inv_alpha_id = str(base_id + 2)
    join_id = str(base_id + 3)
    pre_id = str(base_id + 4)
    nodes: dict[str, dict[str, Any]] = {
        load_id: {
            "class_type": "LoadImage",
            "inputs": {"image": uploaded_name},
        },
        rmbg_id: {
            "class_type": "RemoveBackground",
            "inputs": {
                "bg_removal_model": [birefnet_node_id, 0],
                "image": [load_id, 0],
                "resolution": 1024,
            },
        },
        inv_alpha_id: {
            "class_type": "InvertMask",
            "inputs": {"mask": [rmbg_id, 0]},
        },
        join_id: {
            "class_type": "JoinImageWithAlpha",
            "inputs": {
                "image": [load_id, 0],
                "alpha": [inv_alpha_id, 0],
            },
        },
        pre_id: {
            "class_type": "Trellis2PreProcessImage",
            "inputs": {
                "image": [join_id, 0],
                "padding": int(padding),
                "remove_background": False,
                "max_size": int(preprocess_res),
            },
        },
    }
    fg_mask_id: str | None = None
    if make_fg_mask:
        color_mask_id = str(base_id + 5)
        fg_mask_id = str(base_id + 6)
        nodes[color_mask_id] = {
            "class_type": "ImageColorToMask",
            "inputs": {
                "image": [pre_id, 0],
                "color": 0,
            },
        }
        nodes[fg_mask_id] = {
            "class_type": "InvertMask",
            "inputs": {
                "mask": [color_mask_id, 0],
            },
        }
    return nodes, {"load": load_id, "pre": pre_id, "fg_mask": fg_mask_id}


def build_multiview_geo_graph(
    views: dict[str, str],
    asset_name: str = "car_mv",
    *,
    seed: int = 2029,
    faces: int = 80000,
    coarse_steps: int = 20,
    refine_steps: int = 12,
    max_tokens: int = 80000,
    multiview_mode: str = "facing",
    multiview_speed: str = "quality",
    front_axis: str = "z",
    birefnet_model: str = "birefnet.safetensors",
    padding: int = 32,
    preprocess_res: int = 1024,
    model_trellis: str = "microsoft/TRELLIS.2-4B",
    model_direct3d: str = "wushuang98/Direct3D-V3",
) -> dict[str, Any]:
    """Grafo multi-vista só de geometria: TRELLIS.2 MV -> Direct3D-V3 MV -> Simplify -> Export GLB."""
    if "front" not in views or not views["front"]:
        raise ValueError("views['front'] é obrigatório para build_multiview_geo_graph.")
    if front_axis not in ("z", "x"):
        raise ValueError(f"front_axis inválido: '{front_axis}'. Usa 'z' ou 'x'.")
    assert_commercial_model_allowed(birefnet_model, context="birefnet_model")
    assert_commercial_model_allowed(model_trellis, context="model_trellis")
    assert_commercial_model_allowed(model_direct3d, context="model_direct3d")
    safe_prefix = re.sub(r"[^A-Za-z0-9_.-]", "_", asset_name).strip("._-") or "car_mv"

    graph: dict[str, Any] = {
        "13": {
            "class_type": "LoadBackgroundRemovalModel",
            "inputs": {
                "bg_removal_name": birefnet_model,
            },
        },
        "3": {
            "class_type": "Trellis2LoadModel",
            "inputs": {
                "modelname": model_trellis,
                "backend": "flash_attn",
                "device": "cuda",
                "low_vram": True,
                "keep_models_loaded": False,
                "conv_backend": "flex_gemm",
                "sparse_backend": "flash_attn",
                "use_reconviagen": False,
                "pixal3d_multiview": False,
            },
        },
    }

    view_order = [("front", 100), ("back", 200), ("left", 300), ("right", 400)]
    view_refs: dict[str, dict[str, str | None]] = {}
    for view_key, base_id in view_order:
        uploaded_name = views.get(view_key)
        if not uploaded_name:
            continue
        v_nodes, refs = _build_mv_view_nodes(
            view_key,
            base_id,
            uploaded_name,
            birefnet_model="13",
            padding=padding,
            preprocess_res=preprocess_res,
            make_fg_mask=True,
        )
        graph.update(v_nodes)
        view_refs[view_key] = refs

    trellis_inputs: dict[str, Any] = {
        "pipeline": ["3", 0],
        "front_image": [view_refs["front"]["pre"], 0],
        "seed": int(seed),
        "pipeline_type": "1024_cascade",
        "sparse_structure_steps": int(coarse_steps),
        "sparse_structure_guidance_strength": 6.5,
        "sparse_structure_guidance_rescale": 0.05,
        "sparse_structure_rescale_t": 4.0,
        "shape_steps": int(coarse_steps),
        "shape_guidance_strength": 6.5,
        "shape_guidance_rescale": 0.05,
        "shape_rescale_t": 4.0,
        "texture_steps": 12,
        "texture_guidance_strength": 3.0,
        "texture_guidance_rescale": 0.2,
        "texture_rescale_t": 3.0,
        "max_num_tokens": 49152,
        "sparse_structure_resolution": 32,
        "generate_texture_slat": False,
        "sparse_structure_guidance_interval_start": 0.1,
        "sparse_structure_guidance_interval_end": 1.0,
        "shape_guidance_interval_start": 0.1,
        "shape_guidance_interval_end": 1.0,
        "texture_guidance_interval_start": 0.0,
        "texture_guidance_interval_end": 0.9,
        "use_tiled_decoder": True,
        "front_axis": front_axis,
        "blend_temperature": 1.0,
        "sampler": "euler",
        "fill_holes": True,
        "hole_iterations": 1,
        "verbose": False,
        "dino_lock": 0.0,
        "dino_substeps": 4,
        "hole_fill_algorithm": "flood_fill",
        "dino_foundation_cap": 1.0,
        "keep_only_shell": True,
    }
    for opt_view in ("back", "left", "right"):
        if opt_view in view_refs:
            trellis_inputs[f"{opt_view}_image"] = [view_refs[opt_view]["pre"], 0]

    d3d_inputs: dict[str, Any] = {
        "coarse_mesh": ["4", 0],
        "image": [view_refs["front"]["pre"], 0],
        "foreground_mask": [view_refs["front"]["fg_mask"], 0],
        "resolution": 1024,
        "steps": int(refine_steps),
        "guidance": 4.0,
        "max_tokens": int(max_tokens),
        "token_fit": "shrink_to_fit",
        "seed": int(seed),
        "model": model_direct3d,
        "dtype": "fp16",
        "offline": True,
        "use_alpha": True,
        "output_prefix": f"{safe_prefix}_MV_Geo_D3D",
        "file_format": "glb",
        "stage_mode": "single_stage",
        "attention_backend": "efficient",
        "accel_mode": "lossless",
        "start_resolution": "auto",
        "guidance_mode": "cfg",
        "apg_eta": 0.0,
        "apg_norm_threshold": 0.0,
        "fdg_high_scale": 6.0,
        "cfg_skip_last_steps": 0,
        "surface_extraction": "dual_contouring",
        "multiview_mode": multiview_mode,
        "front_weight": 1.0,
        "boundary_feather": 1,
        "multiview_speed": multiview_speed,
    }
    for opt_view in ("back", "left", "right"):
        if opt_view in view_refs:
            d3d_inputs[f"{opt_view}_image"] = [view_refs[opt_view]["pre"], 0]
            d3d_inputs[f"{opt_view}_mask"] = [view_refs[opt_view]["fg_mask"], 0]
            d3d_inputs[f"{opt_view}_weight"] = 1.0

    graph["4"] = {
        "class_type": "Trellis2MeshWithVoxelMultiViewGenerator",
        "inputs": trellis_inputs,
    }
    graph["5"] = {
        "class_type": "Direct3DRefineMultiviewClean",
        "inputs": d3d_inputs,
    }
    graph["6"] = {
        "class_type": "Trellis2LoadMesh",
        "inputs": {
            "glb_path": ["5", 1],
            "only_vertices_and_faces": True,
        },
    }
    graph["7"] = {
        "class_type": "Trellis2SimplifyTrimesh",
        "inputs": {
            "trimesh": ["6", 0],
            "target_face_num": int(faces),
            "method": "Cumesh",
        },
    }
    graph["9"] = {
        "class_type": "Trellis2ExportMesh",
        "inputs": {
            "trimesh": ["7", 0],
            "filename_prefix": f"AXIS3D/{safe_prefix}_Geo_Raw",
            "file_format": "glb",
        },
    }
    return validate_graph_licenses(graph)


def build_multiview_retexture_graph(
    mesh_path: str,
    views: dict[str, str],
    asset_name: str = "car_mv",
    *,
    tex_seed: int = 2029,
    faces: int = 80000,
    tex_size: int = 2048,
    tex_res: int = 1024,
    tex_steps: int = 24,
    front_axis: str = "z",
    blend_temperature: float = 1.0,
    birefnet_model: str = "birefnet.safetensors",
    padding: int = 32,
    preprocess_res: int = 1024,
    model_trellis: str = "microsoft/TRELLIS.2-4B",
) -> dict[str, Any]:
    """Grafo multi-vista de re-texturização PBR: LoadMesh -> Simplify -> Texturing MV -> Export GLB."""
    if "front" not in views or not views["front"]:
        raise ValueError("views['front'] é obrigatório para build_multiview_retexture_graph.")
    if tex_size not in (1024, 2048):
        raise ValueError(f"tex_size deve ser 1024 ou 2048 (recebeu {tex_size}).")
    if front_axis not in ("z", "x"):
        raise ValueError(f"front_axis inválido: '{front_axis}'. Usa 'z' ou 'x'.")
    assert_commercial_model_allowed(birefnet_model, context="birefnet_model")
    assert_commercial_model_allowed(model_trellis, context="model_trellis")
    safe_prefix = re.sub(r"[^A-Za-z0-9_.-]", "_", asset_name).strip("._-") or "car_mv"

    graph: dict[str, Any] = {
        "13": {
            "class_type": "LoadBackgroundRemovalModel",
            "inputs": {
                "bg_removal_name": birefnet_model,
            },
        },
        "3": {
            "class_type": "Trellis2LoadModel",
            "inputs": {
                "modelname": model_trellis,
                "backend": "flash_attn",
                "device": "cuda",
                "low_vram": True,
                "keep_models_loaded": False,
                "conv_backend": "flex_gemm",
                "sparse_backend": "flash_attn",
                "use_reconviagen": False,
                "pixal3d_multiview": False,
            },
        },
    }

    view_order = [("front", 100), ("back", 200), ("left", 300), ("right", 400)]
    view_refs: dict[str, dict[str, str | None]] = {}
    for view_key, base_id in view_order:
        uploaded_name = views.get(view_key)
        if not uploaded_name:
            continue
        v_nodes, refs = _build_mv_view_nodes(
            view_key,
            base_id,
            uploaded_name,
            birefnet_model="13",
            padding=padding,
            preprocess_res=preprocess_res,
            make_fg_mask=False,
        )
        graph.update(v_nodes)
        view_refs[view_key] = refs

    tex_inputs: dict[str, Any] = {
        "pipeline": ["3", 0],
        "front_image": [view_refs["front"]["pre"], 0],
        "trimesh": ["7", 0],
        "seed": int(tex_seed),
        "texture_steps": int(tex_steps),
        "texture_guidance_strength": 3.0,
        "texture_guidance_rescale": 0.2,
        "texture_rescale_t": 3.0,
        "resolution": int(tex_res),
        "texture_size": int(tex_size),
        "texture_alpha_mode": "OPAQUE",
        "double_side_material": False,
        "texture_guidance_interval_start": 0.0,
        "texture_guidance_interval_end": 0.9,
        "bake_on_vertices": False,
        "use_custom_normals": False,
        "mesh_cluster_threshold_cone_half_angle_rad": 60.0,
        "front_axis": front_axis,
        "blend_temperature": float(blend_temperature),
        "sampler": "euler",
        "inpainting": "telea",
        "verbose": False,
        "dino_lock": 0.0,
        "dino_substeps": 4,
        "dino_foundation_cap": 1.0,
    }
    for opt_view in ("back", "left", "right"):
        if opt_view in view_refs:
            tex_inputs[f"{opt_view}_image"] = [view_refs[opt_view]["pre"], 0]

    graph["6"] = {
        "class_type": "Trellis2LoadMesh",
        "inputs": {
            "glb_path": mesh_path,
            "only_vertices_and_faces": True,
        },
    }
    graph["7"] = {
        "class_type": "Trellis2SimplifyTrimesh",
        "inputs": {
            "trimesh": ["6", 0],
            "target_face_num": int(faces),
            "method": "Cumesh",
        },
    }
    graph["8"] = {
        "class_type": "Trellis2MeshTexturingMultiView",
        "inputs": tex_inputs,
    }
    graph["9"] = {
        "class_type": "Trellis2ExportMesh",
        "inputs": {
            "trimesh": ["8", 0],
            "filename_prefix": f"AXIS3D/{safe_prefix}_MV_Retex_PBR",
            "file_format": "glb",
        },
    }
    return validate_graph_licenses(graph)


def build_direct3d_v11_multiview_graph(
    views: dict[str, str],
    asset_name: str = "car_mv_v11",
    *,
    coarse_mesh: str | None = None,
    seed: int = 2029,
    max_res: int = 1536,
    steps: int = 16,
    cfg: float = 4.0,
    denoise: float = 0.65,
    mask_mode: str = "birefnet",
    coarse_steps: int = 20,
    front_axis: str = "z",
    padding: int = 32,
    preprocess_res: int = 1024,
    birefnet_model: str = "birefnet.safetensors",
    clip_vision_model: str = "dino_v3_vit_h_bf16.safetensors",
    unet_512: str = "direct3d_v3_1.1_512_int8_convrot.safetensors",
    unet_1024: str = "direct3d_v3_1.1_1024_int8_convrot.safetensors",
    unet_1536: str = "direct3d_v3_1.1_1536_int8_convrot.safetensors",
    model_trellis: str = "microsoft/TRELLIS.2-4B",
) -> dict[str, Any]:
    """Grafo nativo multi-vista Direct3D-V3 1.1 (512 -> 1024 [-> 1536] -> SaveGLB).

    Convenções confirmadas no código-fonte do ComfyUI:
    - `mask_mode="birefnet"`: `RemoveBackground` devolve máscara de foreground (`1.0 = foreground`),
      que entra diretamente em `Direct3DV3Conditioning.*_mask` (sem `InvertMask`).
    - `mask_mode="alpha"`: `LoadImage` slot 1 devolve `1.0 = transparente/fundo`, logo
      `InvertMask` dá `1.0 = foreground` direto para `Direct3DV3Conditioning.*_mask`.
    - `Direct3DV3Conditioning` usa glTF right-handed Y-up com frente em `+Z`,
      costas em `-Z`, esquerda em `+X` e direita em `-X`.
    - `coarse_mesh` é obrigatório (bloqueia `coarse_mesh=None` devido ao bug de eixos de
      `Trellis2MeshWithVoxelMultiViewGenerator` / `flow_euler.py`). Reutiliza a malha via
      `Trellis2LoadMesh -> Trellis2ExportMesh (slot 2 FILE_3D) -> Get3DComponents`.
    """
    if not coarse_mesh:
        raise ValueError(
            "coarse_mesh é obrigatório em build_direct3d_v11_multiview_graph: "
            "coarse_mesh=None está bloqueado devido ao bug de eixos em "
            "Trellis2MeshWithVoxelMultiViewGenerator / flow_euler.py. "
            "Fornece --coarse-mesh (ex.: GLB gerado por scripts/car_3d_visual_hull.py)."
        )
    if "front" not in views or not views["front"]:
        raise ValueError("views['front'] é obrigatório para build_direct3d_v11_multiview_graph.")
    if max_res not in (1024, 1536):
        raise ValueError(f"max_res inválido: {max_res}. Usa 1024 ou 1536.")
    if front_axis not in ("z", "x"):
        raise ValueError(f"front_axis inválido: '{front_axis}'. Usa 'z' ou 'x'.")
    if mask_mode not in ("birefnet", "alpha"):
        raise ValueError(f"mask_mode inválido: '{mask_mode}'. Usa 'birefnet' ou 'alpha'.")
    if not (0.0 < float(denoise) <= 1.0):
        raise ValueError(f"denoise inválido: {denoise}. Usa valor em (0.0, 1.0].")

    if mask_mode == "birefnet":
        assert_commercial_model_allowed(birefnet_model, context="birefnet_model")
    assert_commercial_model_allowed(clip_vision_model, context="clip_vision_model")
    assert_commercial_model_allowed(unet_512, context="unet_512")
    assert_commercial_model_allowed(unet_1024, context="unet_1024")
    if max_res == 1536:
        assert_commercial_model_allowed(unet_1536, context="unet_1536")

    safe_prefix = re.sub(r"[^A-Za-z0-9_.-]", "_", asset_name).strip("._-") or "car_mv_v11"

    graph: dict[str, Any] = {
        "14": {
            "class_type": "CLIPVisionLoader",
            "inputs": {
                "clip_name": clip_vision_model,
            },
        },
    }
    if mask_mode == "birefnet":
        graph["13"] = {
            "class_type": "LoadBackgroundRemovalModel",
            "inputs": {
                "bg_removal_name": birefnet_model,
            },
        }

    view_order = [("front", 100), ("back", 200), ("left", 300), ("right", 400)]
    view_refs: dict[str, dict[str, str]] = {}
    for view_key, base_id in view_order:
        uploaded_name = views.get(view_key)
        if not uploaded_name:
            continue
        load_id = str(base_id)
        mask_id = str(base_id + 1)
        graph[load_id] = {
            "class_type": "LoadImage",
            "inputs": {"image": uploaded_name},
        }
        if mask_mode == "birefnet":
            # RemoveBackground devolve foreground (1.0 = objeto) -> ligar direto em Direct3DV3Conditioning.
            graph[mask_id] = {
                "class_type": "RemoveBackground",
                "inputs": {
                    "bg_removal_model": ["13", 0],
                    "image": [load_id, 0],
                    "resolution": 1024,
                },
            }
        else:
            # LoadImage slot 1 devolve 1.0 = transparente/fundo -> InvertMask dá 1.0 = foreground.
            graph[mask_id] = {
                "class_type": "InvertMask",
                "inputs": {
                    "mask": [load_id, 1],
                },
            }
        view_refs[view_key] = {"load": load_id, "fg_mask": mask_id}

    graph["6"] = {
        "class_type": "Trellis2LoadMesh",
        "inputs": {
            "glb_path": coarse_mesh,
            "only_vertices_and_faces": True,
        },
    }
    graph["7"] = {
        "class_type": "Trellis2ExportMesh",
        "inputs": {
            "trimesh": ["6", 0],
            "filename_prefix": f"AXIS3D/{safe_prefix}_Coarse_In",
            "file_format": "glb",
        },
    }
    graph["8"] = {
        "class_type": "Get3DComponents",
        "inputs": {
            "model_3d": ["7", 2],
        },
    }

    cond_512_inputs: dict[str, Any] = {
        "clip_vision": ["14", 0],
        "resolution": "512",
        "mesh": ["8", 0],
        "front_image": [view_refs["front"]["load"], 0],
        "front_mask": [view_refs["front"]["fg_mask"], 0],
    }
    for opt_view in ("back", "left", "right"):
        if opt_view in view_refs:
            cond_512_inputs[f"{opt_view}_image"] = [view_refs[opt_view]["load"], 0]
            cond_512_inputs[f"{opt_view}_mask"] = [view_refs[opt_view]["fg_mask"], 0]

    graph["20"] = {
        "class_type": "Direct3DV3Conditioning",
        "inputs": cond_512_inputs,
    }
    graph["21"] = {
        "class_type": "UNETLoader",
        "inputs": {
            "unet_name": unet_512,
            "weight_dtype": "default",
        },
    }
    graph["22"] = {
        "class_type": "KSampler",
        "inputs": {
            "model": ["21", 0],
            "seed": int(seed),
            "steps": int(steps),
            "cfg": float(cfg),
            "sampler_name": "euler",
            "scheduler": "simple",
            "positive": ["20", 0],
            "negative": ["20", 1],
            "latent_image": ["20", 2],
            "denoise": float(denoise),
        },
    }

    graph["30"] = {
        "class_type": "Direct3DV3UpsampleStage",
        "inputs": {
            "positive": ["20", 0],
            "samples": ["22", 0],
            "resolution": "1024",
        },
    }
    graph["31"] = {
        "class_type": "UNETLoader",
        "inputs": {
            "unet_name": unet_1024,
            "weight_dtype": "default",
        },
    }
    graph["32"] = {
        "class_type": "KSampler",
        "inputs": {
            "model": ["31", 0],
            "seed": int(seed),
            "steps": int(steps),
            "cfg": float(cfg),
            "sampler_name": "euler",
            "scheduler": "simple",
            "positive": ["30", 0],
            "negative": ["30", 1],
            "latent_image": ["30", 2],
            "denoise": float(denoise),
        },
    }

    final_latent_node = "32"
    if max_res == 1536:
        graph["40"] = {
            "class_type": "Direct3DV3UpsampleStage",
            "inputs": {
                "positive": ["30", 0],
                "samples": ["32", 0],
                "resolution": "1536",
            },
        }
        graph["41"] = {
            "class_type": "UNETLoader",
            "inputs": {
                "unet_name": unet_1536,
                "weight_dtype": "default",
            },
        }
        graph["42"] = {
            "class_type": "KSampler",
            "inputs": {
                "model": ["41", 0],
                "seed": int(seed),
                "steps": int(steps),
                "cfg": float(cfg),
                "sampler_name": "euler",
                "scheduler": "simple",
                "positive": ["40", 0],
                "negative": ["40", 1],
                "latent_image": ["40", 2],
                "denoise": float(denoise),
            },
        }
        final_latent_node = "42"

    graph["50"] = {
        "class_type": "Direct3DV3Decode",
        "inputs": {
            "samples": [final_latent_node, 0],
        },
    }
    graph["51"] = {
        "class_type": "SaveGLB",
        "inputs": {
            "mesh": ["50", 0],
            "filename_prefix": f"AXIS3D/{safe_prefix}_D3DV3_1_1",
        },
    }
    return validate_graph_licenses(graph)


def build_render_views_graph(
    mesh_path: str,
    asset_name: str = "car_views",
    *,
    width: int = 1024,
    height: int = 1024,
    background: str = "#7E838C",
    count: int = 4,
    yaw: float = 360.0,
    pitch: float = 0.0,
    start_yaw: float = 0.0,
    start_pitch: float = 0.0,
) -> dict[str, Any]:
    """Grafo nativo ComfyUI 0.49 para renderizar 4 vistas ortogonais (front, left, back, right) + máscaras.

    Confirmado em `nodes_camera.py`:
    - `poles` (`COMFY_DYNAMICCOMBO_V3`) recebe string plana `"none"` no JSON de prompt da API.
    - `count=4, yaw=360.0, pitch=0.0, start_yaw=0.0, start_pitch=0.0` produz câmaras pela ordem exata
      `front (+Z), left (+X), back (-Z), right (-X)`.
    - `Trellis2LoadMesh(only_vertices_and_faces=False) -> Trellis2ExportMesh -> Get3DComponents`
      preserva UVs, `baseColorTexture` e `metallicRoughnessTexture` (confirmado em roundtrip trimesh).
    """
    safe_prefix = re.sub(r"[^A-Za-z0-9_.-]", "_", asset_name).strip("._-") or "car_views"
    graph: dict[str, Any] = {
        "1": {
            "class_type": "Trellis2LoadMesh",
            "inputs": {
                "glb_path": mesh_path,
                "only_vertices_and_faces": False,
            },
        },
        "2": {
            "class_type": "Trellis2ExportMesh",
            "inputs": {
                "trimesh": ["1", 0],
                "filename_prefix": f"AXIS3D/{safe_prefix}_RenderIn",
                "file_format": "glb",
            },
        },
        "3": {
            "class_type": "Get3DComponents",
            "inputs": {
                "model_3d": ["2", 2],
            },
        },
        "4": {
            "class_type": "CreateCameraOrbit",
            "inputs": {
                "camera_info": ["3", 0],
                "count": int(count),
                "yaw": float(yaw),
                "pitch": float(pitch),
                "poles": "none",
                "start_yaw": float(start_yaw),
                "start_pitch": float(start_pitch),
            },
        },
        "5": {
            "class_type": "RenderMesh",
            "inputs": {
                "mesh": ["3", 0],
                "mode": "texture",
                "width": int(width),
                "height": int(height),
                "background": background,
                "camera_info": ["4", 0],
            },
        },
        "6": {
            "class_type": "SaveImage",
            "inputs": {
                "images": ["5", 0],
                "filename_prefix": f"AXIS3D/{safe_prefix}_View",
            },
        },
        "7": {
            "class_type": "MaskToImage",
            "inputs": {
                "mask": ["5", 1],
            },
        },
        "8": {
            "class_type": "SaveImage",
            "inputs": {
                "images": ["7", 0],
                "filename_prefix": f"AXIS3D/{safe_prefix}_Mask",
            },
        },
    }
    return validate_graph_licenses(graph)


def build_bake_views_graph(
    mesh_path: str,
    views: dict[str, str],
    asset_name: str = "car_baked",
    *,
    resolution: int = 2048,
    blend_exponent: float = 4.0,
    fill_unseen: bool = False,
    count: int = 4,
    yaw: float = 360.0,
    pitch: float = 0.0,
    start_yaw: float = 0.0,
    start_pitch: float = 0.0,
) -> dict[str, Any]:
    """Grafo nativo ComfyUI 0.49 para reprojetar 4 vistas (front, left, back, right) na UV do GLB.

    Confirmado no código-fonte de `ApplyTextureToMesh`: ao omitir `metallic`/`roughness`/`occlusion`/`normal_map`,
    `out_mesh = copy.copy(mesh)` preserva `metallic_roughness`, `occlusion_in_mr`, `normal_map` e `material`
    existentes do GLB carregado por `Get3DComponents`.
    """
    required_order = ("front", "left", "back", "right")
    missing = [k for k in required_order if not views.get(k)]
    if missing:
        raise ValueError(f"build_bake_views_graph requer as 4 vistas (em falta: {', '.join(missing)}).")
    if int(count) != 4:
        raise ValueError(f"build_bake_views_graph espera count=4 para front, left, back, right (recebeu {count}).")
    safe_prefix = re.sub(r"[^A-Za-z0-9_.-]", "_", asset_name).strip("._-") or "car_baked"
    graph: dict[str, Any] = {
        "1": {
            "class_type": "Trellis2LoadMesh",
            "inputs": {
                "glb_path": mesh_path,
                "only_vertices_and_faces": False,
            },
        },
        "2": {
            "class_type": "Trellis2ExportMesh",
            "inputs": {
                "trimesh": ["1", 0],
                "filename_prefix": f"AXIS3D/{safe_prefix}_BakeIn",
                "file_format": "glb",
            },
        },
        "3": {
            "class_type": "Get3DComponents",
            "inputs": {
                "model_3d": ["2", 2],
            },
        },
        "4": {
            "class_type": "CreateCameraOrbit",
            "inputs": {
                "camera_info": ["3", 0],
                "count": int(count),
                "yaw": float(yaw),
                "pitch": float(pitch),
                "poles": "none",
                "start_yaw": float(start_yaw),
                "start_pitch": float(start_pitch),
            },
        },
        # Ordem exata da órbita: front (+Z), left (+X), back (-Z), right (-X)
        "10": {
            "class_type": "LoadImage",
            "inputs": {"image": views["front"]},
        },
        "11": {
            "class_type": "LoadImage",
            "inputs": {"image": views["left"]},
        },
        "12": {
            "class_type": "LoadImage",
            "inputs": {"image": views["back"]},
        },
        "13": {
            "class_type": "LoadImage",
            "inputs": {"image": views["right"]},
        },
        "20": {
            "class_type": "ImageBatch",
            "inputs": {"image1": ["10", 0], "image2": ["11", 0]},
        },
        "21": {
            "class_type": "ImageBatch",
            "inputs": {"image1": ["20", 0], "image2": ["12", 0]},
        },
        "22": {
            "class_type": "ImageBatch",
            "inputs": {"image1": ["21", 0], "image2": ["13", 0]},
        },
        "30": {
            "class_type": "BakeTextureFromViews",
            "inputs": {
                "mesh": ["3", 0],
                "images": ["22", 0],
                "camera_info": ["4", 0],
                "resolution": int(resolution),
                "blend_exponent": float(blend_exponent),
                "fill_unseen": bool(fill_unseen),
            },
        },
        "31": {
            "class_type": "ApplyTextureToMesh",
            "inputs": {
                "mesh": ["3", 0],
                "base_color": ["30", 0],
            },
        },
        "32": {
            "class_type": "SaveGLB",
            "inputs": {
                "mesh": ["31", 0],
                "filename_prefix": f"AXIS3D/{safe_prefix}_Baked",
            },
        },
    }
    return validate_graph_licenses(graph)


def _resolve_seeds(seed: int | None, tex_seed: int | None) -> tuple[int, int]:
    mesh_seed = seed if seed is not None else random.randint(1, 2**31 - 1)
    if tex_seed is not None:
        return mesh_seed, tex_seed
    return mesh_seed, (mesh_seed + 1) % (2**31 - 1) or 2


def _find_exported_glb(entry: dict[str, Any], export_node_id: str, prefix_glob: str) -> Path:
    node_out = entry.get("outputs", {}).get(export_node_id, {})
    if isinstance(node_out, dict):
        for key in ("3d", "glb_path", "relative_path"):
            items = node_out.get(key)
            if isinstance(items, list) and items:
                first = items[0]
                if isinstance(first, dict) and first.get("filename"):
                    sub = first.get("subfolder", "")
                    candidate = COMFY_OUTPUT_DIR / sub / first["filename"]
                    if candidate.exists():
                        return candidate
                if isinstance(first, str) and first.lower().endswith(".glb"):
                    candidate = Path(first)
                    if not candidate.is_absolute():
                        candidate = COMFY_OUTPUT_DIR / candidate
                    if candidate.exists():
                        return candidate
    matches = sorted(COMFY_OUTPUT_DIR.glob(prefix_glob), key=lambda p: p.stat().st_mtime, reverse=True)
    if matches:
        return matches[0]
    raise RuntimeError(f"GLB exportado não encontrado (node {export_node_id}, padrão '{prefix_glob}').")


def _run_blender_post(
    input_glb: Path,
    output_glb: Path,
    *,
    blender_exe: Path,
    length_mm: float = 0,
    width_mm: float = 0,
    height_mm: float = 0,
    smooth_iters: int = 2,
    drop_small: float = 0.01,
) -> Path:
    cmd = [
        str(blender_exe),
        "-b",
        "--factory-startup",
        "--python",
        str(CAR_POST),
        "--",
        "--input",
        str(input_glb),
        "--output",
        str(output_glb),
        "--keep-materials",
        "--smooth-iters",
        str(smooth_iters),
        "--drop-small",
        str(drop_small),
    ]
    if length_mm:
        cmd += ["--length-mm", str(length_mm)]
    if width_mm:
        cmd += ["--width-mm", str(width_mm)]
    if height_mm:
        cmd += ["--height-mm", str(height_mm)]
    print("+", " ".join(cmd), flush=True)
    res = subprocess.run(cmd)
    if res.returncode != 0:
        raise SystemExit(res.returncode)
    return output_glb


def cmd_concept(args: argparse.Namespace) -> None:
    prompt = args.prompt or build_neutral_concept_prompt(args.body, args.view)
    seed = args.seed if args.seed is not None else (2026 if args.dry_run_graph else random.randint(1, 2**31 - 1))
    out_path = Path(args.out)
    prefix = f"AXIS3D/concept_{out_path.stem}"
    graph = build_concept_pbr_graph(
        prompt,
        width=args.width,
        height=args.height,
        steps=args.steps,
        seed=seed,
        prefix=prefix,
    )
    if args.dry_run_graph:
        print(json.dumps(graph, indent=2, ensure_ascii=False))
        return
    with exclusive_gpu_job():
        entry = _queue_and_wait(graph, timeout_sec=600.0)
        images = entry.get("outputs", {}).get("10", {}).get("images", [])
        if not images:
            raise RuntimeError(f"Z-Image-Turbo não devolveu imagem: {entry.get('outputs')}")
        img = images[0]
        dest = _download_view(img["filename"], img.get("subfolder", ""), img.get("type", "output"), out_path)
    print(json.dumps({"ok": True, "image": str(dest), "body": args.body, "seed": seed}, ensure_ascii=False))


def cmd_paint_ref(args: argparse.Namespace) -> None:
    image_path = Path(args.image)
    out_path = Path(args.out)
    prompt = args.prompt if args.prompt is not None else PAINT_REF_PROMPT
    negative = args.negative if args.negative is not None else PAINT_REF_NEGATIVE
    seed = args.seed if args.seed is not None else (2026 if args.dry_run_graph else random.randint(1, 2**31 - 1))
    prefix = f"AXIS3D/paint_ref_{out_path.stem}"
    width, height = _fit_clean_size(*_image_size(image_path)) if image_path.is_file() else (1024, 768)
    graph = build_paint_ref_graph(
        image_path.name,
        prompt=prompt,
        negative=negative,
        width=width,
        height=height,
        steps=args.steps,
        cfg=args.cfg,
        seed=seed,
        prefix=prefix,
    )
    if args.dry_run_graph:
        print(json.dumps(graph, indent=2, ensure_ascii=False))
        return
    if not image_path.is_file():
        raise FileNotFoundError(f"Imagem não encontrada: {image_path}")
    width, height = _fit_clean_size(*_image_size(image_path))
    graph["10"]["inputs"]["width"] = width
    graph["10"]["inputs"]["height"] = height
    with exclusive_gpu_job():
        uploaded = _upload_image(image_path)
        graph["1"]["inputs"]["image"] = uploaded
        validate_graph_licenses(graph)
        entry = _queue_and_wait(graph, timeout_sec=900.0)
        images = entry.get("outputs", {}).get("14", {}).get("images", [])
        if not images:
            raise RuntimeError(f"Qwen Edit não devolveu imagem: {entry.get('outputs')}")
        img = images[0]
        dest = _download_view(img["filename"], img.get("subfolder", ""), img.get("type", "output"), out_path)
    print(
        json.dumps(
            {
                "ok": True,
                "image": str(dest),
                "seed": seed,
                "width": width,
                "height": height,
                "steps": args.steps,
            },
            ensure_ascii=False,
        )
    )


def _gate0_download_save(entry: dict[str, Any], save_node: str, dest: Path) -> Path:
    images = entry.get("outputs", {}).get(save_node, {}).get("images", [])
    if not images:
        raise RuntimeError(f"ComfyUI sem SaveImage em node {save_node}: {entry.get('outputs')}")
    img = images[0]
    return _download_view(img["filename"], img.get("subfolder", ""), img.get("type", "output"), dest)


def cmd_views_gate0(args: argparse.Namespace) -> None:
    from car_3d_run_manifest import file_sha256, write_run_json

    concept_path = Path(args.concept)
    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    left_path = out_dir / f"{args.prefix}_left_raw.png"
    front_path = out_dir / f"{args.prefix}_front_raw.png"
    back_path = out_dir / f"{args.prefix}_back_raw.png"
    seed = args.seed if args.seed is not None else (2026 if args.dry_run_graph else random.randint(1, 2**31 - 1))
    prompt_left, prompt_front, prompt_back = build_gate0_prompts(args.body)
    run_step = Path(args.run_step_dir) if args.run_step_dir else out_dir / "steps" / "views_gate0"
    cmd_argv = [sys.executable, str(Path(__file__).resolve()), "views-gate0", *sys.argv[2:]]

    if args.dry_run_graph:
        graphs = {
            "left": build_qwen_2511_edit_graph(
                prompt_left,
                image1=concept_path.name,
                width=args.width,
                height=args.height,
                seed=seed,
                prefix=f"AXIS3D/{args.prefix}_left",
            ),
            "front": build_qwen_2511_edit_graph(
                prompt_front,
                image1=concept_path.name,
                image2=left_path.name,
                width=args.width,
                height=args.height,
                seed=seed,
                prefix=f"AXIS3D/{args.prefix}_front",
            ),
            "back": build_qwen_2511_edit_graph(
                prompt_back,
                image1=concept_path.name,
                image2=left_path.name,
                width=args.width,
                height=args.height,
                seed=seed,
                prefix=f"AXIS3D/{args.prefix}_back",
            ),
        }
        write_run_json(
            run_step,
            step="views-gate0",
            status="dry_run",
            command=cmd_argv,
            graph_summary={
                "engine": "qwen_image_edit_2511_lightning",
                "nodes_validated": True,
                "views": list(graphs.keys()),
            },
            extra={"seed": seed, "body": args.body, "prompts": {"left": prompt_left, "front": prompt_front, "back": prompt_back}},
        )
        print(json.dumps({"ok": True, "dry_run": True, "graphs": graphs}, indent=2, ensure_ascii=False))
        return

    if not concept_path.is_file():
        raise FileNotFoundError(f"Conceito não encontrado: {concept_path}")

    t0 = time.perf_counter()
    metrics: dict[str, Any] = {"views": {}}
    prompt_ids: dict[str, str] = {}
    try:
        with exclusive_gpu_job():
            uploaded_concept = _upload_image(concept_path)
            concept_sha = file_sha256(concept_path)

            g_left = build_qwen_2511_edit_graph(
                prompt_left,
                image1=uploaded_concept,
                width=args.width,
                height=args.height,
                seed=seed,
                prefix=f"AXIS3D/{args.prefix}_left",
            )
            entry_left = _queue_and_wait(g_left, timeout_sec=900.0)
            prompt_ids["left"] = str(entry_left.get("prompt_id", ""))
            _gate0_download_save(entry_left, "13", left_path)
            metrics["views"]["left"] = {"seconds": round(time.perf_counter() - t0, 2)}

            uploaded_left = _upload_image(left_path)
            t_front = time.perf_counter()
            g_front = build_qwen_2511_edit_graph(
                prompt_front,
                image1=uploaded_concept,
                image2=uploaded_left,
                width=args.width,
                height=args.height,
                seed=seed,
                prefix=f"AXIS3D/{args.prefix}_front",
            )
            entry_front = _queue_and_wait(g_front, timeout_sec=900.0)
            prompt_ids["front"] = str(entry_front.get("prompt_id", ""))
            _gate0_download_save(entry_front, "13", front_path)
            metrics["views"]["front"] = {"seconds": round(time.perf_counter() - t_front, 2)}

            t_back = time.perf_counter()
            g_back = build_qwen_2511_edit_graph(
                prompt_back,
                image1=uploaded_concept,
                image2=uploaded_left,
                width=args.width,
                height=args.height,
                seed=seed,
                prefix=f"AXIS3D/{args.prefix}_back",
            )
            entry_back = _queue_and_wait(g_back, timeout_sec=900.0)
            prompt_ids["back"] = str(entry_back.get("prompt_id", ""))
            _gate0_download_save(entry_back, "13", back_path)
            metrics["views"]["back"] = {"seconds": round(time.perf_counter() - t_back, 2)}

        write_run_json(
            run_step,
            step="views-gate0",
            status="ok",
            command=cmd_argv,
            artifacts={
                "concept": str(concept_path),
                "left_raw": str(left_path),
                "front_raw": str(front_path),
                "back_raw": str(back_path),
            },
            metrics=metrics,
            extra={
                "seed": seed,
                "body": args.body,
                "concept_sha256": concept_sha,
                "prompt_ids": prompt_ids,
                "models": {
                    "unet": QWEN_EDIT_2511_UNET,
                    "lora": QWEN_EDIT_2511_LORA,
                },
            },
        )
        print(
            json.dumps(
                {
                    "ok": True,
                    "out_dir": str(out_dir),
                    "left": str(left_path),
                    "front": str(front_path),
                    "back": str(back_path),
                    "seed": seed,
                    "prompt_ids": prompt_ids,
                },
                ensure_ascii=False,
            )
        )
    except Exception as exc:
        write_run_json(
            run_step,
            step="views-gate0",
            status="error",
            command=cmd_argv,
            error=str(exc),
            extra={"seed": seed, "body": args.body, "prompt_ids": prompt_ids},
        )
        raise


def cmd_to3d_pbr(args: argparse.Namespace) -> None:
    mesh_seed, tex_seed = _resolve_seeds(
        args.seed if args.seed is not None else (2026 if args.dry_run_graph else None),
        args.tex_seed,
    )
    image_path = Path(args.image)
    out_dir = Path(args.out_dir)
    graph = build_hard_surface_pbr_graph(
        uploaded_image=image_path.name,
        asset_name=args.name,
        seed=mesh_seed,
        tex_seed=tex_seed,
        faces=args.faces,
        tex_size=args.tex_size,
        tex_resolution=args.tex_res,
        bg_mode=args.bg_mode,
        birefnet_model=args.birefnet_model,
        padding=args.padding,
        preprocess_res=args.preprocess_res,
        coarse_steps=args.coarse_steps,
        refine_steps=args.refine_steps,
        tex_steps=args.tex_steps,
    )
    if args.dry_run_graph:
        print(json.dumps(graph, indent=2, ensure_ascii=False))
        return
    if not image_path.is_file():
        raise FileNotFoundError(f"Imagem não encontrada: {image_path}")
    out_dir.mkdir(parents=True, exist_ok=True)
    raw_glb = out_dir / f"{args.name}_pbr_raw.glb"
    with exclusive_gpu_job():
        uploaded = _upload_image(image_path)
        graph["1"]["inputs"]["image"] = uploaded
        validate_graph_licenses(graph)
        entry = _queue_and_wait(graph, timeout_sec=3600.0)
        safe_prefix = re.sub(r"[^A-Za-z0-9_.-]", "_", args.name).strip("._-") or "car_pbr"
        src = _find_exported_glb(entry, "9", f"AXIS3D/{safe_prefix}_HardSurface_PBR*.glb")
        raw_glb.write_bytes(src.read_bytes())
    result: dict[str, Any] = {
        "ok": True,
        "raw_glb": str(raw_glb),
        "source_glb": str(src),
        "seed": mesh_seed,
        "tex_seed": tex_seed,
        "tex_size": args.tex_size,
        "faces": args.faces,
    }
    if args.post:
        final_glb = out_dir / f"{args.name}_pbr.glb"
        _run_blender_post(
            raw_glb,
            final_glb,
            blender_exe=Path(args.blender_exe),
            length_mm=args.length_mm,
            width_mm=args.width_mm,
            height_mm=args.height_mm,
            smooth_iters=args.smooth_iters,
            drop_small=args.drop_small,
        )
        result["glb"] = str(final_glb)
    else:
        result["glb"] = str(raw_glb)
        result["post_skipped"] = True
    print(json.dumps(result, ensure_ascii=False))


def cmd_retexture(args: argparse.Namespace) -> None:
    tex_seed = args.tex_seed if args.tex_seed is not None else (2027 if args.dry_run_graph else random.randint(1, 2**31 - 1))
    mesh_path = Path(args.mesh)
    image_path = Path(args.image)
    out_dir = Path(args.out_dir)
    graph = build_retexture_graph(
        mesh_path=str(mesh_path.resolve()) if mesh_path.exists() else str(mesh_path),
        uploaded_image=image_path.name,
        asset_name=args.name,
        tex_seed=tex_seed,
        faces=args.faces,
        tex_size=args.tex_size,
        tex_resolution=args.tex_res,
        tex_steps=args.tex_steps,
        bg_mode=args.bg_mode,
        birefnet_model=args.birefnet_model,
        padding=args.padding,
        preprocess_res=args.preprocess_res,
    )
    if args.dry_run_graph:
        print(json.dumps(graph, indent=2, ensure_ascii=False))
        return
    if not mesh_path.is_file():
        raise FileNotFoundError(f"Malha GLB não encontrada: {mesh_path}")
    if not image_path.is_file():
        raise FileNotFoundError(f"Imagem não encontrada: {image_path}")
    out_dir.mkdir(parents=True, exist_ok=True)
    raw_glb = out_dir / f"{args.name}_retex_pbr_raw.glb"
    with exclusive_gpu_job():
        uploaded = _upload_image(image_path)
        graph["1"]["inputs"]["image"] = uploaded
        validate_graph_licenses(graph)
        entry = _queue_and_wait(graph, timeout_sec=1200.0)
        safe_prefix = re.sub(r"[^A-Za-z0-9_.-]", "_", args.name).strip("._-") or "car_retex"
        src = _find_exported_glb(entry, "9", f"AXIS3D/{safe_prefix}_Retex_PBR*.glb")
        raw_glb.write_bytes(src.read_bytes())
    result: dict[str, Any] = {
        "ok": True,
        "raw_glb": str(raw_glb),
        "source_glb": str(src),
        "tex_seed": tex_seed,
        "tex_size": args.tex_size,
        "faces": args.faces,
    }
    if args.post:
        final_glb = out_dir / f"{args.name}_retex_pbr.glb"
        _run_blender_post(
            raw_glb,
            final_glb,
            blender_exe=Path(args.blender_exe),
            length_mm=args.length_mm,
            width_mm=args.width_mm,
            height_mm=args.height_mm,
            smooth_iters=args.smooth_iters,
            drop_small=args.drop_small,
        )
        result["glb"] = str(final_glb)
    else:
        result["glb"] = str(raw_glb)
        result["post_skipped"] = True
    print(json.dumps(result, ensure_ascii=False))


def cmd_mv_geo(args: argparse.Namespace) -> None:
    import time

    seed = args.seed if args.seed is not None else (2029 if args.dry_run_graph else random.randint(1, 2**31 - 1))
    view_paths: dict[str, Path] = {"front": Path(args.front)}
    for key in ("back", "left", "right"):
        val = getattr(args, key)
        if val:
            view_paths[key] = Path(val)
    view_names = {k: p.name for k, p in view_paths.items()}
    graph = build_multiview_geo_graph(
        view_names,
        asset_name=args.name,
        seed=seed,
        faces=args.faces,
        coarse_steps=args.coarse_steps,
        refine_steps=args.refine_steps,
        max_tokens=args.max_tokens,
        multiview_mode=args.multiview_mode,
        multiview_speed=args.multiview_speed,
        front_axis=args.front_axis,
        birefnet_model=args.birefnet_model,
        padding=args.padding,
        preprocess_res=args.preprocess_res,
    )
    if args.dry_run_graph:
        print(json.dumps(graph, indent=2, ensure_ascii=False))
        return
    for k, p in view_paths.items():
        if not p.is_file():
            raise FileNotFoundError(f"Imagem da vista '{k}' não encontrada: {p}")
    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    raw_glb = out_dir / f"{args.name}_geo_raw.glb"
    base_ids = {"front": "100", "back": "200", "left": "300", "right": "400"}
    t0 = time.monotonic()
    with exclusive_gpu_job():
        uploaded_views: dict[str, str] = {}
        for k, p in view_paths.items():
            uploaded = _upload_image(p)
            uploaded_views[k] = uploaded
            graph[base_ids[k]]["inputs"]["image"] = uploaded
        validate_graph_licenses(graph)
        entry = _queue_and_wait(graph, timeout_sec=3600.0)
        safe_prefix = re.sub(r"[^A-Za-z0-9_.-]", "_", args.name).strip("._-") or "car_mv"
        src = _find_exported_glb(entry, "9", f"AXIS3D/{safe_prefix}_Geo_Raw*.glb")
        raw_glb.write_bytes(src.read_bytes())
    elapsed_sec = round(time.monotonic() - t0, 2)
    result: dict[str, Any] = {
        "ok": True,
        "raw_glb": str(raw_glb),
        "source_glb": str(src),
        "seed": seed,
        "faces": args.faces,
        "max_tokens": args.max_tokens,
        "multiview_mode": args.multiview_mode,
        "multiview_speed": args.multiview_speed,
        "front_axis": args.front_axis,
        "views": uploaded_views,
        "elapsed_sec": elapsed_sec,
        "bytes": raw_glb.stat().st_size,
    }
    print(json.dumps(result, ensure_ascii=False))


def cmd_mv_geo_v11(args: argparse.Namespace) -> None:
    import time

    seed = args.seed if args.seed is not None else (2029 if args.dry_run_graph else random.randint(1, 2**31 - 1))
    view_paths: dict[str, Path] = {"front": Path(args.front)}
    for key in ("back", "left", "right"):
        val = getattr(args, key)
        if val:
            view_paths[key] = Path(val)
    view_names = {k: p.name for k, p in view_paths.items()}
    coarse_mesh_path: Path | None = Path(args.coarse_mesh) if args.coarse_mesh else None
    coarse_mesh_str: str | None = None
    if coarse_mesh_path is not None:
        coarse_mesh_str = str(coarse_mesh_path.resolve()) if coarse_mesh_path.exists() else str(coarse_mesh_path)
    graph = build_direct3d_v11_multiview_graph(
        view_names,
        asset_name=args.name,
        coarse_mesh=coarse_mesh_str,
        seed=seed,
        max_res=args.max_res,
        steps=args.steps,
        cfg=args.cfg,
        denoise=args.denoise,
        mask_mode=args.mask_mode,
        coarse_steps=args.coarse_steps,
        front_axis=args.front_axis,
        padding=args.padding,
        preprocess_res=args.preprocess_res,
        birefnet_model=args.birefnet_model,
        clip_vision_model=args.clip_vision_model,
        unet_512=args.unet_512,
        unet_1024=args.unet_1024,
        unet_1536=args.unet_1536,
    )
    if args.dry_run_graph:
        print(json.dumps(graph, indent=2, ensure_ascii=False))
        return
    if coarse_mesh_path is not None and not coarse_mesh_path.is_file():
        raise FileNotFoundError(f"Malha coarse GLB não encontrada: {coarse_mesh_path}")
    for k, p in view_paths.items():
        if not p.is_file():
            raise FileNotFoundError(f"Imagem da vista '{k}' não encontrada: {p}")
    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    raw_glb = out_dir / f"{args.name}_d3dv3_1_1_raw.glb"
    base_ids = {"front": "100", "back": "200", "left": "300", "right": "400"}
    t0 = time.monotonic()
    with exclusive_gpu_job():
        uploaded_views: dict[str, str] = {}
        for k, p in view_paths.items():
            uploaded = _upload_image(p)
            uploaded_views[k] = uploaded
            graph[base_ids[k]]["inputs"]["image"] = uploaded
        validate_graph_licenses(graph)
        entry = _queue_and_wait(graph, timeout_sec=3600.0)
        safe_prefix = re.sub(r"[^A-Za-z0-9_.-]", "_", args.name).strip("._-") or "car_mv_v11"
        src = _find_exported_glb(entry, "51", f"AXIS3D/{safe_prefix}_D3DV3_1_1*.glb")
        raw_glb.write_bytes(src.read_bytes())
    elapsed_sec = round(time.monotonic() - t0, 2)
    result: dict[str, Any] = {
        "ok": True,
        "raw_glb": str(raw_glb),
        "source_glb": str(src),
        "coarse_mesh": coarse_mesh_str,
        "seed": seed,
        "max_res": args.max_res,
        "steps": args.steps,
        "cfg": args.cfg,
        "denoise": args.denoise,
        "mask_mode": args.mask_mode,
        "front_axis": args.front_axis,
        "views": uploaded_views,
        "elapsed_sec": elapsed_sec,
        "bytes": raw_glb.stat().st_size,
    }
    print(json.dumps(result, ensure_ascii=False))


def cmd_render_views(args: argparse.Namespace) -> None:
    import time

    mesh_path = Path(args.mesh)
    mesh_str = str(mesh_path.resolve()) if mesh_path.exists() else str(mesh_path)
    out_dir = Path(args.out_dir)
    graph = build_render_views_graph(
        mesh_str,
        asset_name=args.name,
        width=args.width,
        height=args.height,
        background=args.background,
        count=4,
        yaw=360.0,
        pitch=0.0,
        start_yaw=0.0,
        start_pitch=0.0,
    )
    if args.dry_run_graph:
        print(json.dumps(graph, indent=2, ensure_ascii=False))
        return
    if not mesh_path.is_file():
        raise FileNotFoundError(f"Malha GLB não encontrada: {mesh_path}")
    out_dir.mkdir(parents=True, exist_ok=True)
    order = ("front", "left", "back", "right")
    t0 = time.monotonic()
    with exclusive_gpu_job():
        entry = _queue_and_wait(graph, timeout_sec=600.0)
        view_imgs = entry.get("outputs", {}).get("6", {}).get("images", [])
        mask_imgs = entry.get("outputs", {}).get("8", {}).get("images", [])
        if len(view_imgs) < 4:
            raise RuntimeError(f"RenderMesh devolveu {len(view_imgs)} imagens (esperava 4): {entry.get('outputs')}")
        saved_views: dict[str, str] = {}
        saved_masks: dict[str, str] = {}
        for idx, view_name in enumerate(order):
            vi = view_imgs[idx]
            dest = _download_view(vi["filename"], vi.get("subfolder", ""), vi.get("type", "output"), out_dir / f"{view_name}.png")
            saved_views[view_name] = str(dest)
            if idx < len(mask_imgs):
                mi = mask_imgs[idx]
                mdest = _download_view(mi["filename"], mi.get("subfolder", ""), mi.get("type", "output"), out_dir / f"{view_name}_mask.png")
                saved_masks[view_name] = str(mdest)
    elapsed_sec = round(time.monotonic() - t0, 2)
    print(
        json.dumps(
            {
                "ok": True,
                "mesh": mesh_str,
                "views": saved_views,
                "masks": saved_masks,
                "background": args.background,
                "size": [args.width, args.height],
                "elapsed_sec": elapsed_sec,
            },
            ensure_ascii=False,
        )
    )


def cmd_bake_views(args: argparse.Namespace) -> None:
    import time

    mesh_path = Path(args.mesh)
    mesh_str = str(mesh_path.resolve()) if mesh_path.exists() else str(mesh_path)
    order = ("front", "left", "back", "right")
    view_paths = {k: Path(getattr(args, k)) for k in order}
    view_names = {k: p.name for k, p in view_paths.items()}
    graph = build_bake_views_graph(
        mesh_str,
        view_names,
        asset_name=args.name,
        resolution=args.resolution,
        blend_exponent=args.blend_exponent,
        fill_unseen=args.fill_unseen,
    )
    if args.dry_run_graph:
        print(json.dumps(graph, indent=2, ensure_ascii=False))
        return
    if not mesh_path.is_file():
        raise FileNotFoundError(f"Malha GLB não encontrada: {mesh_path}")
    for k, p in view_paths.items():
        if not p.is_file():
            raise FileNotFoundError(f"Imagem da vista '{k}' não encontrada: {p}")
    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    out_glb = Path(args.out) if args.out else (out_dir / f"{args.name}_baked.glb")
    node_map = {"front": "10", "left": "11", "back": "12", "right": "13"}
    t0 = time.monotonic()
    with exclusive_gpu_job():
        uploaded_views: dict[str, str] = {}
        for k in order:
            uploaded = _upload_image(view_paths[k])
            uploaded_views[k] = uploaded
            graph[node_map[k]]["inputs"]["image"] = uploaded
        validate_graph_licenses(graph)
        entry = _queue_and_wait(graph, timeout_sec=1200.0)
        safe_prefix = re.sub(r"[^A-Za-z0-9_.-]", "_", args.name).strip("._-") or "car_baked"
        src = _find_exported_glb(entry, "32", f"AXIS3D/{safe_prefix}_Baked*.glb")
        out_glb.parent.mkdir(parents=True, exist_ok=True)
        out_glb.write_bytes(src.read_bytes())
    elapsed_sec = round(time.monotonic() - t0, 2)
    print(
        json.dumps(
            {
                "ok": True,
                "glb": str(out_glb),
                "source_glb": str(src),
                "resolution": args.resolution,
                "blend_exponent": args.blend_exponent,
                "fill_unseen": args.fill_unseen,
                "views": uploaded_views,
                "elapsed_sec": elapsed_sec,
                "bytes": out_glb.stat().st_size,
            },
            ensure_ascii=False,
        )
    )


def cmd_mv_retexture(args: argparse.Namespace) -> None:
    import time

    tex_seed = args.tex_seed if args.tex_seed is not None else (2029 if args.dry_run_graph else random.randint(1, 2**31 - 1))
    mesh_path = Path(args.mesh)
    view_paths: dict[str, Path] = {"front": Path(args.front)}
    for key in ("back", "left", "right"):
        val = getattr(args, key)
        if val:
            view_paths[key] = Path(val)
    view_names = {k: p.name for k, p in view_paths.items()}
    graph = build_multiview_retexture_graph(
        mesh_path=str(mesh_path.resolve()) if mesh_path.exists() else str(mesh_path),
        views=view_names,
        asset_name=args.name,
        tex_seed=tex_seed,
        faces=args.faces,
        tex_size=args.tex_size,
        tex_res=args.tex_res,
        tex_steps=args.tex_steps,
        front_axis=args.front_axis,
        blend_temperature=args.blend_temperature,
        birefnet_model=args.birefnet_model,
        padding=args.padding,
        preprocess_res=args.preprocess_res,
    )
    if args.dry_run_graph:
        print(json.dumps(graph, indent=2, ensure_ascii=False))
        return
    if not mesh_path.is_file():
        raise FileNotFoundError(f"Malha GLB não encontrada: {mesh_path}")
    for k, p in view_paths.items():
        if not p.is_file():
            raise FileNotFoundError(f"Imagem da vista '{k}' não encontrada: {p}")
    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    raw_glb = out_dir / f"{args.name}_mv_pbr_raw.glb"
    base_ids = {"front": "100", "back": "200", "left": "300", "right": "400"}
    t0 = time.monotonic()
    with exclusive_gpu_job():
        uploaded_views: dict[str, str] = {}
        for k, p in view_paths.items():
            uploaded = _upload_image(p)
            uploaded_views[k] = uploaded
            graph[base_ids[k]]["inputs"]["image"] = uploaded
        validate_graph_licenses(graph)
        entry = _queue_and_wait(graph, timeout_sec=3600.0)
        safe_prefix = re.sub(r"[^A-Za-z0-9_.-]", "_", args.name).strip("._-") or "car_mv"
        src = _find_exported_glb(entry, "9", f"AXIS3D/{safe_prefix}_MV_Retex_PBR*.glb")
        raw_glb.write_bytes(src.read_bytes())
    elapsed_sec = round(time.monotonic() - t0, 2)
    result: dict[str, Any] = {
        "ok": True,
        "raw_glb": str(raw_glb),
        "source_glb": str(src),
        "tex_seed": tex_seed,
        "faces": args.faces,
        "tex_size": args.tex_size,
        "tex_res": args.tex_res,
        "tex_steps": args.tex_steps,
        "front_axis": args.front_axis,
        "views": uploaded_views,
        "elapsed_sec": elapsed_sec,
        "bytes": raw_glb.stat().st_size,
    }
    print(json.dumps(result, ensure_ascii=False))


def run_self_test() -> None:
    """Validação offline dos 3 grafos, workflow JSON e guarda de licenças comerciais."""
    forbidden_samples = [
        "qwen-image-2.1",
        "qwen_image_2.1",
        "rmbg-2.0",
        "briaai/RMBG-2.0",
        "hunyuan3d",
        "flux.1-dev",
        "qwen2.1",
        "rmbg2",
        "flux1-dev",
        "model-non-commercial",
        "weights-nc-v1",
    ]
    for bad in forbidden_samples:
        try:
            assert_commercial_model_allowed(bad, context="self-test")
        except ValueError:
            pass
        else:
            raise AssertionError(f"Guarda de licenças deveria ter rejeitado '{bad}'.")

    allowed_samples = [
        "microsoft/TRELLIS.2-4B",
        "wushuang98/Direct3D-V3",
        "z_image_turbo_bf16.safetensors",
        "qwen_3_4b.safetensors",
        "ae.safetensors",
        "concept",
        "reference",
        "connected",
        "instance",
    ]
    for good in allowed_samples:
        assert_commercial_model_allowed(good, context="self-test")

    # 1) Concept graphs para os 7 tipos
    for body in BODY_TYPES:
        prompt = build_neutral_concept_prompt(body)
        g_concept = build_concept_pbr_graph(prompt, seed=2026, prefix=f"AXIS3D/{body}")
        assert g_concept["1"]["inputs"]["unet_name"] == "z_image_turbo_bf16.safetensors"
        assert g_concept["2"]["inputs"]["clip_name"] == "qwen_3_4b.safetensors"
        assert g_concept["3"]["inputs"]["vae_name"] == "ae.safetensors"
        assert "#FFFFFF" in prompt
        assert "NO brand logo" in prompt
        assert "no plate recess" in prompt
        assert "smooth roof without antenna" in prompt
        assert "without slats" in prompt
    suv_prompt = build_fase1_suv_concept_prompt()
    assert "no number plate" in suv_prompt
    assert "shallow side vents" in suv_prompt
    left_p, front_p, back_p = build_gate0_prompts("suv")
    assert "NO plate recess" in front_p
    assert "without slats" in front_p
    assert "Smooth roof without antenna" in left_p
    assert "NO plate recess" in back_p

    # 2) Grafo to3d-pbr completo (birefnet e alpha)
    g_pbr = build_hard_surface_pbr_graph(
        "car_alpha.png",
        "test_sedan",
        seed=2026,
        tex_seed=2027,
        faces=60000,
        tex_size=2048,
        bg_mode="birefnet",
    )
    assert g_pbr["13"]["class_type"] == "LoadBackgroundRemovalModel"
    assert g_pbr["13"]["inputs"] == {"bg_removal_name": "birefnet.safetensors"}
    assert g_pbr["14"]["class_type"] == "RemoveBackground"
    assert g_pbr["14"]["inputs"] == {"bg_removal_model": ["13", 0], "image": ["1", 0], "resolution": 1024}
    assert g_pbr["15"]["class_type"] == "InvertMask"
    assert g_pbr["15"]["inputs"] == {"mask": ["14", 0]}
    assert g_pbr["12"]["class_type"] == "JoinImageWithAlpha"
    assert g_pbr["12"]["inputs"] == {"image": ["1", 0], "alpha": ["15", 0]}
    assert g_pbr["2"]["inputs"]["image"] == ["12", 0]
    assert g_pbr["2"]["inputs"]["remove_background"] is False
    assert g_pbr["2"]["inputs"]["padding"] == 32
    assert g_pbr["2"]["inputs"]["max_size"] == 1024
    assert g_pbr["10"]["class_type"] == "ImageColorToMask"
    assert g_pbr["10"]["inputs"] == {"image": ["2", 0], "color": 0}
    assert g_pbr["11"]["class_type"] == "InvertMask"
    assert g_pbr["11"]["inputs"] == {"mask": ["10", 0]}
    assert g_pbr["3"]["inputs"]["modelname"] == "microsoft/TRELLIS.2-4B"
    assert g_pbr["3"]["inputs"]["low_vram"] is True
    assert g_pbr["4"]["inputs"]["pipeline_type"] == "1024_cascade"
    assert g_pbr["4"]["inputs"]["sparse_structure_steps"] == 20
    assert g_pbr["4"]["inputs"]["shape_steps"] == 20
    assert g_pbr["4"]["inputs"]["texture_steps"] == 24
    assert g_pbr["4"]["inputs"]["max_num_tokens"] == 49152
    assert g_pbr["4"]["inputs"]["sparse_structure_resolution"] == 32
    assert g_pbr["4"]["inputs"]["hole_fill_algorithm"] == "flood_fill"
    assert g_pbr["5"]["class_type"] == "Direct3DRefineConnectedClean"
    assert g_pbr["5"]["inputs"]["foreground_mask"] == ["11", 0]
    assert g_pbr["5"]["inputs"]["steps"] == 12
    assert g_pbr["5"]["inputs"]["surface_extraction"] == "dual_contouring"
    assert g_pbr["5"]["inputs"]["model"] == "wushuang98/Direct3D-V3"
    assert g_pbr["6"]["inputs"]["only_vertices_and_faces"] is True
    assert g_pbr["7"]["inputs"]["target_face_num"] == 60000
    assert g_pbr["8"]["inputs"]["texture_steps"] == 24
    assert g_pbr["8"]["inputs"]["seed"] != g_pbr["4"]["inputs"]["seed"]
    assert g_pbr["8"]["inputs"]["texture_size"] == 2048
    assert g_pbr["9"]["inputs"]["filename_prefix"] == "AXIS3D/test_sedan_HardSurface_PBR"

    g_pbr_alpha = build_hard_surface_pbr_graph(
        "car_alpha.png",
        "test_sedan",
        seed=2026,
        tex_seed=2027,
        faces=60000,
        tex_size=2048,
        bg_mode="alpha",
    )
    assert g_pbr_alpha["12"]["class_type"] == "JoinImageWithAlpha"
    assert g_pbr_alpha["12"]["inputs"] == {"image": ["1", 0], "alpha": ["1", 1]}
    assert g_pbr_alpha["2"]["inputs"]["image"] == ["12", 0]
    assert g_pbr_alpha["2"]["inputs"]["remove_background"] is False

    # 3) Grafo retexture (sem coarse nem Direct3D, em ambos os bg_mode)
    g_retex = build_retexture_graph(
        "test_sedan_geo.glb",
        "car_alpha.png",
        "test_sedan",
        tex_seed=3030,
        faces=60000,
        tex_size=1024,
        bg_mode="birefnet",
    )
    retex_types = {node["class_type"] for node in g_retex.values()}
    assert "Trellis2MeshWithVoxelGenerator" not in retex_types
    assert "Direct3DRefineConnectedClean" not in retex_types
    assert {"Trellis2LoadMesh", "Trellis2SimplifyTrimesh", "Trellis2MeshTexturing", "Trellis2ExportMesh"} <= retex_types
    assert g_retex["13"]["class_type"] == "LoadBackgroundRemovalModel"
    assert g_retex["13"]["inputs"] == {"bg_removal_name": "birefnet.safetensors"}
    assert g_retex["14"]["class_type"] == "RemoveBackground"
    assert g_retex["14"]["inputs"] == {"bg_removal_model": ["13", 0], "image": ["1", 0], "resolution": 1024}
    assert g_retex["15"]["class_type"] == "InvertMask"
    assert g_retex["15"]["inputs"] == {"mask": ["14", 0]}
    assert g_retex["12"]["class_type"] == "JoinImageWithAlpha"
    assert g_retex["12"]["inputs"] == {"image": ["1", 0], "alpha": ["15", 0]}
    assert g_retex["2"]["inputs"]["image"] == ["12", 0]
    assert g_retex["2"]["inputs"]["remove_background"] is False
    assert g_retex["8"]["inputs"]["texture_steps"] == 24
    assert g_retex["8"]["inputs"]["seed"] == 3030
    assert g_retex["8"]["inputs"]["texture_size"] == 1024

    g_retex_alpha = build_retexture_graph(
        "test_sedan_geo.glb",
        "car_alpha.png",
        "test_sedan",
        tex_seed=3030,
        faces=60000,
        tex_size=1024,
        bg_mode="alpha",
    )
    assert g_retex_alpha["12"]["class_type"] == "JoinImageWithAlpha"
    assert g_retex_alpha["12"]["inputs"] == {"image": ["1", 0], "alpha": ["1", 1]}
    assert g_retex_alpha["2"]["inputs"]["image"] == ["12", 0]
    assert g_retex_alpha["2"]["inputs"]["remove_background"] is False

    # 4) Grafo paint-ref (Qwen-Image-Edit 2509, Apache 2.0)
    g_paint = build_paint_ref_graph("car.png", seed=2026)
    assert g_paint["4"]["inputs"]["unet_name"] == "qwen_image_edit_2509_fp8_e4m3fn.safetensors"
    assert g_paint["5"]["inputs"]["clip_name"] == "qwen_2.5_vl_7b_fp8_scaled.safetensors"
    assert g_paint["6"]["inputs"]["vae_name"] == "qwen_image_vae.safetensors"
    assert g_paint["12"]["inputs"]["steps"] == 28

    bad_paint_graph = json.loads(json.dumps(g_paint))
    bad_paint_graph["4"]["inputs"]["unet_name"] = "qwen_image_2.1.safetensors"
    try:
        validate_graph_licenses(bad_paint_graph)
    except ValueError:
        pass
    else:
        raise AssertionError("validate_graph_licenses deveria ter rejeitado qwen_image_2.1.safetensors.")

    # 5) Validação da guarda sobre grafos envenenados
    bad_graph = json.loads(json.dumps(g_pbr))
    bad_graph["3"]["inputs"]["modelname"] = "hunyuan3d/Hunyuan3D-2"
    try:
        validate_graph_licenses(bad_graph)
    except ValueError:
        pass
    else:
        raise AssertionError("validate_graph_licenses deveria ter rejeitado Hunyuan3D.")

    bad_rembg_graph = json.loads(json.dumps(g_pbr))
    bad_rembg_graph["2"]["inputs"]["remove_background"] = True
    try:
        validate_graph_licenses(bad_rembg_graph)
    except ValueError:
        pass
    else:
        raise AssertionError(
            "validate_graph_licenses deveria ter rejeitado Trellis2PreProcessImage(remove_background=True)."
        )

    # 5) Validação do JSON do workflow UI (se existir)
    workflow_ok = False
    if WORKFLOW_JSON.is_file():
        wf = json.loads(WORKFLOW_JSON.read_text(encoding="utf-8"))
        assert isinstance(wf.get("nodes"), list) and len(wf["nodes"]) >= 13
        assert isinstance(wf.get("links"), list) and len(wf["links"]) == 15
        wf_types = {n["type"] for n in wf["nodes"]}
        for required in (
            "LoadImage",
            "Trellis2PreProcessImage",
            "ImageColorToMask",
            "InvertMask",
            "Trellis2LoadModel",
            "Trellis2MeshWithVoxelGenerator",
            "Direct3DRefineConnectedClean",
            "Trellis2LoadMesh",
            "Trellis2SimplifyTrimesh",
            "Trellis2MeshTexturing",
            "Trellis2ExportMesh",
            "Note",
        ):
            assert required in wf_types, f"Node em falta no workflow JSON: {required}"
        preprocess_nodes = [n for n in wf["nodes"] if n["type"] == "Trellis2PreProcessImage"]
        assert len(preprocess_nodes) == 1 and preprocess_nodes[0]["widgets_values"][1] is False
        workflow_ok = True

    # 6) Grafos multi-vista (mv-geo e mv-retexture)
    mv_views = {
        "front": "front_pearl.png",
        "back": "back_pearl.png",
        "left": "left_pearl.png",
        "right": "right_pearl.png",
    }
    g_mv_geo = build_multiview_geo_graph(
        mv_views,
        "test_mv_sedan",
        seed=2029,
        faces=80000,
    )
    bg_loaders_geo = [n for n in g_mv_geo.values() if n["class_type"] == "LoadBackgroundRemovalModel"]
    assert len(bg_loaders_geo) == 1, "LoadBackgroundRemovalModel deve ser partilhado 1 única vez entre as 4 vistas."
    assert g_mv_geo["13"]["inputs"] == {"bg_removal_name": "birefnet.safetensors"}
    for base_id in ("100", "200", "300", "400"):
        rmbg_id = str(int(base_id) + 1)
        inv_id = str(int(base_id) + 2)
        join_id = str(int(base_id) + 3)
        pre_id = str(int(base_id) + 4)
        cmask_id = str(int(base_id) + 5)
        fg_id = str(int(base_id) + 6)
        assert g_mv_geo[rmbg_id]["inputs"]["bg_removal_model"] == ["13", 0]
        assert g_mv_geo[rmbg_id]["inputs"]["resolution"] == 1024
        assert g_mv_geo[inv_id]["inputs"] == {"mask": [rmbg_id, 0]}
        assert g_mv_geo[join_id]["inputs"] == {"image": [base_id, 0], "alpha": [inv_id, 0]}
        assert g_mv_geo[pre_id]["inputs"]["remove_background"] is False
        assert g_mv_geo[pre_id]["inputs"]["padding"] == 32
        assert g_mv_geo[pre_id]["inputs"]["max_size"] == 1024
        assert g_mv_geo[cmask_id]["inputs"] == {"image": [pre_id, 0], "color": 0}
        assert g_mv_geo[fg_id]["inputs"] == {"mask": [cmask_id, 0]}
    assert g_mv_geo["3"]["inputs"]["modelname"] == "microsoft/TRELLIS.2-4B"
    assert g_mv_geo["3"]["inputs"]["low_vram"] is True
    assert g_mv_geo["3"]["inputs"]["keep_models_loaded"] is False
    assert g_mv_geo["4"]["class_type"] == "Trellis2MeshWithVoxelMultiViewGenerator"
    assert g_mv_geo["4"]["inputs"]["pipeline_type"] == "1024_cascade"
    assert g_mv_geo["4"]["inputs"]["sparse_structure_steps"] == 20
    assert g_mv_geo["4"]["inputs"]["shape_steps"] == 20
    assert g_mv_geo["4"]["inputs"]["generate_texture_slat"] is False
    assert g_mv_geo["4"]["inputs"]["front_axis"] == "z"
    assert g_mv_geo["4"]["inputs"]["use_tiled_decoder"] is True
    assert g_mv_geo["4"]["inputs"]["fill_holes"] is True
    assert g_mv_geo["4"]["inputs"]["hole_fill_algorithm"] == "flood_fill"
    assert g_mv_geo["4"]["inputs"]["keep_only_shell"] is True
    assert g_mv_geo["4"]["inputs"]["front_image"] == ["104", 0]
    assert g_mv_geo["4"]["inputs"]["back_image"] == ["204", 0]
    assert g_mv_geo["4"]["inputs"]["left_image"] == ["304", 0]
    assert g_mv_geo["4"]["inputs"]["right_image"] == ["404", 0]
    assert g_mv_geo["5"]["class_type"] == "Direct3DRefineMultiviewClean"
    assert g_mv_geo["5"]["inputs"]["resolution"] == 1024
    assert g_mv_geo["5"]["inputs"]["steps"] == 12
    assert g_mv_geo["5"]["inputs"]["guidance"] == 4.0
    assert g_mv_geo["5"]["inputs"]["max_tokens"] == 80000
    assert g_mv_geo["5"]["inputs"]["token_fit"] == "shrink_to_fit"
    assert g_mv_geo["5"]["inputs"]["model"] == "wushuang98/Direct3D-V3"
    assert g_mv_geo["5"]["inputs"]["dtype"] == "fp16"
    assert g_mv_geo["5"]["inputs"]["offline"] is True
    assert g_mv_geo["5"]["inputs"]["use_alpha"] is True
    assert g_mv_geo["5"]["inputs"]["stage_mode"] == "single_stage"
    assert g_mv_geo["5"]["inputs"]["accel_mode"] == "lossless"
    assert g_mv_geo["5"]["inputs"]["surface_extraction"] == "dual_contouring"
    assert g_mv_geo["5"]["inputs"]["multiview_mode"] == "facing"
    assert g_mv_geo["5"]["inputs"]["multiview_speed"] == "quality"
    assert g_mv_geo["5"]["inputs"]["image"] == ["104", 0]
    assert g_mv_geo["5"]["inputs"]["foreground_mask"] == ["106", 0]
    assert g_mv_geo["5"]["inputs"]["back_image"] == ["204", 0]
    assert g_mv_geo["5"]["inputs"]["back_mask"] == ["206", 0]
    assert g_mv_geo["5"]["inputs"]["left_image"] == ["304", 0]
    assert g_mv_geo["5"]["inputs"]["left_mask"] == ["306", 0]
    assert g_mv_geo["5"]["inputs"]["right_image"] == ["404", 0]
    assert g_mv_geo["5"]["inputs"]["right_mask"] == ["406", 0]
    assert g_mv_geo["6"]["class_type"] == "Trellis2LoadMesh"
    assert g_mv_geo["6"]["inputs"] == {"glb_path": ["5", 1], "only_vertices_and_faces": True}
    assert g_mv_geo["7"]["class_type"] == "Trellis2SimplifyTrimesh"
    assert g_mv_geo["7"]["inputs"] == {"trimesh": ["6", 0], "target_face_num": 80000, "method": "Cumesh"}
    assert g_mv_geo["9"]["class_type"] == "Trellis2ExportMesh"
    assert g_mv_geo["9"]["inputs"]["trimesh"] == ["7", 0]
    assert g_mv_geo["9"]["inputs"]["file_format"] == "glb"

    g_mv_retex = build_multiview_retexture_graph(
        "test_mv_sedan_geo_sym.glb",
        mv_views,
        "test_mv_sedan",
        tex_seed=2029,
        faces=80000,
        tex_size=2048,
        tex_res=1024,
        tex_steps=24,
        front_axis="z",
    )
    bg_loaders_retex = [n for n in g_mv_retex.values() if n["class_type"] == "LoadBackgroundRemovalModel"]
    assert len(bg_loaders_retex) == 1, "LoadBackgroundRemovalModel deve ser partilhado 1 única vez entre as 4 vistas."
    mv_retex_types = {n["class_type"] for n in g_mv_retex.values()}
    assert "Trellis2MeshWithVoxelMultiViewGenerator" not in mv_retex_types
    assert "Direct3DRefineMultiviewClean" not in mv_retex_types
    assert "ImageColorToMask" not in mv_retex_types
    assert {"Trellis2LoadMesh", "Trellis2SimplifyTrimesh", "Trellis2MeshTexturingMultiView", "Trellis2ExportMesh"} <= mv_retex_types
    assert g_mv_retex["8"]["inputs"]["front_image"] == ["104", 0]
    assert g_mv_retex["8"]["inputs"]["back_image"] == ["204", 0]
    assert g_mv_retex["8"]["inputs"]["left_image"] == ["304", 0]
    assert g_mv_retex["8"]["inputs"]["right_image"] == ["404", 0]
    assert g_mv_retex["8"]["inputs"]["seed"] == 2029
    assert g_mv_retex["8"]["inputs"]["texture_steps"] == 24
    assert g_mv_retex["8"]["inputs"]["resolution"] == 1024
    assert g_mv_retex["8"]["inputs"]["texture_size"] == 2048
    assert g_mv_retex["8"]["inputs"]["texture_alpha_mode"] == "OPAQUE"
    assert g_mv_retex["8"]["inputs"]["front_axis"] == "z"
    assert g_mv_retex["8"]["inputs"]["blend_temperature"] == 1.0
    assert g_mv_retex["8"]["inputs"]["sampler"] == "euler"
    assert g_mv_retex["8"]["inputs"]["inpainting"] == "telea"
    assert g_mv_retex["9"]["inputs"]["trimesh"] == ["8", 0]
    assert g_mv_retex["9"]["inputs"]["file_format"] == "glb"

    # 7) Grafos Direct3D-V3 1.1 nativos (guarda coarse_mesh=None, birefnet 1536, alpha 1024 + denoise)
    try:
        build_direct3d_v11_multiview_graph(
            mv_views,
            "test_v11_blocked",
            coarse_mesh=None,
            seed=2029,
            max_res=1536,
        )
    except ValueError as exc:
        assert "flow_euler" in str(exc) or "Trellis2MeshWithVoxelMultiViewGenerator" in str(exc)
    else:
        raise AssertionError("build_direct3d_v11_multiview_graph deveria bloquear coarse_mesh=None com ValueError.")

    g_v11_1536 = build_direct3d_v11_multiview_graph(
        mv_views,
        "test_v11_sedan",
        coarse_mesh="sedan_v11_geo_sym.glb",
        seed=2029,
        max_res=1536,
        denoise=0.75,
        mask_mode="birefnet",
    )
    bg_loaders_v11 = [n for n in g_v11_1536.values() if n["class_type"] == "LoadBackgroundRemovalModel"]
    assert len(bg_loaders_v11) == 1, "LoadBackgroundRemovalModel deve ser partilhado 1 única vez."
    assert g_v11_1536["13"]["inputs"] == {"bg_removal_name": "birefnet.safetensors"}
    assert g_v11_1536["14"]["class_type"] == "CLIPVisionLoader"
    assert g_v11_1536["14"]["inputs"] == {"clip_name": "dino_v3_vit_h_bf16.safetensors"}
    assert all(n["class_type"] != "InvertMask" for n in g_v11_1536.values()), (
        "RemoveBackground já devolve foreground=1.0; Direct3DV3Conditioning não deve levar InvertMask."
    )
    assert all(n["class_type"] != "Trellis2MeshWithVoxelMultiViewGenerator" for n in g_v11_1536.values())
    assert g_v11_1536["6"]["class_type"] == "Trellis2LoadMesh"
    assert g_v11_1536["6"]["inputs"] == {"glb_path": "sedan_v11_geo_sym.glb", "only_vertices_and_faces": True}
    assert g_v11_1536["7"]["class_type"] == "Trellis2ExportMesh"
    assert g_v11_1536["7"]["inputs"]["trimesh"] == ["6", 0]
    assert g_v11_1536["7"]["inputs"]["file_format"] == "glb"
    assert g_v11_1536["8"]["class_type"] == "Get3DComponents"
    assert g_v11_1536["8"]["inputs"] == {"model_3d": ["7", 2]}
    assert g_v11_1536["20"]["class_type"] == "Direct3DV3Conditioning"
    assert g_v11_1536["20"]["inputs"] == {
        "clip_vision": ["14", 0],
        "resolution": "512",
        "mesh": ["8", 0],
        "front_image": ["100", 0],
        "front_mask": ["101", 0],
        "back_image": ["200", 0],
        "back_mask": ["201", 0],
        "left_image": ["300", 0],
        "left_mask": ["301", 0],
        "right_image": ["400", 0],
        "right_mask": ["401", 0],
    }
    assert g_v11_1536["21"]["inputs"]["unet_name"] == "direct3d_v3_1.1_512_int8_convrot.safetensors"
    assert g_v11_1536["22"]["inputs"]["steps"] == 16
    assert g_v11_1536["22"]["inputs"]["cfg"] == 4.0
    assert g_v11_1536["22"]["inputs"]["denoise"] == 0.75
    assert g_v11_1536["22"]["inputs"]["sampler_name"] == "euler"
    assert g_v11_1536["22"]["inputs"]["scheduler"] == "simple"
    assert g_v11_1536["22"]["inputs"]["seed"] == 2029
    assert g_v11_1536["30"]["class_type"] == "Direct3DV3UpsampleStage"
    assert g_v11_1536["30"]["inputs"] == {"positive": ["20", 0], "samples": ["22", 0], "resolution": "1024"}
    assert g_v11_1536["31"]["inputs"]["unet_name"] == "direct3d_v3_1.1_1024_int8_convrot.safetensors"
    assert g_v11_1536["32"]["inputs"]["denoise"] == 0.75
    assert g_v11_1536["40"]["class_type"] == "Direct3DV3UpsampleStage"
    assert g_v11_1536["40"]["inputs"] == {"positive": ["30", 0], "samples": ["32", 0], "resolution": "1536"}
    assert g_v11_1536["41"]["inputs"]["unet_name"] == "direct3d_v3_1.1_1536_int8_convrot.safetensors"
    assert g_v11_1536["42"]["inputs"]["denoise"] == 0.75
    assert g_v11_1536["50"]["class_type"] == "Direct3DV3Decode"
    assert g_v11_1536["50"]["inputs"] == {"samples": ["42", 0]}
    assert g_v11_1536["51"]["class_type"] == "SaveGLB"
    assert g_v11_1536["51"]["inputs"] == {"mesh": ["50", 0], "filename_prefix": "AXIS3D/test_v11_sedan_D3DV3_1_1"}

    g_v11_alpha = build_direct3d_v11_multiview_graph(
        mv_views,
        "test_v11_alpha",
        coarse_mesh="sedan_hull.glb",
        seed=2029,
        max_res=1024,
        denoise=0.6,
        mask_mode="alpha",
    )
    assert "40" not in g_v11_alpha and "41" not in g_v11_alpha and "42" not in g_v11_alpha
    assert "13" not in g_v11_alpha
    assert all(n["class_type"] != "RemoveBackground" for n in g_v11_alpha.values())
    for base_id in ("100", "200", "300", "400"):
        mask_id = str(int(base_id) + 1)
        assert g_v11_alpha[mask_id]["class_type"] == "InvertMask"
        assert g_v11_alpha[mask_id]["inputs"] == {"mask": [base_id, 1]}
    assert g_v11_alpha["22"]["inputs"]["denoise"] == 0.6
    assert g_v11_alpha["32"]["inputs"]["denoise"] == 0.6
    assert g_v11_alpha["50"]["inputs"] == {"samples": ["32", 0]}

    # 8) Grafos nativos ComfyUI 0.49: render-views e bake-views
    g_rv = build_render_views_graph("sedan_pbr.glb", "test_rv", width=1024, height=1024, background="#7E838C")
    assert g_rv["1"]["inputs"] == {"glb_path": "sedan_pbr.glb", "only_vertices_and_faces": False}
    assert g_rv["2"]["inputs"]["file_format"] == "glb"
    assert g_rv["3"]["inputs"] == {"model_3d": ["2", 2]}
    assert g_rv["4"]["class_type"] == "CreateCameraOrbit"
    assert g_rv["4"]["inputs"] == {
        "camera_info": ["3", 0],
        "count": 4,
        "yaw": 360.0,
        "pitch": 0.0,
        "poles": "none",
        "start_yaw": 0.0,
        "start_pitch": 0.0,
    }
    assert g_rv["5"]["class_type"] == "RenderMesh"
    assert g_rv["5"]["inputs"] == {
        "mesh": ["3", 0],
        "mode": "texture",
        "width": 1024,
        "height": 1024,
        "background": "#7E838C",
        "camera_info": ["4", 0],
    }
    assert g_rv["6"]["class_type"] == "SaveImage"
    assert g_rv["6"]["inputs"]["images"] == ["5", 0]
    assert g_rv["7"]["class_type"] == "MaskToImage"
    assert g_rv["7"]["inputs"] == {"mask": ["5", 1]}
    assert g_rv["8"]["class_type"] == "SaveImage"
    assert g_rv["8"]["inputs"]["images"] == ["7", 0]

    g_bv = build_bake_views_graph(
        "sedan_pbr.glb",
        {"front": "f.png", "left": "l.png", "back": "b.png", "right": "r.png"},
        "test_bv",
        resolution=2048,
        blend_exponent=4.0,
        fill_unseen=False,
    )
    assert g_bv["1"]["inputs"] == {"glb_path": "sedan_pbr.glb", "only_vertices_and_faces": False}
    assert g_bv["4"]["inputs"] == g_rv["4"]["inputs"]
    assert g_bv["10"]["inputs"] == {"image": "f.png"}
    assert g_bv["11"]["inputs"] == {"image": "l.png"}
    assert g_bv["12"]["inputs"] == {"image": "b.png"}
    assert g_bv["13"]["inputs"] == {"image": "r.png"}
    assert g_bv["20"]["inputs"] == {"image1": ["10", 0], "image2": ["11", 0]}
    assert g_bv["21"]["inputs"] == {"image1": ["20", 0], "image2": ["12", 0]}
    assert g_bv["22"]["inputs"] == {"image1": ["21", 0], "image2": ["13", 0]}
    assert g_bv["30"]["class_type"] == "BakeTextureFromViews"
    assert g_bv["30"]["inputs"] == {
        "mesh": ["3", 0],
        "images": ["22", 0],
        "camera_info": ["4", 0],
        "resolution": 2048,
        "blend_exponent": 4.0,
        "fill_unseen": False,
    }
    assert g_bv["31"]["class_type"] == "ApplyTextureToMesh"
    assert g_bv["31"]["inputs"] == {"mesh": ["3", 0], "base_color": ["30", 0]}
    assert g_bv["32"]["class_type"] == "SaveGLB"
    assert g_bv["32"]["inputs"]["mesh"] == ["31", 0]

    bad_v11 = json.loads(json.dumps(g_v11_1536))
    bad_v11["21"]["inputs"]["unet_name"] = "rmbg_2.0_fake.safetensors"
    try:
        validate_graph_licenses(bad_v11)
    except ValueError:
        pass
    else:
        raise AssertionError("validate_graph_licenses deveria ter rejeitado rmbg_2.0_fake.safetensors em mv-geo-v11.")

    pl, _, _ = build_gate0_prompts("suv")
    g_gate0_left = build_qwen_2511_edit_graph(pl, image1="concept.png", prefix="AXIS3D/test_left")
    assert g_gate0_left["1"]["inputs"]["unet_name"] == QWEN_EDIT_2511_UNET
    g_gate0_front = build_qwen_2511_edit_graph(pl, image1="concept.png", image2="left.png", prefix="AXIS3D/test_front")
    assert g_gate0_front["7"]["class_type"] == "LoadImage"

    print(
        json.dumps(
            {
                "ok": True,
                "self_test": "passed",
                "forbidden_rejected": len(forbidden_samples),
                "allowed_accepted": len(allowed_samples),
                "body_types_tested": len(BODY_TYPES),
                "graphs_validated": [
                    "concept",
                    "paint-ref",
                    "views-gate0",
                    "to3d-pbr",
                    "retexture",
                    "mv-geo",
                    "mv-geo-v11",
                    "mv-retexture",
                    "render-views",
                    "bake-views",
                ],
                "workflow_json_ok": workflow_ok,
            },
            indent=2,
            ensure_ascii=False,
        )
    )


def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(description="Pipeline hard-surface PBR para carros (ComfyUI offline/local).")
    p.add_argument("--self-test", action="store_true", help="Valida os 3 grafos e a guarda de licenças sem abrir rede.")
    sub = p.add_subparsers(dest="cmd")

    c = sub.add_parser("concept", help="Gera conceito neutro em estúdio via Z-Image-Turbo (Apache 2.0).")
    c.add_argument("--body", choices=BODY_TYPES, default="sedan")
    c.add_argument("--view", default="front three-quarter view")
    c.add_argument("--prompt", default=None)
    c.add_argument("--out", default=".cache/car3d_pbr/concept.png")
    c.add_argument("--width", type=int, default=1024)
    c.add_argument("--height", type=int, default=768)
    c.add_argument("--steps", type=int, default=8)
    c.add_argument("--seed", type=int, default=None)
    c.add_argument("--dry-run-graph", action="store_true", help="Imprime o grafo JSON validado sem abrir rede.")

    pr = sub.add_parser("paint-ref", help="Repinta materiais de referência sobre imagem de argila via Qwen-Image-Edit 2509 (Apache 2.0).")
    pr.add_argument("--image", required=True)
    pr.add_argument("--out", default=".cache/car3d_pbr/paint_ref.png")
    pr.add_argument("--prompt", default=None)
    pr.add_argument("--negative", default=None)
    pr.add_argument("--steps", type=int, default=28)
    pr.add_argument("--cfg", type=float, default=4.0)
    pr.add_argument("--seed", type=int, default=None)
    pr.add_argument("--dry-run-graph", action="store_true", help="Imprime o grafo JSON validado sem abrir rede.")

    vg = sub.add_parser(
        "views-gate0",
        help="Deriva vistas ortográficas (perfil, frente, traseira) via Qwen-Image-Edit-2511 Lightning (Apache 2.0).",
    )
    vg.add_argument("--concept", required=True, help="PNG 3/4 escolhido (carro.png ou conceito).")
    vg.add_argument("--out-dir", required=True)
    vg.add_argument("--prefix", default="car", help="Prefixo dos ficheiros *_left_raw.png etc.")
    vg.add_argument("--body", choices=BODY_TYPES, default="suv")
    vg.add_argument("--width", type=int, default=1024)
    vg.add_argument("--height", type=int, default=768)
    vg.add_argument("--seed", type=int, default=None)
    vg.add_argument("--run-step-dir", default=None, help="Pasta onde gravar run.json deste passo.")
    vg.add_argument("--dry-run-graph", action="store_true", help="Valida grafos e grava run.json sem GPU.")

    t = sub.add_parser("to3d-pbr", help="Gera malha refinada Direct3D-V3 + textura PBR.")
    t.add_argument("--image", required=True)
    t.add_argument("--name", default="car_pbr")
    t.add_argument("--out-dir", default=".cache/car3d_pbr")
    t.add_argument("--faces", type=int, default=60000)
    t.add_argument("--tex-size", type=int, choices=[1024, 2048], default=2048)
    t.add_argument("--tex-res", type=int, choices=[512, 1024, 1536, 2048], default=1024)
    t.add_argument("--coarse-steps", type=int, default=20)
    t.add_argument("--refine-steps", type=int, default=12)
    t.add_argument("--tex-steps", type=int, default=24)
    t.add_argument("--padding", type=int, default=32)
    t.add_argument("--preprocess-res", type=int, default=1024)
    t.add_argument("--seed", type=int, default=None)
    t.add_argument("--tex-seed", type=int, default=None)
    t.add_argument(
        "--bg-mode",
        choices=["birefnet", "alpha"],
        default="birefnet",
        help="Preparação de fundo/alpha: birefnet (BiRefNet MIT via LoadBackgroundRemovalModel + RemoveBackground + InvertMask + JoinImageWithAlpha) ou alpha (canal alpha já existente via JoinImageWithAlpha).",
    )
    t.add_argument("--birefnet-model", default="birefnet.safetensors")
    t.add_argument("--blender", "--post", dest="post", action="store_true", default=True, help="Executa pós-processamento Blender (ativo por defeito).")
    t.add_argument("--no-post", dest="post", action="store_false", help="Salta o pós-processamento Blender.")
    t.add_argument("--blender-exe", default=str(BLENDER_EXE_DEFAULT))
    t.add_argument("--length-mm", type=float, default=0)
    t.add_argument("--width-mm", type=float, default=0)
    t.add_argument("--height-mm", type=float, default=0)
    t.add_argument("--smooth-iters", type=int, default=2)
    t.add_argument("--drop-small", type=float, default=0.01)
    t.add_argument("--dry-run-graph", action="store_true", help="Imprime o grafo JSON validado sem abrir rede.")

    r = sub.add_parser("retexture", help="Re-texturiza um GLB existente mantendo a geometria.")
    r.add_argument("--mesh", required=True)
    r.add_argument("--image", required=True)
    r.add_argument("--name", default="car_retex")
    r.add_argument("--out-dir", default=".cache/car3d_pbr")
    r.add_argument("--faces", type=int, default=60000)
    r.add_argument("--tex-size", type=int, choices=[1024, 2048], default=2048)
    r.add_argument("--tex-res", type=int, choices=[512, 1024, 1536, 2048], default=1024)
    r.add_argument("--tex-steps", type=int, default=24)
    r.add_argument("--padding", type=int, default=32)
    r.add_argument("--preprocess-res", type=int, default=1024)
    r.add_argument("--tex-seed", type=int, default=None)
    r.add_argument(
        "--bg-mode",
        choices=["birefnet", "alpha"],
        default="birefnet",
        help="Preparação de fundo/alpha: birefnet (BiRefNet MIT via LoadBackgroundRemovalModel + RemoveBackground + InvertMask + JoinImageWithAlpha) ou alpha (canal alpha já existente via JoinImageWithAlpha).",
    )
    r.add_argument("--birefnet-model", default="birefnet.safetensors")
    r.add_argument("--blender", "--post", dest="post", action="store_true", default=True, help="Executa pós-processamento Blender (ativo por defeito).")
    r.add_argument("--no-post", dest="post", action="store_false", help="Salta o pós-processamento Blender.")
    r.add_argument("--blender-exe", default=str(BLENDER_EXE_DEFAULT))
    r.add_argument("--length-mm", type=float, default=0)
    r.add_argument("--width-mm", type=float, default=0)
    r.add_argument("--height-mm", type=float, default=0)
    r.add_argument("--smooth-iters", type=int, default=2)
    r.add_argument("--drop-small", type=float, default=0.01)
    r.add_argument("--dry-run-graph", action="store_true", help="Imprime o grafo JSON validado sem abrir rede.")

    mg = sub.add_parser("mv-geo", help="Gera geometria multi-vista via TRELLIS.2 MV + Direct3D-V3 MV.")
    mg.add_argument("--front", required=True)
    mg.add_argument("--back", default=None)
    mg.add_argument("--left", default=None)
    mg.add_argument("--right", default=None)
    mg.add_argument("--name", default="car_mv")
    mg.add_argument("--out-dir", default=".cache/car3d_pbr")
    mg.add_argument("--faces", type=int, default=80000)
    mg.add_argument("--coarse-steps", type=int, default=20)
    mg.add_argument("--refine-steps", type=int, default=12)
    mg.add_argument("--max-tokens", type=int, default=80000)
    mg.add_argument("--multiview-mode", choices=["facing", "visible", "blend", "average"], default="facing")
    mg.add_argument("--multiview-speed", choices=["quality", "fast"], default="quality")
    mg.add_argument("--front-axis", choices=["z", "x"], default="z")
    mg.add_argument("--padding", type=int, default=32)
    mg.add_argument("--preprocess-res", type=int, default=1024)
    mg.add_argument("--seed", type=int, default=2029)
    mg.add_argument("--birefnet-model", default="birefnet.safetensors")
    mg.add_argument("--dry-run-graph", action="store_true", help="Imprime o grafo JSON validado sem abrir rede.")

    mg11 = sub.add_parser("mv-geo-v11", help="Gera geometria multi-vista nativa Direct3D-V3 1.1 (cascata 512->1024->1536).")
    mg11.add_argument("--front", required=True)
    mg11.add_argument("--back", default=None)
    mg11.add_argument("--left", default=None)
    mg11.add_argument("--right", default=None)
    mg11.add_argument("--coarse-mesh", default=None, help="GLB coarse já endireitado a reutilizar via Trellis2LoadMesh -> Trellis2ExportMesh -> Get3DComponents.")
    mg11.add_argument("--name", default="car_mv_v11")
    mg11.add_argument("--out-dir", default=".cache/car3d_pbr")
    mg11.add_argument("--max-res", type=int, choices=[1024, 1536], default=1536)
    mg11.add_argument("--steps", type=int, default=16)
    mg11.add_argument("--cfg", type=float, default=4.0)
    mg11.add_argument("--denoise", type=float, default=0.65, help="Denoise aplicado aos KSamplers 512/1024/1536 (default 0.65; <1.0 refina o SDF da coarse_mesh evitando furos 8^3).")
    mg11.add_argument(
        "--mask-mode",
        choices=["birefnet", "alpha"],
        default="birefnet",
        help="Origem da máscara: birefnet (RemoveBackground MIT) ou alpha (LoadImage slot 1 + InvertMask).",
    )
    mg11.add_argument("--coarse-steps", type=int, default=20)
    mg11.add_argument("--front-axis", choices=["z", "x"], default="z")
    mg11.add_argument("--padding", type=int, default=32)
    mg11.add_argument("--preprocess-res", type=int, default=1024)
    mg11.add_argument("--seed", type=int, default=2029)
    mg11.add_argument("--birefnet-model", default="birefnet.safetensors")
    mg11.add_argument("--clip-vision-model", default="dino_v3_vit_h_bf16.safetensors")
    mg11.add_argument("--unet-512", default="direct3d_v3_1.1_512_int8_convrot.safetensors")
    mg11.add_argument("--unet-1024", default="direct3d_v3_1.1_1024_int8_convrot.safetensors")
    mg11.add_argument("--unet-1536", default="direct3d_v3_1.1_1536_int8_convrot.safetensors")
    mg11.add_argument("--dry-run-graph", action="store_true", help="Imprime o grafo JSON validado sem abrir rede.")

    mr = sub.add_parser("mv-retexture", help="Re-texturiza um GLB existente com múltiplas vistas.")
    mr.add_argument("--mesh", required=True)
    mr.add_argument("--front", required=True)
    mr.add_argument("--back", default=None)
    mr.add_argument("--left", default=None)
    mr.add_argument("--right", default=None)
    mr.add_argument("--name", default="car_mv")
    mr.add_argument("--out-dir", default=".cache/car3d_pbr")
    mr.add_argument("--faces", type=int, default=80000)
    mr.add_argument("--tex-size", type=int, choices=[1024, 2048], default=2048)
    mr.add_argument("--tex-res", type=int, choices=[512, 1024, 1536, 2048], default=1024)
    mr.add_argument("--tex-steps", type=int, default=24)
    mr.add_argument("--front-axis", choices=["z", "x"], default="z")
    mr.add_argument("--blend-temperature", type=float, default=1.0)
    mr.add_argument("--padding", type=int, default=32)
    mr.add_argument("--preprocess-res", type=int, default=1024)
    mr.add_argument("--tex-seed", type=int, default=2029)
    mr.add_argument("--birefnet-model", default="birefnet.safetensors")
    mr.add_argument("--dry-run-graph", action="store_true", help="Imprime o grafo JSON validado sem abrir rede.")

    rv = sub.add_parser("render-views", help="Renderiza 4 vistas (front, left, back, right) + máscaras via CreateCameraOrbit + RenderMesh.")
    rv.add_argument("--mesh", required=True)
    rv.add_argument("--name", default="car_views")
    rv.add_argument("--out-dir", required=True)
    rv.add_argument("--width", type=int, default=1024)
    rv.add_argument("--height", type=int, default=1024)
    rv.add_argument("--background", default="#7E838C")
    rv.add_argument("--dry-run-graph", action="store_true", help="Imprime o grafo JSON validado sem abrir rede.")

    bv = sub.add_parser("bake-views", help="Reprojeta 4 vistas (front, left, back, right) na UV do GLB via BakeTextureFromViews + ApplyTextureToMesh.")
    bv.add_argument("--mesh", required=True)
    bv.add_argument("--front", required=True)
    bv.add_argument("--left", required=True)
    bv.add_argument("--back", required=True)
    bv.add_argument("--right", required=True)
    bv.add_argument("--name", default="car_baked")
    bv.add_argument("--out-dir", default=".cache/car3d_pbr")
    bv.add_argument("--out", default=None)
    bv.add_argument("--resolution", type=int, default=2048)
    bv.add_argument("--blend-exponent", type=float, default=4.0)
    bv.add_argument("--fill-unseen", action="store_true", default=False)
    bv.add_argument("--dry-run-graph", action="store_true", help="Imprime o grafo JSON validado sem abrir rede.")

    return p


def main() -> None:
    parser = build_parser()
    args = parser.parse_args()
    if args.self_test:
        run_self_test()
        return
    if args.cmd == "concept":
        cmd_concept(args)
        return
    if args.cmd == "paint-ref":
        cmd_paint_ref(args)
        return
    if args.cmd == "views-gate0":
        cmd_views_gate0(args)
        return
    if args.cmd == "to3d-pbr":
        cmd_to3d_pbr(args)
        return
    if args.cmd == "retexture":
        cmd_retexture(args)
        return
    if args.cmd == "mv-geo":
        cmd_mv_geo(args)
        return
    if args.cmd == "mv-geo-v11":
        cmd_mv_geo_v11(args)
        return
    if args.cmd == "mv-retexture":
        cmd_mv_retexture(args)
        return
    if args.cmd == "render-views":
        cmd_render_views(args)
        return
    if args.cmd == "bake-views":
        cmd_bake_views(args)
        return
    parser.error(
        "usa --self-test ou um subcomando: concept, paint-ref, views-gate0, to3d-pbr, retexture, "
        "mv-geo, mv-geo-v11, mv-retexture, render-views, bake-views"
    )


if __name__ == "__main__":
    main()
