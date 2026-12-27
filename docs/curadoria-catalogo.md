# Curadoria do catálogo público

Guia da camada de decisões manuais do catálogo público do **AXIS // 3D**.

- **Fonte única de curadoria:** `data/curation/catalog-overrides.json`.
- **Fontes em bruto (só-leitura):** `data/sources/official.json`, `data/sources/veiculos.json`, `data/sources/rdw.json` e `.cache/astra/prepared/*.json`.
- **Gerados (nunca editar à mão):** `public/data/veiculos-abertos.json`, `data/sources/merged-local.json`, `data/sources/astra-cross-report-public.json`, `data/sources/astra-variants-index.json`, `data/sources/validation-report.json` e `docs/estado-dados.md`.

Estado atual resumido: ver [`docs/estado-dados.md`](estado-dados.md) (gerado por `npm run dados:validar`).
Donos de cada campo e regras de cruzamento: [`docs/propriedade-dados.md`](propriedade-dados.md).
Golden de proveniência: [`data/curation/golden-set.json`](../data/curation/golden-set.json).

---

## 1. Pipeline

```text
data/sources/official.json  ─┐
data/sources/veiculos.json  ─┤   npm run dados:publicar
data/sources/rdw.json       ─┼─► server/publishCatalog.ts ─► public/data/veiculos-abertos.json
data/curation/catalog-overrides.json ─┤                         data/sources/merged-local.json
.cache/astra/prepared/*.json ─────────┘                         data/sources/astra-cross-report-public.json
                                                                data/sources/astra-variants-index.json
                                                                        │
                                                                        ▼
                                                          npm run dados:validar
                                                          server/validateCatalog.ts
                                                          → data/sources/validation-report.json
                                                          → docs/estado-dados.md
```

Comandos:

```bash
npm run dados:publicar          # público: crawler sem URL; local: URL só para verificação
npm run dados:validar           # valida e regenera validation-report.json + docs/estado-dados.md
npm run dados:validar -- --check  # só valida (não escreve ficheiros)
npm test                        # inclui tests/publicCatalog.test.ts (invariantes do catálogo real)
```

`npm run dados:validar` sai com código `1` se houver **erros**; avisos não bloqueiam.

Os ficheiros em `data/sources/` e `.cache/astra/` são lidos em modo só-leitura. Não editar `veiculos.json`, `official.json` nem `rdw.json` à mão, e não usar os antigos scripts ad-hoc de `.cache/` para alterar o público: qualquer correção vive em `catalog-overrides.json` e é reproduzível.

---

## 2. Regras de publicação

1. **Ordem do catálogo:** os 16 registos oficiais (ordem de `official.json`) seguidos dos candidatos do crawler (ordem de `veiculos.json`).
2. **Oficiais (`official.json`):** passam por `mergeVehicleRecord` com a base aberta (enriquecimento de peso, portas, lugares, velocidade máxima e aprovação). A autonomia/consumo WLTP **não** é preenchida pela base aberta: se a página não traz um escalar único, o campo fica `null`. Recebem dimensões ASTRA eDatenblatt (1 mm) apenas quando o match é `ta_and_variant`:
   - valor escalar ASTRA → substitui e marca `verification.* = "verified"`;
   - intervalo `[min, max]` ASTRA → mantém o valor atual se estiver dentro do intervalo e marca `verified`; se ficar fora fica `to_confirm` (e o relatório assinala conflito);
   - `ta_only`, `name_fallback` e `unmatched` **não** alteram dimensões;
   - a chave `estimated` perde a dimensão quando passa a verificada.
3. **Crawler (`veiculos.json`):** só entram candidatos com as quatro medidas reais (comprimento, largura, altura e entre-eixos), que não sejam o placeholder `4050/1800/1450/2430`, não estejam marcados `junkCandidate` e não tenham `lengthMm`/`widthMm`/`heightMm` em `estimated`. Campos internos (`imageUrls`, `dimensionStatus`, `junkCandidate`, `versionConflict`) nunca passam ao público. As dimensões só mudam por override da curadoria.
3b. **Catálogo público vs local:** o público só inclui candidatos crawler elegíveis, sem `sourceUrl`. A identidade (`model`, `powerHp`, `fuelType`, `bodyStyle`, dimensões) copia a entrada local já curada. Specs extra só saem se a corroboração bater e a página não der só um intervalo WLTP.
4. **Nomes:** `brand` e `model` ficam em MAIÚSCULAS, com o nome de loja em PT; a nomenclatura ASTRA fica apenas em `astraMatch` (metadados internos).
5. **Sem preços:** `priceEur` é forçado a `null` em todas as entradas públicas. A recolha em bruto mantém-se intacta em `data/sources/`; `data/sources/precos-referencia.json` não é publicado.
6. **`dataConfidence`** é sempre derivado de `astraMatch` (nunca escrito à mão):

