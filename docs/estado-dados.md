# Estado da base de dados

> Gerado automaticamente por `npm run dados:validar` em 2026-12-27T09:12:23.423Z.
> Não editar à mão: alterar fontes/curadoria (`data/curation/catalog-overrides.json`) e voltar a correr `npm run dados:publicar` e `npm run dados:validar`.

## Catálogo público — `public/data/veiculos-abertos.json`

- **95 carros** = 16 oficiais (`official.json`) + 78 crawler (`veiculos.json` com medidas reais).
- **18 exclusões** de curadoria: non_vehicle_page=15, invalid_name=1, duplicate_entry=1, unverified_dims=1.
- **Preços: 0** (`priceEur: null` em todas as entradas).
- Nomes de marca/modelo em MAIÚSCULAS, nomes de loja em PT; referências ASTRA apenas em `astraMatch`.
- Confiança: high=14, medium=9, low=8, needs_review=0, unverified=64.
- Candidatos crawler com medidas reais: 96; excluídos: 18; publicados: 78.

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

## Cruzamento ASTRA — `data/sources/astra-cross-report-public.json`

- `ta_and_variant`: 15 · `ta_only`: 1 · `name_fallback`: 16 · `unmatched`: 63
- `tasStrictVariantMatched`: 11 · linhas com conflitos: 0 (0 deltas).
- O relatório usa o matcher automático **e** as referências manuais da curadoria (`override.astraMatch`, aplicadas quando `typeApprovalBase` + `matchedVariant` existem no eDatenblatt): `cupra-leon`, `toyota-bz4x`.
- Linhas com conflitos: nenhuma.
- Regras: ASTRA eDatenblatt (1 mm) aplicada aos oficiais com `ta_and_variant` (intervalos mantêm o valor se dentro); `ta_only`/`name_fallback` não alteram dimensões; tolerâncias de alerta ASTRA vs RDW > 10 mm e ASTRA vs oficial > 15 mm.

## Confiança dos dados (`dataConfidence`)

- `high`: `ta_and_variant` sem conflitos.
- `medium`: `ta_only` sem conflitos, ou `name_fallback` com TAS estrito.
- `low`: `name_fallback` sem TAS estrito.
- `needs_review`: conflitos > 0.
- `unverified`: sem correspondência ASTRA.

Distribuição: high=14, medium=9, low=8, needs_review=0, unverified=64.

## RDW (interno — nunca exposto na UI)

- 16 carros com correspondência RDW por id.
- Delta > 10 mm: `toyota-yaris.lengthMm` catálogo 3940 vs RDW 3960 (Δ -20 mm).

## Crawler em bruto — `data/sources/veiculos.json` + `data/sources/validation-report.json`

- Total: 814 entradas; `junkCandidate` marcados: 65.
- Validação automática: junkName=103, defaultDims=606, dupIds=0, dupName=0, badDims=8, missingBrand=0, badYear=0, inconsistent=0.
- `veiculos.json` é lido em só-leitura pelo publicador; correções manuais vivem na curadoria.

## Curadoria — overrides ativos

41 overrides em `data/curation/catalog-overrides.json`:

