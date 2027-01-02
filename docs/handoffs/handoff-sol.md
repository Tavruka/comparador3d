# Estado do catálogo no branch `sol`

## Revisão de 2 de janeiro de 2027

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

- **Kia Seltos HEV Sport.** O cartão da versão identifica 1.6 T-GDi 6DCT.
  A página de especificações mostra 6MT Sport e continua a ligar às fichas
  do Seltos a gasolina. Falta a ficha da versão HEV Sport com dimensões.
  [Ficha Kia Portugal](https://kia.pt/modelos/kia-seltos-hev/especificacoes/)
- **Škoda Elroq Go 60, 140 kW.** O desenho lateral na página portuguesa
  confirma 4 488 mm de comprimento e 2 765 mm entre eixos. Faltam a largura
  sem espelhos e a altura para publicar esta ficha.
  [Elroq Go](https://www.skoda.pt/skoda-elroq/elroq-go)
- **Volkswagen Golf e Tiguan.** As páginas portuguesas confirmam os modelos.
  Falta ligar as medidas a uma versão escolhida na gama portuguesa.
  [Golf](https://www.volkswagen.pt/golf/golf) · [Tiguan](https://www.volkswagen.pt/tiguan/tiguan)
- **Ford Puma Gen-E.** A ficha portuguesa da versão de 168 cv confirma
  comprimento, altura e distância entre eixos. Indica a largura com
  espelhos abertos e recolhidos. A largura da carroçaria ainda está por
  confirmar. [Puma Gen-E](https://www.ford.pt/passageiros/puma-gen-e)
- **Smart e MG.** A Smart devolveu 403 na entrada portuguesa e a MG
  redirecionou os links portugueses testados para França.
- **Geração 3D.** Os caminhos para Blender e ComfyUI estão configuráveis
  em Linux. A geração precisa de um host com GPU NVIDIA e
  ComfyUI/TRELLIS.2 para validar um GLB antes do lote.
  [Pipeline 3D](../3d-pipeline.md)

Os commits `8924287` e `76bb108` introduziram a recolha com Playwright, a
auditoria do catálogo e a limpeza de 2 681 dimensões estimadas em 692 fichas.
