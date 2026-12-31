# Pipeline 3D — vitrine (SUV Gate 2 v4b + Sedan curved v11)

**Data:** 2026-12-31  
**Objetivo:** folhas de contacto e pré-visualizações Three.js para apresentação (sem GLBs pesados no Git).

## SUV VecShape v4b — Gate 2 (final)

| Artefacto | Onde está no repo | GLB local (não versionado) |
| --- | --- | --- |
| Folha ORM / máscaras | `showcase/suv_v4b_gate2_contact_sheet.png` | — |
| Pré-visualização PBR (app real, N8AO) | `showcase/suv_v4b_gate2_pbr_preview.png` | — |
| Pré-visualização holograma | `showcase/suv_v4b_gate2_holo_preview.png` | — |
| **GLB final (rodas forma-3d v2)** | — | `.cache/generic/suv_clean_v1/exp_vecshape_2511/gate2_v4b/suv_v4b_gate2_final.glb` (~1,37 MB) |

**Pipeline (resumo):** `retexture` Trellis 2K → `car_3d_blender_post.py` (4500×1850×1650 mm, PBR) → studio PBR v2 (`build_studio_v4b_gate2.py`) → `car_3d_replace_wheels.py` (R=0,365 m, pneu 0,255 m).

![Folha ORM e máscaras SUV Gate 2](showcase/suv_v4b_gate2_contact_sheet.png)

![Pré-visualização PBR SUV v4b Gate 2](showcase/suv_v4b_gate2_pbr_preview.png)

![Pré-visualização holograma SUV v4b Gate 2](showcase/suv_v4b_gate2_holo_preview.png)

## Sedan `curved_v11` — comparações

| Folha | Ficheiro em `showcase/` |
| --- | --- |
| Curva / pipeline multi-vista | `sedan_curved_v11_comparacao_curved.png` |
| Rodas nativas vs forma-3d | `sedan_curved_v11_comparacao_rodas.png` |
| forma-3d v1 vs v2 (two-tone) | `sedan_curved_v11_comparacao_forma_v1_v2.png` |
| Gate holograma (app) | `sedan_curved_v11_holograma_v2.png` |

**GLB de referência (cache):** `.cache/generic/sedan_curved_v11/sedan_curved_v11_forma_v2.glb` (~2,36 MB).

Lições e métricas completas: [`pipeline-3d-sedan-lessons-2026-12-30.md`](pipeline-3d-sedan-lessons-2026-12-30.md).

![Comparação curved v11](showcase/sedan_curved_v11_comparacao_curved.png)

![Rodas nativas vs forma](showcase/sedan_curved_v11_comparacao_rodas.png)

![forma v1 vs v2](showcase/sedan_curved_v11_comparacao_forma_v1_v2.png)

![Holograma v2](showcase/sedan_curved_v11_holograma_v2.png)