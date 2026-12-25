# Camada de dados de veículos

Tudo o que alimenta os cartões, as cotas 3D e o comparador, sem APIs pagas.
O código está em `src/services/vehicle/`; os scripts de recolha em `server/`.
A plataforma AXIS // 3D está descrita em [`axis-3d.md`](axis-3d.md) e os golden
sets de validação em [`../tests/golden/README.md`](../tests/golden/README.md).

## Contrato

`types.ts` define `VehicleData`: `id`, `brand`, `model`, `year`, `priceEur`,
`powerHp` (cv), `fuelType`, `bodyStyle`, `weightKg?`, `dimensions`
(`lengthMm`, `widthMm` sem espelhos, `heightMm`, `wheelbaseMm`), `source`
(`wikidata` | `stagehand` | `preset`) e `sourceUrl`.

`normalizer.ts` garante que a cena 3D nunca recebe `null`/`0`:

- limpa texto com unidades (`"4 620 mm"`, `"44.900 €"`, `"1,85 t"`);
- converte kW/hp para cv;
- estima entre-eixos a 60 % do comprimento, altura 1620/1450 mm e largura
  1850/1800 mm conforme a carroçaria;
- anota todas as estimativas em `estimated`/`issues`.

A aplicação lê por omissão `public/data/veiculos-abertos.json` (dados abertos CC0 +
link oficial, gerado por `npm run dados:publicar` a partir de `merged-public.json`); a UI
mostra-o em `useCatalog` e filtra-o com `realCars` (`src/lib/axisRules.ts`).
`public/data/veiculos.json` (`npm run dados`) e `data/sources/official.json` são a fonte
privada da recolha e ficam intactos. Com `LOCAL_CATALOG=1 npm run dev`, o Vite serve
`data/sources/merged-local.json` em `/__local/catalog` (só em dev, nunca no `dist/`).
Ver `docs/arquitetura-fontes.md`.

## Ficheiros

| Ficheiro | Papel |
|---|---|
| `types.ts` | Contrato `VehicleData` e erro comum |
| `normalizer.ts` | Limpeza, conversões, `slugify` e fallbacks |
| `presetVehicles.ts` | 15 modelos do mercado PT, offline, medidas confirmadas |
| `wikidataProvider.ts` | Pesquisa pública no Wikidata (SPARQL) |
| `vehicleService.ts` | Fachada: presets primeiro, Wikidata depois |
| `advancedSearchClient.ts` | Cliente browser do endpoint avançado |
| `linkDiscovery.ts` | Filtros/ordenação/diff de links de catálogo, `modelNameFromLink` |
| `crawlPacing.ts` | Ritmo com jitter, recuo exponencial e deteção de bloqueio anti-bot |
| `brandStructure.ts` | Estrutura por marca/veículo (site oficial, catálogo e fichas com `sourceUrl`) |
| `sitemapDiscovery.ts` | Descoberta de sitemaps/entradas de gama |
| `persistentCache.ts` | Cache JSON em disco (Node) com TTL e limpeza |
| `manufacturerSources.ts` | 38 marcas e respetivos sites PT |
| `catalogBatch.ts` | Recolha do catálogo de várias marcas (`discoverAllCatalogLinks`) |
| `manufacturerCrawler.ts` | Catálogo e crawler de fichas (Node/Stagehand) |
| `imageCandidates.ts` | Extração/ordenação de candidatas a partir do HTML |
| `readPageImages.ts` | Leitura de imagens da página renderizada (inclui lazy) |
| `stagehandScraper.ts` | Browser local + extração de uma ficha (Node) |
| `llmClient.ts` | Cliente de LLMs compatíveis com OpenAI (Node) |
| `index.ts` | API pública para o browser |

## Classificação da informação

Não existe um classificador ML autónomo; a classificação é feita em camadas com
regras e schema explícitos, todas testáveis sem browser:

| Camada | Ficheiro | O que classifica |
|---|---|---|
| `parseSpecs` | `src/lib/parseSpecs.ts` | dimensões (`comprimento`, `largura`, `altura`, `distancia_eixos`), potência, peso, preço, extras (torque, 0–100, bateria, autonomia, carregamentos, CO2…) e lista de equipamento, com `warnings` |
| normalizador | `src/services/vehicle/normalizer.ts` | unidades/limpeza, combustível (`inferFuelType`), carroçaria (`inferBodyStyle`), `slugify`; estimativas anotadas em `estimated` |
| tipo de veículo | `src/lib/vehicleType.ts` | `citadino`, `compacto`, `berlina`, `carrinha`, `suv`, `coupe` (filtros da UI) |
| equipamento | `src/lib/extractFeatures.ts` | features canónicas em 5 categorias (segurança, conforto, multimédia, assistência, elétrico) |
| LLM opcional | `stagehandScraper.ts` (`extractedVehicleSchema`) + `llmClient.ts` | só quando as regras não fecham as medidas (ou `extractor: 'llm'`); enums fixos para `fuelType`/`bodyStyle` e `null` para o que não está na página |

