# AXIS // 3D — Comparador de Carros 3D

> **Atualização de 26/12/2026** (prevalece sobre o texto abaixo): catálogo público curado com
> **94 carros** (16 oficiais + 78 crawler), **sem preços** (`priceEur: null`), gerado por
> `npm run dados:publicar` a partir de `data/curation/catalog-overrides.json`; validação
> automática com `npm run dados:validar` e `tests/publicCatalog.test.ts`; `npm test` 116/116.
> Ver [`docs/curadoria-catalogo.md`](docs/curadoria-catalogo.md) e
> [`docs/estado-dados.md`](docs/estado-dados.md).
>
> **Atualização de 25/12/2026** (prevalece sobre o texto abaixo): filtros por tipo de veículo;
> preços retirados da app e guardados em `data/sources/precos-referencia.json`; `veiculos.json`
> passou de `public/data/` para `data/sources/`; silhuetas com vidros, jantes e sombra, e carro B em
> contorno na sobreposição; removidos `scripts/mesh-fitter/`, `public/draco/`, `public/data/catalogo/`,
> a importação de `.glb` e os passos de imagens/divisão da recolha. 98/98 testes; validador 34/34.

Plataforma **AXIS // 3D** para comparar carros reais vendidos em Portugal à escala real:
Início, Explorar Catálogo, Comparador 3D com Consultor IA, Rankings, pesquisa rápida
(`Ctrl/⌘ + K`) e Minha Garagem.

React 19 + TypeScript (Vite 8), @react-three/fiber, drei, @react-three/postprocessing,
Tailwind CSS 4 e Lucide. No comparador 3D, cada carro é uma **silhueta paramétrica
genérica** (sem réplicas, fotos ou logótipos de marcas), gerada a partir das medidas do
catálogo.

## Arrancar

Requer Node.js 22.12 ou superior e Python 3.11 só para as ferramentas de recolha
(opcional).

```bash
npm install
npm run dev      # http://localhost:5173
npm run server   # opcional: pesquisa de fichas oficiais local em 127.0.0.1:3001
npm run build    # verificação de tipos + build de produção
npm test         # 82 testes (unitários + golden de fichas reais)
npm run recolher -- --dry-run   # plano da recolha automática, sem alterar nada
```

A pesquisa por presets e Wikidata não precisa de chave paga. A extração de páginas
oficiais usa o browser local; se o texto da página não chegar para completar as
medidas, pode usar `OPENCODE_API_KEY` no `.env` ou um Ollama local configurado por
`OPENCODE_BASE_URL`. O endpoint só abre páginas HTTPS dos domínios em
`manufacturerSources.ts`.

`?qualidade=alta` no endereço fixa a qualidade máxima do 3D. Sem isso, a aplicação baixa
a resolução e desliga o Ambient Occlusion se detetar que o desempenho caiu.

## Dados públicos e autorização de marcas

- Por omissão a aplicação lê `public/data/veiculos-abertos.json`, gerado por
  `npm run dados:publicar` (`server/publishCatalog.ts`). O catálogo público junta os
  16 registos oficiais (`official.json`, com dados completados pela base aberta) e os
  candidatos do crawler com medidas reais (78), depois de aplicar a curadoria
  (`data/curation/catalog-overrides.json`): **94 carros**, **sem preços**
  (`priceEur: null`), sem imagens e sem menção à entidade de origem. Cada entrada leva
  `astraMatch` e `dataConfidence` (derivado) para uso interno; a UI não mostra referências
  ASTRA.
- `data/sources/official.json`, `data/sources/veiculos.json` e `data/sources/rdw.json` são
  fontes em bruto só-leitura: não se editam à mão. Correções de dados entram sempre na
  camada de curadoria (`catalog-overrides.json`) e são reproduzíveis.
- `npm run dados:validar` (`-- --check` não escreve) valida o catálogo publicado, exige
  0 erros e regenera `data/sources/validation-report.json` + `docs/estado-dados.md`.
- `src/config/brandAccess.ts` mantém `BRAND_ACCESS` com todas as marcas a
  `authorized: false`; o catálogo público atual não usa esse flag (o antigo
  `npm run dados:merge` fica como legado).
