# Cruzamento ASTRA / FEDRO + RDW + Crawler

Guia operacional para cruzar os dados oficiais suíços de homologação (**ASTRA / FEDRO**) com `data/sources/rdw.json` e `data/sources/official.json` **sem corromper** nenhum ficheiro em execução.

---

## 1. O que já está pronto localmente (gitignored)

Em `.cache/astra/`:
- `eDatenblatt.csv` (858,5 MB, atualizado `2026-12-08`) — formato tipo eCOC, 257 colunas, **sem BOM**.
- `TAS_Automobil.csv` (338,8 MB, atualizado `2026-12-02`) — 170 colunas, **BOM UTF-8**, campos multilinha entre aspas.
- `TAS_Emission.csv` (88,3 MB, atualizado `2026-12-02`) — 92 colunas, **BOM UTF-8**.
- `Testdatensatz_eDatenblatt_mit_Beschreibung.xlsx`, `TypeApproval_Schema.xlsx`, `govServices_TypeApproval_Schema.json`, `manifest.json`.
- `docs/`: `Dokumentation_TARGA_Daten_f.pdf`, `Dokumentation_TARGA_Daten_de.pdf`, `Newsletter_Fahrzeugdaten_2026-3_E-20261008.pdf`.

Em `.cache/astra/prepared/` (gerado por `server/prepareAstra.mjs`, **0 linhas ignoradas**, sem VIN nem moradas):
- `edatenblatt-m1.json` (3,7 MB) — 608 744 linhas `M1`/`M1G` agrupadas em **3 724 variantes** / 577 `typeApprovalBase`.
- `tas-m1-active.json` (37,8 MB) — 128 672 `M1`/`M1G` ativos (+ join com `TAS_Emission.csv`) agrupados em **33 455 variantes** / 2 868 `typeApprovalBase`.
- `rdw-cross-preview.json` (17 KB) — pré-visualização só-leitura contra `data/sources/rdw.json` (16/16 correspondidos no `eDatenblatt`, 15/16 com `variant` exata).
- `stats.json`.

---

## 2. Como executar quando o crawler terminar

### Passo A — (Só quando descarregares novos CSVs da ASTRA)
```powershell
node server/prepareAstra.mjs
```

### Passo B — Gerar relatório de cruzamento (só-leitura)
```powershell
npx tsx server/crossCheckAstra.ts
```
Gera `data/sources/astra-cross-report.json` **sem tocar** em `official.json`, `rdw.json` nem `veiculos.json`.

### Passo C — (Opcional) Gerar também a base compacta `data/sources/astra.json`
```powershell
npx tsx server/crossCheckAstra.ts --build-astra-db=data/sources/astra.json
```

### Passo D — Publicar e validar o catálogo público
```powershell
npm run dados:publicar   # server/publishCatalog.ts → public/data/veiculos-abertos.json + relatórios públicos
npm run dados:validar    # server/validateCatalog.ts → validação + docs/estado-dados.md
```
- `server/publishCatalog.ts` chama `runCrossCheck` (o mesmo cruzamento, em memória) sobre o **catálogo já curado** e escreve `data/sources/astra-cross-report-public.json` e `data/sources/astra-variants-index.json`.
- As referências manuais `override.astraMatch` de `data/curation/catalog-overrides.json` entram no cruzamento como `manualMatches` (aplicadas quando `typeApprovalBase` + `matchedVariant` existem no eDatenblatt). A linha do relatório fica com `manualReference: true` e o `astraMatch` do catálogo é derivado dessa linha.
- A CLI standalone (`npx tsx server/crossCheckAstra.ts`) continua a fazer apenas o cruzamento automático; para o relatório público usar `npm run dados:publicar`.
- Regras e operação da camada de curadoria: [`docs/curadoria-catalogo.md`](curadoria-catalogo.md). Estado atual gerado: [`docs/estado-dados.md`](estado-dados.md).

Opções suportadas:
- `--ed=...` (por defeito `.cache/astra/prepared/edatenblatt-m1.json`)
- `--tas=...` (por defeito `.cache/astra/prepared/tas-m1-active.json`)
- `--rdw=...` (por defeito `data/sources/rdw.json`)
- `--official=...` (por defeito `data/sources/official.json`)
- `--out=...` (por defeito `data/sources/astra-cross-report.json`)
- `--build-astra-db=...` (opcional; não cria se omitido)

---

## 3. Regras de correspondência e fusão (`server/crossCheckAstra.ts`)

1. **Chave primária (`typeApprovalBase`):** remove emendas (`-YYYY/NNNN`) e extensões (`*NN`).
   - Exemplo: `e9*2018/858-2020/2236*11452` (TAS) e `e9*2018/858*11452*04` (RDW) → **`e9*2018/858*11452`**.
