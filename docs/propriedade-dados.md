# Propriedade dos dados e cruzamento

Guia interno de **quem manda** em cada campo do catálogo público e que fontes podem só cruzar, nunca substituir em silêncio. Complementa [`curadoria-catalogo.md`](curadoria-catalogo.md) e [`cruzamento-astra.md`](cruzamento-astra.md).

Regra geral: o catálogo público publica as entradas do catálogo local já curado — oficiais, candidatos do crawler com medidas reais e adições de curadoria (`additions`) —, sem `priceEur`, sem `sourceUrl` e sem campos internos do crawler. Os valores vêm das páginas/fichas oficiais dos fabricantes e da recolha própria; a atribuição de fonte é genérica nos termos da aplicação (o URL fica só no catálogo local, para verificação) e não substitui a autorização legal das marcas — esse risco é assumido pelo responsável da publicação. ASTRA e a base aberta de homologação são selo de qualidade (`verification`, `astraMatch`, `dataConfidence`) e cruzam valores, mas **não** são condição de publicação. A curadoria é a única correção manual; `additions` acrescenta uma entrada completa. Valores em falta ficam `null`; não se inventam valores. Intervalos WLTP declarados na nota da versão (`versionNote`) não se convertem num escalar: autonomia/consumo ficam `null`. A base aberta pode ficar em `rdw.json` para cruzamento, mas não preenche autonomia/consumo WLTP no catálogo local como se fosse o valor da página.

Ordem de trabalho: usar a gama portuguesa e as fichas oficiais para decidir que modelos existem e como se chamam. Os nomes de homologação servem de chaves para cruzar as fichas já identificadas. Uma correspondência de homologação não cria um modelo, não confirma que esteja à venda e não substitui o nome comercial do fabricante.

O golden de proveniência está em [`data/curation/golden-set.json`](../data/curation/golden-set.json). Os textos integrais ficam em `tests/golden/specs/` e, localmente, em `.cache/golden-snapshots/` (gitignored).

---

## 1. Papéis das fontes

| Papel | Fonte | O que pode fazer | O que não pode fazer |
| --- | --- | --- | --- |
| Recolha crawler | `data/sources/veiculos.json` + texto arquivado | Base local para publicar entradas curadas com medidas reais (sem lixo, placeholder ou dimensões estimadas) | Não mistura duas versões; não publica `imageUrls`, preços, `junkCandidate` nem `sourceUrl` |
| Página oficial do fabricante (PT) | `sourceUrl` só no catálogo local | Fonte dos valores curados; verificação local da versão e dos valores | O URL não é publicado nem citado individualmente (atribuição genérica nos termos); não substitui autorização legal da marca |
| Gama e versões atuais | `npm run dados:checklist` + confirmação na página portuguesa da marca | Inventário de links oficiais, com validação visual dos nomes e versões antes da curadoria | O arquivo antigo não confirma disponibilidade atual; aliases e listas de terceiros não comprovam a gama |
| ASTRA / homologação (eDatenblatt) | `.cache/astra/prepared/edatenblatt-m1.json` | Selo de qualidade: confirma dimensões/variante (`verification`, `astraMatch`, `dataConfidence`); aplica dimensões eDatenblatt 1 mm aos oficiais com `ta_and_variant` | `ta_only` / `name_fallback` / `unmatched` não confirmam a versão; não condiciona a publicação |
| Base aberta de homologação (interna) | `data/sources/rdw.json` | Selo interno e cruzamento: enriquece oficiais (`mergeVehicleRecord`) e valida dimensões, massa, potência, autonomia e consumo da mesma versão | Não entra se a variante for outra; não condiciona a publicação; nunca aparece na UI |
| Curadoria | `data/curation/catalog-overrides.json` | Única via para corrigir, anular, excluir ou acrescentar (`additions`) um valor ou entrada confirmados | Não inventa; `priceEur` continua proibido no público |
| Demo / showcase | presets antigos, CLA de demonstração | Fora do catálogo aberto atual | Não alimenta `veiculos-abertos.json` |
| Estimado | `estimated[]`, normalizador | Metadados do que foi inferido: `year`, `fuelType` e entre-eixos no crawler (se já vinha estimado) | Comprimento/largura/altura estimados impedem a entrada do crawler no catálogo |

---

## 2. Matriz por campo