- Para testes locais privados com `LOCAL_CATALOG=1 npm run dev`, o Vite serve em
  `/__local/catalog` o `data/sources/merged-local.json` escrito por `npm run dados:publicar`
  (igual ao catálogo público; nunca entra no `dist/`).

Detalhes: [`docs/curadoria-catalogo.md`](docs/curadoria-catalogo.md),
[`docs/estado-dados.md`](docs/estado-dados.md),
[`docs/cruzamento-astra.md`](docs/cruzamento-astra.md),
[`docs/arquitetura-fontes.md`](docs/arquitetura-fontes.md) (contexto histórico) e
[`docs/feed-parceiro.md`](docs/feed-parceiro.md).

## Plataforma AXIS // 3D

- **Início** (`/`): hero, seletores A/B com os 32 carros públicos, “Iniciar Duelo 3D” e
  3 duelos em destaque.
- **Explorar Catálogo** (`/?view=catalog`): pesquisa sem acentos, filtros de marca e
  motorização, ordenação (preço, autonomia, potência), grelha `md:grid-cols-3`, favorito,
  “Ver em 3D”, “+ Comparar” e dock flutuante.
- **Comparador 3D** (`/?view=compare&a=…&b=…`): estúdio 3D (garagem 5000×2500, cotas
  finas, sobreposição holográfica, Consultor IA), carregado com `lazy`.
- **Rankings** (`/?view=rankings`): Maior Autonomia WLTP, Melhor Preço / Potência e Mais
  Compactos para Cidade, com separadores acessíveis (setas/Home/End).
- **Spotlight** (`Ctrl/⌘ + K`): pesquisa rápida que carrega um carro em A ou B.
- **Minha Garagem**: favoritos em `localStorage` (`axis:garage`), sem IDs inválidos.
- Cores de marca só em `src/config/brand.ts`: Veículo A azul-ardósia `#6f9bd1`, Veículo B
  areia `#e0a15a`, tema Obsidian `#09090b`.

Arquitetura, regras de URL/seleção, acessibilidade, validação e limites:
[`docs/axis-3d.md`](docs/axis-3d.md).

## Estrutura

```
src/
├── App.tsx                  estado, URL (?view=&a=&b=), atalhos, garagem, navegação
├── config/brand.ts          BRAND_CONFIG (nome, tagline, accentA, accentB)
├── config/brandAccess.ts    BRAND_ACCESS (autorização por marca) e LOCAL_SHOW_ALL_SOURCES
├── views/                   HomeView, CatalogView, RankingsView, ComparatorView (lazy)
├── components/
│   ├── BrandLogo.tsx        logótipo AXIS // 3D
│   ├── CarModel.tsx         modelo GLB do carro (caixa de medidas enquanto carrega)
│   ├── Picker.tsx           Spotlight (Ctrl/⌘+K)
│   └── hud/                 Dock, ChatAssistant, SpecsDrawer, SearchModal, …
├── data/                    cars.ts (fictícios de origem), showcase.ts (demos da montra)
├── hooks/                   useCatalog, useCarFiles, useFocusTrap
├── lib/                     axisRules.ts (regras puras), axis.ts, parseSpecs.ts,
│                            catalog.ts, mergeVehicleSources.ts, garage.ts,
│                            measureStatus.ts, theme.ts, normalize.ts, ollama.ts, …
├── services/vehicle/        camada de dados (ver docs/vehicle-data.md)
├── three/                   silhouette.ts, Atmospheres, CameraDirector, Dimensions, …
└── components/              Scene3D, CarModel, VehicleModel, …
server/
├── collectDaily.ts          orquestrador da recolha diária
├── buildVehicleData.ts      fichas de modelos → public/data/veiculos.json
├── buildRdwDb.ts            base aberta → data/sources/rdw.json
├── mergeCatalog.ts          cruza official.json + rdw.json → merged-public/local.json
├── analyzeTextArchive.ts    texto arquivado → .cache/text-analysis.json
├── splitCatalog.ts          marca → família → modelo → variantes em public/data/catalogo
├── diagnoseLive.ts          diagnóstico ao vivo de um veículo
└── stagehandEndpoint.example.ts, allowedSources.ts
scripts/
├── run-daily.cmd            arranque da recolha diária (Task Scheduler / manual)
├── register-daily-task.ps1  registo/remoção da tarefa diária do Windows
└── mesh-fitter/             pipeline antigo de silhuetas/malha (fora do build; ver quarentena/)
tests/
├── 13 ficheiros *.test.ts   82 testes (unitários + golden de fichas reais)
└── golden/                  7 fichas reais, 10 máscaras, 3 perfis (ver tests/golden/README.md)
public/
├── data/veiculos-abertos.json  catálogo público lido pela app (dados abertos CC0)
├── data/veiculos.json          recolha dos sites oficiais (fonte privada, não lida pela app)
├── data/catalogo/              catálogo hierárquico (gerado; a UI não lê diretamente)
├── draco/, hdri/, favicon.svg  descodificador, iluminação e ícone locais
quarentena/                    material de terceiros, fora do build e do git (ver LEIA-ME)
docs/
├── axis-3d.md               plataforma AXIS // 3D
├── vehicle-data.md          camada de dados, cache, recolha diária
├── arquitetura-fontes.md    bases de dados, autorização por marca, modo público/local
├── direcao-silhuetas.md     decisão e regras das silhuetas genéricas
└── feed-parceiro.md         contrato de feed de parceiros (JSON + Zod)
```

