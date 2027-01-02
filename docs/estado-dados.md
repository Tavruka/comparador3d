# Estado da base de dados

> Gerado automaticamente por `npm run dados:validar` em 2027-01-02T18:49:53.562Z.
> Não editar à mão: alterar fontes/curadoria (`data/curation/catalog-overrides.json`) e voltar a correr `npm run dados:publicar` e `npm run dados:validar`.

## Catálogo público — `public/data/veiculos-abertos.json`

- **253 carros** = 16 oficiais (`official.json`) + 89 crawler (`veiculos.json` com medidas reais) + 148 adições de curadoria.
- Público = catálogo local curado, sem `sourceUrl`, preços nem campos internos; intervalos WLTP ficam sem escalar. ASTRA/base aberta são selo de qualidade (`verification`, `astraMatch`, `dataConfidence`), não condição de publicação.
- **36 exclusões** de curadoria: non_vehicle_page=19, invalid_name=6, duplicate_entry=4, unverified_dims=7.
- **Preços: 0** (`priceEur: null` em todas as entradas).
- Nomes de marca/modelo em MAIÚSCULAS, nomes de loja em PT; referências ASTRA apenas em `astraMatch`.
- Confiança: high=13, medium=1, low=5, needs_review=0, unverified=234.
- Candidatos crawler com medidas reais: 122; excluídos: 33; publicados: 89.

### Exclusões de curadoria

| id | categoria | motivo |
| --- | --- | --- |
| `renault-simular-autonomia` | non_vehicle_page | Página de simulador de autonomia/carregamento do Scénic E-Tech, não é um modelo. |
| `bmw-x5-modelos-m` | non_vehicle_page | Página de listagem 'Modelos M' da gama X5, não é um modelo. |
| `bmw-modelos-bmw-serie-7-m-berlina` | non_vehicle_page | Página de listagem 'Modelos M' da Série 7, não é um modelo. |
| `bmw-serie-3-berlina-modelos-m` | non_vehicle_page | Página de listagem 'Modelos M' da Série 3 berlinas, não é um modelo. |
| `bmw-serie` | invalid_name | Entrada sem modelo identificável: nome genérico 'BMW SERIE' (página da Série 1). Excluir até curadoria de nome/versão. |
| `dacia-comparar-2-versoes` | non_vehicle_page | Página comparador de características do Sandero, não é um modelo. |
| `mini-versoes-versao-e-preco` | non_vehicle_page | Página de versões e preços (John Cooper Works), não é um modelo. |
| `mini-desempenho` | non_vehicle_page | Página institucional de desempenho (John Cooper Works), não é um modelo. |
| `mini-design` | non_vehicle_page | Página institucional de design (John Cooper Works), não é um modelo. |
| `mini-experiencia-digital` | non_vehicle_page | Página institucional de experiência digital (John Cooper Works), não é um modelo. |
| `mini-heranca` | non_vehicle_page | Página de história da marca (John Cooper Works), não é um modelo. |
| `alfa-romeo-ibrida-diesel` | non_vehicle_page | Página de campanha 'Híbridos & Diesel' do Tonale, não é um modelo. |
| `mini-comparador-de-viaturas` | non_vehicle_page | Página comparador de viaturas, não é um modelo. |
| `mini-comparar-modelos` | non_vehicle_page | Página comparador de modelos, não é um modelo. |
| `mini-blackyard` | non_vehicle_page | Página de campanha 'MINI Blackyard', não é um modelo. |
| `mini-modelos-precos` | non_vehicle_page | Página de listagem 'Modelos & Preços', não é um modelo. |
| `bmw-i7-berlina` | duplicate_entry | Duplicado do BMW i7 oficial: mesmas medidas (5395/1950/1558/3215) e mesma geração; manter apenas a entrada oficial `bmw-i7`. |
| `xpeng-p7mais` | unverified_dims | XPeng P7+ é um modelo real, mas as medidas 5071/1937/1512/3000 duplicam exatamente o XPeng P7 oficial (o P7+ tem ~5056 mm). Excluir até confirmar ficha do P7+. |
| `mini-clubman` | unverified_dims | O Clubman já não faz parte da gama MINI PT; a URL redireciona para a família de modelos e as medidas 4079/1754/1514/2606 são as do Aceman. |
| `bmw-modelos-serie-7-m-berlina` | non_vehicle_page | Página de listagem 'Modelos M' da Série 7, não é um modelo. O crawl de 27/12 gravou o slug sem 'bmw' no meio. |
| `bmw-vision-general-i5-m60xdrive` | duplicate_entry | Página 'visão geral' do i5 M60 xDrive; as medidas 5060/1900/1515/2995 e o URL da ficha são os do i5 eDrive40, não uma ficha própria. |
| `mini-john-cooper-works` | unverified_dims | A visita JCW não leu medidas próprias; a ficha ficou com as medidas e o URL de dados técnicos do Aceman. |
| `toyota-proace-verso` | unverified_dims | As medidas lidas no texto (4981/1924/1910/3275) são da versão longa, mas a referência ASTRA continua a apanhar o intervalo do Proace City Verso; fica fora até confirmar a versão L1/L2. |
| `bmw-vision-general-bmw-i5-m60xdrive` | duplicate_entry | Página 'visão geral' do i5 M60 xDrive; as medidas 5060/1900/1515/2995 são as da Série 5/i5, não uma ficha própria. |
| `peugeot-saiba-mais` | invalid_name | Ligação 'Saiba mais' da página do Peugeot 2008; o nome do modelo ficou com o texto do botão. |
| `alfa-romeo-saiba-mais` | invalid_name | Ligação 'Saiba mais' da página do Alfa Romeo Stelvio; o nome do modelo ficou com o texto do botão. |
| `mini-offers` | non_vehicle_page | Página de ofertas (promoções) do MINI Cooper Cabrio, não é um modelo. |
| `ds-automobiles-n-7` | unverified_dims | Página DS N°7 La Première em cache, mas as dimensões publicadas ficaram nas defaults (4050/1800/1450/2430) e a página mistura versões; falta confirmação de versão/dimensões reais. |
| `ds-automobiles-eletrico` | unverified_dims | Página DS N°7 E-TENSE em cache, mas as dimensões ficaram nas defaults (4050/1800/1450/2430) e a página mistura versões (FWD/Long Range/AWD); falta confirmação de versão/dimensões reais. |
| `ds-automobiles-dsn8` | unverified_dims | Página DS N°8 em cache, mas comprimento/largura/altura ficaram estimados (defaults) e a página mistura versões (230/245/350 cv). Só a distância entre eixos 2900 mm foi lida. |
| `fiat-compare-as-versoes` | duplicate_entry | Página comparador de versões do Fiat Topolino; duplicado de fiat-topolino. |
| `mazda-mymazda` | non_vehicle_page | Página da aplicação móvel MyMazda, não é um modelo automóvel. |
| `mazda-conectividade` | non_vehicle_page | Página institucional de conectividade da Mazda, não é um modelo automóvel. |
| `mazda-saiba-mais` | invalid_name | Ligação CTA 'Saiba mais' da página do Mazda CX-6e com largura 2088 mm (com espelhos). |
| `mazda-descubra-mais` | invalid_name | Ligação CTA 'Descubra mais' da página do Mazda MX-5; modelo real promovido em additions como mazda-mx-5. |
| `mazda-cx` | invalid_name | Nome truncado 'MAZDA CX' da página do Mazda CX-80; modelo real promovido em additions como mazda-cx-80. |

