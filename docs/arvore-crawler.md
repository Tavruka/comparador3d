# Árvore local do crawler

Cada URL do site do fabricante fica com um pai:

`marca → modelo → páginas (visão geral, dados técnicos, versões) → versão`

O ficheiro local é `.cache/site-tree.json` (gitignored). Os URLs oficiais servem só para verificação interna; o catálogo público não os publica.

## Schema (`schemaVersion: 1`)

```json
{
  "schemaVersion": 1,
  "generatedAt": "ISO-8601",
  "brands": [
    {
      "brand": "BMW",
      "startUrl": "https://www.bmw.pt/",
      "parent": null,
      "models": [
        {
          "key": "ix2",
          "name": "ix2",
          "parent": "BMW",
          "overviewUrl": "https://www.bmw.pt/pt/all-models/bmw-i/ix2/bmw-ix2-visao-geral.html",
          "specificationsUrl": "https://www.bmw.pt/pt/all-models/bmw-i/ix2/bmw-ix2-dados-tecnicos.html",
          "pages": [
            { "role": "overview", "url": "…/bmw-ix2-visao-geral.html", "parent": "BMW" },
            { "role": "specifications", "url": "…/bmw-ix2-dados-tecnicos.html", "parent": "…/bmw-ix2-visao-geral.html" }
          ],
          "versions": [
            { "name": "eDrive20", "url": "…/bmw-ix2-dados-tecnicos.html/bmw-ix2-edrive20.bmw", "parent": "…/bmw-ix2-dados-tecnicos.html" },
            { "name": "xDrive30", "url": "…/bmw-ix2-dados-tecnicos.html/bmw-ix2-xdrive30.bmw", "parent": "…/bmw-ix2-dados-tecnicos.html", "inferred": true }
          ]
        }
      ],
      "other": []
    }
  ]
}
```

`role` das páginas: `overview`, `specifications`, `versions`, `offers`, `design`, `performance`, `compare`, `other`.

Páginas auxiliares (`dados-tecnicos`, `ofertas`, `design`, `desempenho`, `compare-models`) são filhos do modelo, não modelos novos. No MINI, o hub (`mini-aceman.html`, `john-cooper-works.html`) é a visão geral; `modelos.html` / `opcoes-precos.html` são versões; `dados-tecnicos.html` e `ofertas.html` ficam por baixo. A recolha da gama entra em `https://www.mini.pt/pt_PT/home/gama.html`, não na página do primeiro modelo.

## Como se constrói

1. O catálogo (`.cache/catalog-all.json`) continua a ser a lista plana de links da listagem.
2. `groupCatalogIntoTree()` agrupa esses links. No BMW a listagem só traz visões gerais: a ficha técnica irmã (`*-dados-tecnicos.html`) é inferida até a página do modelo ser aberta.
3. Os textos já arquivados em `.cache/vehicle-text/` acrescentam versões (`eDrive20`, `xDrive30`, …) sem novo crawl.
4. `npm run catalogo`, `npm run dados` e `npm run dados:estrutura` regeneram a árvore.
5. `npm run dados:inventario` cruza a árvore com a cache e diz que modelos têm página, texto com medidas ou ficha. O processo está em [`curadoria-crawler.md`](curadoria-crawler.md).

A visita de um modelo abre sempre a ficha técnica, mesmo quando a visão geral já tem comprimento/largura/altura. O `sourceUrl` da ficha passa a ser a página que forneceu as medidas; o URL da visão geral fica como pai na árvore.

## Passagem completa de dados

O valor por omissão continua a ser **5 modelos por marca** (`LIMIT=5`). Para percorrer a árvore inteira, com o mesmo ritmo educado:

```bash
LIMIT=0 npm run dados
ALL_MODELS=1 npm run dados
npm run recolher -- --all-models
npm run recolher -- --limit=0
```

`LIMIT=0` / `--all-models` não altera `DELAY_MS`, `SETTLE_MS` nem o browser único por marca.

Clicar todas as versões no selector da ficha técnica ainda exige uma visita ao vivo por versão. Nesta passagem as versões são detetadas e guardadas (texto arquivado, caminho `.bmw`, `<select>`/separadores quando a página é aberta).
