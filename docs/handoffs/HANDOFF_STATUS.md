# HANDOFF / Nota de estado — AXIS // 3D

> **Atualização de 25/12/2026** (prevalece sobre o texto abaixo): filtros por tipo de veículo;
> preços retirados da app e guardados em `data/sources/precos-referencia.json`; `veiculos.json`
> passou de `public/data/` para `data/sources/`; silhuetas com vidros, jantes e sombra, e carro B em
> contorno na sobreposição; removidos `scripts/mesh-fitter/`, `public/draco/`, `public/data/catalogo/`,
> a importação de `.glb` e os passos de imagens/divisão da recolha. 98/98 testes; validador 34/34.

Data: 2026-12-24
Projeto: `comparador-3d-v5/comparador-3d`
Stack: React 19 + TypeScript + Vite 8, Three.js/@react-three/fiber, Tailwind 4. Node 22.12+. Python 3.11 só para `scripts/mesh-fitter` (opcional).

## O que é
Plataforma AXIS // 3D (comparador de carros 3D, mercado PT). Views: Início, Catálogo, Comparador 3D + Consultor IA, Rankings, Spotlight (Ctrl/⌘+K), Minha Garagem. Cores de marca só em `src/config/brand.ts`: A azul-ardósia `#6f9bd1`, B areia `#e0a15a`, tema Obsidian `#09090b`.

## Decisões atuais
- **Silhuetas genéricas**: `CarModel.tsx` desenha só `buildSilhouette` (`src/three/silhouette.ts`). Não há réplicas, fotos, logótipos nem `.glb` na cena (`docs/direcao-silhuetas.md`).
- **Modo público**: a app lê `public/data/veiculos-abertos.json` (dados abertos CC0, 0 preços para marcas não autorizadas). `BRAND_ACCESS` em `src/config/brandAccess.ts` tem as 7 marcas a `authorized: false`. `public/data/veiculos.json` e `data/sources/official.json` são fonte privada intacta.
- Testes locais com as duas fontes: `npm run dados:merge -- --mode=local` + `LOCAL_CATALOG=1 npm run dev` (`/__local/catalog`, só em dev).

## Estado atual (validado em 24/12/2026)
- `npx tsc --noEmit` exit 0. `npm test` **82/82** (13 ficheiros). `npm run build` exit 0 (`index` 655,58 kB, `ComparatorView` 1 261,28 kB).
- Dados públicos (`veiculos-abertos.json`): 16 veículos de 7 marcas, 13 com potência, 13 com autonomia WLTP, 16 com peso, 0 preços, sem imagens.
- Fonte privada (`veiculos.json` / `official.json`): 16 veículos, 7 preços, 16 potências, 4 pesos, 0 `imageUrls`, 0 `modelUrl`.
- Catálogo público da app: **32 carros** = 15 presets + 16 recolhidos + 1 demo (CLA 250+ EQ; a demo do i4 é absorvida pelo preset `preset-bmw-i4-2024`).
- Rankings: autonomia 14/32, preço/potência 16/32, comprimento 32/32.
- `chromiumSandbox: true` mantido nos 3 `launch` do crawler. `collectImages: false` por omissão.
- Material de terceiros em `quarentena/` (fora do build, ignorado pelo git). Moldes GLB e `imageUrls` foram retirados de `public/` (cópia em `quarentena/`).

## Fases 3 e 4 e revisão (25/12/2026)
- Fases 1–4 do comparador entregues e commitadas (`c137a18`, `313100f`, `154e5a1`, `362d68f`).
- Revisão das fases 3 e 4 (`6532765`): `compare.ts` mais simples e sem efeitos colaterais
  (testes com objetos congelados), painel sem props/casos mortos, escrita de tarifas só no
  `onChange`, e canvas sempre reenquadrado ao abrir/fechar o painel (`resize={{ scroll: false,
  debounce: 0 }}` no `Canvas` + `CanvasSizeSync` em `Scene3D.tsx`).
- Estado: `npx tsc --noEmit` ok, `npm test` **94/94**, `npm run build` ok,
  `npx tsx scripts/validatePhase4.ts` **34/34** (Vite em `127.0.0.1:5201`). Capturas em
  `capturas/fase4/`. Detalhes em `docs/revisao-fases-3-4.md`.
- Nota: os números de testes acima (82/82) são de 24/12/2026; os testes atuais são 94/94.

## O que ficou de antes
- Automação diária (`server/collectDaily.ts`, `npm run recolher`): continua a funcionar, mas o passo de imagens e o `--fit` servem apenas o pipeline antigo de malhas e não alimentam a cena 3D.
- `scripts/register-daily-task.ps1` não registado. Recolha completa ao vivo (38 marcas) não corrida.
- `scripts/mesh-fitter/`, `public/draco/`, `public/data/catalogo/` e `data/sources/veiculos.json` continuam no projeto sem uso direto na app.
- Golden sets e testes: `tests/golden/` (7 fichas, 10 máscaras, 3 perfis). Python mesh-fitter: 8/8 OK.

## Dados / qualidade a rever
- `cupra-born` e `cupra-formentor` com `priceEur: 435000` em `veiculos.json`/`official.json` (não aparece no catálogo público; aparece no modo local).
- `bmw-ix2` e `cupra-formentor` com `bodyStyle: "Sedan"` (provável erro).
- Medidas do catálogo público marcadas `to_confirm` (só fonte aberta, sem cruzamento com fonte oficial).
- `vesiculos-abertos.json` tem 0 preços por falta de autorização das marcas; `parseSpecs` continua sem extrair autonomia WLTP de forma fiável (o valor vem da base aberta).
- Tesla/Volvo/Ford devolvem 0 links no catálogo.

## Próximos passos seguros
- Remover ou esconder a importação de `.glb` (`ImportModal`, `useCarFiles`), que já não tem efeito na cena.
- Obter autorização escrita das marcas e ligar `BRAND_ACCESS` para publicar preços.
- Corrigir `bodyStyle` e preços suspeitos com fonte.
- Registar a tarefa agendada (decisão do utilizador) e correr a recolha completa.

## Comandos úteis
- `npm run dev` / `npm run build` / `npm test`
- `npm run dados:abertos` / `npm run dados:merge -- --mode=public` / `npm run dados:publicar`
- `npm run recolher -- --dry-run`

## Restrições
- **Não alterar `public/data/veiculos.json` destrutivamente**; manter `chromiumSandbox: true`; não registar tarefa agendada nem correr recolha completa sem confirmação.
- `.cache/`, `node_modules/`, `dist/`, `scripts/mesh-fitter/.venv/`, `work/`, `input/`, `quarentena/`, `data/sources/official.json` e `data/sources/merged-local.json` estão ignorados no git.
