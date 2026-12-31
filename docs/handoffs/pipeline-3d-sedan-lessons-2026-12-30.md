# Registo Técnico e Lições Aprendidas — Pipeline 3D Sedan (`2026-12-30`)

Documento de handoff consolidado após a validação local do Sedan genérico no pipeline 100% comercial-safe (RTX 3060 12 GB + ComfyUI `0.49.0` nativo + Blender 5.3 + `forma-3d` build-time).

---

## 1. Resumo Executivo e Estado Atual

- **Data:** `2026-12-30`
- **Ambiente:** 100% local — Windows, RTX 3060 (12 GB VRAM), 32 GB RAM, ComfyUI `0.49.0` (`http://127.0.0.1:8188`), Blender 5.3 headless, `forma-3d 0.4.6` (WASM, build-time only).
- **Google Colab (`colab-mcp`):** **descartado** — foco mantido exclusivamente na RTX 3060 local.
- **Estado do Passo 2 (re-edição PBR `front`/`back`):** **em pausa** porque `Unity.exe` (3 processos, ~`9 677 MiB` usados / `2 439 MiB` livres de `12 288 MiB`) precisa de permanecer aberto agora e a guarda `exclusive_gpu_job()` em `scripts/car_3d_trellis.py` bloqueia corretamente `Qwen-Image-Edit 2509`.
- **Estado do repositório:** zero alterações em `public/`, `data/`, `package.json`, sem `git commit`/`push`. Todos os artefactos experimentais estão isolados em `.cache/generic/sedan_curved_v11/`.
- **Próximo foco definido:** manter o Unity aberto por agora, fazer mais tarde apenas **correções pontuais** no Sedan (Passo 2 PBR + afinação de arestas no holograma) e aplicar todas as lições logo à primeira no **teste piloto do SUV**.

---

## 2. O que FUNCIONOU (manter no SUV e nos próximos segmentos)

