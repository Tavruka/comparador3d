# SUV VecShape v4b — Gate 2 (handoff curto)

**Data:** 2026-12-31  
**Pasta de trabalho:** `.cache/generic/suv_clean_v1/exp_vecshape_2511/gate2_v4b`  
**Geometria Gate 1:** `suv_v4b_geo_250k.glb` (inalterada até UV/PBR/rodas)

## Passos executados

1. **Retexture UV 2K** — `scripts/car_3d_pbr.py retexture`, BiRefNet, `tex-size 2048`, `tex-seed 3030`, conceito `suv_clean_v1/raw/concept_5209.png`, `--no-post`.
2. **Normalização PBR** — `car_3d_blender_post.py` com `--keep-materials --preserve-orientation --no-draco`, dims **4500×1850×1650 mm** → `suv_v4b_gate2_base_pbr.glb`.
3. **Studio PBR + ORM** — `build_studio_v4b_gate2.py` (bake / process / export) → `suv_v4b_gate2_studio_pbr.glb`.
4. **Rodas forma-3d v2** — `car_3d_replace_wheels.py`, peças `sedan_curved_v11/forma_v2`, **R=0,365 m**, pneu **0,255 m** → **`suv_v4b_gate2_final.glb`**.
5. **Pré-visualizações** — `gate2_v4b/preview_three/run_previews.mjs` (materiais e holograma da app).

## Sinais de qualidade (revisão rápida)

- Pré-visualizações Three.js: `PBR_ERRORS=0`, `HOLO_ERRORS=0`, `HAS_EMBEDDED_PBR=true`.
- Retexture ~75k tris (limite Trellis UV); não 250k.
- BVH rodas: sobreposições FL/FR ~186, RL/RR ~395–399; `poke_total=0`, `holes_found=0`.

## Vitrine no repositório

Imagens e índice: [`pipeline-3d-showcase-2026-12-31.md`](pipeline-3d-showcase-2026-12-31.md).