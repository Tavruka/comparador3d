"""
Windows: o cuDNN carrega sub-bibliotecas (cudnn_engines_tensor_ir64_9.dll, ...) pela
pesquisa normal de DLLs, que não inclui os pacotes `nvidia-*` instalados pelo pip.

    python cuda_dlls.py     # testa uma convolução real na GPU
"""
import os
import sys
import sysconfig
from pathlib import Path


def add_nvidia_dlls():
    """Acrescenta as pastas nvidia/*/bin ao caminho de DLLs. Devolve as pastas."""
    if sys.platform != "win32":
        return []
    folders = [p for p in Path(sysconfig.get_paths()["purelib"], "nvidia").glob("*/bin") if p.is_dir()]
    for folder in folders:
        os.add_dll_directory(str(folder))
    os.environ["PATH"] = os.pathsep.join([*map(str, folders), os.environ.get("PATH", "")])
    return folders


if __name__ == "__main__":
    print("Pastas:", *add_nvidia_dlls(), sep="\n  ")
    import onnxruntime as ort
    ort.preload_dlls()
    from PIL import Image
    from rembg import new_session, remove
    session = new_session("isnet-general-use", providers=["CUDAExecutionProvider", "CPUExecutionProvider"])
    remove(Image.new("RGB", (640, 480), "white"), session=session, only_mask=True)
    # Depois de correr: se a convolução falhou, o ONNX Runtime já mudou para CPU.
    used = session.inner_session.get_providers()
    print("Fornecedores após a inferência:", used)
    sys.exit(0 if used[0] == "CUDAExecutionProvider" else "A GPU NÃO foi usada.")