| `astraMatch.method` | Condição | `dataConfidence` |
| --- | --- | --- |
| qualquer | `conflicts > 0` | `needs_review` |
| `ta_and_variant` | sem conflitos | `high` |
| `ta_only` | sem conflitos | `medium` |
| `name_fallback` | `strictVariant: true` | `medium` |
| `name_fallback` | `strictVariant: false` | `low` |
| `unmatched` | — | `unverified` |

`astraMatch.strictVariant` corresponde a `tasStrictVariantMatched` (existência de variante TAS estrita com o mesmo `typeApprovalBase` + `variant` + motorização), não à exatidão do eDatenblatt.

7. **Relatório ASTRA (`data/sources/astra-cross-report-public.json`):** é produzido por `runCrossCheck` sobre o catálogo já curado. As referências manuais `override.astraMatch` entram como `manualMatches` (quando `typeApprovalBase` + `matchedVariant` existem no eDatenblatt): a linha fica com `manualReference: true` e o `astraMatch` do catálogo é derivado dessa mesma linha. Assim, catálogo e relatório partilham a mesma correspondência e os conflitos são medidos contra os valores finais.

---

## 3. `catalog-overrides.json`

```json
{
  "schemaVersion": 1,
  "description": "…",
  "updatedAt": "2026-12-26",
  "notes": ["…"],
  "exclusions": [ … ],
  "overrides": { "<id>": { … } }
}
```

### 3.1 Exclusões (`exclusions[]`)

| Campo | Obrigatório | Descrição |
| --- | --- | --- |
| `id` | sim | id da entrada no crawler em bruto |
| `category` | sim | `non_vehicle_page`, `invalid_name`, `duplicate_entry` ou `unverified_dims` |
| `reason` | sim | motivo legível (aparece em `docs/estado-dados.md`) |
| `evidence` | sim | prova objetiva (nome extraído, URL, medidas duplicadas) |
| `sourceUrl` | não | URL http(s) onde a entrada foi recolhida |

Regras: o `id` tem de existir em `veiculos.json`, não pode ser um id oficial, não pode estar repetido e não pode aparecer no catálogo final. Exemplo real:

```json
{
  "id": "mini-design",
  "category": "non_vehicle_page",
  "reason": "Página institucional de design (John Cooper Works), não é um modelo.",
  "sourceUrl": "https://www.mini.pt/pt_PT/home/gama/john-cooper-works/design.html",
  "evidence": "Nome extraído 'MINI DESIGN'; URL /design.html."
}
```

### 3.2 Overrides por id (`overrides`)

| Campo | Obrigatório | Descrição |
| --- | --- | --- |
| `source` | sim | origem da decisão (ASTRA/FEDRO, ficha de loja, etc.) |
| `reason` | sim | justificação |
| `confidence` | sim | `high`, `medium` ou `low` (confiança da decisão manual) |
| `fields` | não | campos a substituir no registo publicado |
| `astraMatch` | não | referência ASTRA manual completa (ver 3.3) |
| `astraNote` | não | nota anexada à referência ASTRA (automática ou manual) |

`fields` aceita qualquer campo do catálogo público **exceto** `id`, `priceEur`, `astraMatch`, `dataConfidence`, `source`, `sourceUrl` e `updatedAt`. `dimensions` e `verification` fazem merge parcial:

```json
"cupra-terramar": {
  "source": "ASTRA eDatenblatt (e9*2018/858*04014, variante XDXDBX0)",
  "reason": "Medidas alinhadas à variante ASTRA TERRAMAR (a ficha da loja não batia no entre-eixos).",
  "confidence": "high",
  "fields": {
    "dimensions": { "lengthMm": 4519, "widthMm": 1869, "heightMm": 1586, "wheelbaseMm": 2676 }
  },
  "astraNote": "Dims alinhadas à variante ASTRA TERRAMAR (XDXDBX0)."
}
```

Outros usos reais:

- **Anular potência errada:** `"fields": { "powerHp": null, "powerNote": "valor 30hp removido (errado)…" }` (`smart-1`, `smart-3`, `smart-5`).
- **Largura com espelhos separada:** `"fields": { "dimensions": { "widthMm": 1955 }, "widthWithMirrorsMm": 2163 }` (`alfa-romeo-stelvio-quadrifoglio`).
- **Nota sem alterar a correspondência:** `"astraNote": "…"` (`xpeng-g9`, `toyota-proace*`, `bmw-xm`, etc.).
- **Nome de loja + dimensões da versão:** `"fields": { "model": "LEON SPORTSTOURER", "version": "Sportstourer", "dimensions": { … } }` (`cupra-leon`).