2. **Ordem de correspondência (`eDatenblatt`):**
   - `ta_and_variant`: `typeApprovalBase` + `variant` exata (**preferencial**).
   - `ta_only`: `typeApprovalBase` + motorização compatível (mais recente por `latestLastMod`).
   - `name_fallback`: quando não há `typeApproval`, usa `makeNorm` + sobreposição ≥ 80% dos tokens de `model` + motorização compatível (**revisar manualmente**).
3. **Regra estrita para `TAS` (lição da pré-visualização):**
   - `torqueNm`, consumos e emissões de `TAS` **só** são fundidos quando `variant` **e** motorização (`EV` / `PHEV` / `HEV` / `ICE`) coincidem.
   - Sem esta guarda, um PHEV (ex.: Cupra Formentor e-Hybrid) podia herdar consumos de uma versão a gasolina do mesmo `typeApprovalBase`.
   - `rearOverhangMm` (geométrico) aceita `TAS` se o comprimento coincidir em ±5 mm com o `eDatenblatt`.
4. **Regra para PHEVs:**
   - Usar `wltpWeightedFuelL100`, `wltpWeightedCo2Gkm`, `wltpPhevElecWhKm` e `wltpPhevRangeKm` (nunca cair em `wltpFuelL100` combinado de motor térmico).
5. **Precedência recomendada ao integrar no merge (`mergeVehicleSources.ts`):**
   - Dimensões (`lengthMm`, `widthMm`, `heightMm`, `wheelbaseMm`): **ASTRA `eDatenblatt` (1 mm)** → `official.json` (crawler, quando validado) → RDW (10 mm).
   - **Tolerâncias de alerta:**
     - `ASTRA vs RDW > 10 mm` (normalmente é só arredondamento aos 10 mm ou variação de suspensão/para-choques).
     - `ASTRA vs crawler > 15 mm` (indica provável geração/versão/mercado diferente — rever antes de substituir).
   - Campos novos que a ASTRA traz: `axleTrack1Mm`, `axleTrack2Mm`, `rearOverhangMm`, `frontalAreaM2`, `wltpElecRangeCityKm`, `torqueNm` (quando `tasStrictVariantMatched: true`), reboque travado/não travado e `euroLevel`.
   - No publicador atual (`server/publishCatalog.ts`): só os 16 registos oficiais recebem dimensões ASTRA (com `ta_and_variant`, escalares ou dentro do intervalo); nos candidatos do crawler as medidas só mudam por `override.fields.dimensions`.
6. **Referências manuais (`data/curation/catalog-overrides.json`):**
   - `override.astraMatch` fixa `typeApprovalBase` + `matchedVariant` (e `method`) quando o matcher automático falha ou escolhe outra variante; exemplos atuais: `toyota-bz4x` (evita o bZ4X Touring) e `cupra-leon` (associa `LEON SPORTSTOURER` a `LEON SP`).
   - O par tem de existir no eDatenblatt; `strictVariant` e `conflicts` são recalculados pelo cruzamento e validados contra o override. A nota (`astraMatch.note` ou `astraNote`) é a única parte manual não recalculada.
   - No relatório público a linha fica marcada `manualReference: true`; `npm run dados:validar` deve terminar com **0 linhas com conflitos**. Se um override deixar de coincidir com a ASTRA (nova versão dos CSVs), a validação falha e obriga a revisão.

---

## 4. Cuidados conhecidos
- **`frontOverhangMm`:** vazio (`null`) na maioria dos `M1` recentes da ASTRA; manter como opcional/ausente sem inventar valores.
- **Intervalos `[min, max]`:** vários campos vêm como intervalo (jantes, suspensões ou variantes de bateria). No comparador 3D, decidir explicitamente se se apresenta o valor mínimo, médio ou um intervalo.
- **Parsing CSV:** `TAS_Automobil.csv` e `TAS_Emission.csv` têm BOM UTF-8 e `\n` dentro de aspas; nunca usar `line.split(';')` simples (usar sempre `server/prepareAstra.mjs`).
- **Mercado suíço vs. português:** alguns nomes comerciais e acabamentos diferem ligeiramente; validar sempre `rowsWithConflicts` e `name_fallback` no relatório.
- **Privacidade:** nunca guardar nem expor `0.10. VehicleIdentificationNumber` ou moradas de fabricante.

---

## 5. Notas legais / atribuição antes de produção
- **ASTRA / FEDRO:** os PDFs oficiais classificam os conjuntos técnicos sem dados pessoais como **OGD** (*Open Government Data*), distintos dos conjuntos **CD** (*Closed Data* / contratuais), mas **não trazem cláusula formal `terms_open` vs. `terms_by`**. Antes de lançar comercialmente com anúncios/parcerias, enviar um email curto a `fahrzeugdaten.analyse@astra.admin.ch` a confirmar reutilização comercial e texto de atribuição para `TAS_Automobil.csv` e `eDatenblatt.csv`.
- **RDW:** manter a regra existente — **nunca mencionar "RDW" na interface pública** (apenas em ficheiros/logs internos).
- **UI:** manter o aviso de *"dados ilustrativos / confirme sempre na fonte oficial"*.