| Etapa | Modelo / Ferramenta | Parâmetros / Notas Chave | Tempo / Métricas Verificadas |
|---|---|---|---|
| **Malha base curva** | `TRELLIS.2` (`sedan_wtivo_sym.glb`) | Sem Visual Hull; `44 937` verts, `66 492` tris, `1.85 × 4.72 × 1.44 m`, espelhos reais, simétrica em X | `1 837 960` B |
| **Geometria multi-vista** | `Direct3D-V3 1.1 @ 1024` (`mv-geo-v11`) | `int8_convrot`, `seed=2029`, `steps=16`, `cfg=4.0`, `denoise=1.0`, `mask_mode="alpha"`, 4 vistas clay (`front`, `back`, `left`, `right`) | `948.98 s` (`~15m50s`), pico VRAM `9 449 / 12 288 MiB`, bruto `49 954 208` B → simétrico `66 952 444` B (`2.78M` tris) |
| **Decimate pré-UV** | Blender 5.3 (`car_3d_blender_post.py`) | `--preserve-orientation --no-draco --drop-small 0 --decimate-target 250000 --smooth-iters 2 --edge-split-angle 0` | `44.74 s`, `249 983` tris, `6 064 320` B |
| **Base PBR 360°** | `retexture` single-view (`TRELLIS.2-4B`) | UV unwrap + `Image_0`/`Image_1` 2K WebP; normalização Blender `--keep-materials --no-draco --drop-small 0` | `107.79 s` + `5.52 s`, `79 458` tris, `3 236 852` B |
| **Remoção de fundo** | `BiRefNet` (`birefnet.safetensors`, MIT) | Substituto comercial de `rembg`/`RMBG-2.0`; `RemoveBackground` dá `1.0 = foreground` | Máscaras limpas sem halos |
| **Renderização ortogonal nativa** | ComfyUI `0.49.0` (`CreateCameraOrbit` + `RenderMesh`) | Pure PyTorch; `poles: "none"`; ordem exata `front (+Z), left (+X), back (-Z), right (-X)` | `9.23 s` (4 vistas + máscaras sobre `#7E838C`) |
| **Refino pixel-locked 4 vistas** | `Qwen-Image-Edit 2509` (Apache 2.0) | `steps=28`, `cfg=4.0`, `seed=2029`; `right = mirror(left)` | `front`: `466.22 s` (IoU `0.99294` / `0.98830`); `back`: `465.34 s` (IoU `0.99488` / `0.99085`); `left`: `469.73 s` (IoU `0.97636` / `0.97018`); `right`: IoU `0.97633` / `0.97128` |
| **Reprojeção UV 2K nativa** | ComfyUI `0.49.0` (`BakeTextureFromViews` + `ApplyTextureToMesh` + `SaveGLB`) | `--resolution 2048 --blend-exponent 4.0`; preserva `Image_0` e `Image_1` 2K (omitindo `metallic`/`roughness` em `ApplyTextureToMesh`) | `7.83 s`, `5 653 776` B |
| **Calibração cirúrgica ORM** | Blender (`Image_1` sem lentes 3D) | Pintura `G=0.34`, vidros e faróis/farolins `G=0.06`, `metallicFactor=1.0`, `roughnessFactor=1.0`, `doubleSided=False`; `Image_0` preservada bit-a-bit | `14 s`, `12 651 532` B (`sedan_curved_v11_textured.glb`) |
| **Rodas CAD `forma-3d` v2** | `forma 0.4.6` (WASM, build-time) + `car_3d_replace_wheels.py` | Split-5-spoke *two-tone*, `R_rim=0.244 m`, `PCD 5x114.3`, cubo liso sem logos; face maquinada `#f0f4f8` (`metallic=0.52`, `roughness=0.20`, `coat=0.45`), barril/flancos grafite `#20242c` (`metallic=0.55`, `roughness=0.38`), pneu mate `#17191d` (`roughness=0.86`, `specular=0.22`) | `646 ms` compile (`rim_face.glb` `265 540` B); `sedan_curved_v11_forma_v2.glb` **`2 362 356` B (2,25 MB)**, `6` objetos, `0` interseções BVH |
| **Correção da cava e furos no guarda-lamas** | `scripts/car_3d_replace_wheels.py` | `r_dir` superior `1.015`, `build_wheel_wells()` com raycast BVH (`poke_total=0`, `poke_upper_front=0`) e `fill_front_fender_holes()` (`triangle_fill` + normais para fora + UV da pintura pérola adjacente) | `sedan_step1_test.glb` **`2 366 940` B (2,26 MB)**, `holes_found=2`, `holes_filled=2` (`FL`/`FR`), `0` interseções BVH, `CONSOLE_ERROR_COUNT=0` |
| **Gate visual no modo Holograma real** | `applyHologram` (`src/three/holograma.ts`) | Renderizar sempre com a lógica real da app (sem `N8AO`, `NeutralToneMapping`, `#070b12` Obsidian) como validador de furos, continuidade de arcos e densidade de arestas | `preview_holograma_v2.png` (`2 696 050` B), `CONSOLE_ERROR_COUNT=0` |

---

## 3. O que FALHOU / Erros a Nunca Repetir

