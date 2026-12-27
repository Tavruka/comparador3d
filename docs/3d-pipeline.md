# Pipeline 3D (carros) — estado e mapeamento

## Objetivo
Gerar modelos 3D (GLB) por veículo para usar no comparador, com fallback para a silhueta paramétrica (`src/three/silhouette.ts`) quando não houver GLB.

## O que existe (validado)
- GLBs em `public/models/` (todos convertidos para Draco nível 6, só `POSITION`+`NORMAL`, sem materiais/UVs):
  - `bmw/ix3_real_car.glb` — a partir de foto real (3/4), normalizado, 40,7 KB (2,27 MB antes; só em dev: `devOnly` no manifesto).
  - `generic/suv_concept_45.glb` — conceito SUV genérico (fallback de todos os SUVs), 30,8 KB (2,51 MB antes).
  - As texturas PBR originais não são usadas: o holograma e o clay substituem sempre os materiais.
- Scripts:
  - `scripts/car_3d_pipeline.py` - wrapper carro (concept/to3d/combo). Prompt de clay model sem reflexos/sombras, vista 3/4 40°/15°, `--faces` default 18000.
  - `scripts/car_3d_blender_post.py` - pós-processamento carro (limpeza, orientação, escala mm, deteção automática frente/traseira, `EDGE_SPLIT` 30° + `WEIGHTED_NORMAL`, export GLB Draco sem materiais/UVs).
  - `scripts/car_3d_blender_merge.py` - merge exterior+interior, mantendo os objetos `Exterior` e `Interior` separados (o Three.js oculta `Interior` no holograma).
- Base técnica: ComfyUI (`http://127.0.0.1:8188`) + `D:\codex\export\tools\trellis2_pipeline.py` (imagem → TRELLIS.2 → GLB).

## Comandos
Conceito (3/4 40°/15°, clay model):
```bash
python scripts/car_3d_pipeline.py concept --out .cache/<id>_concept.png --body "compact SUV"
```

Imagem → GLB (com normalização carro; `*_car.glb` em Draco, tipicamente <300 KB):
```bash
python scripts/car_3d_pipeline.py to3d --image <img> --name <ID> --length-mm <L> --width-mm <W> --height-mm <H> --out-dir .cache/car3d_<id>
```

Combo exterior + interior (objetos `Exterior`/`Interior` separados no GLB):
```bash
python scripts/car_3d_pipeline.py combo --exterior-image <ext.png> --interior-image <int.png> --name <ID> --out-dir .cache/car3d_<id> --length-mm <L> --width-mm <W> --height-mm <H>
```

Os GLBs usam `KHR_draco_mesh_compression`. O decoder está servido localmente em `public/draco/` (usado por `CarModel.tsx` e `exportSprites.ts`), sem depender de CDN.

Converter/reprocessar um GLB existente para Draco (sem `--length-mm/--width-mm/--height-mm` mantém a escala atual):
```bash
blender -b --factory-startup --python scripts/car_3d_blender_post.py -- --input public/models/generic/suv_concept_45.glb --output <out.glb>
```


## Mapeamento para “todos os carros” (plano)
1. **Fonte de imagem por veículo**: usar `imageUrls`/foto real do catálogo quando existir; caso contrário gerar conceito 3/4 40° (prompt controlado).
2. **Normalização**: sempre passar dimensões reais (`length/width/height` mm) ao pós-processamento.
3. **Saída estável** (feito): GLBs em `public/models/<brand>/<id>.glb` + manifesto `data/models.json` (ver abaixo).
4. **Fallback** (feito): GLB do próprio carro → GLB genérico do tipo → silhueta paramétrica.
5. **Qualidade**: 1 vista = protótipo; para qualidade real usar multi-view (frente/lado/trás/3-4) e validação manual.
6. **Otimização**: decimação/LOD por carro (target faces), Draco nível 6, sem materiais/UVs, tamanho típico <300 KB por GLB.
7. **Licenças**: não publicar modelos/fotos sem licença; preferir renders próprios/conceitos gerados.

## Manifesto `data/models.json`
A app lê o manifesto em build (import estático em `src/data/modelAssets.ts`), valida-o em `src/lib/modelManifest.ts` e resolve o modelo de cada carro:
1. entrada cujo `carIds` inclui o id do carro (ex.: `cat-bmw-ix3`);
2. senão, entrada cujo `fallbackFor` inclui o tipo de carroçaria (`citadino`, `compacto`, `berlina`, `carrinha`, `suv`, `coupe`);
3. senão, silhueta paramétrica.

Entradas com `devOnly: true` só contam em `npm run dev`. Entradas inválidas são ignoradas com aviso na consola (e falham `tests/modelAssets.test.ts`, que também confirma que cada GLB existe em `public/`).

Campos: `id` (único), `path` (relativo a `public/`, a app junta o `BASE_URL`), `larguraCorpo` (fração da largura sem espelhos, 0–1), `carIds`, `fallbackFor`, `devOnly`, `sourceImage`, `dimsMm` (`length`/`width`/`height`), `generatedAt`, `quality` (`prototype`/`reviewed`/`final`).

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

Na app, `Silhueta` (com a prop `carro`) mostra o sprite do próprio carro ou do genérico do tipo; nos cartões do catálogo passar o rato roda o carro (360°). Sem sprites, ou se uma imagem falhar, volta a `public/silhuetas/<tipo>.webp`. Sprites inválidos no manifesto são ignorados (o modelo 3D continua a ser usado).

Gerar sem browser (Blender, Workbench, fundo transparente, escala fixa em metros):
```bash
blender -b --factory-startup --python scripts/car_3d_sprites_blender.py -- --input public/models/generic/suv_concept_45.glb --out-dir .cache/sprites/suv --length-mm 4500
```
`exportSprites.ts` faz o mesmo no browser (estilo holograma, `npm run dev` + consola) e descarrega `nome_00.png…`.

Registar modelo + sprites num só comando: `--render-sprites` (gera em Blender) ou `--sprites-dir <pasta>` (aceita `00.webp` ou `nome_00.png`), com `--sprites-count` (16) e `--sprites-default-frame`:
```bash
python scripts/car_3d_register.py --id generic-suv-concept-45 --glb public/models/generic/suv_concept_45.glb --brand generic --fallback-for suv --largura-corpo 0.81 --length-mm 4500 --render-sprites
```

## Limitações atuais
- 1 imagem → o lado oculto é inventado (defeitos).
- Interior gerado é aproximado (não é cockpit real detalhado).
- Precisa de batch + revisão humana (QA) antes de publicar.
