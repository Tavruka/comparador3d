# Pipeline 3D (carros) — estado e mapeamento

## Objetivo
Gerar modelos 3D (GLB) por veículo para usar no comparador, com fallback para a silhueta paramétrica (`src/three/silhouette.ts`) quando não houver GLB.

## O que existe (validado)
- GLBs em `public/models/` (convertidos para Draco nível 6; `POSITION`+`NORMAL`+`TEXCOORD_0`; materiais PBR opcionais via `--keep-materials` com WEBP q=88):
  - `bmw/ix3_real_car.glb` — a partir de foto real (3/4), normalizado, só em dev (`devOnly` no manifesto).
  - 7 conceitos genéricos em `public/models/generic/`:
    - `cabrio_concept_45.glb` — `188 000 B`
    - `coupe_concept_45.glb` — `183 052 B`
    - `estate_concept_45.glb` — `158 096 B`
    - `hatchback_concept_45.glb` — `193 720 B`
    - `sedan_concept_45.glb` — `653 036 B`, `130 285 tri` (com `sedan_concept_45_linhas.webp`, `1 440 090 B`, carregada **apenas** no modo *Wireframe*/holograma).
    - `suv_concept_45.glb` — `155 200 B`
    - `van_concept_45.glb` — `103 788 B`
  - **Aparência na app Three.js (`src/three/materials.ts`, `src/components/CarModel.tsx`, `src/components/Scene3D.tsx`)**:
    - Modo padrão: usa o **PBR embutido** do GLB quando existir (`hasEmbeddedPbrMaterial`: texturas `map`/`normalMap`/`roughnessMap`/`metalnessMap` ou múltiplos materiais distintos); caso contrário aplica **Maquete Mate de Estúdio** (veículo A branco cerâmico `#e2e6ec`, veículo B âmbar mate `#cf8b4e`, `clearcoat: 0.16`). No modo *Sobreposição* (`overlay`), o veículo B fica translúcido (`overlayGhost`, `depthWrite: false`).
    - **`N8AO` ativo** por defeito (desligado apenas quando `wireframe` está ativo, pois `allHologram = props.wireframe`).
    - `sedan_concept_45_linhas.webp` **não é carregada por defeito** (poupa 1,44 MB em rede + ~85 MB de VRAM); só carrega quando `wireframe || look === 'hologram'`.
    - O **holograma** é preservado no modo *Wireframe*.
    - `src/three/fitGltf.ts` preserva as normais **analiticamente** durante o *wheelbase warp* (`n.z /= dzScale` no espaço do mundo, sem `computeVertexNormals()` quando a malha já traz `normal`).
- Scripts:
  - `scripts/car_3d_pbr.py` — nova pipeline *hard-surface* PBR comercializável baseada em `scripts/workflows/car_hard_surface_pbr.json` (ver secção abaixo).
  - `scripts/car_3d_pipeline.py` — wrapper carro legado (concept/clean/prepare/to3d/combo) sem textura. Qwen/Z-Image e TRELLIS correm em série, com trava em `.cache/locks/comfy-gpu.lock`; o Unity tem de estar fechado.
  - `scripts/car_3d_blender_post.py` — pós-processamento carro (limpeza, orientação, escala mm, deteção automática frente/traseira, `--keep-materials`, `--symmetrize-x`, `--flatten-bottom`, `--smooth-iters`, `--drop-small`, `EDGE_SPLIT` default 60° + `WEIGHTED_NORMAL`, export GLB Draco mantendo UVs).
  - `scripts/car_3d_blender_merge.py` — merge exterior+interior, mantendo os objetos `Exterior` e `Interior` separados (o Three.js oculta `Interior`).
- Base técnica: ComfyUI (`http://127.0.0.1:8188`) + `scripts/car_3d_trellis.py` (conceito 2D e imagem → TRELLIS.2 → GLB). Cópia local da pipeline; `D:\codex\export\tools` fica intacto.

## Licenças comerciais verificadas