## Modelo 3D: silhuetas genéricas

- `src/three/silhouette.ts` gera 4 perfis (citadino, berlina, SUV, carrinha) a partir de
  comprimento, largura, altura, entre-eixos e rodas. `Coupe` usa o perfil de berlina.
  Materiais mate, sem faróis, grelhas, jantes nem logótipos.
- `CarModel.tsx` só desenha essa silhueta. Já não carrega `modelUrl`, `.glb` nem moldes.
  Por isso `public/models/` só tem `LEIA-ME.txt` e uma pasta `generated` vazia, e
  `public/draco/` deixou de ser usado pela cena.
- Cotas no estúdio: usam as medidas do catálogo e marcam o estado (verificada,
  por confirmar, estimada ou em falta). `SizeDelta` mostra diferenças em cm.
- Decisão e histórico: [`docs/direcao-silhuetas.md`](docs/direcao-silhuetas.md).

## Garagem

Lugar de 5000 × 2500 mm, carro centrado. Folga por lado: verde a partir de 35 cm, âmbar de
25 a 34, vermelho abaixo de 25 cm ou se o carro não couber. Limites em `src/lib/garage.ts`.

## Pesquisa de veículos

Os presets locais (15) funcionam sem rede; o Wikidata (SPARQL público, sem chave) cobre
pesquisa online. Os resultados podem substituir o carro A ou B. A ficha oficial pode ser
extraída pelo servidor local; os campos que não vêm da fonte são assinalados como
estimados e podem ser corrigidos no lápis da ficha do carro.

Os carros escolhidos ficam no `localStorage`; os ficheiros importados pelo modal de
edição continuam no IndexedDB, mas a cena já não os desenha (ver Limitações).

## Dados de veículos

A camada de dados vive em `src/services/vehicle/` e normaliza tudo para o contrato
`VehicleData` (`types.ts`): marca, modelo, ano, preço em €, potência em cv, combustível,
carroçaria, peso e dimensões em milímetros.

- `presetVehicles.ts`: 15 modelos do mercado português com medidas confirmadas; `priceEur`
  existe em todos (alguns são valores de referência, marcados no ficheiro).
- `wikidataProvider.ts`: `searchWikidataVehicles(query)` usa o endpoint SPARQL público.
- `stagehandScraper.ts` (só Node): abre um browser LOCAL (sem Browserbase) e navega até à
  página oficial.
- `manufacturerCrawler.ts`: recolhe texto (arquivado em `.cache/vehicle-text/`). A recolha
  de imagens está desligada por omissão (`collectImages: false`).
- `catalogBatch.ts` + `manufacturerSources.ts`: descobre links de catálogo das 38 marcas
  portuguesas e mantém o histórico de mudanças por site (`.cache/catalog-all.json`).
