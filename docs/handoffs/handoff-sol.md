# Estado do catálogo no branch `sol`

## Cobertura por fabricante de 2 de janeiro de 2027

O catálogo passou de **217 para 253 fichas**, com pelo menos uma ficha em
**35 das 38 marcas**. A auditoria passou a contar `DS` e `DS Automobiles`
como uma marca. A lista de marcas sem fichas é gerada por `npm run dados:cobertura`.

| Marca | Novas fichas | Fonte das medidas |
| --- | ---: | --- |
| BYD | 24 | Fichas técnicas dos 12 modelos da gama portuguesa. O SEAL U elétrico foi confirmado na [gama portuguesa](https://www.byd-auto.pt/modelos/byd-seal-u) e na [brochura europeia oficial](https://www.byd.com/material/byd-site/eu/pdfs/seal-u/Seal%20U-0225-BPS-EN-V5.pdf). |
| Citroën | 2 | Desenhos da carroçaria na [página portuguesa do ë-C3](https://www.citroen.pt/modelos/e-c3.html), versões de 30 e 44 kWh. |
| SEAT | 3 | Ibiza Style, Arona Style e Leon Sportstourer Style. [Configurador SEAT Portugal](https://configurador.seat.pt/) |
| Audi | 2 | A3 Sportback TFSI 85 kW e A5 Avant e-hybrid quattro 220 kW. [Configurador Audi Portugal](https://configurador.audi.pt/) |
| Honda | 2 | Civic Hybrid Sport e HR-V Hybrid Elegance. [Brochura Civic](https://honda-automoveis.pt/www/uploads/catalogo/honda-catalogo-digital-civic-hybrid.pdf) · [Brochura HR-V](https://honda-automoveis.pt/www/uploads/catalogo/honda-catalogo-hr-v.pdf) |
| Opel | 1 | Corsa Edition 1.2 Turbo 100. [Opel Portugal](https://www.opel.pt/carros/gama-corsa/novo-corsa/vista-geral.html) |
| VOYAH | 2 | Courage AWD Luxury e Dream EV AWD. [Courage](https://www.voyah.pt/modelos/voyah-courage) · [Dream](https://www.voyah.pt/modelos/voyah-dream) |

O entre-eixos dos dois ë-C3, do Corsa e do Dream continua a `null`.
O validador passou a aceitar valores abaixo de 0,5 l/100 km para o consumo
ponderado dos híbridos plug-in. A ficha do BYD SEAL U DM-i Comfort indica
0,4 l/100 km. Foram encontrados zero erros, 20 avisos e zero conflitos ASTRA.
O ano ficou marcado como estimado quando a ficha oficial não o identificava.

As três marcas sem fichas publicadas continuam em revisão:

- **Jaguar.** A página portuguesa apresenta o Type 01. As cotas da
  carroçaria continuam por confirmar. [Jaguar Portugal](https://www.jaguar.com/pt-pt/type-01.html)
- **Land Rover.** O Defender 110 e o Discovery Sport estão identificados.
  A página técnica e o comparador consultados ficaram sem uma ficha
  de medidas associada à versão. [Especificações Defender](https://www.landrover.pt/defender/defender/tech-specs.html)
- **MG.** Os endereços portugueses consultados redirecionaram para a gama
  francesa. A gama portuguesa e as fichas correspondentes continuam por
  confirmar. [Entrada MG Portugal](https://www.mgmotor.pt/)

Há ainda 86 nomes ou versões confirmados sem ficha correspondente na
auditoria. Os registos de família e de versão podem referir-se à mesma gama.

## Revisão das dimensões de 2 de janeiro de 2027

O catálogo público passou de **213 para 217 entradas**. As fichas do Elroq,
Golf e Tiguan estão em **Detalhes do veículo → Dados técnicos**, no
configurador português da versão. A página de apresentação do Elroq mostra
um desenho com entre-eixos de 2 765 mm. A ficha do Go 60 indica **2 770 mm**.

| Versão | Comprimento × largura sem espelhos × altura | Entre-eixos | Fonte |
| --- | ---: | ---: | --- |
| Kia Seltos HEV Sport 6DCT 2WD | 4 430 × 1 830 × 1 615 mm | 2 690 mm | [Kia Portugal, brochura p. 15](https://kia.pt/wp-content/uploads/2026/06/202607_CATALOGO_KIA_SELTOS-1.pdf) · [Kia, ficha HEV Sport MY27](https://www.kia.com/content/dam/kwcms/au/en/images/pdf/seltos/kia-seltos-hybrid-brochure.pdf) |
| Škoda Elroq Go 60, 140 kW | 4 488 × 1 884 × 1 632 mm | 2 770 mm | [Configurador Škoda](https://configurador.skoda.pt/cc-pt/pt_PT_SKODA23/C/auv/EL1?variant=Elroq&fuel=El%C3%A9trico) |
| Volkswagen Golf Life eHybrid 204 cv | 4 282 × 1 789 × 1 467 mm | 2 629 mm | [Configuração Golf Life](https://configurador.volkswagen.pt/cc-pt/pt_PT_VW22/V/detail/D05/DA1CHYA1/5K5K/BD/@/@?variant=LIFE) |
| Volkswagen Tiguan Trend eTSI 131 cv | 4 539 × 1 842 × 1 645 mm | 2 677 mm | [Configuração Tiguan Trend](https://configurador.volkswagen.pt/cc-pt/pt_PT_VW22/V/model-selection/TI1/CT1BAMA2/5K5K/AO/@/@?variant=TREND) |

O botão de especificações do Seltos HEV em Portugal continua a descarregar
a ficha da versão a gasolina. As quatro cotas do desenho português foram
confirmadas na ficha Kia do HEV Sport. A aceleração e a bagageira vêm do
cartão português. [Seltos HEV Sport](https://kia.pt/modelos/kia-seltos-hev/)

Os dois configuradores portugueses passaram a contar como fontes oficiais
na auditoria. O parser também passou a tratar «retrovisores recolhíveis»
como largura com retrovisores dobrados nas fichas Ford.
A validação integral deu zero erros e 17 avisos. Passaram os 281 testes,
a verificação de tipos e o build. [Relatório de dados](../estado-dados.md)

## Revisão anterior de 2 de janeiro de 2027

O catálogo público passou de **170 para 213 entradas**, com as 27 fichas
preparadas na revisão anterior e 16 novas fichas nesta passagem. A
[publicação](../../public/data/veiculos-abertos.json) já inclui o BMW X1
xDrive30e, o Ford Explorer EV Style 58 kWh, o Ford Mustang Mach-E Base 73 kWh
e as variantes Leapmotor abaixo.

| Marca | Fichas acrescentadas nesta passagem |
| --- | --- |
| Ford | Explorer EV Style 58 kWh e Mustang Mach-E Base 73 kWh |
| Leapmotor | B03 Pro e ProMax, B03X Pro e ProMax, B05 Pro e ProMax, B10 Pro, ProMax e REEV HYBRID, C10 Pro, ProMax, ProMax AWD e REEV HYBRID, T03 |

- O [ficheiro de confirmações](../../data/curation/manufacturer-confirmations.json)
  guarda os nomes e as respetivas páginas oficiais. A
  [curadoria](../../data/curation/catalog-overrides.json) guarda as medidas
  atribuídas a cada versão. As fichas REEV identificam o extensor a gasolina
  e o carregamento externo. O tempo de carregamento de 30–80% mantém-se na
  nota da Leapmotor quando se verificou esse intervalo.
- A auditoria tem observações para 37 das 38 marcas e 156 nomes confirmados em
  25 marcas. Há 85 observações confirmadas sem ficha correspondente, 51
  candidatos de modelo e 350 ligações a classificar. Os totais incluem nomes
  de família e de versão. Na revisão anterior foram visitadas 96 ligações e
  recolhidas 128 ligações da Ford, Porsche e Leapmotor com Playwright.
- A validação integral deu **zero erros e 17 avisos**, incluindo grupos de
  versões que partilham dimensões e entradas por corroborar na ASTRA.
  Passaram os **280 testes**, a verificação de tipos e o build.
  [Relatório de dados](../estado-dados.md)

## Fontes recuperadas

A cópia histórica dos 16 registos era a antiga
`public/data/veiculos.json` em `d208853^`. Os identificadores coincidem
com os 16 registos de `rdw.json` e as contagens de campos coincidem com o
estado documentado em [HANDOFF_STATUS](HANDOFF_STATUS.md).
O ficheiro foi reposto localmente como `data/sources/official.json`.
A ASTRA foi reconstruída a partir dos CSV oficiais de 29 e 30 de dezembro
de 2026. A preparação agregou 3 803 variantes eDatenblatt e 33 476 TAS,
com zero linhas ignoradas. Os CSV e os agregados ficam em `.cache/astra/`.
[Fontes e procedimento ASTRA](../cruzamento-astra.md)

Numa cópia sem a fonte local, repor o ficheiro só quando estiver em falta:

```bash
if [ ! -e data/sources/official.json ]; then
  git show 'd208853^:public/data/veiculos.json' > data/sources/official.json
fi
```

Depois de descarregar os três CSV na pasta indicada:

```bash
node server/prepareAstra.mjs
npm run dados:publicar
npm run dados:validar
npm run dados:cobertura
```

O último comando escreve `.cache/auditoria-cobertura.{json,md}`. O arquivo
local da revisão está em `.cache/visual-review/followup/`.

## Pendente

- **Ford Puma Gen-E.** As fichas portuguesas da versão de 168 cv e da
  Premium indicam 4 214 mm de comprimento, 1 555 mm de altura e 2 588 mm
  entre eixos. Indicam 1 805 mm com os retrovisores recolhidos e 1 930 mm com
  os retrovisores abertos. A ficha britânica publica outras dimensões
  exteriores. A largura sem espelhos da configuração portuguesa continua
  por confirmar.
  [Ford Portugal](https://www.ford.pt/passageiros/puma-gen-e) · [Ford Reino Unido](https://www.ford.co.uk/cars/puma-gen-e)
- **Smart.** A entrada portuguesa devolveu 403 durante a revisão. As fichas
  já publicadas continuam no catálogo.
- **Geração 3D.** Os caminhos para Blender e ComfyUI estão configuráveis
  em Linux. A geração precisa de um host com GPU NVIDIA e
  ComfyUI/TRELLIS.2 para validar um GLB antes do lote.
  [Pipeline 3D](../3d-pipeline.md)

Os commits `8924287` e `76bb108` introduziram a recolha com Playwright, a
auditoria do catálogo e a limpeza de 2 681 dimensões estimadas em 692 fichas.