| Campo | Dono | Cruzamento permitido | Recusar |
| --- | --- | --- | --- |
| Dimensões (`length/width/height/wheelbase`) | Oficiais: ASTRA eDatenblatt 1 mm com `ta_and_variant`. Crawler: ficha oficial; só muda por override | ASTRA vs oficial (alerta > 15 mm); base aberta vs catálogo (alerta > 10 mm, muitas vezes arredondamento) | Placeholder `4050/1800/1450/2430`; medidas de outra carroçaria (MINI vs Aceman, já corrigido); P7+ copiado do P7 |
| `weightKg` (ordem de marcha / tara UE) | Ficha oficial da variante, ou ASTRA `runningOrderKg` da variante certa | Base aberta só com a mesma variante | «Carga útil do veículo» BMW (é tara); peso bruto Toyota/Lexus; tara em intervalo sem versão (Yaris 1090–1175 kg; C-HR 1430–1455 kg) |
| `emptyKg` | Base aberta / ASTRA da variante certa | Ficha, se distinguir tara e ordem de marcha | Massa de outra variante |
| `maxPermissibleKg` | Ficha «peso bruto admissível» ou ASTRA/base aberta da variante | Cruzar ± poucos kg | Trocar com a tara (caso M5: 3000/2155 invertidos — não preenchido) |
| `bootLitres` | Ficha oficial (mínimo com bancos em uso, quando a marca publica intervalo) | ASTRA em geral não traz mala | Arrumação dianteira; mala de outra versão |
| `torqueNm` | Ficha oficial da variante | TAS só com `tasStrictVariantMatched` | Binário de outra potência na mesma página |
| `co2Gkm` | WLTP de utilização da ficha (0 nos EV) | ASTRA/TAS da variante | Cradle-to-gate / ACV (Polestar 30/2 g/km parseados) |
| `powerHp` | Ficha da variante publicada | kW de homologação × 1,35962, se a variante coincidir | Máximo de marketing (Born 326 cv, Raval VZ 226 cv, P7 606 cv) |
| `rangeWltpKm` / `consumptionValue` | Ficha oficial da variante. Se a ficha só dá intervalo, o escalar fica `null` e o intervalo vai para `versionNote`; o público nunca reduz um intervalo a escalar | Base aberta/ASTRA só para cruzar/selo, e só se a variante coincidir e o valor cair dentro do intervalo oficial | Valor de outra variante, mesmo que caia por acaso no intervalo (i7 60 vs M70); valor fora do intervalo oficial (iX3 40: 14,6 kWh/100 km) |
| `batteryKwh` / `chargeDcKw` | Ficha da variante selecionada | Cruzar com ASTRA se existir | Bateria de outra motorização na mesma página |
| `chargeAcKw` | Ficha, só quando há um único valor | — | `11 / 22` kW: intervalo, fica `null` |
| `priceEur` | Nenhum no público (`null` forçado) | `data/sources/precos-referencia.json` e crawler em bruto, só interno | Publicar preço, mensalidade ou campanha |
| `model` / `powerHp` / `fuelType` / `bodyStyle` / dimensões e restantes campos públicos | Entrada local já curada (página + override + `additions`). O público copia-a integralmente | ASTRA/nome só como selo (`astraMatch`, `dataConfidence`, `verification`) | JSON cru do crawler com máximo de marketing, outra versão ou medidas de outro modelo (Born 326 cv, Raval VZ 226 cv, P7 606 cv, C-HR+, MINI com medidas do Aceman, BMW a gasolina marcados EV) |
| `verification` / `astraMatch` / `dataConfidence` | Derivados do relatório ASTRA/base aberta e das notas da curadoria (`astraNote`/`astraMatch` manual) | Selo de qualidade e aviso; não bloqueia a publicação | Editar à mão; `astraMatch` manual só com referência real no eDatenblatt |
| Versões do mesmo modelo | Um modelo, várias versões | Campos iguais ficam no modelo; potência, binário, peso, bateria, autonomia e consumo ficam na versão | Publicar um único número misturando versões, ou o intervalo de uma versão como se fosse de outra |
| `imageUrls` | Crawler interno | Ranking de vistas local | Catálogo público |

---

## 3. Conflitos já conhecidos

