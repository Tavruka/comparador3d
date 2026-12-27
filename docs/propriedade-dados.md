# Propriedade dos dados e cruzamento

Guia interno de **quem manda** em cada campo do catálogo público e que fontes podem só cruzar, nunca substituir em silêncio. Complementa [`curadoria-catalogo.md`](curadoria-catalogo.md) e [`cruzamento-astra.md`](cruzamento-astra.md).

Regra geral: as páginas oficiais e sítios de terceiros **não autorizam reutilizar** os dados no catálogo público. Ficam só no arquivo local, para verificação. ASTRA e a base aberta de homologação são as fontes livres que decidem o que pode ser publicado. A curadoria é a única correção manual. A identidade pública (`model`, `powerHp`, `fuelType`, `bodyStyle`, dimensões) segue a entrada local já curada, não o JSON cru do crawler, e só se publica o que a homologação confirma. Um spec extra só entra no catálogo público quando o valor local bate com a corroboração **e** a página não dá só um intervalo. O URL da página fica no catálogo local (`merged-local.json`) apenas para verificação; o público não o publica nem o apresenta como fonte. Intervalos não se convertem num escalar inventado. A base aberta pode ficar em `rdw.json` para cruzamento, mas não preenche autonomia/consumo WLTP no catálogo local como se fosse o valor da página. Campos em falta ficam `null`.

Ordem de trabalho: primeiro o catálogo fica estruturado (marca → modelo → versão, cada campo na versão certa), a partir dos sites oficiais. Um checklist de terceiros pode só apontar modelos em falta. Depois a ASTRA fica estruturada da mesma forma (marca, nome comercial, variante, medidas, motorização). As outras fontes seguem o mesmo esquema. Só então se cruza. Cruzar fichas ainda misturadas escolhe a variante errada.

O golden de proveniência está em [`data/curation/golden-set.json`](../data/curation/golden-set.json). Os textos integrais ficam em `tests/golden/specs/` e, localmente, em `.cache/golden-snapshots/` (gitignored).

---

## 1. Papéis das fontes

| Papel | Fonte | O que pode fazer | O que não pode fazer |
| --- | --- | --- | --- |
| Recolha crawler | `data/sources/veiculos.json` + texto arquivado | Recolha local por versão, para cruzar depois | Não autoriza publicação; não mistura duas versões; não publica `imageUrls`, preços, `junkCandidate` |
| Página oficial do fabricante (PT) | `sourceUrl` só no catálogo local | Verificação local da versão e dos valores | Não autoriza reutilizar os dados no público; não é a fonte declarada |
| Sítios de terceiros (ex.: Guia do Automóvel, Standvirtual) | consulta local | Checklist de modelos para ver se a recolha oficial deixou algum de fora | Não curam fichas; não alimentam o público; um número só entra se a ASTRA/base aberta o confirmar |
| ASTRA / homologação (eDatenblatt) | `.cache/astra/prepared/edatenblatt-m1.json` | Fonte livre que confirma dimensões e variante para publicação | `ta_only` / `name_fallback` não confirmam a versão |
| Base aberta de homologação (interna) | `data/sources/rdw.json` | Fonte livre que confirma massa, potência, autonomia e consumo da mesma versão | Não entra se a variante for outra; nunca aparece na UI |
| Curadoria | `data/curation/catalog-overrides.json` | Única via para corrigir, anular ou acrescentar um valor confirmado | Não inventa; `priceEur` continua proibido no público |
| Demo / showcase | presets antigos, CLA de demonstração | Fora do catálogo aberto atual | Não alimenta `veiculos-abertos.json` |
| Estimado | `estimated[]`, normalizador | Só `year` (e entre-eixos no crawler, se já vinha estimado) | Comprimento/largura/altura estimados impedem publicação |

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
| `rangeWltpKm` / `consumptionValue` | Ficha oficial da variante. Se a ficha só dá intervalo, o escalar fica `null` e o intervalo vai para `versionNote` | Base aberta/ASTRA só se a variante coincidir **e** o valor cair dentro do intervalo oficial | Valor de outra variante, mesmo que caia por acaso no intervalo (i7 60 vs M70); valor fora do intervalo oficial (iX3 40: 14,6 kWh/100 km) |
| `batteryKwh` / `chargeDcKw` | Ficha da variante selecionada | Cruzar com ASTRA se existir | Bateria de outra motorização na mesma página |
| `chargeAcKw` | Ficha, só quando há um único valor | — | `11 / 22` kW: intervalo, fica `null` |
| `priceEur` | Nenhum no público (`null` forçado) | `data/sources/precos-referencia.json` e crawler em bruto, só interno | Publicar preço, mensalidade ou campanha |
| `model` / `powerHp` / `fuelType` / `bodyStyle` / dimensões | Entrada local já curada (página + override). O público copia essa identidade | ASTRA/nome só como alerta | JSON cru do crawler com máximo de marketing, outra versão ou medidas de outro modelo (Born 326 cv, Raval VZ 226 cv, P7 606 cv, C-HR+, MINI com medidas do Aceman, BMW a gasolina marcados EV) |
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

`vehicleFromText` / `parseSpecs` até lêem mala, binário, CO₂, bateria e autonomia, mas **não os copiam** para o `VehicleData` gravado. Por isso o catálogo crawler depende da curadoria para esses campos.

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
