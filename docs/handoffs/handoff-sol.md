# Estado do trabalho no branch `sol`

O trabalho de recolha e auditoria está em `8924287`. A alteração que guarda
medidas em falta como `null` está em `76bb108`. Os dois commits estão em
`origin/sol`. O catálogo público do branch tem 170 entradas.

## Concluído

- **Recolha.** O crawler conserva o último catálogo válido quando uma recolha
  falha ou devolve zero links. O resumo distingue sucesso, resultado parcial,
  falha e passos ignorados.
- **Origem dos nomes.** O checklist usa os sites oficiais dos fabricantes. Um
  nome visto num link fica como candidato até ser confirmado na página
  renderizada da versão. Referências de homologação e aliases ficam separados
  do nome comercial.
- **Navegador.** Playwright funciona como alternativa ao Stagehand sem carregar
  a extensão deste. O piloto reutilizou os links guardados, atualizou duas
  fichas BMW e arquivou as páginas de especificações do Kia EV2 e EV4. As
  medidas publicadas destes dois Kia vieram da curadoria anterior dos PDFs.
- **Dimensões.** A recolha e o reprocessamento gravam `null` na ficha bruta
  quando falta uma medida. Foram limpos **2 681 campos em 692 fichas**, com as
  medidas reais preservadas. O catálogo pode mostrar um carro com comprimento,
  largura e altura conhecidos e distância entre eixos nula.
- **Auditoria.** Foram classificadas **817 fichas brutas**. Há 115 com as
  quatro medidas, 429 incompletas, 233 de apoio ou descartadas e 40 sem URL no
  domínio português configurado para a marca. A cobertura inclui observações
  em **31 das 38 marcas**. Foram confirmadas 11 lacunas no catálogo público e
  ficaram 96 candidatos para verificar.
- **Validação.** Passaram a verificação de tipos da aplicação e do servidor e
  cinco testes focados na migração de dimensões. O piloto ao vivo demonstrou
  recolha BMW e Kia em Playwright; a passagem pelas 38 marcas não foi repetida.

## Lacunas confirmadas

| Marca | Modelo |
| --- | --- |
| Tesla | [Model 3](https://www.tesla.com/pt_pt/model3) |
| Mercedes-Benz | [Classe A](https://www.mercedes-benz.pt/passengercars/models/hatchback/a-class/overview.html) |
| Peugeot | [E-308](https://www.peugeot.pt/showroom/novo-peugeot-308/eletrico.html) |
| Volkswagen | [Golf](https://www.volkswagen.pt/golf/golf) e [Tiguan](https://www.volkswagen.pt/tiguan/tiguan) |
| Renault | [Grand Kangoo E-Tech elétrico](https://www.renault.pt/veiculos-eletricos/grand-kangoo-e-tech-eletrico.html) |
| Hyundai | [i20](https://www.hyundai.pt/carros/hyundai-i20/) e [KAUAI Híbrido](https://www.hyundai.pt/carros/kauai-hev/) |
| Kia | [Seltos HEV Sport](https://kia.pt/modelos/kia-seltos-hev/) |
| Škoda | [Elroq](https://www.skoda.pt/skoda-elroq/elroq-go) |
| Nissan | [Qashqai](https://www.nissan.pt/cf/veiculos/novos-veiculos/qashqai) |

O Seltos HEV Sport tem nome, motorização e alguns dados confirmados no cartão
oficial. Falta ligar as dimensões à variante HEV Sport. A brochura da família
tem um desenho cotado, mas não identifica o acabamento nem a motorização nesse
desenho. O XCeed PHEV continua fora do inventário confirmado. A ficha atual
documenta o XCeed TECH **MHEV**.

## Próximos passos

1. **Restaurar as fontes locais para regenerar o catálogo.** Faltam
   `data/sources/official.json` e os ficheiros `edatenblatt-m1.json` e
   `tas-m1-active.json` em `.cache/astra/prepared/`. Recuperar as fontes
   originais e correr `node server/prepareAstra.mjs` se os CSV locais da ASTRA
   estiverem disponíveis. O **BMW X1 xDrive30e** já está na curadoria. Depois de
   restaurar as fontes, correr `npm run dados:publicar` e
   `npm run dados:validar -- --check` e rever o diff antes de publicar.
2. **Completar as fichas prioritárias.** Começar por confirmar as quatro
   dimensões do Seltos HEV Sport. Na BMW, a Série 1 e o i5 M60 xDrive Berlina
   já têm página oficial identificada e ainda precisam de ficha própria na
   curadoria. Nos outros modelos da tabela, identificar a variante e procurar
   a tabela de dimensões no site ou no PDF oficial.
3. **Ampliar a cobertura da gama.** Rever os 96 candidatos e visitar as marcas
   sem nomes no relatório: Smart, Volvo, Ford, Porsche, XPENG, Dongfeng e KGM.
   Uma página em cache não comprova disponibilidade atual.
4. **Configurar a geração 3D num host com GPU.** Os caminhos para Blender e
   ComfyUI ficaram configuráveis no Linux. Neste ambiente falta uma GPU NVIDIA
   acessível e o serviço ComfyUI/TRELLIS.2 não está a correr. Depois de ligar a
   pipeline a um host compatível, validar a geração de um GLB antes de correr
   em lote. Ver [pipeline 3D](../3d-pipeline.md).

## Retomar

Na raiz do projeto:

```bash
npm run dados:cobertura
CRAWLER_BROWSER=playwright npm run recolher -- --no-catalog --brands=BMW,Kia --limit=2
```

O primeiro comando gera `.cache/auditoria-cobertura.md` e
`.cache/auditoria-cobertura.json`. O segundo visita as fichas usando os links
guardados. A configuração do Chromium está em [Dados de veículos](../vehicle-data.md).
Os relatórios, capturas e provas da revisão em `.cache/` são locais. Num
checkout novo, recuperar esse arquivo se estiver disponível ou voltar a
confirmar os nomes nas páginas acima.