## Cruzamento ASTRA — `data/sources/astra-cross-report-public.json`

- `ta_and_variant`: 13 · `ta_only`: 1 · `name_fallback`: 5 · `unmatched`: 234
- `tasStrictVariantMatched`: 6 · linhas com conflitos: 0 (0 deltas).
- O relatório usa o matcher automático **e** as referências manuais da curadoria (`override.astraMatch`, aplicadas quando `typeApprovalBase` + `matchedVariant` existem no eDatenblatt): `bmw-i7`, `bmw-ix3`, `bmw-ix3-50-xdrive`, `cupra-leon`, `mini-aceman`, `mini-cooper-3-portas`, `mini-cooper-5-portas`, `mini-cooper-cabrio`, `mini-cooper-eletrico`, `toyota-bz4x`.
- Linhas com conflitos: nenhuma.
- Regras: ASTRA eDatenblatt (1 mm) aplicada aos oficiais com `ta_and_variant` (intervalos mantêm o valor se dentro); `ta_only`/`name_fallback` não alteram dimensões; tolerâncias de alerta ASTRA vs RDW > 10 mm e ASTRA vs oficial > 15 mm.

## Confiança dos dados (`dataConfidence`)

- `high`: `ta_and_variant` sem conflitos.
- `medium`: `ta_only` sem conflitos, ou `name_fallback` com TAS estrito.
- `low`: `name_fallback` sem TAS estrito.
- `needs_review`: conflitos > 0.
- `unverified`: sem correspondência ASTRA.

Distribuição: high=13, medium=1, low=5, needs_review=0, unverified=234.

## RDW (interno — nunca exposto na UI)

- 16 carros com correspondência RDW por id.
- Delta > 10 mm: `toyota-yaris.lengthMm` catálogo 3940 vs RDW 3960 (Δ -20 mm).
- Delta > 10 mm: `cupra-formentor.heightMm` catálogo 1520 vs RDW 1540 (Δ -20 mm).

## Crawler em bruto — `data/sources/veiculos.json` + `data/sources/validation-report.json`

- Total: 817 entradas; `junkCandidate` marcados: 65.
- Validação automática: junkName=103, defaultDims=0, dupIds=0, dupName=0, badDims=8, missingBrand=0, badYear=0, inconsistent=1.
- `veiculos.json` é lido em só-leitura pelo publicador; correções manuais vivem na curadoria.

## Curadoria — overrides ativos

108 overrides em `data/curation/catalog-overrides.json`:

