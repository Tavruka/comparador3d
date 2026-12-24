# Golden sets de validação

Conjuntos fixos de dados **reais** para detetar regressões sem rede, sem browser,
sem rembg e sem Blender. Cobrem o extrator de fichas (`parseSpecs`) e o pipeline
de imagens do `mesh-fitter` (`rank_views` e `extract_silhouettes`).

```
tests/golden/
├── specs/            7 páginas reais arquivadas + manifest.json (URL, data, bytes, sha256, expected)
├── views/            10 máscaras binárias + manifest.json + cópia do relatório de diagnóstico
├── silhouettes/      máscara lateral limpa, máscaras frente/traseira, expected.json, profiles.json
└── tools/            geradores (só precisam de correr se as fontes/fixtures mudarem)
```

Tamanho total: ~0,2 MB. Tudo em UTF-8 e PNG sem perdas; nada disto vem da rede em tempo de teste.

## Correr

```bash
# TypeScript (inclui specs): 66 testes, dos quais 8 golden de fichas
npm test

# Python (views + silhouettes + flatten_alpha): 8 testes
cd scripts/mesh-fitter
.venv\Scripts\python.exe -m unittest discover -s tests -p "test_*.py" -v
```

`scripts/mesh-fitter/tests/selftest.py` é outro teste (sintético) e precisa de `bpy`/Blender; não faz parte
destes golden sets.

## 1. `specs/` — extrator de fichas (`parseSpecs`)

Fonte: `.cache/vehicle-text/<hash>.txt` (texto integral arquivado pelo crawler em 23/12/2026),
o mesmo que `.cache/text-analysis.json` referencia. O `manifest.json` guarda o URL, a data
de arquivo, o tamanho, o SHA-256 e o resultado esperado de `parseSpecs` (`specs` + `warnings`).
O teste `tests/goldenSpecs.test.ts` confirma primeiro o hash (a fixture não mudou) e depois
compara o resultado atual com o esperado.

| Slug | Bytes | Origem |
|---|---:|---|
| `bmw-ix3` | 9049 | https://www.bmw.pt/pt/all-models/x-series/ix3/bmw-ix3.html |
| `bmw-ix2` | 8785 | https://www.bmw.pt/pt/all-models/bmw-i/ix2/bmw-ix2-visao-geral.html |
| `bmw-i7` | 8488 | https://www.bmw.pt/pt/all-models/serie-7/berlina/bmw-i7-berlina.html |
| `smart-hashtag-three` | 28173 | https://pt.smart.com/pt/models/hashtag-three |
| `bmw-i4-gran-coupe` | 8508 | https://www.bmw.pt/pt/all-models/bmw-i/i4/bmw-i4-gran-coupe.html |
| `mercedes-cla-electric` | 7837 | https://www.mercedes-benz.pt/passengercars/models/saloon/cla-electric/overview.html |
| `mercedes-cla` | 7305 | https://www.mercedes-benz.pt/passengercars/models/saloon/cla/overview.html |

O que fica protegido:

- medidas em mm, potência, autonomia, bateria, consumo, carregamento, peso bruto e CO₂ dos BMW;
- **ruído real**: o Smart #3 e o CLA elétrico têm várias potências/preços na página →
  `potencias_cv`, `precos_eur` e avisos; o CLA tem listas de equipamento com ruído de navegação
  (cabeçalhos, rodapé, JSON) que não podem desaparecer silenciosamente.

> Os testes fixam o comportamento **atual** do `parseSpecs` (incluindo as listas de
> `equipamento` ruidosas do site Mercedes). Quando o extrator melhorar de propósito,
> regenera-se o manifesto com o gerador e revê-se o diff.

Regenerar (precisa de `.cache/text-analysis.json` e `.cache/vehicle-text/`):

```bash
npx tsx tests/golden/tools/build_specs_golden.mts
```

## 2. `views/` — classificador de vistas (`rank_views.judge`)

Veículo: `bmw-ix3` (dimensões 4782 × 1895 × 1635 mm, entre-eixos 2897 mm).
`bmw-ix3-diagnose.json` é a cópia do relatório `.cache/diagnose/bmw-ix3.json`:
149 candidatas (10 com pista `front`, 6 `rear`, 133 `unknown`) → `unique_urls` = 78 URLs →
77 imagens classificadas (uma falhou o descarregamento) em `work/bmw-ix3/candidatas.json`.