A classificação final é sempre associada a `brand` + `model`; o URL oficial fica em
`sourceUrl` (e em `data/sources/marcas.json` por marca e por veículo).

## Extração de uma ficha

```ts
import { scrapeVehicleDetails } from './services/vehicle/stagehandScraper'

const vehicle = await scrapeVehicleDetails('BMW i4 eDrive40', {
  sourceUrl: 'https://www.bmw.pt/.../bmw-i4-gran-coupe.html',
  extractor: 'auto', // 'text' | 'llm' | 'auto'
})
```

- `text`: o browser só fornece o contexto e o `parseSpecs` lê a página.
- `llm`: o texto é enviado ao modelo configurado em `llm`.
- `auto`: tenta o texto e só chama o modelo se faltarem medidas.

O browser é o Chromium local (`localBrowser.launch`), sem Browserbase; todas as
sessões usam `chromiumSandbox: true`. `openCrawlerSession()` abre **um único browser
por marca** e reutiliza-o em todas as páginas dessa marca (catálogo e fichas); sem
sessão partilhada, cada função abre e fecha o seu browser. O Stagehand v4.5 não aceita
`baseURL` no modelo, por isso o LLM é chamado diretamente pelo `llmClient`.
(Para o Stagehand não desligar o sandbox, o ambiente dos processos filhos da recolha
remove `CI`; `diagnoseLive.ts` recusa arrancar se `CI` estiver definida.)

Opções úteis: `trimPage`, `cacheTtlMs`, `persistentTtlMs`, `timeoutMs`, `headless`,
`extractor`, `onProgress`, `session` (sessão já aberta) e `createSession` (criada só
quando a cache falha). Ritmo: `delayMs`, `settleMs`, `retries`, `backoffBaseMs`,
`backoffMaxMs`, `jitterRatio`.

Para o crawler de modelos (`scrapeModelDetails(query, url, opções)`): `collectImages`
(por omissão `false`), `refresh` (ignora a cache das fichas) e `cacheTtlMs` (validade;
`0` força leitura nova). `crawlVehicleDetails` aceita as mesmas opções de cache; o
texto integral fica em `.cache/vehicle-text/<hash>.txt` e o JSON da cache guarda só
o caminho (`rawTextFile`).

## Ritmo e anti-bot

O crawler é deliberadamente lento e deteta bloqueios antes de interpretar a página
(`crawlPacing.ts` + `CrawlerSession.navigate`):

| Opção | Omissão | Comportamento |
|---|---|---|
| `delayMs` | 3500 ms | pausa base entre navegações da mesma sessão, com jitter ±35 % (`jitterRatio`) |
| `settleMs` | 2000 ms | espera depois de a página carregar, para o JS assentar |
| `retries` | 2 | repetições após bloqueio (até 3 tentativas) |
| `backoffBaseMs` / `backoffMaxMs` | 8000 / 60000 ms | recuo exponencial com jitter: 8 s → 16 s → 32 s… limitado a 60 s |
| `brandDelayMs` (catálogo) | 8000 ms | pausa entre marcas, também com jitter |

São considerados bloqueios: HTTP 401/403/407/429/451/503 (401/407/451 não
repetem) e páginas curtas de desafio (Akamai "Access Denied"/`Reference #`,
Cloudflare "Just a moment", captcha, verificação humana, "unusual traffic"…). Se a
ficha técnica secundária estiver bloqueada, a visão geral já lida é mantida. A sessão
faz uma única instância do Chromium por marca; no lote de fichas isso evita abrir e
fechar o browser página a página. O resumo do bloqueio fica no progresso e no log.

Variáveis/CLI equivalentes na recolha: `DELAY_MS`, `SETTLE_MS`, `RETRIES`,
`BACKOFF_MS`, `BRAND_DELAY_MS` e, em `npm run recolher`, `--delay-ms`,
`--settle-ms`, `--retries`, `--backoff-ms`.

## LLM

