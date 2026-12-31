"""Contrato GLB da pipeline (nós de rodas, materiais, UVs). Sem dependência da cache de provas."""
from __future__ import annotations

import argparse
import json
import struct
import sys
from pathlib import Path
from typing import Any

FINAL_WHEEL_NODES: tuple[str, ...] = (
    "Car_Body",
    "Wheel_Wells",
    "Wheel_FL",
    "Wheel_FR",
    "Wheel_RL",
    "Wheel_RR",
)


def read_glb_json(path: Path) -> dict[str, Any]:
    raw = path.read_bytes()
    if len(raw) < 20:
        raise ValueError(f"GLB demasiado pequeno: {path}")
    magic, _version, _total = struct.unpack_from("<III", raw, 0)
    if magic != 0x46546C67:
        raise ValueError(f"GLB inválido (magic): {path}")
    chunk_len, chunk_type = struct.unpack_from("<II", raw, 12)
    if chunk_type != 0x4E4F534A:
        raise ValueError(f"GLB sem chunk JSON: {path}")
    return json.loads(raw[20 : 20 + chunk_len].decode("utf-8"))


def node_names(gltf: dict[str, Any]) -> list[str]:
    return [str(n.get("name", "")) for n in gltf.get("nodes", [])]


def mesh_has_texcoord(gltf: dict[str, Any], mesh_index: int) -> bool:
    meshes = gltf.get("meshes", [])
    if mesh_index < 0 or mesh_index >= len(meshes):
        return False
    for prim in meshes[mesh_index].get("primitives", []):
        attrs = prim.get("attributes", {})
        if "TEXCOORD_0" in attrs:
            return True
    return False


def any_mesh_has_texcoord(gltf: dict[str, Any]) -> bool:
    for i in range(len(gltf.get("meshes", []))):
        if mesh_has_texcoord(gltf, i):
            return True
    return False


def assert_final_wheel_export(path: Path) -> dict[str, Any]:
    gltf = read_glb_json(path)
    names = node_names(gltf)
    missing = [n for n in FINAL_WHEEL_NODES if n not in names]
    if missing:
        raise AssertionError(f"Nós em falta no GLB final: {missing}; temos {names}")
    materials = gltf.get("materials", [])
    if len(materials) < 2:
        raise AssertionError(f"Esperava >=2 materiais, obtive {len(materials)}")
    return {
        "ok": True,
        "nodes": names,
        "material_count": len(materials),
        "extensions_used": gltf.get("extensionsUsed", []),
    }


def write_synthetic_contract_glb(path: Path) -> None:
    """GLB mínimo válido com os 6 nós do contrato (malhas vazias, 1 material PBR)."""
    # Um triângulo por malha, índices 0,1,2 / 3,4,5 ...
    positions = []
    for i in range(6):
        o = i * 0.01
        positions.extend([o, 0.0, 0.0, o + 0.001, 0.0, 0.0, o, 0.001, 0.0])
    pos_bytes = struct.pack(f"<{len(positions)}f", *positions)
    bin_blob = pos_bytes
    buffer_views = []
    accessors = []
    meshes = []
    for i in range(6):
        byte_offset = i * 36
        buffer_views.append({"buffer": 0, "byteOffset": byte_offset, "byteLength": 36})
        accessors.append(
            {
                "bufferView": i,
                "componentType": 5126,
                "count": 3,
                "type": "VEC3",
                "min": [0.0, 0.0, 0.0],
                "max": [0.01, 0.01, 0.0],
            }
        )
        meshes.append({"primitives": [{"attributes": {"POSITION": i}, "mode": 4}]})

    nodes = [{"name": n, "mesh": i} for i, n in enumerate(FINAL_WHEEL_NODES)]
    gltf = {
        "asset": {"version": "2.0", "generator": "car_3d_glb_contract"},
        "scene": 0,
        "scenes": [{"nodes": list(range(6))}],
        "nodes": nodes,
        "meshes": meshes,
        "accessors": accessors,
        "bufferViews": buffer_views,
        "buffers": [{"byteLength": len(bin_blob)}],
        "materials": [
            {"name": "Body_PBR", "pbrMetallicRoughness": {"baseColorFactor": [0.9, 0.9, 0.92, 1.0]}},
            {"name": "Tire_Rubber", "pbrMetallicRoughness": {"baseColorFactor": [0.1, 0.1, 0.1, 1.0]}},
        ],
    }
    json_chunk = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    json_pad = (4 - len(json_chunk) % 4) % 4
    json_chunk += b" " * json_pad
    bin_pad = (4 - len(bin_blob) % 4) % 4
    bin_blob_padded = bin_blob + b"\x00" * bin_pad
    total = 12 + 8 + len(json_chunk) + 8 + len(bin_blob_padded)
    header = struct.pack("<III", 0x46546C67, 2, total)
    json_header = struct.pack("<II", len(json_chunk), 0x4E4F534A)
    bin_header = struct.pack("<II", len(bin_blob_padded), 0x004E4942)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(header + json_header + json_chunk + bin_header + bin_blob_padded)