As máscaras `views/bmw-ix3/NNN.mask.png` são binárias (0/255), obtidas com
`alpha >= 128` do rembg `isnet-general-use` (CPU) sobre a imagem achatada. Com a máscara
binária, `judge(mask, dims)` reproduz exatamente vista, desvio e motivo guardados:

| # | Vista | Desvio | Motivo |
|---|---|---:|---|
| 012 | lateral | −4,34 % | proporção e rodas certas |
| 059 | lateral | −4,51 % | proporção e rodas certas |
| 015 | lateral | −4,21 % | proporção e rodas certas |
| 001 | frente/trás | −54,93 % | simetria 0.99 |
| 034 | frente/trás | −59,12 % | simetria 0.98 |
| 049 | rejeitada | +1,50 % | rodas não batem certo |
| 054 | rejeitada | −8,56 % | proporção errada |
| 002 | rejeitada | −26,33 % | proporção errada |
| 007 | rejeitada | — | toca na margem |
| 017 | rejeitada | — | sem veículo |

Cobre as três classes (`lateral`, `frente/trás`, `-`) e todos os motivos de rejeição.
O teste confirma também que `unique_urls` continua a dar 78 a partir do diagnóstico arquivado.

Regenerar (precisa de `.cache/diagnose/bmw-ix3.json`, de `scripts/mesh-fitter/work/bmw-ix3/`
e do modelo rembg em `~/.u2net/`; corre no CPU):

```powershell
scripts\mesh-fitter\.venv\Scripts\python.exe tests\golden\tools\build_views_golden.py
```

O gerador imprime `confere=True/False` por candidata e as diferenças face a `profiles.json`.
Na última execução (24/12/2026) todas as 10 deram `confere=True` e as diferenças de perfil foram 0.

## 3. `silhouettes/` — perfis (`extract_silhouettes`)

| Ficheiro | Conteúdo |
|---|---|
| `bmw-ix3-side-clean.png` | máscara lateral limpa (`clean_mask`) da candidata #012, 5 KB |
| `bmw-ix3-front.png`, `bmw-ix3-rear.png` | máscaras normalizadas de frente/traseira (800 × 927), do trabalho de `bmw-ix3` |
| `expected.json` | resultado esperado de `aspect_error`, `analyse_side` e `analyse_end` |
| `bmw-ix3-profiles.json` | cópia do `work/bmw-ix3/profiles.json` como referência de produção |

Valores esperados (lado direito / `nose`: `right`):

- `aspect_error("side")` = **−0,0434073** (dentro da porta `[−0,08, 0,08]`);
- eixos: `rear_u = 0,193942`, `front_u = 0,831705`; `clearance = 0,127049`; `warnings = []`;
- perfis `u`, `top`, `bottom` iguais aos de produção (tolerância 1e-9);
- frente/traseira: `analyse_end` reproduz `v` (51 pontos) e `half`; a média dos dois `half`
  difere do `profiles.width` de produção em 0,0018 (< 0,01).

O teste `FlattenAlpha` valida ainda o caso do configurador: uma imagem com >5 % de pixels
com alfa <128 é composta sobre branco (`RGB`); uma imagem opaca fica como está. Foi este
bug (alfa com sombra do chão nos WebP do configurador) que fazia os eixos falharem.

Estes testes usam as funções puras de `numpy`/`PIL` de `extract_silhouettes.py`; não
precisam de rembg nem de Blender.

## Proveniência, licenças e limites

- **Fichas**: páginas públicas dos fabricantes em Portugal (BMW, Smart, Mercedes-Benz),
  arquivadas localmente pelo crawler em 23/12/2026. Uso interno de validação; não publicar.
- **Imagens**: só se guardam máscaras binárias e perfis derivados de fotografias do
  configurador BMW; as imagens originais não são copiadas para `tests/golden/`.
  Confirma as condições de utilização antes de publicar modelos gerados a partir delas.
- **Limite conhecido**: os goldens garantem que o código reproduz decisões já tomadas,
  não que estas sejam a verdade absoluta (ex.: o melhor lateral é uma escolha que deve
  ser confirmada visualmente em `work/bmw-ix3/candidatas.png`). Um golden de fotografia
  ortogonal oficial e licenciada para a malha 3D fica para quando existirem essas fontes.
- Blender/`bpy` não está instalado neste ambiente; `tests/selftest.py` e o ajuste de malha
  não fazem parte destes goldens (ver `scripts/mesh-fitter/README.md`).
