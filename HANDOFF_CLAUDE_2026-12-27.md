# Handoff para Claude — comparador-3d (2026-12-27, fim de tarde)

Pacote exportado de `D:\codex\Comparador 3d carros\comparador-3d-v5\comparador-3d` com o **working tree tal como está** (inclui alterações não commitadas). Não há commit nem push novos desde `6bac394`.

Lê primeiro, por esta ordem:

1. `HANDOFF_WORKER_2026-12-27.md` — direção, regras, o que não fazer, ordem do próximo trabalho.
2. `.cursor/rules/comparador-3d.mdc` — domínios por executor, contratos, portas de verificação.
3. `docs/3d-pipeline.md`, `docs/propriedade-dados.md`, `docs/curadoria-crawler.md`, `docs/arvore-crawler.md`, `docs/estado-dados.md`.

`HANDOFF_CURSOR.md` está atrás deste working tree; não o tomes como estado atual.

## Estado git e verificação

- `main` local, sem push; HEAD `6bac394`.
- 163 ficheiros modificados + 29 novos por commitar (192 entradas em `git status --short`). **Não commitar nem fazer push sem pedido explícito.**
- Portas corridas nesta exportação: `npx tsc --noEmit` OK, `npm test` 171/171 OK, `npm run build` OK.
- Working tree muito sujo: curadoria, catálogo, pipeline 3D, genéricos, frontend, testes, docs. Ver `git status`.

## QA visual dos genéricos — item 1 do handoff (feito hoje)

Capturas headless (Chrome + CDP) a 1440×900 e 390×844 em `qa-genericos/` (script `qa-genericos/capture.mjs`; cópia local em `.cache/qa-genericos/`):

- i7 vs Cooper 3 portas (`sedan_concept_45.glb` + `hatchback_concept_45.glb`) — lateral, 3D lado a lado.
- iX2 vs Polestar 3 (`suv_concept_45.glb`) — lateral, 3D lado a lado, sobreposição.
- Proace vs Proace Max (`van_concept_45.glb`) — lateral, 3D lado a lado.

Leitura:

- **1440:** escala real correta; o SUV lê-se como SUV; a van continua a malha antiga (103 788 B) com jantes ainda toscas/derretidas — confirmado que não foi substituída pela HQ. Sem erros de rede/GLB; só o aviso React pré-existente de unmount síncrono.
- **1440 (nota):** na vista lateral/lado a lado o canvas tem só ~316–338 px de altura porque os cartões Destaques ocupam a metade superior; o carro fica pequeno mas legível.
- **390:** layout e Destaques legíveis, mas o canvas 3D começa abaixo da dobra (y≈617 num viewport de 844; altura 371) e o dock fixo tapa a parte de baixo — nas capturas iniciais o carro não aparece sem scroll. Fica pendente decidir se se reduz/recolhe os Destaques por omissão no telemóvel ou se basta o scroll.

## Resolvido — via da textura de linhas no sedan (`textura-linhas.patch` aplicado)