- `llmClient.ts` (só Node): cliente de endpoints compatíveis com OpenAI.
- `normalizer.ts`: limpa unidades, converte kW→cv e garante dimensões utilizáveis.
- `mergeVehicleSources.ts`: cruza a recolha oficial com a base aberta (`rdw.json`),
  respeita `BRAND_ACCESS` e marca cada medida como `verified` ou `to_confirm`.
- `vehicleService.ts`: presets primeiro, Wikidata depois; uma falha não esconde a outra.

**Estado real dos dados (24/12/2026)**:

- `public/data/veiculos-abertos.json` (lido pela app): **16 veículos** de 7 marcas (BMW 5,
  Polestar 1, Toyota 2, CUPRA 3, Lexus 1, MINI 1, XPENG 3). Dados abertos CC0: 16 com
  peso/lugares/portas/velocidade, 13 com potência, 13 com autonomia WLTP e consumo,
  **0 preços** (marcas não autorizadas), sem imagens e sem `modelUrl`. As 4 medidas estão
  marcadas `to_confirm` (só uma fonte aberta, sem cruzamento). `estimated` só tem `year`.
- `public/data/veiculos.json` e `data/sources/official.json` (fonte privada, intacta):
  16 veículos, 7 preços (Polestar 3 81400, Toyota Yaris 23300, C-HR 32330, CUPRA Raval
  26990, CUPRA Born 435000, CUPRA Formentor 435000, Lexus ES 64817), 16 potências,
  4 pesos, 0 autonomia, 0 `imageUrls`, 0 `modelUrl`.
- `data/sources/rdw.json`: base aberta de homologação para os mesmos 16 veículos.
- Catálogo público da app: **32 carros** = 15 presets + 16 recolhidos (abertos) + 1 demo
  (CLA 250+ EQ). A demo do i4 eDrive40 é absorvida pelo preset `preset-bmw-i4-2024`.
- Rankings: autonomia **14 de 32** (18 sem dados), preço/potência **16 de 32** (16 sem
  dados), comprimento **32 de 32**.
- `public/data/catalogo/` (7 marcas, 40 ficheiros) foi gerado a partir de `veiculos.json`
  em 23/12/2026; a UI não o lê.
- Cache local `.cache/`: 38 marcas no catálogo (35 com links, 1 153 links), 433+ fichas
  visitadas, 305 análises de texto.

Detalhes, cache, deteção de mudanças e qualidade dos dados:
[`docs/vehicle-data.md`](docs/vehicle-data.md).

## Recolha diária automática

```bash
npm run recolher                              # catálogo → fichas → análise → dividir → imagens
npm run recolher -- --dry-run                 # só mostra o plano, não altera ficheiros
npm run recolher -- --brands=BMW --limit=2 --no-images
npm run recolher -- --refresh-data            # volta a abrir todas as fichas (ignora cache)
npm run recolher -- --images-limit=5 --diagnose --extract
npm run recolher -- --cpu                      # força a segmentação no CPU (omissão: CUDA)
```

- **Passos** (todos por omissão): `catalogo` (refresh das 38 marcas — ou `--brands=`;
  corridas parciais são integradas em `.cache/catalog-all.json` sem perder as outras
  marcas), `dados` (`LIMIT=5` por marca, `CONCURRENCY=2`, `DELAY_MS=1200`,
  `CACHE_TTL_DAYS=7`; prioriza URLs já seguidas antes de gastar vagas em modelos novos;
  `COLLECT_IMAGES` desligado por omissão), `analise` (texto arquivado →
  `.cache/text-analysis.json`), `dividir` (`public/data/catalogo`) e `imagens` (até
  `--images-limit=3` veículos por execução, para o pipeline antigo de silhuetas; usa
  `rank_views.py` com CUDA se disponível — `--cpu` força o CPU). `--extract` extrai a
  silhueta; `--fit` corre o Blender. Estes passos de imagem **já não alimentam a cena 3D**;
  servem só para testes do pipeline antigo.