| Estado | Modelo / Componente | Licença | Notas |
| --- | --- | --- | --- |
| Permitido | `microsoft/TRELLIS.2-4B` | MIT | Geometria *coarse* (`1024_cascade`) e *texturing* PBR |
| Permitido | `wushuang98/Direct3D-V3` (incl. 1.1 `int8_convrot`) | MIT | Refinamento *hard-surface* com `dual_contouring` |
| Permitido | `Tongyi-MAI/Z-Image-Turbo` + `qwen_3_4b` | Apache 2.0 | Conceito 2D de estúdio neutro (`unet` + `clip`) |
| Permitido | `ae.safetensors` de `FLUX.1-schnell` | Apache 2.0 | VAE usado com Z-Image-Turbo |
| Permitido | `Qwen/Qwen-Image-Edit-2509` | Apache 2.0 | Opcional (limpeza/edição de vistas) |
| Permitido | `ZhengPeng7/BiRefNet` | MIT | Remoção de fundo comercializável |
| Permitido | `Meta DINOv3` | DINOv3 License | Uso comercial permitido; *gated* no HF; proíbe militar/nuclear/espionagem/armas |
| **Bloqueado** | `Qwen-Image 2.1` | Não comercial / restrita | Rejeitado por `assert_commercial_model_allowed` |
| **Bloqueado** | `briaai/RMBG-2.0` | Não comercial / restrita | Rejeitado por `assert_commercial_model_allowed` |
| **Bloqueado** | `Hunyuan3D` | Não comercial / restrita | Rejeitado por `assert_commercial_model_allowed` |
| **Bloqueado** | `FLUX.1-dev` | Não comercial / restrita | Rejeitado por `assert_commercial_model_allowed` |

## Pipeline hard-surface PBR (`car_3d_pbr.py` + `car_hard_surface_pbr.json`)
Workflow ComfyUI: `scripts/workflows/car_hard_surface_pbr.json` (`LoadImage` → `PixaromaRemoveBackground` → `Trellis2PreProcessImage` → `Trellis2MeshWithVoxelGenerator` → `Direct3DRefineConnectedClean` → `Trellis2LoadMesh` → `Trellis2SimplifyTrimesh` → `Trellis2MeshTexturing` → `Trellis2ExportMesh`).

Parâmetros padrão da *Cheat Sheet* PixelArtistry para **RTX 3060 12 GB**:
- `sparse_structure_steps` / `shape_steps`: `20` (`--coarse-steps`)
- `Direct3DRefineConnectedClean`: `steps=12` (`--refine-steps`), `resolution=1024`, `surface_extraction="dual_contouring"`, `dtype="fp16"`, `max_tokens=80000`
- `Trellis2SimplifyTrimesh`: `target_face_num=60000` (`--faces`), método `Cumesh`
- `Trellis2MeshTexturing`: `texture_steps=24` (`--tex-steps`), `resolution=1024` (`--tex-res`), `texture_size=2048` (`--tex-size`, aceitar `2048` ou `1024` em VRAM apertada)
- `seed` (geometria) e `tex_seed` (textura) **independentes** para permitir re-texturizar a mesma malha sem regenerar geometria
- Remoção de fundo / alpha (`--bg-mode`, `--birefnet-model`, `remove_background` **sempre `False`** em `Trellis2PreProcessImage`, `padding=32`, `max_size=1024`):
  - `--bg-mode birefnet` *(por defeito)*: insere os nodes nativos do ComfyUI `LoadBackgroundRemovalModel` + `RemoveBackground` (+ `InvertMask` + `JoinImageWithAlpha`, pois `RemoveBackground` devolve `1.0 = foreground` e `JoinImageWithAlpha` faz `1.0 - mask`) com `birefnet.safetensors` (`ZhengPeng7/BiRefNet`, licença MIT), em vez de `PixaromaRemoveBackground`, devolvendo imagem **RGBA de 4 canais**.
  - `--bg-mode alpha`: insere `JoinImageWithAlpha` ligando `image` e `alpha` do `LoadImage`, para PNGs já recortados com canal alpha existente.
  - **Descoberta de licença:** `Trellis2PreProcessImage(remove_background=True)` está **bloqueado** em `validate_graph_licenses()` porque `rembg 2.0.88` usa `bria-rmbg-2.0.onnx` (BRIA RMBG-2.0, não-comercial) por defeito.
