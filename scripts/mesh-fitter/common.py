"""Caminhos e veiculos.json. Só biblioteca padrão: também corre no Python do Blender."""
import json
import os
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
DATA = ROOT / "public" / "data" / "veiculos.json"
TEMPLATES_GLB = ROOT / "public" / "models" / "templates"
TEMPLATES_BLEND = HERE / "templates"
GENERATED = ROOT / "public" / "models" / "generated"
WORK = HERE / "work"
INPUT = HERE / "input"
STYLES = ("Sedan", "SUV", "Hatchback", "Estate", "Coupe")


def script_args():
    """Argumentos depois de `--` (Blender) ou todos (python normal)."""
    return sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]


def enable_system_trust():
    """Usa o armazém de certificados do sistema no urllib (se `truststore` existir).

    Só altera o SSL deste processo Python; não mexe na configuração do sistema
    nem é obrigatório (sem o pacote fica o armazém por omissão do Python).
    """
    try:
        import truststore
        truststore.inject_into_ssl()
        return True
    except Exception:
        return False

_CUDA_DLL_HANDLES = []


def enable_cuda_dll_dirs():
    """Põe os bin/ dos pacotes nvidia-* no PATH (Windows) antes do ONNX Runtime.

    O `onnxruntime.preload_dlls()` regista essas pastas com add_dll_directory, mas
    o cuDNN frontend carrega algumas sublivrarias por nome (ex.:
    `cudnn_engines_tensor_ir64_9.dll`) através do PATH. Sem isto a primeira
    convolução falha com CUDNN_BACKEND_API_FAILED e o ONNX Runtime cai para o CPU.
    Só atua se os pacotes nvidia-* estiverem instalados (onnxruntime-gpu[cuda,cudnn]).
    """
    if os.name != "nt":
        return []
    try:
        import onnxruntime as ort
    except ImportError:
        return []
    root = Path(ort.__file__).resolve().parent.parent / "nvidia"
    if not root.is_dir():
        return []
    dirs = sorted({str(d) for d in root.glob("*/bin") if d.is_dir()})
    if not dirs:
        return []
    parts = os.environ.get("PATH", "").split(os.pathsep)
    missing = [d for d in dirs if d not in parts]
    if missing:
        os.environ["PATH"] = os.pathsep.join(missing + parts)
    for d in dirs:
        try:
            _CUDA_DLL_HANDLES.append(os.add_dll_directory(d))
        except (AttributeError, OSError):
            pass
    return dirs


def load_vehicle(vehicle_id, data=DATA):
    if not re.fullmatch(r"[A-Za-z0-9._-]+", vehicle_id) or vehicle_id.startswith("."):
        raise SystemExit(f"id inválido: {vehicle_id!r}")
    for v in json.loads(Path(data).read_text(encoding="utf-8")):
        if v.get("id") == vehicle_id:
            break
    else:
        raise SystemExit(f"'{vehicle_id}' não existe em {data}")
    if v.get("bodyStyle") not in STYLES:
        raise SystemExit(f"bodyStyle inválido: {v.get('bodyStyle')!r}")
    d = v.get("dimensions", {})
    for key in ("lengthMm", "widthMm", "heightMm", "wheelbaseMm"):
        if not isinstance(d.get(key), (int, float)) or d[key] <= 0:
            raise SystemExit(f"Falta dimensions.{key} em {vehicle_id}")
    if d["wheelbaseMm"] >= d["lengthMm"]:
        raise SystemExit("wheelbaseMm tem de ser menor que lengthMm")
    return v


def set_model_url(vehicle_id, url, data=DATA):
    """Relê o ficheiro antes de gravar e substitui-o de forma atómica."""
    path = Path(data)
    vehicles = json.loads(path.read_text(encoding="utf-8"))
    for v in vehicles:
        if v.get("id") == vehicle_id:
            v["modelUrl"] = url
    tmp = path.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(vehicles, ensure_ascii=False, indent=2), encoding="utf-8")
    os.replace(tmp, path)