- `smart-1` [high] — fields: powerHp, torqueNm, co2Gkm, powerNote, batteryKwh · astraNote: Dims batem com ASTRA #1 (e1*2018/858*00227). Variantes de potência 110-200kW. (Página oficial SMART PT (#1 especificações) + ASTRA eDatenblatt (e1*2018/858*00227))
- `smart-3` [high] — fields: powerHp, bootLitres, co2Gkm, powerNote, batteryKwh · astraNote: Dims batem com ASTRA #3 (e1*2018/858*00349). (Página oficial SMART PT (#3 especificações) + ASTRA eDatenblatt (e1*2018/858*00349))
- `smart-5` [high] — fields: powerHp, bootLitres, co2Gkm, powerNote, batteryKwh · astraNote: Dims batem com ASTRA #5 (e1*2018/858*00532). (Página oficial SMART PT (#5 especificações) + ASTRA eDatenblatt (e1*2018/858*00532))
- `bmw-xm` [high] — fields: version, weightKg, maxPermissibleKg, bootLitres, torqueNm, co2Gkm · astraNote: Dims iguais para XM/XM 50e/XM Label; a ficha oficial selecionada é o Label 748 cv. (Página oficial BMW PT (XM Label) + ASTRA eDatenblatt (e1*2007/46*2066, variante 31CS))
- `toyota-bz4x` [high] — fields: versionNote, torqueNm, co2Gkm · astraMatch manual (ta_and_variant — XEAM11(W) (124,4–167 kW; diagnóstico de variantes 169,1 cv) é a variante do bZ4X de 167 cv; XEAM10(W) tem 150 kW/204 cv. TAS não tem XEAM11(W); bZ4X Touring é outra TA (e6*2018/858*00388).) (ASTRA eDatenblatt (e6*2018/858*00144, variante XEAM11(W)) + ficha Toyota PT (bZ4X Exclusive especificações))
- `toyota-gr-yaris` [medium] — fields: torqueNm, co2Gkm · astraNote: Dims batem com ASTRA GR YARIS (e6*2007/46*0454). (ASTRA eDatenblatt (e6*2007/46*0454, variante GXPA16(G)) + ficha Toyota PT (GR Yaris especificações))
- `toyota-proace-city` [medium] — fields: bodyStyle · astraNote: Mesma família ASTRA que City Verso (4403/2785 L1). Confirmar se City vs City Verso. (Página oficial Toyota PT (Proace City) + cache local)
- `toyota-proace-city-verso` [medium] — fields: bodyStyle · astraNote: L1 4403/2785 confirmado. Existe versão longa 4753/2975; elétrica vs combustão por confirmar. (Página oficial Toyota PT (Proace City Verso) + cache local)
- `toyota-proace` [medium] — fields: bodyStyle · astraNote: Dims compatíveis com PROACE L2 (3275mm WB). Versão L1/L2/Combi por confirmar. (Página oficial Toyota PT (Proace) + cache local)
- `cupra-leon` [high] — fields: model, version, dimensions, bodyStyle, torqueNm, bootLitres · astraMatch manual (name_fallback — Sportstourer (CFDXDBX0); nome de loja mantido.) (Ficha CUPRA PT (Leon Sportstourer dados técnicos) + ASTRA eDatenblatt (e9*2007/46*3167))
- `cupra-terramar` [high] — fields: dimensions, torqueNm, bootLitres · astraNote: Dims alinhadas à variante ASTRA TERRAMAR (XDXDBX0). (ASTRA eDatenblatt (e9*2018/858*04014, variante XDXDBX0) + ficha CUPRA PT (Terramar dados técnicos))
- `alfa-romeo-stelvio-quadrifoglio` [high] — fields: dimensions, widthWithMirrorsMm · astraNote: Largura 1955 mm sem espelhos (ASTRA); 2163 mm com espelhos. (ASTRA eDatenblatt (e3*2007/46*0435, variante AXS2A) + ficha Alfa Romeo)
- `alfa-romeo-giulia-quadrifoglio` [high] — fields: dimensions (ASTRA eDatenblatt (e3*2007/46*0382, variante AXA2))
- `xpeng-g9` [medium] — fields: torqueNm, rangeWltpKm, consumptionValue, consumptionUnit, version, versionNote · astraNote: ta_only: altura oficial 1680 mm vs ASTRA 1670 mm (Δ10 mm, dentro da tolerância); mantido o valor oficial. (ASTRA eDatenblatt (e4*2018/858*00277, correspondência ta_only) + página oficial XPENG PT (G9))
- `toyota-corolla` [high] — fields: fuelType, co2Gkm (Página oficial Toyota PT (Corolla Hatchback especificações) + cache local)
- `bmw-m3-berlina` [high] — fields: fuelType, version, weightKg, maxPermissibleKg, bootLitres, torqueNm, co2Gkm (Página oficial BMW PT (M3 Competition M xDrive Berlina) + cache local)
- `bmw-m4-coupe` [high] — fields: fuelType, version, weightKg, bootLitres, torqueNm, co2Gkm (Página oficial BMW PT (M4 CS) + cache local)
- `bmw-m4-convertible` [high] — fields: fuelType, bodyStyle, version, weightKg, maxPermissibleKg, bootLitres, torqueNm, co2Gkm (Página oficial BMW PT (M4 Competition M xDrive Cabrio) + cache local)
- `bmw-m3-touring` [high] — fields: fuelType, version, weightKg, maxPermissibleKg, bootLitres, torqueNm, co2Gkm (Página oficial BMW PT (M3 Competition xDrive Touring) + cache local)
- `bmw-m2-coupe` [high] — fields: fuelType, version, weightKg, maxPermissibleKg, bootLitres, torqueNm, co2Gkm (Página oficial BMW PT (M2 M xDrive) + cache local)
- `bmw-z4-roadster` [high] — fields: fuelType, bodyStyle, version, weightKg, maxPermissibleKg, bootLitres, torqueNm, co2Gkm (Página oficial BMW PT (Z4 M40i) + cache local)
- `bmw-x2-m35ixdrive` [high] — fields: fuelType, bodyStyle, version, weightKg, bootLitres, torqueNm, co2Gkm (Página oficial BMW PT (X2 M35i xDrive) + cache local)
- `bmw-x1-m35i-xdrive-suv` [high] — fields: fuelType, version, weightKg, maxPermissibleKg, bootLitres, torqueNm, co2Gkm (Página oficial BMW PT (X1 M35i URL, modelo selecionado sDrive18i) + cache local)
- `bmw-m135` [high] — fields: fuelType, version, weightKg, maxPermissibleKg, bootLitres, torqueNm, co2Gkm (Página oficial BMW PT (M135 xDrive) + cache local)
- `bmw-m235-xdrive-gran-coupe` [high] — fields: fuelType, version, weightKg, maxPermissibleKg, bootLitres, torqueNm, co2Gkm (Página oficial BMW PT (M235 xDrive Gran Coupé) + cache local)
- `mini-cooper-cabrio` [high] — fields: fuelType, bodyStyle, version, weightKg, maxPermissibleKg, bootLitres, torqueNm, co2Gkm, topSpeedKmh · astraMatch manual (name_fallback — Cooper Cabrio C (11GX).) (Página oficial MINI PT (Cooper Cabrio dados técnicos) + ASTRA eDatenblatt (e1*2018/858*00373, variante 11GX))
- `cupra-formentor` [low] — fields: bodyStyle, torqueNm · astraNote: Diagnóstico de homologação ambíguo; name_fallback ASTRA (CXDXDBX0) apresenta heightMm 1537 mm vs 1520 mm (Δ +17 mm, fora da tolerância de 15 mm). Mantida sem referência ASTRA até confirmar a variante exata. (ASTRA eDatenblatt (e9*2007/46*4008) + ficha CUPRA PT (Formentor dados técnicos))
- `toyota-proace-max` [medium] — fields: bodyStyle (Página oficial Toyota PT (Proace Max) + cache local)
- `bmw-4-series-convertible` [high] — fields: bodyStyle, version, weightKg, maxPermissibleKg, bootLitres, torqueNm, co2Gkm (Página oficial BMW PT (M440i xDrive Cabrio) + cache local)
- `toyota-mirai` [low] — fields: fuelType, torqueNm, co2Gkm · astraNote: Fuel cell (hidrogénio); tipo FCEV não existe no esquema atual. (Página oficial Toyota PT (Mirai especificações))
- `bmw-serie-5-berlina` [high] — fields: fuelType, version, weightKg, maxPermissibleKg, bootLitres, torqueNm, co2Gkm (Página oficial BMW PT (Série 5 Berlina, modelo selecionado i5 eDrive40))
- `bmw-serie-2-active-tourer` [high] — fields: fuelType, version, weightKg, maxPermissibleKg, bootLitres, torqueNm, co2Gkm (Página oficial BMW PT (216i Active Tourer))
- `mini-aceman` [high] — fields: model, powerHp, weightKg, emptyKg, maxPermissibleKg, topSpeedKmh, rangeWltpKm, consumptionValue, consumptionUnit, versionNote, batteryKwh, bootLitres, torqueNm, co2Gkm, chargeAcKw, chargeDcKw · astraMatch manual (ta_and_variant — Aceman E 135 kW / 184 cv (31GC); a 81GC é o SE.) (Página oficial MINI PT (Aceman dados técnicos) + ASTRA eDatenblatt (e1*2018/858*00382, variante 31GC))
- `bmw-ix3` [high] — fields: model, powerHp, rangeWltpKm, consumptionValue, consumptionUnit, versionNote, topSpeedKmh, batteryKwh, chargeDcKw, weightKg, emptyKg, maxPermissibleKg, typeApproval, bootLitres, torqueNm, co2Gkm · astraMatch manual (ta_and_variant — iX3 40 (11HR); a 31HR é o 50 xDrive.) (Página oficial BMW PT (iX3 40 dados técnicos) + ASTRA eDatenblatt (e1*2018/858*00579, variante 11HR))
- `bmw-i7` [high] — fields: model, weightKg, emptyKg, maxPermissibleKg, bootLitres, torqueNm, co2Gkm, topSpeedKmh, batteryKwh, chargeDcKw, chargeAcKw, rangeWltpKm, consumptionValue, consumptionUnit, versionNote · astraMatch manual (ta_and_variant — i7 60 xDrive (71HY); a 81HY é o M70.) (Página oficial BMW PT (i7 60 xDrive dados técnicos) + ASTRA eDatenblatt (e1*2018/858*00154, variante 71HY))
- `bmw-4-series-coupe` [high] — fields: fuelType, version, weightKg, maxPermissibleKg, bootLitres, torqueNm, co2Gkm (Página oficial BMW PT (420i Coupé) + cache local)
- `bmw-4-series-gran-coupe` [high] — fields: fuelType, version, weightKg, maxPermissibleKg, bootLitres, torqueNm, co2Gkm (Página oficial BMW PT (430i xDrive Gran Coupé) + cache local)
- `bmw-m440i-xdrive-gran-coupe` [high] — fields: fuelType, version, weightKg, maxPermissibleKg, bootLitres, torqueNm, co2Gkm (Página oficial BMW PT (M440i URL, modelo selecionado 420i Gran Coupé) + cache local)
- `bmw-3-series-touring` [high] — fields: fuelType, version, weightKg, maxPermissibleKg, bootLitres, torqueNm, co2Gkm (Página oficial BMW PT (330i xDrive Touring) + cache local)
- `bmw-serie-2-coupe` [high] — fields: fuelType, version, weightKg, maxPermissibleKg, bootLitres, torqueNm, co2Gkm (Página oficial BMW PT (218i Coupé) + cache local)
- `bmw-serie-3-berlina` [high] — fields: fuelType, version, weightKg, maxPermissibleKg, bootLitres, torqueNm, co2Gkm, rangeWltpKm (Página oficial BMW PT (320 Berlina) + cache local)
- `cupra-born` [high] — fields: powerHp, bootLitres, co2Gkm, rangeWltpKm, consumptionValue, consumptionUnit, version, versionNote (Ficha CUPRA PT (Born) + ASTRA/RDW variante BEEJAD8SX2 (170 kW))
- `cupra-raval` [high] — fields: powerHp, bootLitres, co2Gkm, rangeWltpKm, consumptionValue, consumptionUnit, version, versionNote (Ficha CUPRA PT (Raval) + ASTRA/RDW variante ACEEEFMA1X0 (99 kW))
- `xpeng-p7` [low] — fields: powerHp, co2Gkm, rangeWltpKm, consumptionValue, consumptionUnit, version, versionNote · astraNote: O name_fallback ASTRA correspondia ao XPeng P7+, modelo diferente do XPeng P7. Mantida sem referência ASTRA até confirmar correspondência exata do P7. (Página oficial XPENG PT (P7+) + ASTRA/RDW variante A0A0 (230 kW))
- `mini-cooper-3-portas` [high] — fields: version, fuelType, bodyStyle, powerHp, dimensions, weightKg, maxPermissibleKg, bootLitres, torqueNm, co2Gkm, topSpeedKmh · astraMatch manual (name_fallback — Cooper C 3 portas (11GD); medidas oficiais 3876/1744/1452/2495.) (Página oficial MINI PT (Cooper 3 portas dados técnicos) + ASTRA eDatenblatt (e1*2018/858*00373, variante 11GD))
- `mini-cooper-5-portas` [high] — fields: version, fuelType, bodyStyle, powerHp, dimensions, weightKg, maxPermissibleKg, bootLitres, torqueNm, co2Gkm, topSpeedKmh · astraMatch manual (name_fallback — Cooper C 5 portas (41GD); medidas oficiais 4036/1744/1464/2567.) (Página oficial MINI PT (Cooper 5 portas dados técnicos) + ASTRA eDatenblatt (e1*2018/858*00373, variante 41GD))
- `mini-cooper-eletrico` [high] — fields: model, version, fuelType, bodyStyle, powerHp, dimensions, weightKg, maxPermissibleKg, bootLitres, torqueNm, co2Gkm, topSpeedKmh, batteryKwh, rangeWltpKm, consumptionValue, consumptionUnit, versionNote, chargeAcKw, chargeDcKw · astraMatch manual (name_fallback — Cooper E 135 kW / 184 cv (11GC).) (Página oficial MINI PT (Cooper Elétrico dados técnicos) + ASTRA eDatenblatt (e1*2018/858*00347, variante 11GC))
- `bmw-ix2` [high] — fields: version, bootLitres, torqueNm, co2Gkm, batteryKwh, chargeDcKw, rangeWltpKm, consumptionValue, consumptionUnit, versionNote (Página oficial BMW PT (iX2 eDrive20 dados técnicos))
- `bmw-ix1` [high] — fields: version, bootLitres, torqueNm, co2Gkm, batteryKwh, chargeDcKw, rangeWltpKm, consumptionValue, consumptionUnit, versionNote (Página oficial BMW PT (iX1 eDrive20))
- `bmw-i5` [high] — fields: version, weightKg, maxPermissibleKg, bootLitres, torqueNm, co2Gkm, batteryKwh, chargeDcKw, rangeWltpKm, consumptionValue, consumptionUnit, versionNote (Página oficial BMW PT (i5 eDrive40 Berlina))
- `bmw-ix5` [high] — fields: version, weightKg, maxPermissibleKg, bootLitres, torqueNm, co2Gkm (Página oficial BMW PT (iX5 dados técnicos))
- `bmw-ix4` [high] — fields: version, weightKg, maxPermissibleKg, bootLitres, torqueNm, co2Gkm (Página oficial BMW PT (iX4 50 xDrive))
- `bmw-x5` [high] — fields: version, weightKg, maxPermissibleKg, bootLitres, torqueNm, co2Gkm (Página oficial BMW PT (X5 40 xDrive))
- `bmw-serie-5-berlina-phev` [high] — fields: fuelType, version, weightKg, maxPermissibleKg, bootLitres, torqueNm, co2Gkm (Página oficial BMW PT (Série 5 PHEV URL, modelo selecionado i5 eDrive40 Berlina))
- `bmw-i5-touring` [high] — fields: version, weightKg, maxPermissibleKg, bootLitres, torqueNm, co2Gkm (Página oficial BMW PT (i5 eDrive40 Touring))
- `bmw-i3-berlina` [high] — fields: version, weightKg, maxPermissibleKg, bootLitres, torqueNm, co2Gkm (Página oficial BMW PT (i3 50 xDrive Berlina))
- `bmw-i5-touring-m60-xdrive` [high] — fields: version, weightKg, maxPermissibleKg, bootLitres, torqueNm, co2Gkm (Página oficial BMW PT (i5 M60 Touring URL, modelo selecionado i5 eDrive40 Touring))
- `bmw-i4-gran-coupe` [high] — fields: version, weightKg, maxPermissibleKg, bootLitres, torqueNm, co2Gkm (Página oficial BMW PT (i4 eDrive40))
- `bmw-i4-m60-xdrive-gran-coupe` [high] — fields: version, weightKg, maxPermissibleKg, bootLitres, torqueNm, co2Gkm (Página oficial BMW PT (i4 M60 xDrive))
- `bmw-x3-phev` [high] — fields: version, weightKg, maxPermissibleKg, bootLitres, torqueNm, co2Gkm (Página oficial BMW PT (X3 30e xDrive))
- `bmw-serie-7-berlina` [high] — fields: version, weightKg, maxPermissibleKg, bootLitres, torqueNm, co2Gkm (Página oficial BMW PT (750e xDrive))
- `bmw-m5-berlina` [high] — fields: version, bootLitres, torqueNm, co2Gkm (Página oficial BMW PT (M5 Berlina))
- `bmw-5-series-touring-phev` [high] — fields: fuelType, version, weightKg, maxPermissibleKg, bootLitres, torqueNm, co2Gkm (Página oficial BMW PT (Série 5 Touring PHEV URL, modelo selecionado i5 eDrive40 Touring))
- `bmw-m5-touring` [high] — fields: version, weightKg, maxPermissibleKg, bootLitres, torqueNm, co2Gkm (Página oficial BMW PT (M5 Touring))
- `bmw-serie-3-berlina-hibrido-plug-in` [high] — fields: version, weightKg, maxPermissibleKg, bootLitres, torqueNm, co2Gkm (Página oficial BMW PT (330e Berlina))
- `bmw-serie-3-touring-hibrido-plug-in` [high] — fields: version, weightKg, maxPermissibleKg, bootLitres, torqueNm, co2Gkm (Página oficial BMW PT (330e Touring))
- `bmw-x7` [high] — fields: version, weightKg, maxPermissibleKg, bootLitres, torqueNm, co2Gkm (Página oficial BMW PT (X7 xDrive40i))
- `bmw-x7-m60i` [high] — fields: version, weightKg, maxPermissibleKg, bootLitres, torqueNm, co2Gkm (Página oficial BMW PT (X7 M60i xDrive))
- `bmw-x6` [high] — fields: version, weightKg, maxPermissibleKg, bootLitres, torqueNm, co2Gkm (Página oficial BMW PT (X6 M60i xDrive))
- `bmw-x6-m-models` [high] — fields: version, weightKg, maxPermissibleKg, bootLitres, torqueNm, co2Gkm (Página oficial BMW PT (X6 M Competition))
- `bmw-x3` [high] — fields: version, weightKg, maxPermissibleKg, bootLitres, torqueNm, co2Gkm (Página oficial BMW PT (X3 URL, modelo selecionado X3 M50 xDrive))
- `bmw-x3-m50` [high] — fields: version, weightKg, maxPermissibleKg, bootLitres, torqueNm, co2Gkm (Página oficial BMW PT (X3 M50 xDrive))
- `bmw-x2` [high] — fields: version, weightKg, maxPermissibleKg, bootLitres, torqueNm, co2Gkm (Página oficial BMW PT (X2 sDrive20i))
- `bmw-5-series-touring` [high] — fields: fuelType, version, weightKg, maxPermissibleKg, bootLitres, torqueNm, co2Gkm (Página oficial BMW PT (520d Touring))
- `bmw-2-series-gran-coupe` [high] — fields: version, weightKg, maxPermissibleKg, bootLitres, torqueNm, co2Gkm (Página oficial BMW PT (220 Gran Coupé))
- `bmw-ix3-50-xdrive` [high] — fields: co2Gkm · astraMatch manual (ta_and_variant — iX3 50 xDrive 345 kW/469 cv (31HR), 4782×1895×1635 mm, entre-eixos 2897 mm, tara 2360 kg, peso bruto 2825 kg; TAS sem variante 31HR. 11HR é o iX3 40 (235 kW/320 cv). Diagnóstico de variantes confirma 31HR (16 grupos, 469,1 cv).) (Página oficial BMW PT (iX3 dados técnicos, aviso iX3 50 xDrive) + ASTRA eDatenblatt (e1*2018/858*00579, variante 31HR))
- `toyota-yaris` [high] — fields: co2Gkm, weightKg, maxPermissibleKg, versionNote (Página oficial Toyota PT (Yaris especificações))
- `toyota-yaris-cross` [high] — fields: bootLitres, co2Gkm (Página oficial Toyota PT (Yaris Cross especificações))
- `toyota-c-hr` [high] — fields: bootLitres, co2Gkm, weightKg, maxPermissibleKg, versionNote (Página oficial Toyota PT (C-HR especificações))
- `toyota-corolla-sedan` [high] — fields: co2Gkm (Página oficial Toyota PT (Corolla Sedan especificações))
- `toyota-corolla-cross` [high] — fields: bootLitres, co2Gkm (Página oficial Toyota PT (Corolla Cross especificações))
- `toyota-prius-plug-in` [high] — fields: co2Gkm (Página oficial Toyota PT (Prius Plug-in especificações))
- `toyota-rav4` [high] — fields: co2Gkm, batteryKwh (Página oficial Toyota PT (RAV4 especificações))
- `toyota-bz4x-touring` [high] — fields: torqueNm, co2Gkm (Página oficial Toyota PT (bZ4X Touring especificações))
- `toyota-land-cruiser-250` [high] — fields: bootLitres, torqueNm, co2Gkm (Página oficial Toyota PT (Land Cruiser especificações))
- `lexus-es` [high] — fields: torqueNm, co2Gkm, weightKg, maxPermissibleKg, rangeWltpKm, consumptionValue, consumptionUnit, version, versionNote (Página oficial Lexus PT (ES specifications))
- `polestar-4-coupe` [high] — fields: torqueNm, co2Gkm, bootLitres (Página oficial Polestar PT (Polestar 4 coupe specifications))
- `polestar-4-suv` [high] — fields: torqueNm, bootLitres, co2Gkm (Página oficial Polestar PT (Polestar 4 SUV specifications))
- `polestar-3` [high] — fields: torqueNm, bootLitres, co2Gkm, rangeWltpKm, consumptionValue, consumptionUnit, versionNote (Página oficial Polestar PT (Polestar 3 specifications))
- `xpeng-g6` [high] — fields: torqueNm, rangeWltpKm, consumptionValue, consumptionUnit, version, versionNote (Página oficial XPENG PT (G6))
- `renault-4-roland-garros` [high] — fields: weightKg, maxPermissibleKg, bootLitres, torqueNm, co2Gkm (Página oficial Renault PT (R4 E-Tech especificações, 150 cv autonomia conforto))
- `fiat-topolino` [high] — fields: co2Gkm (Página oficial Fiat PT (Topolino características técnicas))
- `alfa-romeo-tonale-ibrida-plug-in` [high] — fields: bootLitres, co2Gkm, rangeWltpKm (Página oficial Alfa Romeo PT (Tonale Ibrida Plug-in características))
- `ds-automobiles-hibrido` [medium] — fields: brand, model, fuelType, version, versionNote (Cache local .cache/vehicle-text/www-dsautomobiles-pt-modelos-ds3-hibrido-html-e64857b9ae.txt (página oficial DS PT /modelos/ds3/hibrido.html))
- `ds-automobiles-hybrid` [medium] — fields: brand, model, fuelType, version, versionNote (Cache local .cache/vehicle-text/www-dsautomobiles-pt-modelos-dsn4-hybrid-html-5347ed0be8.txt (página oficial DS PT /modelos/dsn4/hybrid.html))
- `ds-automobiles-descubra` [medium] — fields: brand, model, fuelType, powerHp, torqueNm, rangeWltpKm, version, versionNote (Cache local .cache/vehicle-text/www-dsautomobiles-pt-modelos-dsn4-e-tense-html-1b15e4effd.txt (página oficial DS PT /modelos/dsn4/e-tense.html))
- `mini-countryman-eletrico` [high] — fields: batteryKwh, rangeWltpKm (Página oficial MINI PT (Countryman Elétrico dados técnicos))
- `mini-countryman` [medium] — fields: batteryKwh (Página oficial MINI PT (Countryman dados técnicos))
- `kia-sorento-hev-concept` [medium] — astraNote: Conflito TAS F7H14 (consumo/CO2/massa máx.); dims/tara/vmax confirmadas. Valores PDF. (Kia PT ficha de produto + cruzamento ASTRA/TAS (.cache/pilots/kia-cross.json))
- `kia-sportage-hev-drive` [medium] — astraNote: Conflito TAS F5P61/F5P81 (consumo/CO2); restantes campos confirmados. Valores PDF. (Kia PT ficha de produto + cruzamento ASTRA/TAS (.cache/pilots/kia-cross.json))
- `kia-sportage-phev-tech` [medium] — astraNote: Tara PDF 1665 kg anulada (conflito TAS F5P71/ED F5P54). Autonomia/consumo/CO2 com pequena divergência TAS; valores PDF mantidos. (Kia PT ficha de produto + cruzamento ASTRA/TAS (.cache/pilots/kia-cross.json))
- `kia-xceed-dynamic` [medium] — astraNote: Conflito TAS BCP21 (binário 172 vs 200 Nm); restantes campos compatíveis. Valor PDF. (Kia PT ficha de produto + cruzamento ASTRA/TAS (.cache/pilots/kia-cross.json))
- `kia-xceed-drive` [medium] — astraNote: Conflito TAS BCP91 (massa máx. 1890 vs 1830 kg); restantes campos compatíveis. Valor PDF. (Kia PT ficha de produto + cruzamento ASTRA/TAS (.cache/pilots/kia-cross.json))
- `toyota-aygo-x` [high] — fields: fuelType, bodyStyle, weightKg, maxPermissibleKg, seats, topSpeedKmh, accel0to100S, consumptionValue, consumptionUnit, co2Gkm, estimated, version, versionNote (Ficha oficial Toyota PT (/carros/aygo-x/especificacoes, arquivo local))
- `toyota-corolla-touring-sports` [high] — fields: fuelType, bodyStyle, weightKg, maxPermissibleKg, seats, topSpeedKmh, accel0to100S, consumptionValue, consumptionUnit, co2Gkm, estimated, version, versionNote (Ficha oficial Toyota PT (/carros/corolla-touring-sports/especificacoes, arquivo local))
- `mazda-6e` [high] — fields: powerHp, fuelType, bodyStyle, weightKg, maxPermissibleKg, doors, topSpeedKmh, accel0to100S, torqueNm, bootLitres, frunkLitres, batteryKwh, rangeWltpKm, consumptionValue, consumptionUnit, chargeDcKw, charge10to80Min, co2Gkm, estimated, version, versionNote · astraNote: O matcher por nome apanhou erradamente o Mazda CX-6e (e5*2018/858*00511, variante AARA, SUV 4850/1935/1620), incompatível com o Mazda 6e (hatchback 4921/1890/1485). Sem referência ASTRA para o 6e nesta base. (Ficha oficial Mazda PT (/carros/mazda-6e + especificações e comparação, arquivo local))
- `renault-megane-e-tech` [low] — astraNote: name_fallback BE2 (altura 1500 mm) difere da ficha oficial PT 2026 (1522 mm, Δ -22 mm); entrada sem referência ASTRA. (Ficha oficial Renault PT (/veiculos-eletricos/megane-e-tech-eletrico/especificacoes.html) vs ASTRA eDatenblatt (e2*2018/858*00018, variante BE2))
- `renault-scenic-e-tech` [low] — astraNote: name_fallback HE2 (largura 1864 mm) difere da ficha oficial PT 2026 (1908 mm, Δ -44 mm); entrada sem referência ASTRA. (Ficha oficial Renault PT (/veiculos-eletricos/scenic-e-tech-eletrico/ficha-tecnica.html) vs ASTRA eDatenblatt (e2*2018/858*00018, variante HE2))

