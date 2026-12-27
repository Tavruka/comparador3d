# Handoff para o Cursor — comparador-3d (2026-12-27)

App React 19 + Vite 8 + Three.js 0.187 / R3F v9 + Tailwind v4 + Zod v4 que compara carros à escala real (silhuetas, GLBs holográficos, sprites). UI em pt-PT. Ver também `HANDOFF_P1_2026-12-26.md` (dados) e `docs/3d-pipeline.md` (3D).

## 1. Estado atual (todos os commits são locais, `main`, sem push)
| Commit | O quê |
|---|---|
| `6de71ac` | Higiene: `.gitignore` (`*.zip`, `*.patch`, `scripts/__pycache__/`), handoff P1, docs de dados |
| `7ee4c00` | Dados: curadoria, cruzamento Astra, validação, catálogo público com `dataConfidence` |
| `9949627` | 3D (DeepSeek, 27/12): pipeline GLB com Draco (31–117 KB), holograma (`src/three/holograma.ts`), `exportSprites.ts`, silhueta enquanto o GLB carrega |
| `29ef5f8` | Comparador: vistas do consultor (topo/traseira/rodar), Destaques sem vencedor no comprimento, selo "Dados essenciais", confiança dos dados, catálogo lido uma vez |
| `c557775` | Manifesto `data/models.json` (validado, `BASE_URL`, `devOnly`, genérico por tipo) + `scripts/car_3d_register.py` |
| `e6ad308` | Sprites: 16 vistas por modelo, render em Blender, `Silhueta` com sprite/rotação 360° e recurso à silhueta |
| `b0aba9f` | 6 GLBs genéricos (hatchback, berlina, coupé, carrinha, cabrio, van) + sprites; resolução por carroçaria (`bodyStyles`) |

Resultado: as 7 carroçarias (95 carros do catálogo aberto) têm GLB + 16 sprites em produção. `npx tsc --noEmit` 0 erros · `npm test` 139/139 · `npm run build` OK.

## 2. Arquitetura e ficheiros-chave
- `data/models.json` — manifesto dos modelos (fonte única 3D ↔ frontend). Campos: `id`, `path` (relativo a `public/`), `larguraCorpo` (largura sem espelhos, 0–1), `carIds`, `bodyStyles`, `fallbackFor`, `devOnly`, `dimsMm`, `sourceImage`, `generatedAt`, `quality`, `sprites` (`dir`, `count` 16, `ext`, `defaultFrame` 2, `width`, `height`).
- `src/lib/modelManifest.ts` — validação e resolução, pura (corre em `node --test`). Ordem: `carIds` → `bodyStyles` → `fallbackFor` → silhueta. `devOnly` só em `npm run dev`.
- `src/data/modelAssets.ts` — importa o manifesto e expõe `modelAssetFor(id, tipo, bodyStyle)` e `spritesFor(...)` com `import.meta.env`.
- `src/components/CarModel.tsx` — GLB (Draco local em `public/draco/`) escalado às medidas reais + holograma; silhueta paramétrica enquanto carrega ou se falhar.
- `src/components/Silhueta.tsx` — sprite do modelo (cartões: 3/4 com rotação ao passar o rato; listas: perfil) com recurso a `public/silhuetas/<tipo>.webp`.
- `scripts/car_3d_pipeline.py` — conceito → Qwen Edit (limpa + 4 vistas) → TRELLIS.2 multiview → Blender (`car_3d_blender_post.py`: orientação, escala em mm, Draco).
- `scripts/car_3d_sprites_blender.py` — 16 vistas WEBP 480×270, sem browser. 00 = frente, 02 = 3/4, 04 = lateral (frente à direita), 08 = traseira.
- `scripts/car_3d_register.py` — copia GLB + sprites para `public/` e faz upsert no manifesto.