Nunca colocar valores inventados em `fields`: só valores confirmados na fonte indicada em `source`.

### 3.3 Referência ASTRA manual (`override.astraMatch`)

Usar quando o matcher automático escolhe a variante errada ou não encontra correspondência (ex.: `toyota-bz4x` — o matcher escolhia o bZ4X Touring; `cupra-leon` — o matcher não associava `SPORTSTOURER` a `LEON SP`):

```json
"toyota-bz4x": {
  "source": "ASTRA eDatenblatt (e6*2018/858*00144, variante XEAM10(W)) + ficha Toyota PT",
  "reason": "O matcher automático escolhe o bZ4X Touring (mais recente); as medidas 4690 mm confirmam o bZ4X.",
  "confidence": "high",
  "fields": { "versionNote": "catalog matches bZ4X (4690mm), not bZ4X Touring (4830mm)" },
  "astraMatch": {
    "method": "name_fallback",
    "typeApprovalBase": "e6*2018/858*00144",
    "matchedName": "BZ4X",
    "matchedVariant": "XEAM10(W)",
    "strictVariant": false,
    "conflicts": 0,
    "note": "non-Touring; catalog dims match 4690mm"
  }
}
```

- `typeApprovalBase` é o valor já normalizado do eDatenblatt (sem `*NN` final) e `matchedVariant` a variante exata; o par tem de existir em `.cache/astra/prepared/edatenblatt-m1.json`.
- `method` não pode ser `unmatched` num override.
- `strictVariant` e `conflicts` são recalculados pelo cruzamento (TAS estrita e deltas ASTRA vs RDW/oficial); o override tem de coincidir com o resultado. Se a ASTRA mudar e o valor deixar de bater, `npm run dados:validar` acusa erro e obriga a rever.
- A nota pode ficar em `astraMatch.note` (quando há referência manual) ou em `astraNote` (para referências automáticas); a nota é a única parte do override que não é recalculada.

---

## 4. O que `npm run dados:validar` verifica

### Erros (bloqueiam)

- **Estrutura:** ficheiros presentes; o público e o local partilham ids elegíveis, mas o público não leva `sourceUrl` e a identidade pública tem de coincidir com a local curada; ids únicos e válidos (`[a-z0-9-]`); apenas campos conhecidos (sem chaves de preço extra, `imageUrls`, `vin`); campos obrigatórios presentes.
- **Nomes:** `brand`/`model` em MAIÚSCULAS, sem espaços nas pontas, únicos; sem nomes de páginas institucionais (`MODELOS`, `COMPARAR`, `VERSÕES`, `DESEMPENHO`, `EXPERIÊNCIA`, `HERANÇA`, `BLACKYARD`, `SIMULAR`, `PREÇOS`).
- **Sem preços:** `priceEur === null` em todas as entradas.
- **Rastreabilidade:** entradas não oficiais têm de existir em `veiculos.json` como candidatos elegíveis (medidas reais, sem `junkCandidate`, sem placeholder); todos os ids oficiais e todos os candidatos não excluídos têm de estar no catálogo.
- **Enums e limites:** `year` inteiro 1990–2030; `fuelType` ∈ `EV/PHEV/HEV/Petrol/Diesel`; `bodyStyle` ∈ `Sedan/SUV/Hatchback/Estate/Coupe`; `doors`/`seats` inteiros 1–9; `typeApproval` `e<n>*…` ou `null`; limites dos numéricos opcionais (potência 20–2500 cv, peso 500–4500 kg, `emptyKg` 400–4500, `maxPermissibleKg` 600–6000, autonomia 50–1500 km, consumo 0,5–100, etc.); coerência `emptyKg ≤ weightKg ≤ maxPermissibleKg`.
- **Dimensões:** as quatro presentes, finitas e positivas; limites 2500–6500 / 1300–2300 / 1000–2600 / 1400–4500 mm; `wheelbase < length`; `width ≤ length`; volume ≥ 5e9 mm³; nunca o placeholder `4050/1800/1450/2430`; `lengthMm`/`widthMm`/`heightMm` não podem estar em `estimated` (`wheelbaseMm` pode).
- **Verificação e ASTRA:** chaves de `verification` só dimensões e valores `verified`/`to_confirm`; `astraMatch` bem formado (`conflicts ≥ 0`, `unmatched` com 0 conflitos); `dataConfidence` igual ao derivado; `astraMatch` do catálogo igual ao derivado da linha do relatório + nota da curadoria; `override.astraMatch` igual ao derivado (incluindo `strictVariant`/`conflicts`) e com `manualReference: true` na linha; entradas `ta_and_variant` com dimensões estritamente iguais ao valor ASTRA ou dentro do intervalo.
- **Relatório ASTRA:** uma linha por id do catálogo ∪ RDW (e vice-versa); ids únicos; conflitos só com Δ > 10 mm (`astra_vs_rdw`) ou > 15 mm (`astra_vs_official`); `summary` igual ao recalculado; `generatedAt` válido.
- **Curadoria:** exclusões com campos obrigatórios, categoria válida, id existente no crawler, nunca oficial e ausente do catálogo; overrides só para ids existentes no catálogo, com `source`/`reason`/`confidence` e `fields` permitidos.
- **Privacidade e termos:** sem emails, sem menção a `rdw` (palavra isolada, sem distinção de maiúsculas), sem `open_homologation`, sem VIN.