`llmClient.extractJsonWithLlm(text, instruction, schema, options)` fala com
qualquer endpoint compatível com OpenAI.

```env
# OpenCode Zen (omissão)
OPENCODE_API_KEY=...
OPENCODE_MODEL=subq-savant-1.4-free
OPENCODE_BASE_URL=https://opencode.ai/zen/v1
```

```env
# Ollama local (sem chave)
OPENCODE_BASE_URL=http://localhost:11434/v1
OPENCODE_MODEL=llama3.1
```

Gemini, Groq ou outros funcionam com o respetivo endpoint compatível e chave.
O `parseSpecs` resolve a maioria das fichas PT sem chamar o LLM.

## Catálogo de links

```ts
import { discoverCatalogLinks } from './services/vehicle/manufacturerCrawler'

const { links, diff } = await discoverCatalogLinks('https://www.bmw.pt/', {
  maxListingPages: 3,
  delayMs: 3500, // pausa base entre páginas (com jitter)
  refresh: true,
})
```

Passos: página principal → entrada de gama (uma só) → páginas de listagem
seguidas (uma de cada vez) → links absolutos, únicos, filtrados (financiamento,
stock, usados, serviços, configurador, campanhas, concept cars) → remoção de
listagens intermédias (prefixos de URLs mais específicas).

`discoverAllCatalogLinks()` corre o mesmo para `MANUFACTURER_SOURCES`,
sequencialmente com pausa entre marcas (`brandDelayMs`, 8000 ms por omissão), e
aceita `brands`, `hosts`, `refresh`, `maxListingPages`, `settleMs`, `delayMs`,
`retries`, `backoffBaseMs`, `backoffMaxMs`, `jitterRatio`, `timeoutMs`.

`server/buildCatalog.example.ts` (`npm run catalogo`):

- sem `BRANDS`/`HOSTS`: corre as 38 marcas e grava `.cache/catalog-all.json`;
- com `BRANDS`/`HOSTS`: corrida **parcial** — grava o resultado em
  `.cache/catalog-refresh.json` e **integra-o** em `.cache/catalog-all.json` pelo nome
  da marca, sem perder as outras marcas;
- `REFRESH=1` ignora a cache de `catalog|…`; ritmo por `DELAY_MS` (3500),
  `SETTLE_MS` (2000), `RETRIES` (2), `BACKOFF_MS` (8000) e `BRAND_DELAY_MS` (8000);
- no fim regenera `data/sources/marcas.json`.

Estado em 24/12/2026: 38 marcas, 35 com links, **1 153 links**, 0 erros. Tesla, Volvo
e Ford devolvem 0 links (sites bloqueados ou renderizados por JS); distribuição:
Peugeot 139, DS 99, Audi 78, VW 77, Citroën 74, Opel 65, BMW 59, Mercedes 57,
Polestar 50, SEAT 50, Hyundai 48, Smart 42, Kia 39, Land Rover 37, MINI 30, Toyota 24,
CUPRA 20, Mazda 19, Fiat 16, Renault/Dacia 13, Alfa Romeo 13, Jaguar 10, Lexus 9,
Nissan 6, XPENG 5, Honda 4, VOYAH 3, KGM 3, Dongfeng 2, Škoda 1.

O Kia passou a apontar para `https://kia.pt/` (o anterior `https://www.kia.com/pt/`
redirecionava para `http://www.kia.pt/`); os links `kia.pt` ficam assim dentro dos
hosts permitidos por `isAllowedSource` (`server/allowedSources.ts`).

## Deteção de mudanças

Cada recolha atualiza um mapa do site em cache (`sitemap|<host>`):

- `firstSeenAt` e `lastSeenAt` de cada link;
- `diff.added` / `diff.removed` em relação à recolha anterior;
- `entryChanged` se a entrada de gama apontar agora para outro URL;
- histórico das últimas 50 execuções.

Se o catálogo vier da cache não há nova observação (`diff: null`). Para forçar
uma comparação usa `refresh: true` (ou `REFRESH=1`) ou espera pelo TTL.

## Cache

Memória (por processo): Wikidata 5 min + deduplicação de pedidos iguais; extrações
10 min.

Disco (`.cache/vehicle-data.json`, ignorado pelo git), 781 KB:

| Chave | Conteúdo | TTL |
|---|---|---|
| `scrape\|…` | Ficha de um URL | 7 dias (`CACHE_TTL_DAYS`) |
| `crawl\|<url>\|<extractor>\|<query>\|trim` | Ficha visitada pelo crawler (+ `rawTextFile`) | 7 dias (`CACHE_TTL_DAYS`/`cacheTtlMs`) |
| `catalog\|<url>` | Lista de links de uma marca | 7 dias |
| `sitemap\|<host>` | Mapa e histórico do site | 365 dias |

