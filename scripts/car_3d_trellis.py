"""TRELLIS.2 para carros, com resolução e sparse structure controlados neste projeto.

Não altera D:\\codex\\export\\tools. O ComfyUI continua em http://127.0.0.1:8188.
"""
from __future__ import annotations

import argparse
import json
import mimetypes
import os
import random
import shutil
import subprocess
import time
import urllib.parse
import urllib.request
import uuid
from contextlib import contextmanager
from pathlib import Path

COMFY_URL = os.environ.get("COMFYUI_URL", "http://127.0.0.1:8188").rstrip("/")
COMFY_OUTPUT_DIR = Path(os.environ.get(
    "COMFYUI_OUTPUT_DIR",
    r"C:\Ai\ComfyUI-Easy-Install-Windows\ComfyUI-Easy-Install\ComfyUI\output",
))
ROOT = Path(__file__).resolve().parents[1]
GPU_LOCK = ROOT / ".cache" / "locks" / "comfy-gpu.lock"


def _http_json(method: str, path: str, payload: dict | None = None) -> dict:
    data = None if payload is None else json.dumps(payload).encode("utf-8")
    headers = {"Content-Type": "application/json"} if data is not None else {}
    req = urllib.request.Request(COMFY_URL + path, data=data, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=30) as resp:
        return json.loads(resp.read().decode("utf-8"))