1. **Bug fatal de eixos no `ComfyUI-Trellis2` (`flow_euler.py:420-455`):** `FlowEulerMultiViewSampler._compute_view_weights_sparse` lê apenas `coords[:, 1]` e `coords[:, 3]`, **ignorando `coords[:, 2]` (Front/Back)**. Por isso `Trellis2MeshTexturingMultiView` (`mv-retexture`) e `Trellis2MeshWithVoxelMultiViewGenerator` (`coarse_mesh=None`) estão matematicamente quebrados upstream. **Nunca usar.**
2. **5 bugs em `Trellis2MultiViewTexturing` (`texture_projection_multiview.py`):** força `metallicFactor=0.0`, `roughnessFactor=0.9`, `doubleSided=True`, `norm_size=1.15`, faz V-flip sem virar ORM e corta para-choques em `ortho_scale=1.1`. **Nunca usar.**
3. **Visual Hull ortográfico como `coarse_mesh`:** falhou Gate 1 (`Direct3D-V3 1.1` coloca patches `8³` apenas ao longo da superfície de entrada; cantos retos de 90° e barras de espelho aprisionam o refino). Usar sempre uma malha curva (`TRELLIS.2`).
4. **`Trellis2PreProcessImage(remove_background=True)`:** armadilha de licença — usa `rembg` → `bria-rmbg-2.0.onnx` (BRIA RMBG-2.0, **não-comercial**). Usar `birefnet.safetensors` (MIT).
5. **Lentes 3D `#eef5ff` + `alpha=0.22` e `KHR_materials_transmission`:** criam névoa leitosa nos faróis e são incompatíveis com o `N8AO` da cena de comparação (`Scene3D.tsx`). Usar apenas textura 2K projetada + ORM (`G=0.06` em vidros/óticas).
6. **Blender `--drop-small 0.01` pós-UV unwrap:** destrói faces separadas por costuras UV. Usar sempre `--drop-small 0` depois da criação de UVs/texturas.
7. **Prompts `Qwen-Image-Edit 2509` sem travar explicitamente o teto, pilares e lábio inferior:** em `front_edited.png` e `back_edited.png`, o modelo pintou o teto e pilares A/C de preto (fundidos com os vidros) e a base inferior do para-choques dianteiro de preto (em conflito com o lábio branco-pérola de `left_edited.png`), gerando gradiente escuro no topo e ondulação cinzento-preta no canto 45° após o `BakeTextureFromViews`.
8. **Autodetect de raio em `car_3d_replace_wheels.py`:** leu a altura do guarda-lamas em `0.40 <= z <= 0.90` e devolveu `0.44 m` (clamped). Passar **sempre** `--wheel-radius` e `--tire-width` medidos/reais.
9. **Duplo-gamma em `bpy` ao ler `Image_0` para máscaras ORM:** distorcia a segmentação dos vidros escuros; corrigir a conversão linear/sRGB antes de gerar máscaras.
10. **`Alloy_Machined` com `metallic=0.90` no tema `Obsidian` (`envMapIntensity=0.42`):** refletia o céu escuro do estúdio e parecia demasiado escura. Afinado para `#f0f4f8`, `metallic=0.52`, `roughness=0.20`, `coat_weight=0.45`, `coat_roughness=0.08`.
11. **Upload para o Google Colab via chunks base64 em `colab-mcp`:** atingiu `429 RESOURCE_EXHAUSTED` a meio do envio; Colab descartado em favor da RTX 3060 local.
12. **`Unity.exe` aberto em simultâneo com ComfyUI local:** 3 processos Unity ocupavam ~`9.7 GB / 12 GB` VRAM, impedindo o `Qwen-Image-Edit 2509`. Nunca contornar `exclusive_gpu_job()`.
13. **Malha coarse `TRELLIS.2` sem `Trellis2Remesh` (e fora de `[-0.5, 0.5]³`):** `keep_only_shell=True` sozinho não remove faces internas nem arestas *non-manifold* (`60,73 m²` e `23 406` *non-manifold* no SUV v1), levando o `Direct3D-V3 1.1` a esculpir interior+exterior (40 min, `9,9M` tris, `78,4 m²`) e o `Decimate 250k` a rasgar a carroçaria. Correr sempre `Trellis2Remesh` (`dual_contouring 512`, `remove_inner_faces=True`, `remove_floaters=True`) sobre o GLB bruto já normalizado em `[-0.5, 0.5]³` (nunca em metros reais) e validar `non_manifold` baixo antes do Gate 1.
14. **Buracos retangulares de patch `8³` do `Direct3D-V3 1.1` em portas planas (`denoise=1.0`):** em `comfy_extras/nodes_direct3d_v3.py:217`, com `--denoise 1.0` o `KSampler` deita fora 100% do SDF estanque da `coarse_mesh` e regenera ruído puro em blocos `8³` (`VIEW_SHARPNESS=8` isola a porta 100% em `left_clay`/`right_clay`). No SUV v2 (`denoise=1.0`), portas planas + `front_clay` queimado (`42% > 235`) abriram buracos retangulares (`door_bnd=676` no `raw`, `1 856` em `250k`, `rayX` com falhas). **Correção definitiva validada no SUV v3 (`denoise=0.65` + `views_clay_v3/`):**
    - Default de `--denoise` em `scripts/car_3d_pbr.py` (`mv-geo-v11`) alterado de `1.0` para **`0.65`** (ancora no SDF estanque da `coarse_mesh` e `--self-test` validado).
    - Calibrar exposição/contraste no Gate 0 com nomes isolados `<car_id>_*_clay.png` (nunca sobrescrever `ComfyUI/input/*_clay.png`): `pct_gt_235 == 0%`, `edge_white_px == 0`, `door_std >= 12`.
    - Correr check automático `rayX` (35 raios nas portas) logo no `*_d3dv3_1_1_raw.glb`: SUV v3 passou **`35/35` com `2` hits (`miss_count=0`)**, `extents=[1.8539, 4.4996, 1.6494]`, `area=36.36 m²`, `boundary=11 125` (`-53%` vs v2, `-85%` vs v1), portas visualmente **100% lisas** sem remendos.
    - **Zona cega a 45° nos cantos traseiros:** em `nodes_direct3d_v3.py`, `VIEW_SHARPNESS=8` faz `cos(45°)^8 ≈ 0,0625`. Bolsos profundos e escuros nos cantos inferiores de `back_clay.png` em conflito com uma `coarse_mesh` mais arredondada (gerada só do 3/4 dianteiro) criam pequenas mossas nos cantos traseiros. **Prevenção:** evitar cavidades fundas/escuras nos cantos do para-choques traseiro na vista `back_clay` dos próximos carros; no SUV v3 aplicou-se alisamento gaussiano cirúrgico (`smooth_rear_corners.py`).