- Guarda de licenças obrigatória: `assert_commercial_model_allowed` (e `validate_graph_licenses` recursivo sobre todo o grafo antes de submeter)

Subcomandos e flags úteis:
```bash
# Conceito neutro de estúdio via Z-Image-Turbo (Apache 2.0)
python scripts/car_3d_pbr.py concept --body sedan --out .cache/car3d_pbr/sedan.png

# Malha refinada Direct3D-V3 + PBR + pós-processamento Blender (--keep-materials)
python scripts/car_3d_pbr.py to3d-pbr --image .cache/car3d_pbr/sedan.png --name sedan --length-mm 4720 --width-mm 1850 --height-mm 1440

# Re-texturizar um GLB existente mantendo a geometria (seed independente)
python scripts/car_3d_pbr.py retexture --mesh .cache/car3d_pbr/sedan_geo.glb --image .cache/car3d_pbr/sedan.png --name sedan --tex-seed 3030 --tex-size 2048

# Inspecionar grafo JSON sem abrir rede / testar guarda de licenças offline
python scripts/car_3d_pbr.py to3d-pbr --image dummy.png --name test --dry-run-graph
python scripts/car_3d_pbr.py --self-test
```

## Comandos
Conceito (3/4 40°/15°, clay model):
```bash
python scripts/car_3d_pipeline.py concept --out .cache/<id>_concept.png --body "compact SUV"
```

Imagem → GLB (com normalização carro; `*_car.glb` em Draco):
```bash
python scripts/car_3d_pipeline.py to3d --image <img> --name <ID> --length-mm <L> --width-mm <W> --height-mm <H> --out-dir .cache/car3d_<id>
```
Passos por omissão:
1. Qwen Edit limpa a imagem de entrada: clay mate, fundo branco, sem logótipo, sombra ou reflexo. `--no-clean` só se já estiver limpa.
2. Qwen Edit gera as 4 vistas ortográficas (frente, trás, esquerda, direita), no mesmo espírito das personagens: `{vistas}/front.png` etc. `--views-dir` reutiliza vistas já revistas. `--single-view` salta este passo.
3. TRELLIS.2 multiview (`Trellis2MeshWithVoxelMultiViewGenerator_GGUF`) com essas vistas.
4. Remesh (dual contouring 512, tira floaters e camada interior) e simplify para 90 000 faces. Sem textura.
5. Blender: orientação, escala mm, EdgeSplit, Draco só com posição e normais.

Cada corrida grava as camadas em `{out-dir}/layers/`, para se poder repetir só o passo seguinte:

| Ficheiro | Camada |
| --- | --- |
| `00_source.png` … `02_right.png` | conceito, limpeza Qwen e 4 vistas |
| `03_trellis_*.png` | vistas depois do pré-processamento TRELLIS |
| `04_raw.glb` | malha do gerador, antes do remesh |
| `05_remesh.glb` | depois do remesh |
| `06_simplify.glb` | depois do simplify |
| `07_filled.glb` | depois de fechar buracos |
| `08_export.glb` | export TRELLIS (é o `{name}.glb`) |
| `09_car.glb` | depois do Blender (é o `{name}_car.glb`) |

Se o GLB final já existir, `to3d` reutiliza-o. `--force` volta a gerar. `--skip-simplify` deixa `{name}.glb` com a malha do remesh; o simplify continua gravado em `06_simplify.glb`.

Por omissão: `--faces 90000 --resolution 1024 --sparse-resolution 32`. `1024_cascade` / sparse 64 falhou outra vez no decode, com a GPU livre. Qwen e TRELLIS não correm em paralelo.

