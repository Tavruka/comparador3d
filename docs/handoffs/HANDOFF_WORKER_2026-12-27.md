# Handoff para o próximo worker — comparador-3d (2026-12-27, fim de tarde)

App React 19 + Vite 8 + Three.js 0.187 / R3F v9 + Tailwind v4 + Zod v4. UI em pt-PT. Lê também `.cursor/rules/comparador-3d.mdc`, `docs/3d-pipeline.md`, `docs/propriedade-dados.md`, `docs/curadoria-crawler.md`, `docs/arvore-crawler.md` e `docs/estado-dados.md`.

`HANDOFF_CURSOR.md` está atrás deste working tree. Confirma com `git status` e com os docs acima. Não assumas que alguma alteração desta lista já foi commitada.

Chat de origem: estado do comparador 3D, `20d7ef46-0a2e-4eea-9849-d6cd62a8e8d0`.

## Direção

Fechar primeiro os **GLBs genéricos à escala real**. Carros reais só depois, e só em local, por direitos de imagem. Fluxo futuro dos reais: foto oficial já na cache → Qwen Edit (limpar + 4 vistas) → TRELLIS → registo. Não gerar o iX3 de raiz.

## Git

- `main` local, sem push.
- Working tree suja (curadoria, catálogo, pipeline 3D, genéricos, frontend, testes, docs). Não fazer commit nem push sem pedido explícito.
- Nunca commitar `data/sources/official.json`, `data/sources/merged-local.json`, `*.zip`, `*.patch`, `dist/`, `.cache/`.
- Commits pequenos por tema. Sem `--no-verify`. Sem force-push.
- No PowerShell usar `;`, não `&&`.

Portas antes de cada commit:

```powershell
npx tsc --noEmit ; npm test ; npm run build
```

Context7 antes de APIs de React 19, Three.js 0.187, R3F v9, Tailwind v4 ou Zod v4. QA visual com Playwright a 390 / 1024 / 1440.

## Contratos

- 3D ↔ frontend: só `data/models.json` + `scripts/car_3d_register.py`. O frontend não referencia caminhos de GLB ou sprites à mão.
- Dados ↔ frontend: só `public/data/veiculos-abertos.json`, gerado por `npm run dados:publicar`, mais `npm run dados:validar`.
- Mudar um contrato implica atualizar o teste no mesmo commit (`tests/modelAssets.test.ts`, `tests/publicCatalog.test.ts`, e os testes novos de crawler/versão quando o contrato for esse).
- Um executor por domínio. Não editar em paralelo os mesmos ficheiros.

| Executor | Pode alterar |
| --- | --- |
| 3D/Pipeline | `scripts/car_3d_*`, `public/models/`, `public/sprites/`, `public/draco/`, `data/models.json`, `src/three/`, `src/components/CarModel.tsx`, `src/utils/exportSprites.ts` |
| Dados/Curadoria | `data/curation/`, `data/sources/`, `server/`, `public/data/veiculos-abertos.json`, `tests/goldenSpecs.test.ts`, `tests/publicCatalog.test.ts` |
| Frontend/UX | `src/views/`, `src/components/hud/`, `src/components/infographics/`, `src/components/Silhueta.tsx`, `src/hooks/`, `src/lib/` |
| QA/Visual | Playwright e testes; só leitura no código de produção |

## Dados — o que já está fechado

Fonte de verdade do estado: `docs/estado-dados.md` (gerado por `npm run dados:validar` em 2026-12-27T14:22:27Z).

