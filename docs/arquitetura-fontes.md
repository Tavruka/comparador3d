# Arquitetura de fontes e bases de dados (2026-12-24)

> **Atualização de 26/12/2026:** o fluxo descrito abaixo (catálogo público só com dados
> abertos de 16 veículos e `dados:publicar` a partir de `merged-public.json`) foi substituído.
> O catálogo público é hoje `public/data/veiculos-abertos.json` com **94 carros** (16 oficiais +
> 78 crawler), **sem preços**, gerado por `npm run dados:publicar` (`server/publishCatalog.ts`)
> a partir das fontes em `data/sources/` e de `data/curation/catalog-overrides.json`; ver
> [`curadoria-catalogo.md`](curadoria-catalogo.md), [`estado-dados.md`](estado-dados.md) e
> [`cruzamento-astra.md`](cruzamento-astra.md). O resto do documento mantém-se como registo
> histórico de 2026-12-24.

## Estado atual (24/12/2026)
- `public/data/veiculos-abertos.json` tem 16 veículos com 13 potências, 13 autonomias WLTP, 16 pesos e 0 preços; é o ficheiro que a app lê por omissão.
- As 7 marcas recolhidas continuam com `authorized: false` em `BRAND_ACCESS`.
- O modo local (`merged-local.json`) tem 16 veículos com 7 preços, 16 potências, 13 autonomias e 16 pesos.
- `npx tsc --noEmit` exit 0, `npm test` 82/82, `npm run build` exit 0.

## Duas bases de dados separadas
Para manter os dados estruturados e separar o que é **aberto (CC0)** do que depende de **autorização das marcas**:

| Base | Ficheiro | Conteúdo | Origem / Estado |
|---|---|---|---|
| **Base 1 — Homologação aberta (CC0)** | `data/sources/rdw.json` | Comprimento, largura, altura, entre eixos (10 mm de resolução), massas, portas, lugares, velocidade máx., potência kW e autonomia WLTP. | Gerado por `npm run dados:abertos` (`server/buildRdwDb.ts`). Sem risco de scraping; **não mencionar a entidade de origem na UI pública**. |
| **Base 2 — Recolha de fabricantes (local/privada)** | `data/sources/official.json` | Preços em Portugal, versões, `sourceUrl`, datas e especificações recolhidas das fichas oficiais. | Cópia não destrutiva de `public/data/veiculos.json`. Ignorada no `.gitignore`. |

`public/data/veiculos.json` permanece intacto (sem alterações destrutivas).

## Flag de autorização por marca
Definida em `src/config/brandAccess.ts`:
- `BRAND_ACCESS[brand].authorized` começa a `false` para todas as marcas.
- `LOCAL_SHOW_ALL_SOURCES` começa a `false` (só para testes locais se alterado conscientemente).
- Quando uma marca autorizar por escrito, muda-se a flag para `true` e regista-se `authorizedAt` e `note`.

## Correções aplicadas ao scraper
1. `src/services/vehicle/stagehandScraper.ts`: adicionado `chromiumSandbox: true` ao `localBrowser.launch` (estava em falta face ao `manufacturerCrawler.ts`).
2. `server/buildVehicleData.ts`: `COLLECT_IMAGES` passou a ser `false` por omissão (só liga com `COLLECT_IMAGES=1`).
3. `server/collectDaily.ts`: `collectImages` passou a ser `false` por omissão (só liga com `--collect-images`).

## Problemas ainda em aberto no scraper (encontrados nos logs e em `.cache/text-analysis.json`)
- **Falsos positivos no `parseSpecs.ts`:**
  - `www.peugeot.pt`: 72/80 páginas extraem `largura: 1200` (0/80 completas).
  - `www.citroen.pt`: 29/30 páginas extraem `largura: 2022` (CSS `border-width:` apanha `\bwidth\b`).
  - `pt.smart.com`: `legacy-cars-fortwo` apanhou o ano `2002` como `comprimento` (o valor real `2,5 metros` estava antes da palavra `comprimento`).
  - `www.mercedes-benz.pt`: 0/57 páginas têm dimensões extraídas.
  - `www.bmw.pt`: 56/59 completas; `www.polestar.com`: 3/35 completas.
- **Peso bruto vs. tara:** em `toyota-yaris` (1615 kg), `toyota-c-hr` (1930 kg) e `lexus-es` (2695 kg) o valor recolhido parece ser peso bruto máximo, não peso em ordem de marcha.
- **Desempenho e erros CDP:** `scrapeModelDetails` abre e fecha um browser Chrome por cada modelo e regista `-32000 No resource with given identifier found` em `captureNetwork`.
- **Marcas com 0 links em `.cache/catalog-all.json` (38 marcas):** `Tesla`, `Volvo` e `Ford`.

## Teste ao vivo (1 veículo por marca, 2026-12-24)
- **Base aberta (`data/sources/rdw.json`):** 7/7 ok (55 s, sem falhas).
- **Scraper (`server/testOnePerBrand.ts`, só leitura, `chromiumSandbox: true`, `collectImages: false`):** 7/7 responderam em 32 s, `hasImages: false` em todos.
  - **BMW (`bmw-ix3`):** 4782×1895×1635 WB:2897 vs aberta 4780×1900×1640 WB:2900 (`+2/-5/-5/-3`). Preço/peso em falta.
  - **Polestar (`polestar-3`):** 4900×1968×1622 WB:2985 vs aberta 4900×1970×1610 WB:2990 (`0/-2/+12/-5`). Preço 81 400 €, peso 2315 kg.
  - **Toyota (`toyota-yaris`):** 3940×1745×1500 WB:2560 vs aberta 3960×1750×1500 WB:2560 (`-20/-5/0/0`). Peso 1615 kg (provável peso bruto).
  - **CUPRA (`cupra-raval`):** 4046×1784×1514 WB:2428\* vs aberta 4050×1780×1510 WB:2590 (`-4/+4/+4/-162`).
  - **Lexus (`lexus-es`):** 5145×1920×1560 WB:2950 vs aberta 5150×1920×1560 WB:2950 (`-5/0/0/0`). Peso 2695 kg (provável peso bruto).
  - **MINI (`mini-aceman`):** URL `/ofertas.html` falhou a extração (`lengthMm, widthMm, heightMm, wheelbaseMm` todos estimados + erro CDP `-32000`). Aberta: 4080×1750×1510 WB:2610.
  - **XPENG (`xpeng-g6`):** 4758×1920×1650 WB:2890 vs aberta 4750×1920×1650 WB:2890 (`+8/0/0/0`). Preço/peso em falta.

## Fluxo de publicação e modo local (2026-12-24)
- `npm run dados:publicar` gera `public/data/veiculos-abertos.json` a partir de `merged-public.json` (só dados abertos CC0 para marcas com `authorized: false`, 0 menções à entidade CC0, sem imagens nem preços não autorizados).
- `src/hooks/useCatalog.ts` lê `public/data/veiculos-abertos.json` por omissão (tanto em `dev` como em `build`).
- Para testes locais privados com as duas fontes cruzadas (`data/sources/merged-local.json`, 58/64 medidas verificadas):
  1. `npm run dados:merge -- --mode=local`
  2. `LOCAL_CATALOG=1 npm run dev` (o middleware `/__local/catalog` só existe em `vite dev` e nunca entra em `dist/`).
- `public/data/veiculos.json` permanece intacto.