### Avisos (não bloqueiam)

- Medidas iguais em ≥ 3 entradas (sinal de dados copiados; ex.: grupo BMW i5/Série 5 e grupo MINI com medidas do Aceman).
- Contagens de `dataConfidence` (`unverified`, `low`, `needs_review`).
- Anos e combustíveis estimados.
- Deltas > 10 mm entre catálogo e RDW (arredondamento aos 10 mm; ex.: `toyota-yaris` 3940 vs 3960 mm).
- Especificações em falta (`null`) por campo.

`data/sources/validation-report.json` é a validação do crawler em bruto (`veiculos.json`): `junkName`, `defaultDims`, `dupIds`, `dupName`, `badDims`, `missingBrand`, `badYear`, `inconsistent` — informativo para a recolha, não bloqueia o público.

---

## 5. Estado em 2026-12-27

- Catálogo público: **94 carros** = 16 oficiais + 77 crawler + 1 adição (`bmw-ix3-50-xdrive`); **19 exclusões**; **93 overrides**.
- Confiança: `high=15`, `medium=10`, `low=11`, `needs_review=0`, `unverified=58`.
- Relatório ASTRA: `ta_and_variant=15`, `ta_only=1`, `name_fallback=20`, `unmatched=58`, `tasStrictVariantMatched=12`, **0 linhas com conflitos**.
- Referências manuais: `bmw-i7`, `bmw-ix3`, `cupra-leon`, `mini-aceman`, `mini-cooper-3-portas`, `mini-cooper-5-portas`, `mini-cooper-cabrio`, `mini-cooper-eletrico`, `toyota-bz4x`.
- MINI Cooper 3/5 portas, Cabrio e Elétrico já têm medidas próprias; o Clubman continua excluído.
- RDW interno: 16 correspondências por id; único delta > 10 mm é `toyota-yaris.lengthMm` (3940 vs 3960).
- Crawler em bruto: 814 entradas, 65 `junkCandidate`.
- WLTP em intervalo oficial (iX3 40, iX3 50, i7 60) fica sem escalar até haver um valor único da variante.

---

## 6. P1/P2 (pendente)

- Completar specs em falta só com versão confirmada (peso, binário, bateria, mala, portas/lugares, velocidade, autonomia/consumo).
- Arquivar texto oficial em falta dos 11 oficiais sem cache (`golden-set.json`).
- Confirmar motorização/versão ambígua (Proace EV vs diesel, Mirai FCEV, páginas BMW com URL ≠ ficha).
- Decidir/implementar `identityStatus` / `dimsStatus` / `specStatus` com regras determinísticas.
- Confirmar fichas oficiais ainda sem texto arquivado (Polestar 3) antes de voltar a publicar autonomia/consumo.

---

## 7. Ficheiros

| Ficheiro | Papel |
| --- | --- |
| `data/curation/catalog-overrides.json` | exclusões + overrides manuais (única fonte de curadoria) |
| `server/publishCatalog.ts` | publica catálogo, `merged-local`, relatório ASTRA e índice de variantes |
| `server/validateCatalog.ts` | validação automática + `validation-report.json` + `docs/estado-dados.md` |
| `server/crossCheckAstra.ts` | cruzamento ASTRA/RDW/catálogo (reutilizado pelo publicador) |
| `tests/publicCatalog.test.ts` | testes das funções puras + invariantes do catálogo real |
| `docs/estado-dados.md` | estado gerado (não editar à mão) |
| `docs/cruzamento-astra.md` | regras de correspondência ASTRA/RDW |
| `docs/propriedade-dados.md` | dono de cada campo e cruzamentos permitidos |
| `data/curation/golden-set.json` | proveniência do golden local e lacunas de arquivo |