---

## 4. Defeitos Ainda Visíveis no Sedan (Sobretudo no Modo Holograma)

### A. Modo Holograma (`src/three/holograma.ts` — `preview_holograma_v2.png`)
- **Desequilíbrio grave nas rodas `forma-3d`:** com `edgeThreshold = 18°`, as 4 rodas concentram **71,3% de todas as arestas** (`51 168` de `71 783` segmentos, `12 792`/roda), enquanto o `Car_Body` tem apenas **`20 247` arestas (`28,2%`)**. Em vistas afastadas (`1. 3/4 Frente`, `4. 3/4 Traseira`), a sobreposição em `AdditiveBlending` satura as jantes quase para branco.
- **Rodas sem UV:** apenas `Car_Body` tem `uv=true` (`Wheel_*` e `Wheel_Wells` têm `uv=false`). Mesmo quando existir `lineMap` na carroçaria, as rodas continuarão a cair em `EdgesGeometry(18°)` em `src/three/holograma.ts`.
- **Micro-tracejado e segmentos soltos na carroçaria:** sem `lineMap`, a malha orgânica `Direct3D-V3 1.1` produz tracejado ruidoso nas curvas (visível em `2. Close-up Frente / Farol`, para-choques inferior, cavas de nevoeiro, puxador em `3.` e farolins/para-choques traseiro em `4.`).

### B. Modo PBR Branco-Pérola (Passo 2 pausado)
- **Teto e pilares A/C pretos** em `front_edited.png` e `back_edited.png`.
- **Conflito de cor no lábio inferior dianteiro** entre `front_edited.png` (preto) e `left_edited.png` (branco-pérola), criando mancha/ondulação no canto 45° em `Close-up Frente / Farol`.
- **Malha base `Direct3D-V3 1.1 @ 1024`:** micro-pitting/riscos na saia lateral, ligeira costura vertical na junção da porta dianteira e leve ondulação na aresta inferior do para-choques.

### C. Furos na cava dianteira (`FL`/`FR`) — JÁ CORRIGIDO
- Diagnóstico provado em `sedan_curved_v11_textured.glb` e `geo_250k.glb`: **2 loops de bordo geométricos reais simétricos** (`FL`: 11 arestas, ~`12.7 × 7.6 cm`; `FR`: 9 arestas, ~`12.1 × 7.4 cm`) em `z ∈ [0.7007, 0.7762]` (**4 a 8 cm acima** do corte de `remove_old_wheels()`).
- **Resolvido automaticamente** por `fill_front_fender_holes()` em `scripts/car_3d_replace_wheels.py` (`sedan_step1_test.glb`, verificado em `comparacao_step1_cava.png` e `preview_holograma_v2.png`).

---

## 5. Política de Licenças (Comercial-Safe)

| Estado | Modelo / Ferramenta | Licença | Uso Permitido |
|---|---|---|---|
| **PERMITIDO** | `Direct3D-V3 1.1` | MIT | Geometria multi-vista comercial |
| **PERMITIDO** | `TRELLIS.2-4B` | MIT | Malha curva inicial + UV/base PBR |
| **PERMITIDO** | `BiRefNet` (`birefnet.safetensors`) | MIT | Remoção de fundo comercial |
| **PERMITIDO** | `Z-Image-Turbo` | Apache 2.0 | Imagens concept neutras |
| **PERMITIDO** | `Qwen-Image-Edit-2509` | Apache 2.0 | Refino pixel-locked de materiais |
| **PERMITIDO** | `Meta DINOv3` | Permissão comercial | Conditioning interno do `Direct3D-V3 1.1` |
| **PERMITIDO (BUILD-TIME)** | `forma-3d` / `sculta-3d` | GPL-3.0 | **Apenas ferramenta externa de build** — nunca importar em `src/` nem `package.json` |
| **BLOQUEADO** | `Qwen-Image 2.1` | Não-comercial | Proibido |
| **BLOQUEADO** | `briaai/RMBG-2.0` (`rembg` default) | Não-comercial | Proibido |
| **BLOQUEADO** | `Hunyuan3D` | Restrita / NC | Proibido |
| **BLOQUEADO** | `FLUX.1-dev` | Não-comercial | Proibido |
| **BLOQUEADO** | `PartPacker` | Não-comercial | Proibido |

