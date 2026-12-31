"""Gera peças mínimas versionadas para --forma-parts-dir (rim_face, brake_disc, brake_caliper)."""
from __future__ import annotations

import argparse
import json
import struct
from pathlib import Path

VERSION = "forma_wheel_v1"
SCRIPT_DIR = Path(__file__).resolve().parent
DEFAULT_OUT = SCRIPT_DIR / "data" / VERSION


def _write_mesh_glb(path: Path, nodes: list[tuple[str, str]], materials: list[dict]) -> None:
    """nodes: (name, material_name); um triângulo por malha."""
    positions = []
    for i, _ in enumerate(nodes):
        o = i * 0.02
        positions.extend([o, 0.0, 0.0, o + 0.01, 0.0, 0.0, o, 0.01, 0.0])
    pos_b = struct.pack(f"<{len(positions)}f", *positions)
    bin_blob = pos_b
    mat_index = {m["name"]: i for i, m in enumerate(materials)}
    buffer_views = []
    accessors = []
    meshes = []
    gltf_nodes = []
    for i, (name, mat_name) in enumerate(nodes):
        off = i * 36
        buffer_views.append({"buffer": 0, "byteOffset": off, "byteLength": 36})
        accessors.append(
            {
                "bufferView": i,
                "componentType": 5126,
                "count": 3,
                "type": "VEC3",
                "min": [0.0, 0.0, 0.0],
                "max": [0.02, 0.02, 0.0],
            }
        )
        prim: dict = {"attributes": {"POSITION": i}, "mode": 4}
        if mat_name in mat_index:
            prim["material"] = mat_index[mat_name]
        meshes.append({"primitives": [prim]})
        gltf_nodes.append({"name": name, "mesh": i})
    gltf = {
        "asset": {"version": "2.0", "generator": "car_3d_forma_wheel_parts"},
        "scene": 0,
        "scenes": [{"nodes": list(range(len(nodes)))}],
        "nodes": gltf_nodes,
        "meshes": meshes,
        "accessors": accessors,
        "bufferViews": buffer_views,
        "buffers": [{"byteLength": len(bin_blob)}],
        "materials": materials,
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


def ensure_parts(out_dir: Path) -> Path:
    out_dir.mkdir(parents=True, exist_ok=True)
    barrel_mat = {"name": "alloy_graphite", "pbrMetallicRoughness": {"baseColorFactor": [0.12, 0.14, 0.16, 1.0]}}
    machined_mat = {"name": "alloy_machined", "pbrMetallicRoughness": {"baseColorFactor": [0.92, 0.94, 0.96, 1.0]}}
    _write_mesh_glb(
        out_dir / "rim_face.glb",
        [("rim_barrel", "alloy_graphite"), ("rim_machined", "alloy_machined")],
        [barrel_mat, machined_mat],
    )
    disc_mat = {"name": "Brake_Disc", "pbrMetallicRoughness": {"baseColorFactor": [0.4, 0.4, 0.42, 1.0]}}
    cal_mat = {"name": "Brake_Caliper", "pbrMetallicRoughness": {"baseColorFactor": [0.7, 0.1, 0.08, 1.0]}}
    _write_mesh_glb(out_dir / "brake_disc.glb", [("brake_disc", "Brake_Disc")], [disc_mat])
    _write_mesh_glb(out_dir / "brake_caliper.glb", [("brake_caliper", "Brake_Caliper")], [cal_mat])
    manifest = {
        "version": VERSION,
        "generator": "scripts/car_3d_forma_wheel_parts.py",
        "parts": ["rim_face.glb", "brake_disc.glb", "brake_caliper.glb"],
        "rim_two_tone": True,
    }
    (out_dir / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    return out_dir


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--out-dir", type=Path, default=DEFAULT_OUT)
    p.add_argument("--ensure", action="store_true", help="Gera peças se em falta.")
    args = p.parse_args()
    target = ensure_parts(args.out_dir)
    print(json.dumps({"ok": True, "forma_parts_dir": str(target)}, ensure_ascii=False))


if __name__ == "__main__":
    main()