Combo exterior + interior (objetos `Exterior`/`Interior` separados no GLB):
```bash
python scripts/car_3d_pipeline.py combo --exterior-image <ext.png> --interior-image <int.png> --name <ID> --out-dir .cache/car3d_<id> --length-mm <L> --width-mm <W> --height-mm <H>
```

Os GLBs usam `KHR_draco_mesh_compression`. O decoder está servido localmente em `public/draco/` (usado por `CarModel.tsx` e `exportSprites.ts`), sem depender de CDN.

Converter/reprocessar um GLB existente para Draco (sem `--length-mm/--width-mm/--height-mm` mantém a escala atual):
```bash
blender -b --factory-startup --python scripts/car_3d_blender_post.py -- --input public/models/generic/suv_concept_45.glb --output <out.glb>
```

Flags de `scripts/car_3d_blender_post.py`:
- `--keep-materials` — mantém materiais e texturas no GLB (`export_materials="EXPORT"`, `export_image_format="WEBP"`, `export_image_quality=88`). Sem esta flag exporta sem materiais (`NONE`).
- `--symmetrize-x` — corta a metade `-X` com `bisect_plane` e aplica `Mirror` em X (`merge_threshold=0.0005`).
- `--flatten-bottom <m>` — nivela vértices sob a embaleira (`|y| < 0.24 * length` e `z < value`) para `z = value`.
- `--smooth-iters <n>` — iterações de *Corrective Smooth* (`LENGTH_WEIGHTED`, `factor=0.4`) antes de `EdgeSplit` + `WeightedNormal` (recomendado `2..4`; `0` desliga).
- `--drop-small <fração>` — remove ilhas desconectadas menores que essa fração do total de faces (ex.: `0.01`; `0` desliga).
- `--planar-angle <graus>` — *Decimate* planar opcional antes do shading (`0` desliga).
- `--edge-split-angle <graus>` — ângulo do `EdgeSplit` (default `60.0`; `0` desliga).

> **Nota prática (smoke test):** em GLBs já passados por `EdgeSplit` + Draco (passo ~`0.00029 m`), `--drop-small` vê arestas partidas como ilhas desconectadas e pode eliminar partes válidas da carroçaria. Nesses ficheiros usar **`--drop-small 0`** (ou soldar vértices previamente com limiar `>= 0.001 m`).

## Via da textura de linhas
Para modelos com malha pesada (ex.: sedan Direct3D), as linhas do holograma podem vir de uma textura cozida nos UVs em vez de `EdgesGeometry` (que na malha pesada deixava pontinhos). O holograma (`src/three/holograma.ts`) só usa esta via em modelos cujo manifesto tenha `linhas`; os restantes continuam com arestas pré-calculadas.

Passos (fora do Blender):
```bash
python scripts/car_3d_bake_linhas.py <malha_pesada.glb> <faces_leves>   # escreve linhas.webp + leve.glb (xatlas)
python scripts/car_3d_limpar_linhas.py linhas.webp linhas-limpa.webp  # tira manchas/pontos soltos
python scripts/car_3d_register.py --id <id> --glb <glb_normalizado> --linhas linhas-limpa.webp --largura-corpo ... --body-style ...
```
O `register --linhas` recusa GLBs sem `TEXCOORD_0` e copia a textura para `public/models/<brand>/<id>_linhas.webp` (o manifesto guarda o caminho em `linhas`).

Valores do holograma com textura em `HOLO` (`src/three/holograma.ts`): `texBase` 0,015, `texRim` 0,45, `texLines` 0,85, `hiddenStrength` 0,35 (lado escondido; só com `occlude`). A textura é carregada com `flipY=false` e `NoColorSpace`.