def _upload_image(image_path: Path) -> str:
    boundary = f"----ComparadorBoundary{uuid.uuid4().hex}"
    mime = mimetypes.guess_type(str(image_path))[0] or "image/png"
    raw = image_path.read_bytes()
    body = b"".join(
        [
            f"--{boundary}\r\n"
            f'Content-Disposition: form-data; name="image"; filename="{image_path.name}"\r\n'
            f"Content-Type: {mime}\r\n\r\n".encode("utf-8"),
            raw,
            f"\r\n--{boundary}\r\n"
            f'Content-Disposition: form-data; name="overwrite"\r\n\r\ntrue\r\n'
            f"--{boundary}--\r\n".encode("utf-8"),
        ]
    )
    req = urllib.request.Request(
        COMFY_URL + "/upload/image",
        data=body,
        headers={"Content-Type": f"multipart/form-data; boundary={boundary}"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        return json.loads(resp.read().decode("utf-8"))["name"]


def _unity_editor_running() -> bool:
    if os.name != "nt":
        return False
    result = subprocess.run(
        ["tasklist", "/FI", "IMAGENAME eq Unity.exe", "/FO", "CSV", "/NH"],
        capture_output=True,
        text=True,
        check=False,
    )
    return "Unity.exe" in (result.stdout or "")


def _queue_busy() -> bool:
    queue = _http_json("GET", "/queue")
    return bool(queue.get("queue_running") or queue.get("queue_pending"))


def _wait_for_idle_queue(timeout_sec: float = 1800.0) -> None:
    deadline = time.time() + timeout_sec
    announced = False
    while time.time() < deadline:
        if not _queue_busy():
            return
        if not announced:
            print("ComfyUI ocupado: Qwen/Z-Image e TRELLIS correm em série, à espera da fila.", flush=True)
            announced = True
        time.sleep(2.0)
    raise TimeoutError("ComfyUI continua ocupado; Qwen e TRELLIS não podem correr em paralelo.")


def _free_vram() -> None:
    try:
        req = urllib.request.Request(
            COMFY_URL + "/free",
            data=json.dumps({"unload_models": True, "free_memory": True}).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=30) as resp:
            resp.read()
    except Exception as error:
        print(f"Aviso: não foi possível libertar a VRAM do ComfyUI ({error}).", flush=True)


def _pid_alive(pid: int) -> bool:
    if pid <= 0:
        return False
    if os.name == "nt":
        result = subprocess.run(
            ["tasklist", "/FI", f"PID eq {pid}", "/FO", "CSV", "/NH"],
            capture_output=True,
            text=True,
            check=False,
        )
        return str(pid) in (result.stdout or "")
    try:
        os.kill(pid, 0)
        return True
    except OSError:
        return False


@contextmanager
def exclusive_gpu_job():
    """Uma só tarefa GPU de cada vez: Qwen/Z-Image, TRELLIS e o editor Unity não partilham a 3060."""
    if _unity_editor_running():
        if os.environ.get("COMPARADOR_ALLOW_UNITY") == "1":
            print(
                "Aviso: o Unity está aberto; Qwen/TRELLIS vão correr na mesma porque COMPARADOR_ALLOW_UNITY=1.",
                flush=True,
            )
        else:
            raise SystemExit("Fecha o Unity antes de correr Qwen ou TRELLIS: a RTX 3060 não aguenta os dois.")
    GPU_LOCK.parent.mkdir(parents=True, exist_ok=True)
    deadline = time.time() + 1800.0
    while GPU_LOCK.exists():
        try:
            existing = json.loads(GPU_LOCK.read_text(encoding="utf-8"))
        except Exception:
            existing = {}
        pid = int(existing.get("pid") or 0)
        if pid and pid != os.getpid() and _pid_alive(pid):
            if time.time() >= deadline:
                raise TimeoutError(f"Outra tarefa GPU ainda está ativa (PID {pid}).")
            print(f"À espera da tarefa GPU em curso (PID {pid}).", flush=True)
            time.sleep(2.0)
            continue
        break
    GPU_LOCK.write_text(json.dumps({"pid": os.getpid(), "at": time.time()}), encoding="utf-8")
    try:
        _wait_for_idle_queue()
        yield
    finally:
        _free_vram()
        try:
            current = json.loads(GPU_LOCK.read_text(encoding="utf-8"))
        except Exception:
            current = {}
        if current.get("pid") == os.getpid():
            GPU_LOCK.unlink(missing_ok=True)


def _queue_and_wait(prompt_graph: dict, timeout_sec: float = 1200.0) -> dict:
    queued = _http_json("POST", "/prompt", {"prompt": prompt_graph, "client_id": uuid.uuid4().hex})
    if queued.get("node_errors"):
        raise RuntimeError(json.dumps(queued["node_errors"], indent=2))
    prompt_id = queued["prompt_id"]
    deadline = time.time() + timeout_sec
    while time.time() < deadline:
        history = _http_json("GET", f"/history/{prompt_id}")
        entry = history.get(prompt_id)
        if entry:
            status = entry.get("status", {})
            if status.get("status_str") == "error":
                raise RuntimeError(f"ComfyUI execution failed: {json.dumps(status, indent=2)}")
            if entry.get("outputs") or status.get("completed"):
                return entry
        time.sleep(1.5)
    raise TimeoutError(f"ComfyUI prompt {prompt_id} timed out after {timeout_sec}s")


def build_car_trellis_graph(
    uploaded_name: str,
    asset_name: str,
    target_faces: int,
    pipeline_type: str,
    seed: int,
    sparse_resolution: int,
) -> dict:
    graph = {
        "1": {
            "class_type": "Trellis2LoadModel_GGUF",
            "inputs": {
                "modelname": "TRELLIS.2-4B",
                "model_format": "GGUF Q4_K_M",
                "backend": "flash_attn",
                "device": "cuda",
                "low_vram": True,
                "keep_models_loaded": True,
            },
        },
        "2": {"class_type": "Trellis2LoadImageWithTransparency_GGUF", "inputs": {"image": uploaded_name}},
        "3": {
            "class_type": "Trellis2PreProcessImage_GGUF",
            "inputs": {"image": ["2", 2], "padding": 32, "remove_background": True},
        },
        "4": {
            "class_type": "Trellis2MeshWithVoxelAdvancedGenerator_GGUF",
            "inputs": {
                "pipeline": ["1", 0],
                "image": ["3", 0],
                "seed": seed,
                "pipeline_type": pipeline_type,
                "sparse_structure_steps": 12,
                "sparse_structure_guidance_strength": 6.5,
                "sparse_structure_guidance_rescale": 0.2,
                "sparse_structure_rescale_t": 4.0,
                "shape_steps": 12,
                "shape_guidance_strength": 6.5,
                "shape_guidance_rescale": 0.2,
                "shape_rescale_t": 4.0,
                "texture_steps": 12,
                "texture_guidance_strength": 3.0,
                "texture_guidance_rescale": 0.2,
                "texture_rescale_t": 3.0,
                "max_num_tokens": 49152,
                "max_views": 4,
                "sparse_structure_resolution": sparse_resolution,
                "generate_texture_slat": False,
                "sparse_structure_guidance_interval_start": 0.1,
                "sparse_structure_guidance_interval_end": 1.0,
                "shape_guidance_interval_start": 0.1,
                "shape_guidance_interval_end": 1.0,
                "texture_guidance_interval_start": 0.0,
                "texture_guidance_interval_end": 0.9,
                "use_tiled_decoder": True,
            },
        },
        "5": {
            "class_type": "Trellis2Remesh_GGUF",
            "inputs": {
                "mesh": ["4", 0],
                "remesh_band": 1.0,
                "remesh_project": 0.0,
                "dual_contouring_resolution": "512",
                "remove_floaters": True,
                "remove_inner_faces": True,
            },
        },
        "6": {
            "class_type": "Trellis2SimplifyMesh_GGUF",
            "inputs": {"mesh": ["5", 0], "target_face_num": target_faces, "method": "Cumesh"},
        },
        "7": {"class_type": "Trellis2FillHolesWithMeshlib_GGUF", "inputs": {"mesh": ["6", 0]}},
        "8": {
            "class_type": "Trellis2MeshWithVoxelToTrimesh_GGUF",
            "inputs": {
                "mesh": ["7", 0],
                "reorient_vertices": "90 degrees",
                "rotate_x": 0.0,
                "rotate_y": 0.0,
                "rotate_z": 0.0,
            },
        },
        # O site usa só posição e normais: saltar textura poupa VRAM e tempo.
        "9": {"class_type": "Trellis2SmoothNormals_GGUF", "inputs": {"trimesh": ["8", 0]}},
        "10": {
            "class_type": "Trellis2ExportMesh_GGUF",
            "inputs": {"trimesh": ["9", 0], "filename_prefix": f"3D/{asset_name}_T2", "file_format": "glb"},
        },
    }
    return _add_stage_exports(
        graph,
        asset_name,
        mesh_nodes={"raw": "4", "remesh": "5", "simplify": "6", "filled": "7"},
        prep_nodes={"source": "3"},
    )


def _preprocess_view(load_id: str, uploaded_name: str) -> tuple[dict, dict]:
    prep_id = str(int(load_id) + 1)
    load = {"class_type": "Trellis2LoadImageWithTransparency_GGUF", "inputs": {"image": uploaded_name}}
    prep = {
        "class_type": "Trellis2PreProcessImage_GGUF",
        "inputs": {"image": [load_id, 2], "padding": 32, "remove_background": True},
    }
    return load, prep


def build_car_trellis_multiview_graph(
    views: dict[str, str],
    asset_name: str,
    target_faces: int,
    pipeline_type: str,
    seed: int,
    sparse_resolution: int,
) -> dict:
    graph: dict = {
        "1": {
            "class_type": "Trellis2LoadModel_GGUF",
            "inputs": {
                "modelname": "TRELLIS.2-4B",
                "model_format": "GGUF Q4_K_M",
                "backend": "flash_attn",
                "device": "cuda",
                "low_vram": True,
                "keep_models_loaded": True,
            },
        },
    }
    view_nodes = (("front", "2", "3"), ("back", "4", "5"), ("left", "6", "7"), ("right", "8", "9"))
    generator_inputs: dict = {
        "pipeline": ["1", 0],
        "seed": seed,
        "pipeline_type": pipeline_type,
        "sparse_structure_steps": 12,
        "sparse_structure_guidance_strength": 6.5,
        "sparse_structure_guidance_rescale": 0.2,
        "sparse_structure_rescale_t": 4.0,
        "shape_steps": 12,
        "shape_guidance_strength": 6.5,
        "shape_guidance_rescale": 0.2,
        "shape_rescale_t": 4.0,
        "texture_steps": 12,
        "texture_guidance_strength": 3.0,
        "texture_guidance_rescale": 0.2,
        "texture_rescale_t": 3.0,
        "max_num_tokens": 49152,
        "sparse_structure_resolution": sparse_resolution,
        "generate_texture_slat": False,
        "sparse_structure_guidance_interval_start": 0.1,
        "sparse_structure_guidance_interval_end": 1.0,
        "shape_guidance_interval_start": 0.1,
        "shape_guidance_interval_end": 1.0,
        "texture_guidance_interval_start": 0.0,
        "texture_guidance_interval_end": 0.9,
        "use_tiled_decoder": True,
        "front_axis": "z",
        "blend_temperature": 1.0,
    }
    for name, load_id, prep_id in view_nodes:
        uploaded = views.get(name)
        if not uploaded:
            continue
        load, prep = _preprocess_view(load_id, uploaded)
        graph[load_id] = load
        graph[prep_id] = prep
        generator_inputs[f"{name}_image"] = [prep_id, 0]
    if "front_image" not in generator_inputs:
        raise ValueError("A vista da frente é obrigatória no TRELLIS multiview.")
    graph["10"] = {"class_type": "Trellis2MeshWithVoxelMultiViewGenerator_GGUF", "inputs": generator_inputs}
    graph["11"] = {
        "class_type": "Trellis2Remesh_GGUF",
        "inputs": {
            "mesh": ["10", 0],
            "remesh_band": 1.0,
            "remesh_project": 0.0,
            "dual_contouring_resolution": "512",
            "remove_floaters": True,
            "remove_inner_faces": True,
        },
    }
    graph["12"] = {
        "class_type": "Trellis2SimplifyMesh_GGUF",
        "inputs": {"mesh": ["11", 0], "target_face_num": target_faces, "method": "Cumesh"},
    }
    graph["13"] = {"class_type": "Trellis2FillHolesWithMeshlib_GGUF", "inputs": {"mesh": ["12", 0]}}
    graph["14"] = {
        "class_type": "Trellis2MeshWithVoxelToTrimesh_GGUF",
        "inputs": {
            "mesh": ["13", 0],
            "reorient_vertices": "90 degrees",
            "rotate_x": 0.0,
            "rotate_y": 0.0,
            "rotate_z": 0.0,
        },
    }
    graph["15"] = {"class_type": "Trellis2SmoothNormals_GGUF", "inputs": {"trimesh": ["14", 0]}}
    graph["16"] = {
        "class_type": "Trellis2ExportMesh_GGUF",
        "inputs": {"trimesh": ["15", 0], "filename_prefix": f"3D/{asset_name}_T2", "file_format": "glb"},
    }
    prep_nodes = {}
    for name, _load_id, prep_id in view_nodes:
        if views.get(name):
            prep_nodes[name] = prep_id
    return _add_stage_exports(
        graph,
        asset_name,
        mesh_nodes={"raw": "10", "remesh": "11", "simplify": "12", "filled": "13"},
        prep_nodes=prep_nodes,
    )


def _to_trimesh_node(mesh_from: str) -> dict:
    return {
        "class_type": "Trellis2MeshWithVoxelToTrimesh_GGUF",
        "inputs": {
            "mesh": [mesh_from, 0],
            "reorient_vertices": "90 degrees",
            "rotate_x": 0.0,
            "rotate_y": 0.0,
            "rotate_z": 0.0,
        },
    }


def _export_mesh_node(trimesh_from: str, prefix: str) -> dict:
    return {
        "class_type": "Trellis2ExportMesh_GGUF",
        "inputs": {"trimesh": [trimesh_from, 0], "filename_prefix": prefix, "file_format": "glb"},
    }


def _add_stage_exports(
    graph: dict,
    asset_name: str,
    mesh_nodes: dict[str, str],
    prep_nodes: dict[str, str],
) -> dict:
    """Exporta cada fase da malha e as vistas pré-processadas, para se poder repetir só o passo seguinte."""
    next_id = 40
    for stage, mesh_id in mesh_nodes.items():
        trimesh_id = str(next_id)
        export_id = str(next_id + 1)
        graph[trimesh_id] = _to_trimesh_node(mesh_id)
        graph[export_id] = _export_mesh_node(trimesh_id, f"3D/{asset_name}_stage_{stage}")
        next_id += 2
    for name, prep_id in prep_nodes.items():
        graph[str(next_id)] = {
            "class_type": "SaveImage",
            "inputs": {"images": [prep_id, 0], "filename_prefix": f"3D/{asset_name}_prep_{name}"},
        }
        next_id += 1
    return graph


def _latest_match(pattern: str) -> Path | None:
    matches = sorted(COMFY_OUTPUT_DIR.glob(pattern), key=lambda p: p.stat().st_mtime, reverse=True)
    return matches[0] if matches else None


def _find_glb(entry: dict, asset_name: str) -> Path:
    found = _latest_match(f"3D/{asset_name}_T2*.glb")
    if found:
        return found
    outputs = entry.get("outputs", {})
    for node_out in outputs.values():
        if not isinstance(node_out, dict):
            continue
        for value in node_out.values():
            if isinstance(value, list) and value and isinstance(value[0], str) and value[0].lower().endswith(".glb"):
                candidate = COMFY_OUTPUT_DIR / value[0]
                if candidate.exists() and "_stage_" not in candidate.name:
                    return candidate
    raise RuntimeError(f"GLB TRELLIS em falta para {asset_name}")


LAYER_MESH_FILES = {
    "raw": "04_raw.glb",
    "remesh": "05_remesh.glb",
    "simplify": "06_simplify.glb",
    "filled": "07_filled.glb",
    "export": "08_export.glb",
}


def layers_dir(out_dir: Path) -> Path:
    path = out_dir / "layers"
    path.mkdir(parents=True, exist_ok=True)
    return path


def _copy_if_exists(src: Path | None, dest: Path) -> bool:
    if src is None or not src.exists():
        return False
    dest.parent.mkdir(parents=True, exist_ok=True)
    if src.resolve() != dest.resolve():
        shutil.copyfile(src, dest)
    return True


def store_mesh_layers(out_dir: Path, asset_name: str, export_glb: Path) -> dict[str, str]:
    layers = layers_dir(out_dir)
    stored: dict[str, str] = {}
    for stage, filename in LAYER_MESH_FILES.items():
        src = export_glb if stage == "export" else _latest_match(f"3D/{asset_name}_stage_{stage}*.glb")
        dest = layers / filename
        if _copy_if_exists(src, dest):
            stored[stage] = str(dest)
    _copy_if_exists(export_glb, out_dir / f"{asset_name}.glb")
    return stored


def store_prep_layers(out_dir: Path, asset_name: str, names: tuple[str, ...]) -> dict[str, str]:
    layers = layers_dir(out_dir)
    stored: dict[str, str] = {}
    for name in names:
        src = _latest_match(f"3D/{asset_name}_prep_{name}*.png")
        dest = layers / f"03_trellis_{name}.png"
        if _copy_if_exists(src, dest):
            stored[name] = str(dest)
    return stored


def write_layers_manifest(out_dir: Path, payload: dict) -> Path:
    path = layers_dir(out_dir) / "layers.json"
    current = {}
    if path.exists():
        try:
            current = json.loads(path.read_text(encoding="utf-8"))
        except json.JSONDecodeError:
            current = {}
    current.update(payload)
    path.write_text(json.dumps(current, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return path


def mesh_layers_ready(out_dir: Path) -> bool:
    layers = out_dir / "layers"
    return all((layers / filename).exists() for filename in LAYER_MESH_FILES.values())


def _download_view(filename: str, subfolder: str, folder_type: str, dest: Path) -> Path:
    qs = urllib.parse.urlencode({"filename": filename, "subfolder": subfolder, "type": folder_type})
    dest.parent.mkdir(parents=True, exist_ok=True)
    with urllib.request.urlopen(f"{COMFY_URL}/view?{qs}", timeout=60) as resp:
        dest.write_bytes(resp.read())
    return dest


def build_concept_graph(prompt: str, width: int, height: int, steps: int, seed: int, prefix: str) -> dict:
    return {
        "1": {"class_type": "UNETLoader", "inputs": {"unet_name": "z_image_turbo_bf16.safetensors", "weight_dtype": "default"}},
        "2": {"class_type": "CLIPLoader", "inputs": {"clip_name": "qwen_3_4b.safetensors", "type": "lumina2", "device": "default"}},
        "3": {"class_type": "VAELoader", "inputs": {"vae_name": "ae.safetensors"}},
        "4": {"class_type": "ModelSamplingAuraFlow", "inputs": {"model": ["1", 0], "shift": 3.0}},
        "5": {"class_type": "CLIPTextEncode", "inputs": {"clip": ["2", 0], "text": prompt}},
        "6": {"class_type": "ConditioningZeroOut", "inputs": {"conditioning": ["5", 0]}},
        "7": {"class_type": "EmptySD3LatentImage", "inputs": {"width": width, "height": height, "batch_size": 1}},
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
        "9": {"class_type": "VAEDecode", "inputs": {"samples": ["8", 0], "vae": ["3", 0]}},
        "10": {"class_type": "SaveImage", "inputs": {"images": ["9", 0], "filename_prefix": prefix}},
    }


CLEAN_PROMPT = (
    "Convert this exact car into a physical automotive design clay model. "
    "Keep the same vehicle, same body style, same three-quarter camera angle, "
    "same wheels, same proportions and same silhouette. "
    "The whole vehicle is matte light grey clay: body, bumpers, grille, headlights, taillights, "
    "mirrors, wheels and tires. No paint, no chrome, no glass, no colored lights. "
    "Windows and windshield are OPAQUE solid clay panels. "
    "Do not show any interior: no seats, no steering wheel, no dashboard, no rear-view mirror. "
    "Replace any grille emblem with a smooth blank clay disc. "
    "Remove every logo, badge, emblem, brand star, license plate and all text. "
    "The front grille is plain clay with no emblem in the center. "
    "Remove the ground shadow, contact shadow, floor reflection and all specular highlights. "
    "Background is pure solid white with no floor shading. Soft diffused studio lighting. "
    "Do not change the viewpoint. Do not add a second car."
)

CLEAN_NEGATIVE = (
    "logo, badge, emblem, Mercedes star, brand mark, license plate, text, watermark, "
    "glass, transparent windows, windshield reflections, visible interior, seats, steering wheel, "
    "dashboard, chrome, glossy paint, red taillights, colored lights, "
    "ground shadow, contact shadow, floor reflection, studio floor, grey background"
)


def _image_size(path: Path) -> tuple[int, int]:
    data = path.read_bytes()
    if data[:8] == b"\x89PNG\r\n\x1a\n":
        return int.from_bytes(data[16:20], "big"), int.from_bytes(data[20:24], "big")
    if data[:2] == b"\xff\xd8":
        i = 2
        while i + 9 < len(data):
            if data[i] != 0xFF:
                break
            marker = data[i + 1]
            if marker in (0xC0, 0xC1, 0xC2):
                return int.from_bytes(data[i + 7 : i + 9], "big"), int.from_bytes(data[i + 5 : i + 7], "big")
            if marker in (0xD8, 0xD9):
                i += 2
                continue
            length = int.from_bytes(data[i + 2 : i + 4], "big")
            i += 2 + length
    return 1024, 768


def _fit_clean_size(width: int, height: int) -> tuple[int, int]:
    scale = min(1.0, 1024 / max(width, height))
    fitted_w = max(16, int(round(width * scale / 16) * 16))
    fitted_h = max(16, int(round(height * scale / 16) * 16))
    return fitted_w, fitted_h


def build_clean_graph(uploaded_name: str, prompt: str, width: int, height: int, seed: int, prefix: str) -> dict:
    return {
        "1": {"class_type": "LoadImage", "inputs": {"image": uploaded_name}},
        "4": {
            "class_type": "UNETLoader",
            "inputs": {"unet_name": "qwen_image_edit_2509_fp8_e4m3fn.safetensors", "weight_dtype": "default"},
        },
        "5": {
            "class_type": "CLIPLoader",
            "inputs": {
                "clip_name": "qwen_2.5_vl_7b_fp8_scaled.safetensors",
                "type": "qwen_image",
                "device": "default",
            },
        },
        "6": {"class_type": "VAELoader", "inputs": {"vae_name": "qwen_image_vae.safetensors"}},
        "7": {
            "class_type": "TextEncodeQwenImageEditPlus",
            "inputs": {"clip": ["5", 0], "prompt": prompt, "vae": ["6", 0], "image1": ["1", 0]},
        },
        "8": {"class_type": "TextEncodeQwenImageEditPlus", "inputs": {"clip": ["5", 0], "prompt": CLEAN_NEGATIVE, "vae": ["6", 0], "image1": ["1", 0]}},
        "9": {"class_type": "ModelSamplingAuraFlow", "inputs": {"model": ["4", 0], "shift": 3.0}},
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
        "11": {"class_type": "VAEEncode", "inputs": {"pixels": ["10", 0], "vae": ["6", 0]}},
        "12": {
            "class_type": "KSampler",
            "inputs": {
                "model": ["9", 0],
                "positive": ["7", 0],
                "negative": ["8", 0],
                "latent_image": ["11", 0],
                "seed": seed,
                "steps": 40,
                "cfg": 4.0,
                "sampler_name": "euler",
                "scheduler": "simple",
                "denoise": 1.0,
            },
        },
        "13": {"class_type": "VAEDecode", "inputs": {"samples": ["12", 0], "vae": ["6", 0]}},
        "14": {"class_type": "SaveImage", "inputs": {"images": ["13", 0], "filename_prefix": prefix}},
    }


def run_clean(image: Path, out: Path, prompt: str | None, seed: int | None, force: bool = False) -> Path:
    if out.exists() and not force:
        print(json.dumps({"ok": True, "image": str(out), "reused": True}, ensure_ascii=False))
        return out
    used_seed = seed if seed is not None else random.randint(1, 2**31 - 1)
    width, height = _fit_clean_size(*_image_size(image))
    prefix = f"comparador_clean_{out.stem}"
    with exclusive_gpu_job():
        uploaded = _upload_image(image)
        entry = _queue_and_wait(
            build_clean_graph(uploaded, prompt or CLEAN_PROMPT, width, height, used_seed, prefix),
            timeout_sec=900.0,
        )
        images = entry.get("outputs", {}).get("14", {}).get("images", [])
        if not images:
            raise RuntimeError(f"Qwen Edit não devolveu imagem: {entry.get('outputs')}")
        img = images[0]
        dest = _download_view(img["filename"], img.get("subfolder", ""), img.get("type", "output"), out)
    print(json.dumps({"ok": True, "image": str(dest), "seed": used_seed}, ensure_ascii=False))
    return dest


def run_concept(prompt: str, out: Path, width: int, height: int, steps: int, seed: int | None) -> Path:
    used_seed = seed if seed is not None else random.randint(1, 2**31 - 1)
    prefix = f"comparador_{out.stem}"
    with exclusive_gpu_job():
        entry = _queue_and_wait(build_concept_graph(prompt, width, height, steps, used_seed, prefix), timeout_sec=600.0)
        images = entry.get("outputs", {}).get("10", {}).get("images", [])
        if not images:
            raise RuntimeError(f"ComfyUI não devolveu imagem: {entry.get('outputs')}")
        img = images[0]
        dest = _download_view(img["filename"], img.get("subfolder", ""), img.get("type", "output"), out)
    print(json.dumps({"ok": True, "image": str(dest), "seed": used_seed}, ensure_ascii=False))
    return dest


VIEW_PROMPTS = {
    "front": (
        "Rotate this exact clay car to a straight orthographic FRONT elevation. "
        "Camera is perfectly centered, level with the headlights, looking straight at the nose. "
        "You must not see the side of the car. Same vehicle, same body, same wheels, same proportions. "
        "Matte light grey clay model. Windows and windshield are opaque solid clay, no glass, no interior. "
        "No logo, no badge, no emblem, no brand star, no text. Plain clay grille with no emblem. "
        "Headlights are matte clay, not glass. Pure solid white background, no ground shadow, no contact shadow, "
        "no reflections. Do not change the design."
    ),
    "back": (
        "Rotate this exact clay car to a straight orthographic REAR elevation. "
        "Camera is perfectly centered, level with the trunk, looking straight at the tail. "
        "You must not see the side of the car. Same vehicle, same body, same wheels, same proportions. "
        "Matte light grey clay model. Rear window is opaque solid clay, no glass, no interior. "
        "Taillights are matte clay, not red glass. No logo, no badge, no emblem, no license plate, no text. "
        "Pure solid white background, no ground shadow, no contact shadow, no reflections. "
        "Show the trunk and rear lights. Do not change the design."
    ),
    "left": (
        "Rotate this exact clay car to a true orthographic LEFT SIDE elevation, nose pointing left. "
        "Camera is exactly 90 degrees to the side, level with the door handles. "
        "You must not see the front grille or the rear of the car. Only the side silhouette and both wheels. "
        "Same vehicle, same body, same wheels, same proportions. Matte light grey clay model. "
        "Side windows are opaque solid clay, no glass, no interior. No logo, no badge, no text. "
        "Pure solid white background, no ground shadow, no contact shadow, no reflections. "
        "Do not change the design."
    ),
    "right": (
        "Rotate this exact clay car to a true orthographic RIGHT SIDE elevation, nose pointing right. "
        "Camera is exactly 90 degrees to the side, level with the door handles. "
        "You must not see the front grille or the rear of the car. Only the side silhouette and both wheels. "
        "Same vehicle, same body, same wheels, same proportions. Matte light grey clay model. "
        "Side windows are opaque solid clay, no glass, no interior. No logo, no badge, no text. "
        "Pure solid white background, no ground shadow, no contact shadow, no reflections. "
        "Do not change the design."
    ),
}


def run_prepare(image: Path, out_dir: Path, seed: int | None, no_clean: bool, force: bool = False) -> dict[str, Path]:
    out_dir.mkdir(parents=True, exist_ok=True)
    used_seed = seed if seed is not None else random.randint(1, 2**31 - 1)
    cleaned = out_dir / "clean.png"
    if no_clean:
        if force or not cleaned.exists():
            cleaned.write_bytes(image.read_bytes())
    else:
        run_clean(image, cleaned, None, used_seed, force=force)
    views = {"clean": cleaned}
    for index, name in enumerate(("front", "back", "left", "right")):
        dest = out_dir / f"{name}.png"
        run_clean(cleaned, dest, VIEW_PROMPTS[name], used_seed + index + 1, force=force)
        views[name] = dest
    print(json.dumps({"ok": True, "views": {k: str(v) for k, v in views.items()}, "seed": used_seed}, ensure_ascii=False))
    return views


def run_to3d(
    image: Path,
    name: str,
    out_dir: Path,
    faces: int,
    resolution: str,
    sparse_resolution: int,
    seed: int | None,
    views: dict[str, Path] | None = None,
    force: bool = False,
    skip_simplify: bool = False,
) -> Path:
    if sparse_resolution < 8 or sparse_resolution > 128 or sparse_resolution % 8:
        raise SystemExit("--sparse-resolution tem de estar entre 8 e 128, em passos de 8")
    used_seed = seed if seed is not None else random.randint(1, 2**31 - 1)
    out_dir.mkdir(parents=True, exist_ok=True)
    dest = out_dir / f"{name}.glb"
    if dest.exists() and not force:
        store_mesh_layers(out_dir, name, dest)
        if skip_simplify:
            remesh = layers_dir(out_dir) / "05_remesh.glb"
            if remesh.exists():
                dest.write_bytes(remesh.read_bytes())
        missing = [stage for stage, filename in LAYER_MESH_FILES.items() if not (layers_dir(out_dir) / filename).exists()]
        print(
            json.dumps(
                {
                    "ok": True,
                    "glb": str(dest),
                    "reused": True,
                    "layers": str(layers_dir(out_dir)),
                    "missingStages": missing,
                },
                ensure_ascii=False,
            )
        )
        return dest
    with exclusive_gpu_job():
        if views and views.get("front") and sum(1 for key in ("front", "back", "left", "right") if views.get(key)) >= 2:
            uploaded = {key: _upload_image(path) for key, path in views.items() if key in {"front", "back", "left", "right"} and path}
            graph = build_car_trellis_multiview_graph(uploaded, name, faces, resolution, used_seed, sparse_resolution)
            timeout = 1800.0
            prep_names = tuple(key for key in ("front", "back", "left", "right") if key in uploaded)
        else:
            uploaded_image = _upload_image(image)
            graph = build_car_trellis_graph(uploaded_image, name, faces, resolution, used_seed, sparse_resolution)
            timeout = 1200.0
            prep_names = ("source",)
        entry = _queue_and_wait(graph, timeout_sec=timeout)
        src = _find_glb(entry, name)
        dest.write_bytes(src.read_bytes())
        stored_mesh = store_mesh_layers(out_dir, name, dest)
        stored_prep = store_prep_layers(out_dir, name, prep_names)
        if skip_simplify:
            remesh = layers_dir(out_dir) / "05_remesh.glb"
            if not remesh.exists():
                raise RuntimeError("A malha do remesh não ficou gravada; não dá para saltar o simplify.")
            dest.write_bytes(remesh.read_bytes())
            stored_mesh["working"] = str(remesh)
    write_layers_manifest(
        out_dir,
        {
            "name": name,
            "seed": used_seed,
            "faces": faces,
            "resolution": resolution,
            "sparseResolution": sparse_resolution,
            "mesh": stored_mesh,
            "trellisInput": stored_prep,
            "skipSimplify": skip_simplify,
            "note": "04_raw = gerador; 05_remesh; 06_simplify; 07_filled; 08_export = malha final TRELLIS",
        },
    )
    print(json.dumps({"ok": True, "glb": str(dest), "seed": used_seed, "source_glb": str(src), "layers": stored_mesh}, ensure_ascii=False))
    return dest


def main() -> None:
    p = argparse.ArgumentParser()
    sub = p.add_subparsers(dest="cmd")

    c = sub.add_parser("concept")
    c.add_argument("--prompt", required=True)
    c.add_argument("--out", required=True)
    c.add_argument("--width", type=int, default=1024)
    c.add_argument("--height", type=int, default=768)
    c.add_argument("--steps", type=int, default=8)
    c.add_argument("--seed", type=int, default=None)

    k = sub.add_parser("clean")
    k.add_argument("--image", required=True)
    k.add_argument("--out", required=True)
    k.add_argument("--prompt", default=None)
    k.add_argument("--seed", type=int, default=None)
    k.add_argument("--force", action="store_true")

    prep = sub.add_parser("prepare")
    prep.add_argument("--image", required=True)
    prep.add_argument("--out-dir", required=True)
    prep.add_argument("--seed", type=int, default=None)
    prep.add_argument("--no-clean", action="store_true")
    prep.add_argument("--force", action="store_true")

    t = sub.add_parser("to3d")
    t.add_argument("--image", required=True)
    t.add_argument("--name", required=True)
    t.add_argument("--out-dir", required=True)
    t.add_argument("--faces", type=int, default=90000)
    t.add_argument("--resolution", choices=["512", "1024", "1024_cascade", "1536_cascade"], default="1024")
    t.add_argument("--sparse-resolution", type=int, default=32)
    t.add_argument("--seed", type=int, default=None)
    t.add_argument("--front")
    t.add_argument("--back")
    t.add_argument("--left")
    t.add_argument("--right")
    t.add_argument("--force", action="store_true")
    t.add_argument("--skip-simplify", action="store_true", help="usa a malha do remesh como GLB de trabalho")

    args = p.parse_args()
    if args.cmd == "concept":
        run_concept(args.prompt, Path(args.out), args.width, args.height, args.steps, args.seed)
        return
    if args.cmd == "clean":
        run_clean(Path(args.image), Path(args.out), args.prompt, args.seed, force=args.force)
        return
    if args.cmd == "prepare":
        run_prepare(Path(args.image), Path(args.out_dir), args.seed, args.no_clean, force=args.force)
        return
    if args.cmd == "to3d":
        views = {
            key: Path(value)
            for key, value in (("front", args.front), ("back", args.back), ("left", args.left), ("right", args.right))
            if value
        }
        run_to3d(
            Path(args.image),
            args.name,
            Path(args.out_dir),
            args.faces,
            args.resolution,
            args.sparse_resolution,
            args.seed,
            views or None,
            force=args.force,
            skip_simplify=args.skip_simplify,
        )
        return
    raise SystemExit("usa: concept, clean, prepare ou to3d")


if __name__ == "__main__":
    main()
