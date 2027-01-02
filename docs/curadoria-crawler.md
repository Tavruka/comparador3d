# Curadoria do crawler

Primeiro estrutura-se o que o crawler já apanhou. O cruzamento com a ASTRA vem depois, quando o catálogo e a homologação estiverem os dois por versão.

## O que se guarda

A cache do Playwright / Stagehand fica. Não se volta a descobrir páginas só para inventariar.

| Ficheiro | Papel |
| --- | --- |
| `.cache/catalog-all.json` | Links que o site mostrou |
| `.cache/site-tree.json` | Árvore marca → modelo → páginas → versões |
| `.cache/vehicle-text/` | Texto integral das páginas já abertas |
| `.cache/vehicle-data.json` | Cache das fichas visitadas |
| `data/sources/veiculos.json` | Fichas extraídas, em bruto |
| `.cache/crawler-inventory.json` | Inventário local: modelo no site vs informação na cache |
| `.cache/checklist-fabricantes.json` | Nomes encontrados nos links oficiais guardados e versões observadas no arquivo da marca |
| `.cache/auditoria-cobertura.{json,md}` | Cruzamento dos nomes recolhidos com o catálogo público e classificação das fichas brutas por marca |

Os URLs oficiais ficam só nestes ficheiros locais. O catálogo público não os publica.

## Ordem

1. **Não reabrir o site** se a cache ainda tiver o texto da página.
2. Regenerar a árvore a partir do catálogo e do texto arquivado: `npm run dados:estrutura`.
3. Reanalisar o texto arquivado, sem browser: `npm run analisar`.
4. Inventariar: `npm run dados:inventario`.
5. Gerar o checklist dos fabricantes com `npm run dados:checklist`. O relatório usa os links e páginas oficiais já guardados, com a origem de cada nome. Para atualizar a recolha, correr primeiro `npm run catalogo`.
6. Estruturar as versões a partir do texto já arquivado: `npm run dados:versoes`. O resultado fica em `.cache/version-specs.json`.
7. Curar o catálogo local por versão, nos sites oficiais: identidade, motorização, potência e medidas de cada versão.
8. Só então estruturar a ASTRA e cruzar.

Usa a denominação mostrada na gama portuguesa, na ficha ou no configurador oficial da marca. Um slug, uma âncora ou uma versão inferida são pistas para abrir a página. Confirma o nome e a versão no painel renderizado antes de os curar. A lista em cache pode incluir páginas antigas; não comprova que a versão esteja hoje à venda.

`npm run dados:cobertura` atualiza o checklist a partir do arquivo e gera o relatório.
Regista os nomes confirmados em `data/curation/manufacturer-confirmations.json`
com `brand`, `name` e `url`. A URL pode apontar para uma ficha técnica ou PDF
oficial que identifique a versão. Usa `variant: true` quando confirmas uma
motorização ou um acabamento específico. Uma ficha existente da mesma família
pode cobrir o nome da gama e deixar por preencher uma variante. O relatório
inclui a origem do nome confirmado e as correspondências em curadoria.

Uma visita nova ao site só entra quando o inventário mostrar um modelo com link e sem página arquivada, ou uma ficha técnica em falta. Aí reutiliza-se a cache da ficha e só se abre o que falta.

## Estados do inventário

| Estado | Significado |
| --- | --- |
| `ficha_com_medidas` | Há ficha com comprimento, largura, altura e entre-eixos reais |
| `texto_com_medidas` | A página está arquivada e o texto tem as três medidas, mas a ficha ainda não as gravou |
| `pagina_arquivada` | A página foi aberta, mas o texto não deu medidas completas |
| `so_link` | O site mostrou o modelo; a página ainda não foi arquivada |
| `sem_catalogo` | A marca não tem links no catálogo |

Medidas `4050/1800/1450/2430` e dimensões marcadas como estimadas não contam.

## Quando limpar

Não se apaga `.cache/vehicle-text/` nem `.cache/vehicle-data.json` para recomeçar. Isso obrigaria a reabrir os sites.

Limpa-se só o que está mal estruturado:

- páginas institucionais tratadas como modelo
- fichas com medidas de outro carro
- `veiculos.json` pode ser regenerado a partir da cache; o texto arquivado mantém-se

Marcas sem links no catálogo (hoje Tesla, Volvo, Ford, e a Škoda quase vazia) precisam de uma recolha de links nova. Isso é descoberta, não curadoria da cache.