- **Segurança**: trava de instância única em `.cache/locks/collect.lock` (PID + idade
  máxima de 12 h), `CI` removida do ambiente dos filhos, timeout por veículo nas imagens
  (20 min), passos independentes. `chromiumSandbox: true` mantém-se nos três `launch` do
  crawler.
- **Registo**: log em `.cache/logs/collect-AAAA-MM-DD.log`, resumo em
  `.cache/logs/collect-AAAA-MM-DD.json` + `collect-latest.json`.
- **Agendar no Windows** (Task Scheduler): `scripts/register-daily-task.ps1` cria a
  tarefa `AXIS3D-RecolhaDiaria` às 03:30. **A tarefa não foi registada**; validou-se
  apenas `-DryRun`.
- **Custos medidos** (recolha parcial real de 24/12, BMW `--limit=2 --refresh-data
  --diagnose --extract`): 244 s no total — catálogo 7,0 s, dados 19,0 s, análise 1,8 s,
  dividir 0,2 s, imagens 216,2 s. A recolha completa ao vivo (38 marcas) não foi corrida.
- **Não altera** `veiculos-abertos.json`: depois de uma recolha, correr
  `npm run dados:publicar` (gera o catálogo público + relatórios a partir das fontes e da
  curadoria) e `npm run dados:validar` (valida e atualiza `docs/estado-dados.md`).

## Golden sets e testes

- `npm test` → **116 testes** em 18 ficheiros: `parseSpecs`, `vehicleNormalizer`,
  `presetVehicles`, `linkDiscovery`, `persistentCache`, `chatRouter`, `imageCandidates`,
  `axisRules`, `goldenSpecs`, `measureStatus`, `compare`, `mergeVehicleSources`,
  `extractFeatures`, `partnerFeedSchema`, `vehicleType`, `crawlPacing`, `brandStructure`
  e `publicCatalog` (invariantes do catálogo público + camada de curadoria).
- **Golden sets** em [`tests/golden/`](tests/golden/README.md):
  - `specs/`: 7 páginas reais arquivadas (BMW, Smart, Mercedes) com URL, data, SHA-256 e
    resultado esperado do `parseSpecs`;
  - `views/`: 10 máscaras binárias de candidatas do `bmw-ix3` + `manifest.json` +
    relatório de diagnóstico;
  - `silhouettes/`: máscara lateral limpa (#012), máscaras frente/traseira, `expected.json`
    e `profiles.json` de referência para `extract_silhouettes`;
  - geradores em `tests/golden/tools/`.
- **Python** (em `scripts/mesh-fitter`, pipeline antigo): 8 testes
  (`test_golden.py`), sem rede nem rembg.

## Limitações conhecidas

- **Importação de `.glb` inativa**: `ImportModal` e `useCarFiles` ainda aceitam e guardam
  ficheiros no IndexedDB, mas `CarModel` ignora-os e desenha só a silhueta.
- **Sem preços nos veículos recolhidos**: no modo público as marcas não estão autorizadas,
  por isso o catálogo mostra preços só nos 15 presets e na demo CLA.
- **Dados a rever na fonte**: `cupra-born` e `cupra-formentor` com 435000 € em
  `veiculos.json` (provável preço de gama); `bmw-ix2` e `cupra-formentor` como
  `bodyStyle: "Sedan"`.
- **Autonomia**: vem da base aberta; o `parseSpecs` ainda não a extrai de forma fiável.
- `scripts/mesh-fitter/`, `public/draco/` e `public/data/catalogo/` continuam no projeto
  mas já não são usados pela app. Material de terceiros está em `quarentena/` (fora do
  build e ignorado pelo git).
- A recolha completa ao vivo (38 marcas) não foi corrida e a tarefa agendada não foi
  registada.

## Estado da última validação

Última corrida: **24/12/2026**, sobre o estado descrito acima:

- `npx tsc --noEmit` → exit 0.
- `npm test` → **82/82**.
- `npm run build` → exit 0 (`index` 655,58 kB, `ComparatorView` 1 261,28 kB; abaixo do
  limite de aviso de 1500 kB).
- Python golden em `scripts/mesh-fitter` → 8/8 (última medição anterior).
- A recolha ao vivo completa e o registo da tarefa agendada continuam por validar.