- `smart-1` [medium] — fields: powerHp, powerNote · astraNote: Dims batem com ASTRA #1 (e1*2018/858*00227). Variantes de potência 110-200kW. (ASTRA eDatenblatt (e1*2018/858*00227, variante 0010) + ficha da loja SMART)
- `smart-3` [medium] — fields: powerHp, powerNote · astraNote: Dims batem com ASTRA #3 (e1*2018/858*00349). (ASTRA eDatenblatt (e1*2018/858*00349, variante 0010) + ficha da loja SMART)
- `smart-5` [medium] — fields: powerHp, powerNote · astraNote: Dims batem com ASTRA #5 (e1*2018/858*00532). (ASTRA eDatenblatt (e1*2018/858*00532, variante 0010) + ficha da loja SMART)
- `bmw-xm` [low] — astraNote: Dims iguais para XM/XM 50e/XM Label; versão (Label/50e) por confirmar. (ASTRA eDatenblatt (e1*2007/46*2066, variante 31CS))
- `toyota-bz4x` [high] — fields: versionNote · astraMatch manual (name_fallback — non-Touring; catalog dims match 4690mm) (ASTRA eDatenblatt (e6*2018/858*00144, variante XEAM10(W)) + ficha Toyota PT)
- `toyota-gr-yaris` [medium] — astraNote: Dims batem com ASTRA GR YARIS (e6*2007/46*0454). (ASTRA eDatenblatt (e6*2007/46*0454, variante GXPA16(G)) + ficha Toyota PT)
- `toyota-proace-city` [medium] — fields: bodyStyle · astraNote: Mesma família ASTRA que City Verso (4403/2785 L1). Confirmar se City vs City Verso. (Página oficial Toyota PT (Proace City) + cache local)
- `toyota-proace-city-verso` [medium] — fields: bodyStyle · astraNote: L1 4403/2785 confirmado. Existe versão longa 4753/2975; elétrica vs combustão por confirmar. (Página oficial Toyota PT (Proace City Verso) + cache local)
- `toyota-proace` [medium] — fields: bodyStyle · astraNote: Dims compatíveis com PROACE L2 (3275mm WB). Versão L1/L2/Combi por confirmar. (Página oficial Toyota PT (Proace) + cache local)
- `cupra-leon` [high] — fields: model, version, dimensions, bodyStyle · astraMatch manual (name_fallback — Sportstourer (CFDXDBX0); nome de loja mantido.) (Ficha CUPRA PT (Leon Sportstourer) + ASTRA eDatenblatt (e9*2007/46*3167))
- `cupra-terramar` [high] — fields: dimensions · astraNote: Dims alinhadas à variante ASTRA TERRAMAR (XDXDBX0). (ASTRA eDatenblatt (e9*2018/858*04014, variante XDXDBX0))
- `alfa-romeo-stelvio-quadrifoglio` [high] — fields: dimensions, widthWithMirrorsMm · astraNote: Largura 1955 mm sem espelhos (ASTRA); 2163 mm com espelhos. (ASTRA eDatenblatt (e3*2007/46*0435, variante AXS2A) + ficha Alfa Romeo)
- `alfa-romeo-giulia-quadrifoglio` [high] — fields: dimensions (ASTRA eDatenblatt (e3*2007/46*0382, variante AXA2))
- `xpeng-g9` [medium] — astraNote: ta_only: altura oficial 1680 mm vs ASTRA 1670 mm (Δ10 mm, dentro da tolerância); mantido o valor oficial. (ASTRA eDatenblatt (e4*2018/858*00277, correspondência ta_only))
- `toyota-corolla` [high] — fields: fuelType (Página oficial Toyota PT (Corolla Hatchback) + cache local)
- `bmw-m3-berlina` [high] — fields: fuelType (Página oficial BMW PT (M3 Competition M xDrive Berlina) + cache local)
- `bmw-m4-coupe` [high] — fields: fuelType (Página oficial BMW PT (M4 Coupé) + cache local)
- `bmw-m4-convertible` [high] — fields: fuelType, bodyStyle (Página oficial BMW PT (M4 Cabrio) + cache local)
- `bmw-m3-touring` [high] — fields: fuelType (Página oficial BMW PT (M3 Touring) + cache local)
- `bmw-m2-coupe` [high] — fields: fuelType (Página oficial BMW PT (M2 Coupé) + cache local)
- `bmw-z4-roadster` [high] — fields: fuelType, bodyStyle (Página oficial BMW PT (Z4 M40i Roadster) + cache local)
- `bmw-x2-m35ixdrive` [high] — fields: fuelType, bodyStyle (Página oficial BMW PT (X2 M35i xDrive) + cache local)
- `bmw-x1-m35i-xdrive-suv` [high] — fields: fuelType (Página oficial BMW PT (X1 M35i xDrive) + cache local)
- `bmw-m135` [high] — fields: fuelType (Página oficial BMW PT (M135) + cache local)
- `bmw-m235-xdrive-gran-coupe` [high] — fields: fuelType (Página oficial BMW PT (M235 xDrive Gran Coupé) + cache local)
- `mini-cooper-cabrio` [high] — fields: fuelType, bodyStyle (Página oficial MINI PT (Cooper Cabrio dados técnicos) + cache local)
- `cupra-formentor` [high] — fields: bodyStyle (ASTRA eDatenblatt (e9*2007/46*4008) + ficha CUPRA PT)
- `toyota-proace-max` [medium] — fields: bodyStyle (Página oficial Toyota PT (Proace Max) + cache local)
- `bmw-4-series-convertible` [high] — fields: bodyStyle (Página oficial BMW PT (Série 4 Cabrio) + cache local)
- `toyota-mirai` [low] — fields: fuelType · astraNote: Fuel cell (hidrogénio); tipo FCEV não existe no esquema atual. (Página oficial Toyota PT (Mirai))
- `bmw-serie-5-berlina` [low] — fields: fuelType (Revisão de coerência catálogo BMW (entrada separada do i5))
- `bmw-serie-2-active-tourer` [medium] — fields: fuelType (Revisão de coerência catálogo BMW (Active Tourer))
- `mini-aceman` [low] — fields:  · astraNote: Catálogo 184 cv: coincide com Aceman E 135 kW (184 cv), não com SE 160 kW (218 cv) da referência ASTRA atual (SE/81GC). Rever referência de variante. (ASTRA eDatenblatt (e1*2018/858*00382) + catálogo MINI PT)
- `bmw-ix3` [medium] — fields: model, powerHp, rangeWltpKm, consumptionValue, topSpeedKmh, batteryKwh, chargeDcKw, weightKg, emptyKg, maxPermissibleKg, typeApproval · astraNote: Sem referência para o iX3 40; a 31HR é do 50 xDrive. (BMW Group Portugal, comunicado do iX3 40)
- `bmw-i7` [medium] — fields:  · astraNote: Catálogo = i7 60 xDrive (400 kW/544 cv). Match ASTRA 81HY = i7 M70 xDrive (500 kW) — variante errada; dims coincidem. (Página oficial BMW PT (i7 60 xDrive) + ASTRA eDatenblatt)
- `bmw-4-series-coupe` [medium] — fields: fuelType (Página oficial BMW PT (gama não-i, cache local))
- `bmw-4-series-gran-coupe` [medium] — fields: fuelType (Página oficial BMW PT (gama não-i, cache local))
- `bmw-m440i-xdrive-gran-coupe` [medium] — fields: fuelType (Página oficial BMW PT (gama não-i, cache local))
- `bmw-3-series-touring` [medium] — fields: fuelType (Página oficial BMW PT (gama não-i, cache local))
- `bmw-serie-2-coupe` [medium] — fields: fuelType (Página oficial BMW PT (gama não-i, cache local))
- `bmw-serie-3-berlina` [medium] — fields: fuelType (Página oficial BMW PT (gama não-i, cache local))