O texto completo de cada página visitada é guardado à parte, em
`.cache/vehicle-text/<hash>.txt` (até `maxTextChars`, 500000 por omissão; 0 desativa).
O JSON da cache fica pequeno (781 KB) e o texto pode ser analisado localmente sem
voltar a abrir os sites. Escritas serializadas; entradas com mais de 30 dias são
removidas. `configurePersistentCache(path)` muda o ficheiro, `cacheClear()` limpa tudo.

Contagens atuais: **38** `sitemap`, **38** `catalog`, **433** `crawl`; 305 entradas de
crawl com `rawTextFile`; 373 ficheiros em `.cache/vehicle-text/` (26,6 MB); `.cache`
total ≈ 30,7 MB (427 ficheiros); `.cache/vehicle-data.json` 781 KB;
`.cache/catalog-all.json` 190 KB (189 941 B); `.cache/text-analysis.json` 391 KB.

## Recolha diária (`npm run recolher`)

`server/collectDaily.ts` orquestra a recolha completa, pensada para correr 1×/dia:

```
catálogo → dados (fichas) → análise de texto → catálogo dividido → imagens
```

```bash
npm run recolher                     # recolha incremental normal
npm run recolher -- --dry-run        # imprime o plano e sai sem alterar nada
npm run recolher -- --brands=BMW --limit=2 --no-images
npm run recolher -- --refresh-data   # ignora a cache das fichas (REFRESH=1)
npm run recolher -- --images-limit=5 --diagnose --extract
npm run recolher -- --extract --fit  # extrai e ajusta no Blender (se existir)
npm run recolher -- --help
```

| Opção | Omissão | Efeito |
|---|---|---|
| `--no-catalog` / `--no-refresh-catalog` | catálogo com refresh | salta o passo ou usa a cache do catálogo |
| `--no-data` / `--refresh-data` | dados com cache | salta fichas ou força `REFRESH=1` |
| `--no-analyze` / `--no-split` | ambos ligados | salta a análise de texto ou o catálogo dividido |
| `--no-images` / `--images-limit=N` | imagens ligadas, `N=3` | classifica no máximo N veículos por execução |
| `--images-force` | desligado | volta a classificar mesmo com `candidatas.json` existente |
| `--images-timeout-min=N` | 20 | tempo máximo por veículo no `rank_views` |
| `--diagnose` | desligado | corre `diagnoseLive.ts <id>` antes do ranking |
| `--extract` / `--fit` | desligados | extrai a silhueta da melhor lateral; `--fit` corre `run.py` (Blender) |
| `--gpu` | ligado (CUDA) | compatibilidade: usa CUDA se disponível (já é a omissão) |
| `--cpu` | desligado | força a segmentação no CPU no passo das imagens |
| `--brands=BMW,Kia` | todas | limita catálogo e fichas a essas marcas (`REFRESH` do catálogo é parcial) |
| `--limit=N` / `--concurrency=N` | 5 / 2 | modelos por marca, marcas em paralelo |
| `--delay-ms=N` / `--settle-ms=N` | 3500 / 2000 | pausa base entre páginas (com jitter) e espera após carregar |
| `--retries=N` / `--backoff-ms=N` | 2 / 8000 | repetições após bloqueio anti-bot e base do recuo exponencial |
| `--cache-ttl-days=N` | 7 | validade da cache das fichas (`CACHE_TTL_DAYS`) |
| `--no-collect-images` | recolhe imagens | `COLLECT_IMAGES=0` nas fichas |
| `--python=CAMINHO` | `scripts\mesh-fitter\.venv\Scripts\python.exe` | interpretador do mesh-fitter |

Garantias e registo:

- **trava de instância única**: `.cache/locks/collect.lock` com PID, data e `argv`;
  se o PID estiver vivo e o lock tiver < 12 h, sai com código 1 e mensagem clara;
  um lock antigo ou de processo morto é substituído;
- **logs**: `.cache/logs/collect-AAAA-MM-DD.log` (uma linha por evento, com saída dos
  filhos) e resumo `.cache/logs/collect-AAAA-MM-DD.json` + `collect-latest.json` com
  `before`/`after` (veículos, veículos com imagens, `imageUrls`, com modelo, marcas e
  links do catálogo, análises, trabalhos de imagem), `steps[]` (nome, estado `ok`/
  `falhou`, ms, detalhe), duração e resultado;