- Catálogo público: **93 carros** = 14 oficiais + 79 crawler. 22 exclusões. `priceEur` null em todas. 0 conflitos ASTRA. Confiança: high 13, medium 10, low 10, unverified 60.
- Curadoria única: `data/curation/catalog-overrides.json` (93 overrides). Não editar `veiculos.json`, `official.json` nem `rdw.json` à mão.
- Donos dos campos: `docs/propriedade-dados.md`. ASTRA eDatenblatt com `ta_and_variant` confirma dimensões a 1 mm. A base aberta (`rdw.json`) só cruza e nunca aparece na UI. A página oficial não autoriza reutilizar dados no público; o URL fica só no catálogo local.
- Identidade pública (`model`, `powerHp`, `fuelType`, `bodyStyle`, dimensões) copia a entrada local já curada. Um spec extra só entra se a corroboração bater e a página não der só um intervalo. Intervalos WLTP ficam em `versionNote`; o escalar fica `null`.
- MINI Cooper 3/5 portas, Cabrio e Elétrico já não copiam as medidas do Aceman. Clubman excluído. iX3 40 é Neue Klasse (`11HR`, 4782×1895×1635), não o G01. i7 publicado é o 60 (`71HY`), não o M70.
- Golden: `data/curation/golden-set.json`, textos em `tests/golden/specs/`, snapshots locais em `.cache/golden-snapshots/` (gitignored).

Lacunas que ficam `null` até haver fonte:

- 11 oficiais sem texto arquivado: Polestar 3, Yaris, C-HR, Raval, Born, Formentor, Lexus ES, Aceman, XPENG G6/G9/P7.
- O parser lê mala, binário, CO₂, bateria e autonomia, mas **não os grava** no `VehicleData`. O catálogo crawler depende da curadoria para esses campos.
- `npm run analisar` já encheu páginas de serviço com preços falsos. `veiculos.json` foi revertido. Não voltar a gravar preços inventados.

## Crawler — ordem, sem reabrir sites

Cache Playwright/Stagehand fica. Não apagar `.cache/vehicle-text/` nem `.cache/vehicle-data.json`.

| Ficheiro | Papel |
| --- | --- |
| `.cache/catalog-all.json` | Links que o site mostrou |
| `.cache/site-tree.json` | Árvore marca → modelo → páginas → versões |
| `.cache/vehicle-text/` | Texto integral das páginas já abertas |
| `.cache/vehicle-data.json` | Cache das fichas visitadas |
| `data/sources/veiculos.json` | Fichas extraídas, em bruto (só-leitura para o publicador) |
| `.cache/crawler-inventory.json` | Modelo no site vs informação na cache |
| `.cache/standvirtual-novos.json` | Checklist de modelos novos. Não cura fichas |
| `.cache/version-specs.json` | Versões extraídas do texto arquivado |

```powershell
npm run dados:estrutura
npm run analisar
npm run dados:inventario
npm run dados:checklist
npm run dados:versoes
```

Depois: curar o catálogo local por versão (identidade, motorização, potência, medidas). Só então estruturar a ASTRA e cruzar. Uma visita nova ao site só quando o inventário mostrar modelo com link e sem página arquivada. Marcas sem links (Tesla, Volvo, Ford, Škoda quase vazia) precisam de descoberta de links, não de curadoria da cache.

`LIMIT=0` / `ALL_MODELS=1` percorre a árvore inteira sem mudar `DELAY_MS` nem `SETTLE_MS`. O valor por omissão continua a ser 5 modelos por marca.

## UX já aplicada

- Catálogo: filtros recolhíveis no telemóvel e um selo por cartão.
- Rankings: `<select>` no telemóvel.
- Home: duelos da mesma família, comprimento até 15%; o texto mostra o nome e o delta.
- Comparador: destaques só com métricas comparáveis; comprimento só se a diferença for ≥ 20 mm ou 1%; no telemóvel os destaques ficam recolhíveis e o dock fica fixo em baixo.
- Aviso legal reduzido a `Fontes e aviso legal`. `EV` mostra-se como `Elétrico`.
- Falta a passagem visual dos genéricos novos a 390 / 1024 / 1440. Pares úteis: i7 vs Cooper, iX2 vs Polestar 3.

## 3D — estado da pipeline

Cópia no projeto: `scripts/car_3d_pipeline.py`, `scripts/car_3d_trellis.py`, `scripts/car_3d_blender_post.py`, `scripts/car_3d_register.py`, `scripts/car_3d_sprites_blender.py`.

Não alterar `D:\codex\export\tools` nem a pipeline de personagens do Tavruka. Se faltar algum script, copiar para esta pasta.