## Avisos automáticos

- Medidas repetidas em 7 entradas (5060/1900/1515/2995): bmw-i5, bmw-serie-5-berlina-phev, bmw-serie-5-berlina, bmw-i5-touring, bmw-i5-touring-m60-xdrive, bmw-5-series-touring-phev, bmw-5-series-touring
- Medidas repetidas em 5 entradas (4079/1754/1514/2606): mini-aceman, mini-cooper-5-portas, mini-cooper-3-portas, mini-cooper-eletrico, mini-clubman
- Medidas repetidas em 3 entradas (4755/1920/1660/2865): bmw-x3-phev, bmw-x3, bmw-x3-m50
- 64 entradas sem correspondência ASTRA (dataConfidence=unverified)
- 8 entradas com correspondência ASTRA fraca (dataConfidence=low)
- 93 entradas com ano estimado
- RDW vs catálogo: toyota-yaris.lengthMm Δ -20 mm (catálogo 3940, RDW 3960)
- Especificações em falta (null): powerHp=5, weightKg=76, rangeWltpKm=81, consumptionValue=81, emptyKg=79, maxPermissibleKg=79, doors=78, seats=78, topSpeedKmh=78, torqueNm=95, batteryKwh=93, bootLitres=95, accel0to100S=95, co2Gkm=95

## Pendências conhecidas (P1/P2)

- Revisão manual pendente: versões MINI com dimensões idênticas ao Aceman (Cooper 3/5 portas, Cooper elétrico, Clubman) e confirmação de potência/variante dos oficiais (ex.: iX3 40 vs 50 xDrive, i7 60 vs M70, Aceman E vs SE, bZ4X, P7+).
- Completar especificações em falta (peso, binário, bateria, mala, portas/lugares, velocidade máxima, autonomia/consumo) só com versão confirmada.
- Confirmar motorização/versão em entradas ainda ambíguas (alguns BMW Série 2/3/4/5/X não-i, Proace EV vs diesel, Toyota Mirai fuel-cell) e ajustar quando houver fonte.
- Decidir e implementar `identityStatus` / `dimsStatus` / `specStatus` (e eventual revisão de `dataConfidence`) com regras determinísticas.
- Limpeza P2: `RankingsViewNovo.tsx` (removido se existir), `.gitignore` para `scripts/__pycache__/`, commits separados, validação visual 390/1024/1440.

## Ficheiros

- `data/curation/catalog-overrides.json` — exclusões + overrides manuais (única fonte de curadoria).
- `server/publishCatalog.ts` — publica `public/data/veiculos-abertos.json`, `data/sources/merged-local.json`, `data/sources/astra-cross-report-public.json`, `data/sources/astra-variants-index.json`.
- `server/validateCatalog.ts` — validação automática + geração deste documento e de `data/sources/validation-report.json`.
- `server/crossCheckAstra.ts` — cruzamento ASTRA/RDW/catálogo (reutilizado pelo publicador).
- `docs/curadoria-catalogo.md` — regras e operação da camada de curadoria.
- `docs/cruzamento-astra.md` — regras de correspondência ASTRA/RDW.