Estado: `generic-sedan-concept-45` já usa a via (`sedan_concept_45.glb` `653 036 B`, `130 285 tri`) + `sedan_concept_45_linhas.webp` (`1 440 090 B`, carregada **apenas** no modo *Wireframe*/holograma, poupando 1,44 MB em rede e ~85 MB VRAM no modo padrão). A malha pesada original (`8 641 640 B`, `6 537 204 tri`) ficou fora de `public/`, em `.cache/generic/sedan_pesado_public/sedan_concept_45.glb`. Os restantes genéricos e o iX3 continuam sem textura de linhas.


## Mapeamento para “todos os carros” (plano)
1. **Fonte de imagem por veículo**: usar `imageUrls`/foto real do catálogo quando existir; caso contrário gerar conceito 3/4 40° (prompt controlado).
2. **Normalização**: sempre passar dimensões reais (`length/width/height` mm) ao pós-processamento.
3. **Saída estável** (feito): GLBs em `public/models/<brand>/<id>.glb` + manifesto `data/models.json` (ver abaixo).
4. **Fallback** (feito): GLB do próprio carro → GLB genérico do tipo → silhueta paramétrica.
5. **Qualidade**: 1 vista = protótipo; o `to3d` gera as 4 vistas com Qwen e corre TRELLIS multiview. Rever as vistas antes de publicar.
6. **Otimização**: remesh + simplify a 90 000 faces, Draco nível 6, sem materiais (UVs só quando houver textura de linhas).
7. **Licenças**: não publicar modelos/fotos sem licença; preferir renders próprios/conceitos gerados.

## Manifesto `data/models.json`
A app lê o manifesto em build (import estático em `src/data/modelAssets.ts`), valida-o em `src/lib/modelManifest.ts` e resolve o modelo de cada carro:
1. entrada cujo `carIds` inclui o id do carro (ex.: `cat-bmw-ix3`);
2. senão, entrada cujo `fallbackFor` inclui o tipo de carroçaria (`citadino`, `compacto`, `berlina`, `carrinha`, `suv`, `coupe`);
3. senão, silhueta paramétrica.

Entradas com `devOnly: true` só contam em `npm run dev`. O GLB e os sprites continuam em `public/` para o servidor de desenvolvimento; o plugin `exclude-dev-only-public-assets` em `vite.config.ts` remove-os de `dist/` no build de produção. Entradas inválidas são ignoradas com aviso na consola (e falham `tests/modelAssets.test.ts`, que também confirma que cada GLB existe em `public/`).

Campos: `id` (único), `path` (relativo a `public/`, a app junta o `BASE_URL`), `larguraCorpo` (fração da largura sem espelhos, 0–1), `carIds`, `fallbackFor`, `bodyStyles`, `linhas` (webp/png relativo a `public/`, opcional), `devOnly`, `sourceImage`, `dimsMm` (`length`/`width`/`height`), `generatedAt`, `quality` (`prototype`/`reviewed`/`final`).

Registar um GLB gerado pela pipeline (copia para `public/models/<brand>/<id>.glb` e faz upsert pelo `id`):
```bash
python scripts/car_3d_register.py --id kia-ev3 --glb .cache/car3d_ev3/EV3_car.glb --brand kia --car-id cat-kia-ev3 --largura-corpo 0.92 --length-mm 4300 --width-mm 1850 --height-mm 1560
```
Usar `--fallback-for <tipo>` para um modelo genérico, `--dev-only` para modelos sem licença de publicação e `--dry-run` para ver a entrada sem escrever. Depois: `npm test` (valida o manifesto).

### Genéricos por carroçaria (`bodyStyles`)
Além de `fallbackFor` (tipo da app: citadino, compacto, berlina, carrinha, suv, coupe), uma entrada pode declarar `bodyStyles` (carroçaria do catálogo: Sedan, SUV, Hatchback, Estate, Coupe, Van, Cabrio). Ordem de resolução: `carIds` → `bodyStyles` → `fallbackFor`. Assim o Cabrio e a Van têm modelo próprio apesar de partilharem o tipo com o Coupé e a Carrinha. No registo: `--body-style Cabrio`.