## Avisos automáticos

- Medidas repetidas em 7 entradas (5060/1900/1515/2995): bmw-i5, bmw-serie-5-berlina-phev, bmw-serie-5-berlina, bmw-i5-touring, bmw-i5-touring-m60-xdrive, bmw-5-series-touring-phev, bmw-5-series-touring
- Medidas repetidas em 6 entradas (4695/1895/1899/2995): kia-pv5-cargo-l2h1-medium-range, kia-pv5-cargo-l2h1-long-range, kia-pv5-passenger-l2h1-medium-range, kia-pv5-passenger-passenger-5l, kia-pv5-passenger-passenger-7l-long-range, kia-pv5-passenger-passenger-wav
- Medidas repetidas em 4 entradas (4060/1800/1575/2565): kia-ev2-urban, kia-ev2-dynamic, kia-ev2-drive-42-2-kwh, kia-ev2-drive-61-kwh
- Medidas repetidas em 4 entradas (4739/1900/1680/2825): leapmotor-c10-pro, leapmotor-c10-promax, leapmotor-c10-promax-awd, leapmotor-c10-reev-hybrid
- Medidas repetidas em 3 entradas (3990/1720/1590/2500): byd-dolphin-surf-comfort, byd-dolphin-surf-boost, byd-dolphin-surf-active
- Medidas repetidas em 3 entradas (4165/1760/1500/2580): kia-stonic-active-6-mt-fwd, kia-stonic-drive-6-mt-fwd, kia-stonic-drive-7-dct-fwd
- Medidas repetidas em 3 entradas (4165/1760/1520/2580): kia-stonic-active-7-dct-fwd, kia-stonic-tech-6-mt-fwd, kia-stonic-tech-7-dct-fwd
- Medidas repetidas em 3 entradas (4310/1830/1675/2620): byd-atto-2-comfort, byd-atto-2-boost, byd-atto-2-active
- Medidas repetidas em 3 entradas (4400/1830/1490/2675): ds-automobiles-hybrid, ds-automobiles-descubra, ds-n4-plug-in-hybrid
- Medidas repetidas em 3 entradas (4430/1860/1485/2820): kia-ev4-drive, kia-ev4-tech, kia-ev4-gt-line
- Medidas repetidas em 3 entradas (4515/1885/1655/2735): leapmotor-b10-pro, leapmotor-b10-promax, leapmotor-b10-reev-hybrid
- Medidas repetidas em 3 entradas (4540/1865/1650/2680): kia-sportage-drive, kia-sportage-hev-drive, kia-sportage-phev-tech
- Medidas repetidas em 3 entradas (4755/1920/1660/2865): bmw-x3-phev, bmw-x3, bmw-x3-m50
- Medidas repetidas em 3 entradas (4775/1890/1670/2765): byd-seal-u-dm-i-design, byd-seal-u-dm-i-comfort, byd-seal-u-dm-i-boost
- 234 entradas sem correspondência ASTRA (dataConfidence=unverified)
- 5 entradas com correspondência ASTRA fraca (dataConfidence=low)
- 241 entradas com ano estimado
- 86 entradas com fuelType estimado
- RDW vs catálogo: toyota-yaris.lengthMm Δ -20 mm (catálogo 3940, RDW 3960)
- RDW vs catálogo: cupra-formentor.heightMm Δ -20 mm (catálogo 1520, RDW 1540)
- Especificações em falta (null): powerHp=16, weightKg=101, rangeWltpKm=152, consumptionValue=136, emptyKg=236, maxPermissibleKg=100, doors=211, seats=151, topSpeedKmh=96, torqueNm=65, batteryKwh=123, bootLitres=82, accel0to100S=133, co2Gkm=23

