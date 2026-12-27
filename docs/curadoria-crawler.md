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
| `.cache/standvirtual-novos.json` | Checklist local de modelos à venda como novos. Não cura fichas |

Os URLs oficiais ficam só nestes ficheiros locais. O catálogo público não os publica.

## Ordem

1. **Não reabrir o site** se a cache ainda tiver o texto da página.
2. Regenerar a árvore a partir do catálogo e do texto arquivado: `npm run dados:estrutura`.
3. Reanalisar o texto arquivado, sem browser: `npm run analisar`.
4. Inventariar: `npm run dados:inventario`.
5. Guardar o checklist de mercado: `npm run dados:checklist`. Serve só para ver se falta algum modelo na recolha oficial.
6. Estruturar as versões a partir do texto já arquivado: `npm run dados:versoes`. O resultado fica em `.cache/version-specs.json`.
7. Curar o catálogo local por versão, nos sites oficiais: identidade, motorização, potência e medidas de cada versão.
8. Só então estruturar a ASTRA e cruzar.

Os portais de terceiros atrasam-se e são revistos por várias pessoas. Não entram na cura das fichas.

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