- **exit code**: 0 se todos os passos correram, 1 se algum falhou (os restantes passos
  continuam), 2 em erro de argumentos;
- **agendamento**: `scripts/run-daily.cmd` (faz `cd` à raiz, cria `.cache\logs`, corre
  `npm.cmd run recolher -- %*` e acrescenta a `.cache\logs\task.log`);
  `scripts/register-daily-task.ps1` registra a tarefa `AXIS3D-RecolhaDiaria` às 03:30
  (`-Time`, `-ExtraArgs`, `-TaskName`, `-DryRun`, `-Unregister`; usa
  `Register-ScheduledTask` com `StartWhenAvailable`, `MultipleInstances IgnoreNew` e
  limite de 6 h). **A tarefa não foi registada**; validou-se só `-DryRun`.

Custos: catálogo 38 marcas ≈ 3,5 min (medidos numa corrida de refresh: 3m28s entre a
primeira e a última marca); fichas até 175 páginas em corrida fria (≈ 10–20 min
estimados; com TTL de 7 dias a maioria vem da cache diariamente); imagens medidas na
recolha parcial de 24/12 (BMW): 216 s para 72 URLs de um veículo no CPU — com CUDA a
segmentação desce de ~1,5 s para ~0,3 s por imagem e os descarregamentos passam a
dominar. Limitadas a 3 veículos por execução. A recolha completa ao vivo ainda não foi
corrida.

### Passo `dados` (`server/buildVehicleData.ts`)

- Lê `INPUT` (`.cache/catalog-all.json`), filtra opcionalmente por `BRANDS`, e para
  cada marca visita no máximo `LIMIT` links (5): **primeiro os URLs já presentes em
  `veiculos.json`** (`sourceUrl`), para atualizar fichas existentes; os novos ocupam as
  vagas restantes.
- `CONCURRENCY` (2) marcas em paralelo; dentro da marca as páginas são sequenciais e
  partilham **um único browser** (`openCrawlerSession`), criado só quando há uma página
  para abrir (cache miss). O ritmo é `DELAY_MS` (3500 ms base, com jitter), `SETTLE_MS`
  (2000), `RETRIES` (2) e `BACKOFF_MS` (8000); ver *Ritmo e anti-bot*.
- `CACHE_TTL_DAYS` (7) define a validade da cache (`cacheTtlMs`); `REFRESH=1` ignora-a.
- `COLLECT_IMAGES=0` não recolhe URLs de imagens; `ARCHIVE_ONLY=1` só arquiva texto.
- Só grava veículos com `hasRealSize` (dimensões completas); preserva `modelUrl`,
  `images` e `imageUrls` existentes quando a nova leitura não os traz.
- Escrita final em fila (`found` → `data/sources/veiculos.json`), com `sourceUrl` e
  `updatedAt` por veículo; no fim regenera `data/sources/marcas.json`.

### Passo `analise` (`server/analyzeTextArchive.ts`)

Lê as entradas `crawl|…`/`scrape|…` da cache com `rawTextFile`, corre `parseSpecs`
sobre o texto completo e escreve `.cache/text-analysis.json`
(`url`, `file`, `specs`, `warnings`). Completa em `veiculos.json` **apenas** os campos
em falta (`priceEur`, `powerHp`, `weightKg`) quando o URL coincide com `sourceUrl`.
Última análise: **305 páginas**, 60 com medidas completas, 95 com preço.

### Passo `dividir` (`server/splitCatalog.ts`)

Divide `public/data/veiculos.json` em `public/data/catalogo/`:

```
index.json                       marcas
<bm>/index.json                  famílias da marca
<bm>/<familia>/index.json        modelos da família
<bm>/<familia>/<modelo>.json     variantes + versions (potência/preço) + equipment
```

`family`/`version` vêm do nome do modelo (`BMW i4 eDrive40` → família `i4`, versão
`eDrive40`; `Peugeot 208 Hybrid 100` → família `208`, versão `Hybrid 100`) e o caminho
oficial do site fica em `sourcePath`. Preços/potências adicionais vêm da análise de
texto, sem inventar combinações. Env: `INPUT`, `OUT`, `ANALYSIS`. Estado atual: 7 marcas,
16 variantes, 40 ficheiros, gerado em 23/12/2026 21:15 UTC. A UI não lê estes ficheiros
diretamente (lê `veiculos.json`).

