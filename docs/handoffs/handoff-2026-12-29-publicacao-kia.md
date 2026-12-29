# Handoff - 2026-12-29 (fase 1 publicação + fase 2 Kia)

## Resumo
- Fase 1: contrato de publicação alterado para publicar o catálogo local curado completo (oficiais + crawler elegível + `additions`), sem `sourceUrl`, sem `priceEur` e sem campos internos do crawler. ASTRA/base aberta passam a selo de qualidade (`verification`, `astraMatch`, `dataConfidence`), não condição de publicação.
- Fase 2: 49 versões Kia (21 famílias com ficha PDF) adicionadas como `additions` curadas, a partir de extração local (`.cache/pilots/kia-pdf-specs.json`) e cruzamento offline (`.cache/pilots/kia-cross.json`), sem reabrir PDFs/sites.

## Estado final validado
- `npm run dados:publicar` + `npm run dados:validar`: **153 carros** no público/local (16 oficiais + 86 crawler + 51 adições), **0 erros**, 13 avisos conhecidos (dimensões repetidas reais, ASTRA não correspondido/fraco, `fuelType`/`year` estimados, delta RDW Toyota Yaris comprimento 20 mm).
- `npx tsc --noEmit`: OK.
- `npm test`: 222/222 OK.
- `npm run build`: OK.

## Mudanças de código
- `server/publishCatalog.ts`: publica todas as entradas locais curadas; remove filtro por corroboração RDW/ASTRA e `PUBLIC_CORROBORATED_FIELDS`; mantém limpeza/ordem canónica; `verification` derivada de ASTRA/RDW; intervalo WLTP declarado em `versionNote` => `rangeWltpKm`/`consumptionValue` `null` (nunca escalar).
- `server/validateCatalog.ts`: valida adições no público; exige oficiais no público; compara público vs local (exceto `sourceUrl`/`priceEur` e WLTP em intervalo; `verification` só quando existe no local); usa `versionNoteDeclaresWltpInterval` partilhado; `batteryKwh` mínimo ajustado para `0.5` (HEV reais).
- `src/lib/pageWltp.ts`: `versionNoteDeclaresWltpInterval` apertado para intervalos de autonomia/consumo (km/kWh/l por 100 km), evitando falso positivo com outros números.
- `src/components/hud/LegalModal.tsx`: atribuição genérica (páginas/fichas oficiais dos fabricantes + recolha própria + registos públicos de homologação), sem alegação de "corroborado por outra fonte independente" e sem mencionar RDW.
- `tests/publicCatalog.test.ts`: contrato novo (catálogo completo, adições presentes, sem `sourceUrl`, drift local/público, adição em falta, intervalo WLTP).

## Dados/curadoria
- `data/curation/catalog-overrides.json`: +49 adições Kia; overrides de nota para conflitos Kia; anulações de valores inválidos (`smart-1/3/5` bateria 8 kWh; `mini-countryman-eletrico` bateria/autonomia; `mini-countryman` bateria; `toyota-rav4` bateria; `alfa-romeo-tonale-ibrida-plug-in` autonomia total; `bmw-serie-3-berlina` autonomia de depósito). Sportage PHEV TECH com tara anulada (PDF 1665 kg conflituoso com TAS/ED).
- Gerados: `public/data/veiculos-abertos.json`, `data/sources/merged-local.json` (local, não commitar), `data/sources/astra-cross-report-public.json`, `data/sources/validation-report.json`, `docs/estado-dados.md`.

## Decisões Kia
- Incluídas: 21 famílias com ficha PDF / 49 versões (`ev2, ev3, ev4, ev4-fastback, ev5, ev6, ev9, k4, k4-sw, niro-hev, picanto, pv5-cargo, pv5-passenger, seltos, sorento-hev, sorento-phev, sportage, sportage-hev, sportage-phev, stonic, xceed`).
- Fora (sem ficha PDF): `ceed-sw`, `niro-ev`, `rio`, `seltos-hev`, `sorento`, `xceed-phev`.
- IDs/modelos únicos por versão (sem alterar regra de unicidade do validador). `sourceUrl` só no local.
- Conflitos mantidos com nota (valores PDF): Sorento HEV (WLTP/CO2/massa máx. vs TAS), Sportage HEV (WLTP/CO2 vs TAS), Sportage PHEV (tara anulada; pequenas divergências autonomia/consumo/CO2 anotadas), XCeed DYNAMIC (binário), XCeed DRIVE (massa máxima). Sorento PHEV sem tara/autonomia elétrica combinada na ficha.
- ASTRA automático das adições Kia fica `unverified` (matcher por nome não alinha com estes modelos); cruzamento offline de referência: `.cache/pilots/kia-cross.json`.

## Restrições respeitadas
- Sem preços/VIN/emails/imageUrls/`sourceUrl` no público; sem RDW/base aberta na UI.
- Sem reabrir PDFs/sites; só dados locais/cache.
- Sem `npm run dados`; sem commit/push automático (commit só a pedido do utilizador).
- Não commitar `data/sources/merged-local.json`, `.cache/`, `dist/`, zips/patches.

## Pendências
- Afinar correspondência ASTRA automática (ou `astraMatch` manual) para versões Kia confirmadas no cruzamento offline.
- Rever conflitos Kia quando houver fonte mais clara.
- Working tree tinha muitas alterações pré-existentes de sessões anteriores; este commit deve incluir apenas o necessário desta fase (ver mensagem/lista do commit).
