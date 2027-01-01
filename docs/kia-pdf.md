# Piloto Kia — fichas de produto em PDF

Objetivo: extrair as especificações técnicas completas das fichas de produto Kia ("Ver todas as Especificações") sem abrir o site em cada leitura, a partir do arquivo local e dos PDFs descarregados.

## Pipeline (offline a partir dos PDFs)

1. **Índice de PDFs** (rede, só para atualizar a lista): `node scripts/kia_pdf_index.mjs` percorre as páginas `…/especificacoes` já arquivadas e grava `.cache/kia-specs-pdfs.json` (links `.pdf` por página). Os links `EU-Data-Act` são ignorados nas etapas seguintes.
2. **Download**: `node scripts/kia_pdf_download.mjs` guarda os PDFs em `.cache/kia-pdfs/` (ignora `EU-Data-Act` e ficheiros já presentes).
3. **Layout**: `python scripts/kia_pdf_layout.py` lê a página 2 de cada ficha pequena (`<= 5 MB`, deduplicada por hash) e grava `.cache/kia-pdfs/layout/<ficha>.json`. Usa a camada de texto quando existe; senão renderiza a 200 DPI e usa RapidOCR (`source: "ocr"`). Layouts já existentes com `source: "ocr"` são preservados.
4. **Tabelas**: `python scripts/kia_pdf_tables.py` converte os layouts em `.cache/kia-pdfs/table/<ficha>.txt`:
   - `#TRIMS: TECH | GT-Line` (colunas = versões; cabeçalhos compostos como `L1H1 Medium Range` ou `Passenger 7L Long Range` são prefixados);
   - `## Secção` (Motor ICE, Motor Elétrico, Bateria, Performance combinada do Sistema Híbrido, Transmissão / Tração, Dimensões, Prestações, Consumos e Autonomia (WLTP), …);
   - `label || v1 || v2…` (células mescladas repetidas nas colunas cobertas; células à direita do limiar de rótulo).
5. **Parser + relatório**: `npm run dados:kia-pdf` lê as tabelas, aplica `parseKiaSheet` e grava `.cache/pilots/kia-pdf-specs.json` (por veículo canónico do perfil Kia: versões, campos extraídos, lacunas, avisos e PDFs fonte).

## Código

- `src/services/vehicle/kiaPdfParser.ts` — `parseKiaSheet(table)` (puro): potência cv/kW, binário, bateria, autonomia WLTP, consumo, CO₂, dimensões, distância entre eixos, tara, peso bruto, bagageira, 0–100, velocidade máxima, carregamento AC/DC, lugares, combustível e tração.
  - Só aceita valores explícitos; `TBD` e limites (`>350`, `<…`) ficam de fora.
  - Células iguais em todas as colunas (mescladas) aplicam-se a todas; intervalos WLTP mantêm-se intervalos.
  - Combustível: `Elétrico` (só motor elétrico), `Híbrido` (motor ICE + elétrico, bateria < 8 kWh) ou `Híbrido Plug-in` (bateria >= 8 kWh); secção combinada usa a potência/binário do sistema.
  - Trims repetidos são desambiguados pela transmissão (`6 MT FWD`, `7 DCT FWD`), bateria, lugares, tara ou potência.
- `src/services/vehicle/kiaPdfPilot.ts` — mapa tabela → veículo canónico (`KIA_PDF_SHEET_VEHICLE`), notas por ficha, motivos de lacunas e `buildKiaPdfReport`.
- `server/kiaPdfSpecs.ts` — CLI (`npm run dados:kia-pdf`).
- `tests/kiaPdfParser.test.ts`, `tests/kiaPdfPilot.test.ts` — testes (incluídos em `npm test`).

## Resultado atual (29/12/2026)