### Estrutura por marca e por veículo (`data/sources/marcas.json`)

`server/brandStructure.ts` (I/O) + `src/services/vehicle/brandStructure.ts` (lógica pura)
e `npm run dados:estrutura` (`server/buildBrandStructure.ts`) geram
`data/sources/marcas.json`:

- uma entrada por marca de `MANUFACTURER_SOURCES` (mais marcas extra encontradas nas
  fichas ou no catálogo, para nada ficar sem dono), na ordem da lista;
- por marca: `brand`, `slug`, `group`, `sourceUrl` (site oficial, reutilizável manual
  ou automaticamente), `updatedAt` e `vehicles[]` (fichas completas, cada uma com
  `brand`, `model`, `sourceUrl` e `updatedAt`);
- `catalog[]`: os links descobertos no site da marca, com `url`, `text` e o `model`
  extraído (`modelNameFromLink`), deduplicados.

O ficheiro é regenerado no fim de `npm run catalogo`, `npm run dados` e
`npm run analisar`, e não altera `veiculos.json` nem o catálogo em cache. Estado
inicial gerado em 25/12/2026: **38 marcas** (38 com site oficial, 7 com fichas, 35
com catálogo), **16 veículos** e **1 153 links** (≈ 223 KB).

## Dados atuais e qualidade

**Catálogo público** — `public/data/veiculos-abertos.json` (24/12/2026 17:12, 14 482 B):
**16 veículos** de 7 marcas (BMW 5, Polestar 1, Toyota 2, CUPRA 3, Lexus 1, MINI 1,
XPENG 3), `source: "preset"`, **0 preços** (marcas com `authorized: false`), 13 com
potência, 13 com autonomia WLTP e consumo, 16 com peso/lugares/portas/velocidade, sem
imagens e sem `modelUrl`. As 4 medidas estão marcadas `to_confirm` (só fonte aberta) e
`estimated` só contém `year`. Origem: `rdw.json` cruzado com `official.json` por
`npm run dados:merge -- --mode=public` e publicado por `npm run dados:publicar`.

**Fonte privada** — `public/data/veiculos.json` e `data/sources/official.json`
(9 772 B): **16 veículos**, `source: "stagehand"`, **7 com preço** (Polestar 3 81400,
Toyota Yaris 23300, C-HR 32330, CUPRA Raval 26990, CUPRA Born 435000, CUPRA Formentor
435000, Lexus ES 64817), 16 potências, 4 pesos, 0 autonomia, **0 `imageUrls`** e
**0 `modelUrl`**. As `imageUrls` foram retiradas de `veiculos.json`; cópia em
`quarentena/dados/veiculos.com-imageUrls.json`.

Pontos a rever (não corrigidos automaticamente):

- `cupra-born` e `cupra-formentor` com `priceEur: 435000` na fonte privada (provável
  preço de gama ou parsing errado; `cupra-raval` 26990 está certo); não entram no
  catálogo público;
- `bmw-ix2` e `cupra-formentor` com `bodyStyle: "Sedan"` (provável erro; iX2 é SUV);
- só 5 dos 16 veículos da fonte privada (BMW `bmw-ix3`, `bmw-ix2`, `bmw-ix1`, `bmw-i7`,
  `bmw-i5`) têm análise de texto correspondente ao `sourceUrl` na cache atual;
- o `parseSpecs` ainda não extrai autonomia WLTP de forma fiável; no catálogo público o
  valor vem da base aberta (`rdw.json`), e falta nos 3 híbridos (Toyota Yaris, C-HR e
  CUPRA Formentor);
- `public/data/veiculos.json` já não tem `imageUrls`; o pipeline de imagens abaixo é
  histórico e já não alimenta a cena 3D (silhuetas genéricas).

## Imagens (ranking de vistas e reconstrução — pipeline antigo)

A cena 3D já não usa imagens, malhas nem `modelUrl`: mostra silhuetas paramétricas
(`docs/direcao-silhuetas.md`). Esta secção descreve o pipeline de `scripts/mesh-fitter/`,
que continua no projeto mas está fora do build da app.

Cada página visitada guarda em `imageUrls` os URLs absolutos das imagens da galeria:
`img`/`srcset`, `picture`, `og:image`/`twitter:image` e lazy-load, filtrados de ícones,
logos, sprites e pixels de tracking (máximo 200 por página). `imageCandidates.ts` +
`readPageImages.ts` fazem a extração/ordenação com pistas de vista (`front`, `rear`,
`unknown`); a pista textual **não** é confirmação visual.