- `public/models/generic/sedan_concept_45.glb` passou de 8 641 640 B para **312 216 B** (bake 2048) e depois para **1 056 952 B** (re-bake 4096, 240 000 tri / 170 315 vértices), com UVs (`POSITION`+`NORMAL`+`TEXCOORD_0`, Draco, sem materiais) e textura `public/models/generic/sedan_concept_45_linhas.webp` (**1 632 444 B, 4096×4096**). `data/models.json` tem `"linhas": "models/generic/sedan_concept_45_linhas.webp"`.
- A malha pesada anterior ficou fora de `public/` em `.cache/generic/sedan_pesado_public/sedan_concept_45.glb` (SHA-256 igual ao `.cache/generic/sedan_mv_d3d/sedan_mv_d3d_wtivo768_car.glb`).
- Scripts novos: `car_3d_bake_linhas.py` e `car_3d_limpar_linhas.py`; `car_3d_blender_post.py`/`car_3d_blender_merge.py` passaram a manter UVs (`export_texcoords=True`); `car_3d_register.py` ganhou `--linhas` e recusa GLB sem `TEXCOORD_0`.
- Holograma (`HOLO` em `src/three/holograma.ts`): via da textura só em modelos com `linhas` (`texBase` 0,015, `texRim` 0,45, `texLines` 0,85, `hiddenStrength` 0,35); os outros continuam com `EdgesGeometry`.
- QA após aplicar: `npx tsc --noEmit` OK, `npm test` 171/171, `npm run build` OK; capturas em preview e em dev (`qa-genericos/shots-textura/`) a 1440 e 390, par misto i7 (com textura) vs Cooper (sem), sobreposição e i7 vs i5 (ambos com textura) — sem pontinhos, textura carregada (`_linhas.webp`), 0 erros novos (só o aviso React pré-existente em dev).
- Nota: `register --linhas` copia a textura como `<id>_linhas.webp` (ex.: `generic-sedan-concept-45_linhas.webp`), diferente do nome atual `sedan_concept_45_linhas.webp`; um re-registo mudaria o caminho no manifesto.
- `docs/3d-pipeline.md` atualizado com a via da textura.

## Próximo trabalho (ordem do HANDOFF_WORKER)

2. Se a malha continuar mole face ao conceito 2D, acrescentar detalhe na pipeline **deste** projeto (malha/normais) e republicar só o que ficar melhor. A van só entra quando as jantes forem legíveis.
3. GLBs de carros reais só depois, e só locais (`devOnly`/fora de `dist/`): foto da cache → Qwen Edit → 4 vistas → TRELLIS → `car_3d_register.py`. Não gerar o iX3 de raiz.
4. Dados: a partir do texto já arquivado, gravar na ficha mala, binário, CO₂, tara e versão, sem misturar versões nem publicar URL. Os 11 oficiais sem texto ficam em falta.

## Dados — resumo (detalhe em `docs/estado-dados.md`)

- 93 carros públicos (14 oficiais + 79 crawler), 22 exclusões, preços 0, confiança high 13 / medium 10 / low 10 / unverified 60, 0 conflitos ASTRA.
- Curadoria única: `data/curation/catalog-overrides.json`. `data/sources/veiculos.json`, `official.json`, `rdw.json` só-leitura.
- Cache grande `.cache/vehicle-text/` (144 MB, 1467 ficheiros) e `.cache/vehicle-data.json` (1,7 MB) **não** vão no zip; ficam na máquina local. No zip seguem: `.cache/astra/{manifest.json,prepared/edatenblatt-m1.json,prepared/tas-m1-active.json}`, `.cache/text-analysis.json`, `.cache/version-specs.{json,md}`, `.cache/site-tree.json`, `.cache/crawler-inventory.json`, `.cache/standvirtual-novos.json`, `.cache/standvirtual-vs-arvore.{json,md}`.

## Conteúdo do zip

- Raiz: `package.json`, `package-lock.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `.env.example`, `.gitignore`, `README.md`, `HANDOFF_*.md`.
- `.cursor/`, `src/`, `server/`, `scripts/` (só ficheiros de topo; sem `scripts/mesh-fitter/`), `tests/`, `docs/`, `data/` (inclui `official.json`, `merged-local.json`, `models.json`, curadoria), `public/` (models, sprites, draco, silhuetas, data, hdri, background-entry.jpg, favicon.svg).
- `qa-genericos/` (14 capturas + script) e `experimentos-sedan/` (scripts/logs do refinamento do sedan).
- `.cache/` (subconjunto descrito acima).
- Fora: `node_modules/`, `dist/`, `scripts/mesh-fitter/`, `.cache` grande (`vehicle-text/`, `generic/`, `sprites/`), `quarentena/`, PNGs soltos da raiz, outros zips.