## Pendências conhecidas (P1/P2)

- Completar especificações em falta (peso, binário, bateria, mala, portas/lugares, velocidade máxima, autonomia/consumo) só com versão confirmada. Intervalos WLTP oficiais ficam sem escalar.
- Arquivar texto oficial em falta dos oficiais sem cache (ver `data/curation/golden-set.json`).
- Confirmar motorização/versão em entradas ainda ambíguas (alguns BMW com URL ≠ ficha selecionada, Proace EV vs diesel, Toyota Mirai fuel-cell) e ajustar quando houver fonte.
- Impedir que a base aberta volte a gravar autonomia/consumo/massa de outra variante quando o override não anula esses campos.
- Decidir e implementar `identityStatus` / `dimsStatus` / `specStatus` (e eventual revisão de `dataConfidence`) com regras determinísticas.

## Ficheiros

- `data/curation/catalog-overrides.json` — exclusões + overrides manuais (única fonte de curadoria).
- `server/publishCatalog.ts` — publica `public/data/veiculos-abertos.json`, `data/sources/merged-local.json`, `data/sources/astra-cross-report-public.json`, `data/sources/astra-variants-index.json`.
- `server/validateCatalog.ts` — validação automática + geração deste documento e de `data/sources/validation-report.json`.
- `server/crossCheckAstra.ts` — cruzamento ASTRA/RDW/catálogo (reutilizado pelo publicador).
- `docs/curadoria-catalogo.md` — regras e operação da camada de curadoria.
- `docs/cruzamento-astra.md` — regras de correspondência ASTRA/RDW.
- `docs/propriedade-dados.md` — dono de cada campo e cruzamentos permitidos.
- `data/curation/golden-set.json` — proveniência do golden local e lacunas de arquivo.

