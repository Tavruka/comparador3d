# Estado do catálogo no branch `sol`

## Revisão de 2 de janeiro de 2027

- Foram acrescentadas **26 fichas de 11 marcas** à curadoria. O BMW X1 xDrive30e
  já estava preparado. Há **27 fichas pendentes de regeneração** e o catálogo
  público continua com **170 entradas**.
- A auditoria inclui **143 nomes confirmados** em **25 marcas** e observações
  em **37 das 38 marcas**. Foram visitadas as 96 ligações da fila anterior.
  A fila atual tem 51 candidatos de modelo, 350 ligações a classificar e
  95 observações confirmadas sem ficha correspondente. O total conta nomes de
  família e versões, pelo que há casos em que os dois nomes referem o mesmo carro.
- As **817 fichas brutas** incluem 89 com as quatro medidas, 423 incompletas,
  265 páginas de apoio ou entradas excluídas e 40 sem URL no domínio português
  configurado. A auditoria passou a contar as exclusões da curadoria.
- O crawler correu com Playwright nas três entradas oficiais atualizadas.
  Recolheu 75 ligações da Porsche, 44 da Ford e 9 da Leapmotor.
- O build e a verificação de tipos passaram. A validação isolada das 27 fichas
  deu zero erros. Na suite completa, passaram 278 de 280 testes. Os dois
  restantes dependem de `data/sources/merged-local.json`.

O [ficheiro de confirmações](../../data/curation/manufacturer-confirmations.json)
guarda os nomes e as respetivas páginas oficiais. A
[curadoria](../../data/curation/catalog-overrides.json) guarda as fichas e as
medidas atribuídas a cada versão. As três dimensões exteriores são necessárias
para a comparação 3D. A distância entre eixos pode ficar a `null`, como no
Mercedes-Benz Classe A A 180 d.

| Marca | Fichas preparadas |
| --- | --- |
| BMW | 120, i5 M60 xDrive Berlina e X1 xDrive30e |
| Dongfeng | MAGE PHREV |
| Hyundai | i20 Comfort 6MT, i20 Premium 7DCT, KAUAI Híbrido Premium e N Line |
| KGM | Actyon HEV K3, Rexton K5, Tivoli K3 6MT, Torres K4 6MT, Torres HEV e Torres EVX K3 |
| Mercedes-Benz | Classe A Limousine compacta A 180 d, carroçaria hatchback |
| Nissan | Qashqai e-POWER 205 |
| Peugeot | E-308 Elétrico 156 |
| Porsche | Macan GTS elétrico |
| Renault | Grand Kangoo E-Tech elétrico |
| Tesla | Model 3 Tração traseira e Model 3 Performance |
| Volvo | EC40, EX30, EX40, EX60, EX90 e ES90, uma motorização por modelo |

## Pendente

1. **Regenerar o catálogo.** Faltam o ficheiro original
   `data/sources/official.json` e os agregados
   `edatenblatt-m1.json` e `tas-m1-active.json` em `.cache/astra/prepared/`.
   A pesquisa no workspace não encontrou cópias. A regeneração cria
   `data/sources/merged-local.json`, necessário à validação integral. Se os
   CSV da ASTRA estiverem disponíveis, usar
   [o procedimento de preparação](../cruzamento-astra.md).
2. **Resolver as fichas prioritárias.** A Kia apresenta o Seltos HEV Sport como
   1.6 T-GDi 6DCT no cartão, enquanto a página de especificações mostra
   1.6 T-GDi 6MT Sport. Falta a ficha técnica específica do HEV Sport.
   Para o Golf e o Tiguan faltam dimensões da variante escolhida.
   O Škoda Elroq Go atual indica
   **60 de 140 kW**. O catálogo ligado pela marca tem fichas para **50 e 85**,
   pelo que as medidas do Go 60 continuam por confirmar.
3. **Rever as próximas marcas.** A Ford já tem 13 nomes confirmados na gama.
   Os modelos portugueses da Leapmotor já foram identificados. Falta cruzar
   essas gamas com as fichas técnicas por versão. A Smart devolveu 403 na
   entrada portuguesa. Os links portugueses MG testados redirecionaram
   para França.
4. **Configurar a geração 3D.** Os caminhos para Blender e ComfyUI são
   configuráveis no Linux. Neste ambiente falta um host com GPU NVIDIA e
   ComfyUI/TRELLIS.2 para gerar e validar um GLB antes do lote.
   [Pipeline 3D](../3d-pipeline.md)

## Retomar

```bash
npm run dados:cobertura
CRAWLER_BROWSER=playwright BRANDS=Ford,Porsche,Leapmotor REFRESH=1 npm run catalogo
npm run dados:publicar
npm run dados:validar -- --check
```

O primeiro comando escreve `.cache/auditoria-cobertura.{json,md}`. Os dois
últimos requerem as fontes originais descritas acima. As capturas e os textos
da revisão local estão em `.cache/visual-review/next/`.

Os commits `8924287` e `76bb108` introduziram a recolha com Playwright, a
auditoria do catálogo e a limpeza de 2 681 dimensões estimadas em 692 fichas.