### 1. Diagnóstico (`npm run diagnosticar -- <id>`)

`server/diagnoseLive.ts` verifica DNS, acesso HTTPS, arranque do Chrome, Stagehand,
navegação e imagens de um veículo **sem alterar o catálogo nem a cache do crawler**.
Relatório em `.cache/diagnose/<id>.json`. Para `bmw-ix3`: 9 passos OK, **149 candidatas**
(10 `front`, 6 `rear`, 133 `unknown`).

### 2. Ranking de vistas (`scripts/mesh-fitter/rank_views.py <id> [--cpu]`)

- **Fontes**: `.cache/diagnose/<id>.json`; sem esse relatório, usa as `imageUrls` da
  ficha em `veiculos.json` (não abre o browser).
- `unique_urls`: descarta `interior`, rodapés e raiz; em `scene7.com` fica a maior
  largura (`wid=`); no `bmw-ix3`: 149 candidatas → **78 URLs únicas**.
- Descarrega cada imagem, achata o alfa (`flatten_alpha`: > 5 % de pixels com alfa < 128
  → compõe sobre branco, para a sombra do chão dos WebP do configurador não entrar na
  máscara), segmenta com rembg (`isnet-general-use`) e classifica (`judge`):
  - máscara sólida < 3 % → `-` / “sem veículo”;
  - toca na margem (> 1 % de píxeis sólidos nas bordas) → `-` / “toca na margem”;
  - desvio de proporção lateral `|erro| ≤ 8 %` e eixos detetados → `lateral` /
    “proporção e rodas certas”; sem eixos → `-` / “rodas não batem certo”;
  - senão, se a proporção frontal está na porta e a simetria > 0.93 → `frente/trás` /
    “simetria 0.99”; caso contrário `-` / “proporção errada”.
- Resultado: `work/<id>/candidatas.json` (n, view, error, reason, url, file),
  `work/<id>/candidatas/NNN.png` e folha de contacto `work/<id>/candidatas.png`
  (para confirmação visual). Ordenação: lateral, frente/trás, rejeitadas; por |erro|.