## Sprites (vistas pré-renderizadas)
Uma entrada do manifesto pode declarar `sprites`: `{ "dir": "sprites/<brand>/<id>", "count": 16, "ext": "webp", "defaultFrame": 2, "width": 480, "height": 270 }` (só `dir` é obrigatório; os outros têm estes valores por omissão, `defaultFrame` = count/8). Ficheiros: `public/<dir>/00.webp … 15.webp`.

Convenção (igual em `exportSprites.ts` e `car_3d_sprites_blender.py`): 00 = frente, cada passo roda 360/count graus no sentido anti-horário visto de cima; com 16 vistas, 02 = 3/4 dianteiro (cartões), 04 = lateral com a frente à direita (listas, como as silhuetas), 08 = traseira.

Na app, `Silhueta` (com a prop `carro`) mostra o sprite do próprio carro ou do genérico do tipo; nos cartões do catálogo passar o rato roda o carro (360°). Sem sprites, ou se uma imagem falhar, o espaço fica vazio. Sprites inválidos no manifesto são ignorados (o modelo 3D continua a ser usado).

Gerar sem browser (Blender, Workbench, fundo transparente, escala fixa em metros):
```bash
blender -b --factory-startup --python scripts/car_3d_sprites_blender.py -- --input public/models/generic/suv_concept_45.glb --out-dir .cache/sprites/suv --length-mm 4500
```
`exportSprites.ts` faz o mesmo no browser (estilo holograma, `npm run dev` + consola) e descarrega `nome_00.png…`.

Registar modelo + sprites num só comando: `--render-sprites` (gera em Blender) ou `--sprites-dir <pasta>` (aceita `00.webp` ou `nome_00.png`), com `--sprites-count` (16) e `--sprites-default-frame`:
```bash
python scripts/car_3d_register.py --id generic-suv-concept-45 --glb public/models/generic/suv_concept_45.glb --brand generic --fallback-for suv --largura-corpo 0.81 --length-mm 4500 --render-sprites
```

## Ajuste dos genéricos às medidas
Na cena 3D o GLB genérico é escalado ao comprimento, à largura sem espelhos (`larguraCorpo`) e à altura de cada carro. Se o catálogo tiver entre-eixos, os eixos são reposicionados para essa medida, sem mudar o comprimento. Os sprites dos cartões continuam a ser a carroçaria genérica, à mesma escala de imagem.

Os modelos reais por carro ficam para depois de os genéricos estarem afinados, e só em local (`devOnly`): fotos e malhas sem licença não entram no build de produção.

## Limitações atuais
- As vistas de trás e de perfil geradas pelo Qwen podem desviar-se da frente; rever antes do TRELLIS.
- 1 imagem (`--single-view`) → o lado oculto é inventado (defeitos).
- Interior gerado é aproximado (não é cockpit real detalhado).
- Precisa de batch + revisão humana (QA) antes de publicar.
- Um genérico por carroçaria deforma-se para caber em carros muito diferentes (ex.: Topolino vs Smart #3); o envelope e o entre-eixos seguem o catálogo, o desenho continua genérico.

## Versões do sedan (comparação)
- **Antes do Claude (pesado, na app antes do patch):** `.cache/generic/sedan_pesado_public/sedan_concept_45.glb` — `8 641 640 B`, `6 537 204 tri`, sem UVs/sem textura (arestas/`EdgesGeometry`; pontinhos).
- **Claude (patch textura 2048):** `312 216 B`, 80k tri + textura `525 150 B` (2048×2048).
- **Intermédia (4096 refinada):** `1 056 952 B`, 240k tri, UVs + textura `1 632 444 B` (4096×4096).
- **Atual (na app):** `public/models/generic/sedan_concept_45.glb` (`653 036 B`, `130 285 tri`, UVs) + `sedan_concept_45_linhas.webp` (`1 440 090 B`, carregada só no modo *Wireframe*/holograma).
O manifesto (`data/models.json`, entrada `generic-sedan-concept-45`) aponta para a versão atual.