- 24 fichas normalizadas · 21 dos 27 veículos canónicos com ficha · 49 versões.
- Cobertura por versão (de 49): comprimento/largura/altura, distância entre eixos, potência (cv), binário, CO₂, peso bruto, 0–100 km/h, velocidade máxima e lugares 49; tara 48; consumo 48; bagageira 42; bateria 32; carregamento AC 28; potência em kW 27; autonomia WLTP 27; carregamento DC 27.
- Versões por veículo: `ev2` 4 (URBAN, DYNAMIC, DRIVE 42,2 kWh, DRIVE 61 kWh), `ev3` 3, `ev4` 3, `ev4-fastback` 1, `ev5` 2, `ev6` 3, `ev9` 1, `k4` 2, `k4-sw` 2 (TECH 6 MT/7 DCT), `niro-hev` 1, `picanto` 1, `pv5-cargo` 6 (5 configurações + Chassis L2 Long Range), `pv5-passenger` 4 (Crew Van + 5L/7L/WAV), `seltos` 2, `sorento-hev` 1, `sorento-phev` 1, `sportage` 1, `sportage-hev` 1, `sportage-phev` 1, `stonic` 6 (ACTIVE/DRIVE/TECH × 6 MT/7 DCT), `xceed` 3.
- Sem ficha própria: `ceed-sw` (só página de versões antiga), `niro-ev` (só aliases antigos), `rio` (página antiga), `seltos-hev` (página aponta para o mesmo PDF do Seltos ICE), `sorento` (página genérica antiga), `xceed-phev` (sem página de especificações).
- Os dois PDFs ligados na página do Seltos HEV são idênticos. A tabela descreve as versões SPORT e X-Line com motor 1.6 T-GDi a gasolina de 180 cv, sem dados do sistema híbrido. A página do XCeed liga a ficha MY27 das versões DYNAMIC, DRIVE e TECH. A TECH tem motor 1.0 T-GDi MHEV a gasolina de 115 cv e caixa 7 DCT. A ficha não inclui o XCeed PHEV.
- No inventário, `xceed-phev` é uma hipótese de pesquisa. O `PHEV` na ficha bruta `kia-xceed` estava marcado como estimado e a sua fonte é a página genérica da gama. Nenhum dos dois registos confirma uma versão à venda na gama atual.
- Lacunas dentro de fichas: `sorento-phev` MY25 não indica Tara e só tem autonomia urbana máxima (65 km), que não é usada como combinada; `PV5 Chassis` tem consumo `TBD` e autonomia `>350` (não usados).
- PDFs grandes (> 5 MB, brochuras/versões MY antigas) descarregados mas não extraídos: `EV2_MY27_PT`, `EV3_MY25_PT`, `EV5_MY26_PT`, `EV6_MY24_PT`, `EV9_Accessory_Brochure_PT`, `K4_MY26_PT`, `Picanto_MY25_PT`, `PV5_MY26_PT`, `Sorento_MY24_PT`, `Sportage_MY26_PT`, `Stonic_MY26_PT`.
- Fichas verificadas visualmente (OCR): K4, EV3, Sportage PHEV MY26, Stonic ACTIVE, Niro HEV, Sorento PHEV MY25; tabelas EV2 e PV5 Cargo/Passenger/Chassis/Crew Van revistas por cabeçalhos e valores.

## Limites

- O relatório é interno (`.cache/pilots/`): não publica nada nem altera `veiculos.json`/catálogo público. A integração no catálogo público é feita via `additions` (uma entrada curada por versão, sem preços nem `sourceUrl` no público); RDW/ASTRA ficam como selo de qualidade e a correspondência em `.cache/pilots/kia-cross.json` serve para anotar divergências e confirmar conflitos.
- Os scripts Python exigem `pymupdf` e `rapidocr-onnxruntime` (`pypdf` foi usado apenas na extração de texto bruto em `.cache/kia-pdfs/txt/`).
- Os números das fichas são lidos tal como aparecem no PDF; não há cálculo de potência combinada nem conversão de unidades.