- **Resultado real do `bmw-ix3`** (77 imagens classificadas; uma falhou o download):
  **15 laterais** (#012–#016 e #059–#068, desvios −4,21 % a −4,51 %; melhores #015/#016
  a −4,21 %), **4 frente/trás** (#001, #005, #073 simetria 0.99; #034 simetria 0.98)
  e **58 rejeitadas** (34 proporção errada, 13 toca na margem, 10 sem veículo, 1 rodas
  não batem certo).
- **Resultado real do `bmw-ix2`** (recolha parcial de 24/12, com diagnóstico: 95
  candidatas → 72 URLs → 67 classificadas; 4 downloads 403 + 1 imagem ilegível):
  **15 laterais** (melhor **#053 a −2,2 %**, depois #051/#055 a −2,3 %), **0
  frente/trás** e **52 rejeitadas** (30 proporção errada, 10 toca na margem, 11 sem
  veículo, 1 rodas não batem certo).
- Para o `bmw-ix3` foi preciso corrigir o `Segmenter` para não confiar no alfa original
  (o WebP do configurador traz a sombra no canal alfa); o golden de silhuetas fixa o
  resultado.

### 3. Extração e ajuste (`extract_silhouettes.py`, `run.py`)

`python extract_silhouettes.py <id> --side "<url|ficheiro>"` gera
`side_mask.png` e `profiles.json` (perfil superior/inferior por coluna, eixos, altura ao
solo, `nose`, avisos). `front`/`rear` só ajustam a largura acima das rodas. `run.py`
(Blender headless) aplica o perfil ao molde do segmento e grava
`public/models/generated/<id>.glb` + `modelUrl` no JSON. O Blender é detetado
automaticamente (env `BLENDER`, PATH ou `Program Files\Blender Foundation\*`; nesta
máquina: Blender 5.3.0) e o pacote `bpy` só é preciso para `tests/selftest.py`.
**Validado de ponta a ponta** (24/12/2026): `run.py bmw-ix2 --side <imagem local>
--data <cópia do veiculos.json>` → exit 0, `bmw-ix2.glb` (165 592 B), `rmsTopoMm`
22,0 / `p95TopoMm` 40,9 / `alturaAoSoloMm` 222, `modelUrl` gravado apenas na cópia.
O `bmw-ix2` já tem silhueta lateral extraída (`work/bmw-ix2/profiles.json`).
A recolha diária só corre o ajuste com `--fit` (opt-in).

### Notas de ambiente

- **CUDA**: funciona nesta máquina (RTX 3060 12 GB, driver 621.40) com
  `onnxruntime-gpu 1.23.2` + wheels `nvidia-*` do pip (cuDNN 9.29). O cuDNN frontend
  carrega sublivrarias por nome (`cudnn_engines_tensor_ir64_9.dll`) através do PATH;
  `common.enable_cuda_dll_dirs()` (chamado pelo `Segmenter`) põe
  `site-packages/nvidia/*/bin` no PATH do processo — sem isto falha com
  `CUDNN_BACKEND_API_FAILED` e o ONNX Runtime cai para o CPU. `--cpu` força o CPU.
  Medido: ~0,3 s/imagem (GPU) vs ~1,5 s (CPU); máscaras diferem em ~1 px em 3,7 M.
- **SSL**: `common.enable_system_trust()` faz `truststore.inject_into_ssl()` (só neste
  processo, se `truststore` estiver instalado — está em `requirements.txt`) e é chamado
  por `extract_silhouettes.py`, `rank_views.py` e `run.py`.
- **Modelo rembg**: `C:\Users\Sergi\.u2net\isnet-general-use.onnx` (~170 MB).
- **Tamanho**: `work/bmw-ix3` ocupa ~60 MB (77 PNGs + folha de contacto); `work/bmw-ix2`
  tem 67 PNGs + folha de contacto.

## Fontes

- `MANUFACTURER_SOURCES`: 38 marcas (compra online, generalistas, premium, novas
  marcas) com o site oficial/importador em Portugal.
- Wikidata: endpoint SPARQL público, sem chave.
- Alguns sites bloqueiam automação (ex.: Tesla, Volvo, Ford) ou são renderizados por
  JS; a recolha regista 0 links nesses casos sem falhar.

## Servidor e scripts npm

| Comando | Ficheiro | Efeito |
|---|---|---|
| `npm run recolher` | `server/collectDaily.ts` | recolha diária completa (ver acima) |
| `npm run catalogo` | `server/buildCatalog.example.ts` | catálogo de links (`.cache/catalog-all.json`) |
| `npm run dados` | `server/buildVehicleData.ts` | fichas → `public/data/veiculos.json` |
| `npm run analisar` | `server/analyzeTextArchive.ts` | texto arquivado → `.cache/text-analysis.json` |
| `npm run dividir` | `server/splitCatalog.ts` | catálogo hierárquico em `public/data/catalogo` |
| `npm run diagnosticar -- <id>` | `server/diagnoseLive.ts` | diagnóstico ao vivo → `.cache/diagnose/<id>.json` |
| `npm run server` / `npm run api` | `server/stagehandEndpoint.example.ts` | endpoint Express `GET /api/vehicles/scrape?q=…&url=…&extractor=…&trim=1` em `127.0.0.1:3001` |
| `npm run recolher -- --help` | `server/collectDaily.ts` | lista todas as opções |

## Verificação

```bash
npx tsc --noEmit
npm test          # 82 testes (13 ficheiros, inclui 8 golden de fichas reais)
npm run build     # tsc + vite build
```

Testes unitários: `parseSpecs`, `vehicleNormalizer`, `presetVehicles`,
`linkDiscovery`, `persistentCache`, `chatRouter`, `imageCandidates`, `axisRules`,
`measureStatus`, `mergeVehicleSources`, `extractFeatures`, `partnerFeedSchema`.
Golden sets: `tests/golden/specs` (7 fichas), `tests/golden/views` (10 máscaras,
diagnóstico de 149 candidatas), `tests/golden/silhouettes` (perfil lateral e
frente/traseira do `bmw-ix3`).

Python (em `scripts/mesh-fitter`):

```powershell
.\.venv\Scripts\python.exe -m unittest discover -s tests -p "test_*.py" -v   # 8 testes
```

Cobre `judge`, `unique_urls`, `analyse_side`, `analyse_end`, `aspect_error` e
`flatten_alpha`, sem rede nem rembg. `tests/selftest.py` é o teste sintético antigo
que precisa de `bpy`.

Última verificação: **24/12/2026** — `tsc` exit 0, `npm test` **82/82**, Python 8/8
(medição anterior), `npm run build` exit 0 (`index` 655,58 kB, `ComparatorView`
1 261,28 kB). A recolha ao vivo completa não foi corrida; validada por `--dry-run`,
smoke test sem rede, teste da trava e `run-daily.cmd --dry-run`.
