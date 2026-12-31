# Workflows ComfyUI (versionados)

| Componente | Onde vive |
| --- | --- |
| `car_hard_surface_pbr.json` | Referência visual; grafos API em `car_3d_pbr.py` |
| Z-Image-Turbo conceito | `build_concept_pbr_graph` → `concept` |
| Qwen-2511 Gate 0 vistas | `build_qwen_2511_edit_graph` → `views-gate0` |
| VecShape_int8 coarse | `build_vecshape_graph` → `car_3d_vecshape.py coarse` |
| Direct3D-V3 1.1 MV | `build_direct3d_v11_multiview_graph` → `mv-geo-v11` + `--coarse-mesh` VecShape |
| Pintura vistas 2511 | `car_3d_paint_views_2511.py` |
| Render / bake UV | `render-views`, `bake-views` |

Orquestrador: `car_3d_create.py` (`plan`, `init`, `prove-start`, `verify-offline`, `resume-help`).

**Base curva canónica:** VecShape (`car_3d_vecshape.py` + `car_3d_blender_vecshape_coarse.py`).  
**Alternativa não aprovada nas premissas:** `car_3d_visual_hull.py` (CPU) — não faz parte do caminho `car_3d_create`.