## 3. Comandos
```bash
npx tsc --noEmit && npm test && npm run build     # obrigatório antes de qualquer commit
npm run dev                                        # devOnly (iX3) visível só aqui

# Novo modelo: conceito → GLB → registo + sprites (exemplo carro específico)
python scripts/car_3d_pipeline.py concept --out .cache/generic/x_concept.png --body "compact 5-door european hatchback" --seed 4501
python scripts/car_3d_pipeline.py to3d --image .cache/generic/x_concept.png --name x_concept_45 --length-mm 4300 --width-mm 1800 --height-mm 1460 --out-dir .cache/generic/x
python scripts/car_3d_register.py --id kia-ev3 --glb .cache/generic/x/x_concept_45_car.glb --brand kia --car-id cat-kia-ev3 --largura-corpo 0.92 --length-mm 4300 --width-mm 1850 --height-mm 1560 --render-sprites
```
Genérico por carroçaria: `--body-style Cabrio` e/ou `--fallback-for coupe` em vez de `--car-id`. `--dry-run` mostra a entrada sem escrever.

## 4. Roadmap
- **P1 dados**: specs em falta (bagageira 95/95, binário 95/95, CO₂ 95/95, peso 76/95); dimensões MINI repetidas (Cooper 3/5p, elétrico, Clubman = Aceman); variantes iX3 40/50, i7 60/M70, Aceman E/SE, CUPRA Born/Raval, bZ4X, XPeng P7+, Lexus ES.
- **iX3 devOnly**: o GLB e os sprites (foto sem licença) vão para `dist/`; excluir do build de produção (plugin Vite ou mover para fora de `public/`).
- **GLBs por carro**: substituir genéricos pelos modelos reais (`--car-id`), a começar pelos mais vistos; multi-view para qualidade.
- **Visual**: validar 390/1024/1440 (cartões com sprites, comparador, legenda GLB/silhueta).

## 5. Ferramentas recomendadas
- **MCP Playwright** — capturas a 390/1024/1440, verificar sprites nos cartões, rotação, GLB vs silhueta no comparador.
- **MCP Context7** — documentação atual de React 19, Three.js 0.187, R3F v9 / drei, Tailwind v4, Zod v4 (consultar antes de usar APIs destas libs).
- **Extensões**: glTF Tools (inspecionar GLBs/Draco), Tailwind CSS IntelliSense, Pretty TypeScript Errors.
- **Fontes europeias para specs (golden data)**: EEA CO₂ Monitoring Database (CO₂, massa, homologação), EV-Database (bateria, autonomia, carregamento), ADAC Autokatalog (bagageira, binário, peso). Manter um golden set versionado de 15–20 carros ligado a `tests/goldenSpecs.test.ts`.

## 6. Regras de orquestração e executores
**Domínios (um executor por domínio; nunca dois agentes nos mesmos ficheiros):**
| Executor | Pode alterar |
|---|---|
| 3D/Pipeline | `scripts/car_3d_*`, `public/models/`, `public/sprites/`, `public/draco/`, `data/models.json`, `src/three/`, `src/components/CarModel.tsx`, `src/utils/exportSprites.ts` |
| Dados/Curadoria | `data/curation/`, `data/sources/`, `server/`, `public/data/veiculos-abertos.json`, `tests/goldenSpecs.test.ts`, `tests/publicCatalog.test.ts` |
| Frontend/UX | `src/views/`, `src/components/hud/`, `src/components/infographics/`, `src/components/Silhueta.tsx`, `src/hooks/`, `src/lib/` |
| QA/Visual | Playwright MCP (390/1024/1440) e testes; só leitura no código de produção |

**Contratos de integração:**
- 3D ↔ Frontend: só via `data/models.json` + `scripts/car_3d_register.py` (o frontend nunca referencia caminhos de GLB/sprites à mão).
- Dados ↔ Frontend: só via `public/data/veiculos-abertos.json` (gerado por `npm run dados:publicar`) + `npm run dados:validar`.
- Mudanças a um contrato (campos do manifesto, formato do catálogo) exigem atualizar o teste correspondente (`tests/modelAssets.test.ts`, `tests/publicCatalog.test.ts`) no mesmo commit.

**Portas obrigatórias antes de cada commit:** `npx tsc --noEmit`, `npm test` e `npm run build` a passar; Context7 consultado antes de usar APIs de React 19 / Three.js 0.187 / R3F v9 / Tailwind v4 / Zod v4.

**Segurança e git:** nunca commitar `data/sources/official.json`, `data/sources/merged-local.json`, `*.zip`, `*.patch`, `dist/`, `.cache/`; commits pequenos por tema; sem `--no-verify`, sem push/force-push sem pedido explícito; não apagar ficheiros de outro executor.