---

## 6. Plano para Retomar (Correções Pontuais no Sedan + Piloto no SUV)

### A. Retomar Passo 2 PBR no Sedan (quando `Unity.exe` estiver fechado)
1. Confirmar GPU livre e ComfyUI `0.49.0` online (`http://127.0.0.1:8188/system_stats`).
2. Correr o script já pronto [run_paint_ref_v2.py](file:///d:/codex/Comparador%203d%20carros/comparador-3d-v5/comparador-3d/.cache/generic/sedan_curved_v11/polish_v2/run_paint_ref_v2.py) (`front_edited_v2.png` + `back_edited_v2.png` com teto, pilares A/C, espelhos e lábio inferior travados em branco-pérola).
3. Validar IoU e inspecionar visualmente `edited_views_sheet_v2.png` (confirmar eliminação do teto preto e consistência do lábio inferior com `left_edited.png`).
4. Correr `bake-views` 2K sobre `sedan_curved_v11_base_pbr.glb` → calibrar `Image_1` ORM (pintura `0.34`, vidros/óticas `0.06`) → correr `scripts/car_3d_replace_wheels.py` corrigido com `--forma-parts-dir .cache/generic/sedan_curved_v11/forma_v2 --wheel-radius 0.338 --tire-width 0.232 --rim-two-tone`.
5. Renderizar comparação Three.js 4×2 final (`Obsidian` + `N8AO`) e revalidar no modo Holograma.

### B. Correções pontuais recomendadas em `src/three/holograma.ts` (apenas quando autorizadas)
- Aplicar `edgeThreshold` mais alto (ex.: `30–40°`) ou `lineOpacity` reduzida especificamente para meshes `Wheel_*` (evita saturação branca nas vistas 3/4 afastadas).
- Avaliar `lineMap` gerada na UV do `Car_Body` (ou `edgeThreshold` ligeiramente acima de `18°` para malhas densas) para reduzir micro-tracejado nas curvas.

### C. Checklist pronto para o piloto no **SUV**
1. **Gate 0 (Clay RGBA):** gerar 4 vistas clay neutras (`max_chroma_diff=0`, `#7F7F7F`, zero sombras, `BiRefNet`, `left == fliplr(right)`).
2. **Malha curva base:** gerar `suv_wtivo_sym.glb` via `TRELLIS.2` (nunca Visual Hull!), correr **`Trellis2Remesh(dual_contouring_resolution="512", remove_inner_faces=True, remove_floaters=True)` sobre o GLB bruto já normalizado em `[-0.5, 0.5]³`** (nunca em metros reais), validar `area_m2` e `non_manifold` baixo antes do Gate 1, simetrizar em X, espelhos reais, `--no-draco`.
3. **Gate 1 (Geometria):** `mv-geo-v11` (`Direct3D-V3 1.1 @ 1024`, `int8_convrot`, **`--denoise 0.65`**, vistas isoladas `<car_id>_*_clay.png` com `pct_gt_235=0%` e `door_std>=12`) sobre a malha curva estanque (`Trellis2Remesh 512` em `[-0.5, 0.5]³`, `signed_vol > 0`, `rayX` portas `2` hits) → rodar `audit_rayx_doors.py` logo no `raw.glb` (`miss_count == 0`) e inspecionar close-ups antes de avançar.
4. **Decimate & Base PBR:** `--decimate-target 250000 --drop-small 0 --preserve-orientation --no-draco` → `retexture` single-view → `render-views` (4 vistas ortogonais).
5. **Edição pixel-locked (`Qwen-Image-Edit 2509`):** travar desde o início nos prompts de `front` e `back` a **cor do teto, barras/pilares A-C, espelhos e saia/lábio inferior** consistentes com `left`! Confirmar IoU `>= 0.97` e inspecionar folha em full-res antes do bake.
6. **`bake-views` 2K + ORM:** reprojetar 2K e calibrar `Image_1` (pintura `0.34`, vidros/óticas `0.06`, sem lentes 3D `#eef5ff`).
7. **Rodas CAD `forma-3d` v2:** medir raio e largura **reais** do SUV (nunca confiar no autodetect!), adaptar `rim_face.forma` se necessário (ex.: mais diâmetro/perfil SUV), rodar `car_3d_replace_wheels.py` corrigido (`r_dir=1.015`, raycast BVH `poke_total=0`, `fill_front_fender_holes()`), validar `0` interseções BVH e `< 8 MB`.
8. **Gate Visual Duplo:** renderizar comparação Three.js 4×2 PBR (`Obsidian` + `N8AO`) **E** `preview_holograma` (`applyHologram` real da app) antes de aprovar.

---

## 7. Inventário de Ficheiros e Estado do Git

### GLBs principais (`.cache/generic/sedan_curved_v11/`)
- `sedan_curved_v11_d3dv3_1_1_raw.glb` — `49 954 208` B (saída bruta `Direct3D-V3 1.1 @ 1024`)
- `sedan_curved_v11_geo_sym.glb` — `66 952 444` B (simetrizada em X)
- `sedan_curved_v11_geo_250k.glb` — `6 064 320` B (`249 983` tris)
- `sedan_curved_v11_base_pbr.glb` — `3 236 852` B (`79 458` tris, UV + base PBR 2K)
- `sedan_curved_v11_bake2k_baked.glb` — `5 653 776` B (após `BakeTextureFromViews` 2K)
- `sedan_curved_v11_textured.glb` — `12 651 532` B (após calibração ORM)
- `sedan_curved_v11_final.glb` — `2 310 232` B (com rodas `forma-3d` v1)
- `sedan_curved_v11_forma_v2.glb` — `2 362 356` B (com rodas `forma-3d` v2 *two-tone* + `Wheel_Wells` BVH)
- `polish_v2/sedan_step1_test.glb` — `2 366 940` B (**mais completo até agora**: rodas `forma_v2` + furos `FL`/`FR` fechados + `r_dir=1.015`)

### Peças CAD `forma-3d` v2 (`.cache/generic/sedan_curved_v11/forma_v2/`)
- `rim_face.forma` (`5 841` B), `rim_face.glb` (`265 540` B), `rim_face_v2_preview.png` (`379 098` B)
- `brake_disc.glb` (`292 300` B), `brake_caliper.glb` (`44 000` B)

### Previews guardados
- `.cache/generic/sedan_curved_v11/gate1_curved_geo_check.png` (`2 569 228` B)
- `.cache/generic/sedan_curved_v11/edited_views_sheet.png` (`679 440` B)
- `.cache/generic/sedan_curved_v11/comparacao_curved_v11.png` (`2 942 410` B)
- `.cache/generic/sedan_curved_v11/comparacao_rodas_nativas_vs_forma.png` (`3 087 786` B)
- `.cache/generic/sedan_curved_v11/comparacao_forma_v1_vs_v2.png` (`2 335 309` B)
- `.cache/generic/sedan_curved_v11/polish_v2/comparacao_step1_cava.png` (`2 240 796` B)
- `.cache/generic/sedan_curved_v11/polish_v2/preview_holograma_v2.png` (`2 696 050` B)

### Scripts e ponto de retoma
- `polish_v2/run_paint_ref_v2.py` (`5 451` B) — pronto a correr quando o Unity fechar
- `scripts/car_3d_pbr.py` (`mv-geo-v11`, `retexture`, `render-views`, `paint-ref`, `bake-views`)
- `scripts/car_3d_replace_wheels.py` (atualizado com `r_dir=1.015`, raycast BVH `Wheel_Wells`, `fill_front_fender_holes()`, `--rim-two-tone`)

### `git status --short` nesta data
- **Modificados:** `docs/3d-pipeline.md`, `scripts/car_3d_blender_post.py`, `src/components/CarModel.tsx`, `src/components/Scene3D.tsx`, `src/three/Atmospheres.tsx`, `src/three/fitGltf.ts`, `src/three/materials.ts`, `tests/fitGltf.test.ts`
- **Novos (untracked):** `scripts/car_3d_pbr.py`, `scripts/car_3d_refine_details.py`, `scripts/car_3d_replace_wheels.py`, `scripts/car_3d_visual_hull.py`, `scripts/workflows/`
- **Intactos:** `public/`, `data/`, `package.json`
