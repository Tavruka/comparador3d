# Arquivo por marca, secção, tipo e veículo

Objetivo: usar o máximo de texto já arquivado (`.cache/vehicle-text/`) sem reabrir sites, separando o que pertence a cada marca e a cada veículo, para análise e parsers por marca.

## O que existe

- Texto arquivado: `.cache/vehicle-text/*.txt` + índice `.cache/vehicle-text/index.ndjson`.
- Cache de fichas: `.cache/vehicle-data.json` (pode apontar para textos antigos fora do índice).
- Catálogo de links descobertos: `.cache/catalog-all.json`.
- Árvore local do site: `.cache/site-tree.json` (marca → modelo → páginas → versões).
- Fontes oficiais por marca: `src/services/vehicle/manufacturerSources.ts`.

## Mapa local

Comando (sem rede):

```powershell
npm run dados:secoes
$env:BRAND='ds'; npm run dados:secoes; Remove-Item Env:BRAND
```

Saída: `.cache/archive-map.json` (gitignored) e resumo no terminal.

O mapa cruza arquivos + catálogo + árvore e produz:

- **Marca**: host(s) donos, páginas arquivadas, chars, quantas estão na árvore/catálogo, órfãs, modelos na árvore, veículos com texto.
- **Secção**: primeiro segmento útil do URL (`/modelos/`, `/all-models/`, `/showroom/`, `/o-seu-ds/`, ...). Secções de modelo são reconhecidas (`modelos/models/all-models/gama/showroom/veiculos-*/...`); secções de usados/stock/renting/empresa não contam como modelo.
- **Tipo de página**: `overview`, `specifications`, `versions`, `offers`, `design`, `performance`, `compare`, `other`, `support`. Serviços/manuais/legais/contactos/oficina/etc. ficam `support` (o filtro reutiliza `supportPages.ts`).
- **Veículo**: chave derivada do URL da secção de modelo (páginas auxiliares como `especificacoes`/`dados-tecnicos`/`vista-geral` agrupam no mesmo veículo). Quando a página já está na árvore, usa a chave/nome da árvore.
- **Órfãs**: URL arquivado que não bate na árvore nem no catálogo; fica visível para decidir se entra no veículo certo ou se é ruído.
- **Sem marca**: URLs arquivadas que não pertencem a um host de fabricante conhecido (ex.: Google/OneTrust/chromewebdata).

## Leitura prática

- `modelos`/`all-models`/`showroom`/`gama` → texto de produto; prioridade para análise e parser da marca.
- `specifications`/`dados-tecnicos`/`especificacoes` → prioridade para dimensões, potência, bateria, autonomia, pesos.
- `offers`/`comprar-alugar`/configurador → útil para nomes/versões/preços internos; **não publicar preços nem URLs oficiais**.
- `support`/manuais/garantia/notícias/legal → manter arquivado, mas não tratar como ficha de veículo.
- Órfãs em secção de modelo (ex.: Kia EV3) são candidatas a entrar no catálogo/árvore; órfãs institucionais podem ser ignoradas.

## Código

- `src/services/vehicle/archiveMap.ts` — lógica pura (testável em Node).
- `server/archiveMap.ts` — CLI.
- `tests/archiveMap.test.ts` — testes.

## Limites conhecidos

- O mapa não abre sites nem corrige a árvore; só organiza o que já existe em cache.
- A árvore (`siteTree.json`) ainda pode conter páginas institucionais classificadas como “modelos” em algumas marcas; o mapa ajuda a vê-las, mas a limpeza da árvore é passo separado.
- Páginas órfãs só são ligadas a veículo quando o URL cai numa secção de modelo com chave reconhecível; o resto fica listado como órfã.
- Piloto Kia (fichas de produto em PDF): ver [`kia-pdf.md`](kia-pdf.md). As restantes marcas ainda não têm parser próprio; o próximo passo é consumir este mapa por marca/secção/tipo para extrair campos com regras específicas.
- O arquivo guarda texto por `innerText` (sem scripts inline): páginas cujas versões venham de JSON embebido (ex.: `compareModels` MINI/BMW) perdem esse bloco quando o texto arquivado é substituído; os testes de `versionSpecs` usam fixture equivalente quando o JSON não existe no texto.