def write_synthetic_body_mesh_glb(path: Path, *, name: str = "Car_Mesh") -> None:
    """Malha única sem TEXCOORD_0 (pós-geo / decimate)."""
    positions = [0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 1.0, 0.0]
    bin_blob = struct.pack("<9f", *positions)
    gltf = {
        "asset": {"version": "2.0"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"name": name, "mesh": 0}],
        "meshes": [{"primitives": [{"attributes": {"POSITION": 0}, "mode": 4}]}],
        "accessors": [
            {
                "bufferView": 0,
                "componentType": 5126,
                "count": 3,
                "type": "VEC3",
                "max": [1.0, 1.0, 0.0],
                "min": [0.0, 0.0, 0.0],
            }
        ],
        "bufferViews": [{"buffer": 0, "byteOffset": 0, "byteLength": 36}],
        "buffers": [{"byteLength": len(bin_blob)}],
    }
    json_chunk = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    json_pad = (4 - len(json_chunk) % 4) % 4
    json_chunk += b" " * json_pad
    bin_pad = (4 - len(bin_blob) % 4) % 4
    bin_blob_p = bin_blob + b"\x00" * bin_pad
    total = 12 + 8 + len(json_chunk) + 8 + len(bin_blob_p)
    header = struct.pack("<III", 0x46546C67, 2, total)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(
        header
        + struct.pack("<II", len(json_chunk), 0x4E4F534A)
        + json_chunk
        + struct.pack("<II", len(bin_blob_p), 0x004E4942)
        + bin_blob_p
    )


def write_synthetic_pbr_with_uv(path: Path) -> None:
    """GLB com TEXCOORD_0 (simula saída de retexture antes do bake)."""
    positions = [0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 1.0, 0.0]
    uvs = [0.0, 0.0, 1.0, 0.0, 0.0, 1.0]
    pos_b = struct.pack("<9f", *positions)
    uv_b = struct.pack("<6f", *uvs)
    bin_blob = pos_b + uv_b
    gltf = {
        "asset": {"version": "2.0"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"name": "Car_Mesh", "mesh": 0}],
        "meshes": [
            {
                "primitives": [
                    {
                        "attributes": {"POSITION": 0, "TEXCOORD_0": 1},
                        "mode": 4,
                        "material": 0,
                    }
                ]
            }
        ],
        "accessors": [
            {
                "bufferView": 0,
                "componentType": 5126,
                "count": 3,
                "type": "VEC3",
                "max": [1.0, 1.0, 0.0],
                "min": [0.0, 0.0, 0.0],
            },
            {"bufferView": 1, "componentType": 5126, "count": 3, "type": "VEC2"},
        ],
        "bufferViews": [
            {"buffer": 0, "byteOffset": 0, "byteLength": 36},
            {"buffer": 0, "byteOffset": 36, "byteLength": 24},
        ],
        "buffers": [{"byteLength": len(bin_blob)}],
        "materials": [{"name": "PBR_Body", "pbrMetallicRoughness": {"baseColorFactor": [1, 1, 1, 1]}}],
    }
    json_chunk = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    json_pad = (4 - len(json_chunk) % 4) % 4
    json_chunk += b" " * json_pad
    bin_pad = (4 - len(bin_blob) % 4) % 4
    bin_blob_p = bin_blob + b"\x00" * bin_pad
    total = 12 + 8 + len(json_chunk) + 8 + len(bin_blob_p)
    header = struct.pack("<III", 0x46546C67, 2, total)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(
        header
        + struct.pack("<II", len(json_chunk), 0x4E4F534A)
        + json_chunk
        + struct.pack("<II", len(bin_blob_p), 0x004E4942)
        + bin_blob_p
    )


def cmd_self_test() -> None:
    import tempfile

    with tempfile.TemporaryDirectory() as td:
        root = Path(td)
        wheel_glb = root / "synthetic_wheels.glb"
        write_synthetic_contract_glb(wheel_glb)
        assert_final_wheel_export(wheel_glb)
        uv_glb = root / "retex.glb"
        write_synthetic_pbr_with_uv(uv_glb)
        if not any_mesh_has_texcoord(read_glb_json(uv_glb)):
            raise AssertionError("retex sintético sem TEXCOORD_0")
    print(json.dumps({"ok": True, "self_test": "car_3d_glb_contract"}, ensure_ascii=False))


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--self-test", action="store_true")
    p.add_argument("--assert-final", type=str, default=None)
    p.add_argument("--assert-texcoord", type=str, default=None)
    args = p.parse_args()
    if args.self_test:
        cmd_self_test()
        return
    if args.assert_final:
        print(json.dumps(assert_final_wheel_export(Path(args.assert_final)), ensure_ascii=False))
        return
    if args.assert_texcoord:
        path = Path(args.assert_texcoord)
        ok = any_mesh_has_texcoord(read_glb_json(path))
        if not ok:
            raise SystemExit(f"Sem TEXCOORD_0: {path}")
        print(json.dumps({"ok": True, "texcoord": True, "path": str(path)}, ensure_ascii=False))
        return
    p.error("usa --self-test, --assert-final ou --assert-texcoord")


if __name__ == "__main__":
    main()