1. **Base aberta com variante errada.** `bmw-ix3` estava cruzado com 31HR (50 xDrive); `bmw-i7` com 81HY (M70); `mini-aceman` com 81GC (SE). A curadoria fixou 11HR, 71HY e 31GC. A massa M70 (2845 kg) foi retirada; a autonomia/consumo 634 km / 20,1 kWh/100 km do M70 ainda vazavam para o i7 60 e foram anulados em 2026-12-27.
2. **BMW «Carga útil do veículo em kg».** Na ficha PT este rótulo é a tara UE (iX3 40: 2160 kg; i7 60: 2770 kg). A carga útil real vem a seguir (540 kg / 595 kg). O `parseSpecs` não deve ler o primeiro «carga útil» como payload nem como peso.
3. **Polestar CO₂ cradle-to-gate.** O parser apanhou 30/2 g/km de ACV. CO₂ de utilização dos EV Polestar é 0 g/km.
4. **Peso bruto como tara.** `toyota-yaris` 1615 kg, `toyota-c-hr` 1930 kg e `lexus-es` 2695 kg na fonte oficial eram máximos admissíveis. A tara Yaris na ficha é 1090–1175 kg e a do C-HR 1430–1455 kg: o escalar fica `null`. 1190 kg / 1520 kg da base aberta não são o valor da página. Lexus ES350e publica a tara da ficha 2270 kg.
5. **Yaris HEV vs relatório ASTRA `PHEV`.** O catálogo publica `HEV`; o cruzamento classifica `MXPH11(H)` como PHEV. Dimensões batem; a motorização do relatório interno não deve reescrever o `fuelType` público sem ficha.
6. **WLTP em intervalo.** iX3 40: 532–645 km e 18,9–15,7 kWh/100 km. iX2 eDrive20: 477–516 km e 15,6–14,3. iX1 eDrive20: 460–516 km e 16–14,2. i5 eDrive40: 518–626 km e 14,7–18. Aceman E: 301–309 km e 14,6–14,1. Cooper E: 290–300 km e 14,3–13,8. Os escalares da base aberta ficam a `null`; o intervalo vai para `versionNote` no catálogo local.
7. **Páginas com várias versões.** Smart #1/#3/#5, Mercedes CLA, XPENG G6/G9: o parser fica com o primeiro número. Sem versão escolhida, potência/binário/peso não se publicam.
8. **URL ≠ ficha selecionada.** Vários BMW (iX2, X1 M35i, M440i, Série 5 PHEV) abrem uma versão diferente da do URL. Vale a tabela da versão, não o cabeçalho da página. O URL fica só no catálogo local, para verificação.
9. **Yaris comprimento.** Catálogo 3940 mm (oficial/ASTRA) vs base aberta 3960 mm (Δ −20 mm, arredondamento).
10. **Valores inválidos anulados antes da publicação (2026-12-29).** `smart-1/3/5` bateria 8 kWh (leitura de «8 anos de garantia»), `mini-countryman-eletrico` 5 kWh / 136 km, `mini-countryman` 6 kWh, `toyota-rav4` 22,7 kWh (variante PHEV com `fuelType` HEV estimado), `alfa-romeo-tonale-ibrida-plug-in` 600 km (autonomia total, não elétrica) e `bmw-serie-3-berlina` 912 km (autonomia de depósito) ficaram `null` via override. Campo vazio é preferível a número errado.

---

## 4. O que o crawler captura hoje

Orquestração atual (`npm run recolher` / `server/collectDaily.ts`):

1. Catálogo de links (`server/buildCatalog.example.ts`)
2. Fichas (`server/buildVehicleData.ts` → `data/sources/veiculos.json`)
3. Análise do texto arquivado (`server/analyzeTextArchive.ts`)

O passo de imagens / `splitCatalog` descrito em documentação antiga **já não entra** na recolha diária. `collectImages` está desligado por omissão.

Captura atual:

- texto integral em `.cache/vehicle-text/`
- JSON de ficha: marca, modelo, ano, preço, potência, combustível, carroçaria, peso, 4 medidas, `sourceUrl`
- `imageUrls` só se `COLLECT_IMAGES=1` (hoje 2 veículos em `veiculos.json`)
- a análise só completa `priceEur`, `powerHp` e `weightKg` em falta

`vehicleFromText` / `parseSpecs` lêem e guardam bagageira, binário, CO₂, bateria e autonomia (campos opcionais, só quando presentes no texto). O combustível inferido pelo texto fica marcado em `estimated` (`fuelType`). O texto arquivado pode ser reprocessado sem abrir sites com `npm run dados:reprocessar` (`-- --dry-run` só mostra o que mudaria).

---

## 5. O que pode ser capturado a mais (e o que fica de fora)

Pode capturar-se com segurança, sempre com URL, variante e texto arquivado:

- identidade da versão selecionada (`version`, potência kW/cv da tabela)
- mala mínima, frunk, binário, CO₂ WLTP, tara / bruto, bateria, DC/CA, 0–100, velocidade
- intervalos WLTP (mín–máx), sem os reduzir a um escalar
- `imageUrls` internos, nunca no JSON público
- `rawTextFile` e hash da página

Deve ficar fora do catálogo público:

- preços, mensalidades, campanhas
- `imageUrls`, VIN, emails
- qualquer menção à base aberta de homologação
- CO₂ de ciclo de vida
- equipamento ruidoso do HTML
- valores da primeira versão quando a página lista várias

---

## 6. Golden local

| Conjunto | Onde | Estado |
| --- | --- | --- |
| 7 fichas `parseSpecs` | `tests/golden/specs/` + cópia `.cache/golden-snapshots/parse-specs/` | Hash igual à cache de 23/12/2026 |
| Oficiais com texto | BMW iX3, iX2, iX1, i7, i5 | Snapshot em `.cache/golden-snapshots/official/` |
| Oficiais sem texto | Polestar 3, Yaris, C-HR, Raval, Born, Formentor, Lexus ES, Aceman, XPENG G6/G9/P7 | Lacuna registada; não se inventou texto |
| Captura pontual 27/12 | iX3 visão geral, iX3 dados técnicos, i7 visão geral | `.cache/golden-snapshots/live-2026-12-27/` |

Mercedes CLA / CLA Electric são golden de extrator e **não** estão no catálogo público.