- ComfyUI: `http://127.0.0.1:8188`.
- Qwen/Z-Image e TRELLIS em série. Trava: `.cache/locks/comfy-gpu.lock`. No fim de cada passo, libertar VRAM com `/free`.
- Se `Unity.exe` estiver aberto, o script recusa arrancar. Unity Hub pode ficar aberto.
- Defaults da 3060: `--resolution 1024 --sparse-resolution 32`. `1024_cascade` / sparse 64 rebenta o decode. Não voltar a essa combinação.
- Blender 5.3: `C:\Program Files\Blender Foundation\Blender 5.3\blender.exe`.
- GLB: Draco nível 6, só `POSITION`+`NORMAL`, sem materiais nem UVs. O holograma substitui os materiais. EdgeSplit 30° + weighted normals já entram no pós-processamento.
- Sprites: 16 WEBP 480×270. 00 frente, 02 3/4, 04 lateral, 08 traseira.
- iX3 `devOnly`: o plugin `exclude-dev-only-public-assets` em `vite.config.ts` tira o GLB e os sprites de `dist/`. Em `public/` ficam para `npm run dev`.

### Genéricos

Publicados, com sprites novos e `larguraCorpo` recalibrado à porta da malha:

- `public/models/generic/sedan_concept_45.glb`
- `public/models/generic/hatchback_concept_45.glb`
- `public/models/generic/coupe_concept_45.glb`
- `public/models/generic/estate_concept_45.glb`
- `public/models/generic/cabrio_concept_45.glb` (capota aberta)
- `public/models/generic/suv_concept_45.glb`

Van: `public/models/generic/van_concept_45.glb` continua a malha anterior. A regeneração HQ ficou com jantes derretidas e está só em `.cache/generic/van_hq/`. Não a publiques.

As malhas novas leem jantes, faróis e portas melhor do que as anteriores, mas continuam clay e mais moles do que os conceitos 2D. Ainda não chegam ao sprite antigo do iX3.

Não uses `.cache/per-car/bmw-ix3_concept.png`. Esse conceito parece o iX3 G01, não o Neue Klasse. O `to3d` dessa imagem foi interrompido e não deve ser retomado. Fotos oficiais já em cache: `.cache/ix3_front.webp`, `.cache/ix3_driving.webp`, `.cache/ix3_rear.webp`. Um ensaio Qwen Edit ficou em `.cache/per-car/qwen_edit_ix3.py` (gitignored). Modelos Qwen estão no ComfyUI em `C:\Ai\ComfyUI-Easy-Install-Windows\ComfyUI-Easy-Install\ComfyUI\models`.

Resolução no manifesto: `carIds` → `bodyStyles` → `fallbackFor` → silhueta. `devOnly` só em `npm run dev`.

## Próximo trabalho, por esta ordem

1. Abrir o comparador e ver os genéricos novos à escala real (i7 vs Cooper, iX2 vs Polestar 3) a 1440 e a 390. Confirmar que o SUV se lê como SUV e que a van publicada ainda é a malha antiga.
2. Se a malha continuar mole face ao conceito 2D, acrescentar detalhe na pipeline **deste** projeto (malha / normais) e republicar só o que ficar melhor. A van só entra quando as jantes forem legíveis.
3. GLBs de carros reais só depois disso, e só locais (`devOnly` ou fora de `dist/`). Foto da cache → Qwen Edit → 4 vistas → TRELLIS → `car_3d_register.py`. Não gerar o iX3 de raiz.
4. Dados: a partir do texto já arquivado, gravar na ficha mala, binário, CO₂, tara e versão, sem misturar versões e sem publicar URL. Os 11 oficiais sem texto ficam em falta até haver página arquivada.

## O que não fazer

- Não reabrir fabricantes só para inventariar.
- Não apagar a cache de texto.
- Não publicar preços, `imageUrls`, nem menções à base aberta.
- Não cruzar ASTRA enquanto a ficha ainda mistura versões.
- Não correr Qwen e TRELLIS ao mesmo tempo, nem com o Unity aberto.
- Não substituir a van publicada pela HQ de `.cache/generic/van_hq/`.
- Não commitar `.cache/`, `dist/`, `official.json` ou `merged-local.json`.
