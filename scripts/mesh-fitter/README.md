# mesh-fitter

Deforma um molde por segmento até coincidir com o perfil de fotografias do veículo.
A segmentação (rembg/ONNX) tenta por omissão a **GPU** (CUDA, com fallback para CPU;
`--cpu` força o CPU); o ajuste no Blender é geometria e corre no CPU.

> **Neste ambiente**: Blender **5.3.0** instalado em
> `C:\Program Files\Blender Foundation\Blender 5.3\blender.exe` — o `run.py`
> descobre-o sozinho (`BLENDER` no ambiente, `blender` no PATH ou `Program Files\Blender
> Foundation\*`). Pipeline completo testado de ponta a ponta (24/12/2026): extração
> CUDA + ajuste Blender no `bmw-ix2` (`run.py` exit 0, `rmsTopoMm` 22,0). O pacote pip
> `bpy` não está instalado e só é preciso para `tests/selftest.py` fora do Blender.

## Instalar (uma vez)

Requer Python 3.11 e, opcionalmente, o Blender (4.5 LTS ou 5.3).

Windows (PowerShell), a partir da raiz do projeto:

```powershell
cd scripts\mesh-fitter
py -3.11 -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
# BLENDER é opcional: o run.py procura em Program Files\Blender Foundation\*
$env:BLENDER = "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe"
```

Linux:

```bash
cd scripts/mesh-fitter
python3.11 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
export BLENDER=/caminho/para/blender
```

Sem Blender instalado: `pip install "bpy==4.5.*"` e não definas `BLENDER`.
O `requirements.txt` inclui `truststore`: `common.enable_system_trust()` usa-o (só neste
processo, se estiver instalado) para que o `urllib` confie no armazém de certificados do
sistema. Sem ele, o Python usa o seu próprio armazém.

### GPU/CUDA vs CPU

A GPU desta máquina (RTX 3060 12 GB, driver 621.40) funciona com o
`onnxruntime-gpu 1.23.2` + wheels `nvidia-*` (cuDNN 9.29) instalados pelo pip, mas com
uma condição: o cuDNN frontend carrega sublivrarias por nome (`cudnn_engines_tensor_ir64_9.dll`)
através do **PATH**, e o `onnxruntime.preload_dlls()` não chega para isso. O
`common.enable_cuda_dll_dirs()` (chamado pelo `Segmenter`) põe as pastas
`site-packages/nvidia/*/bin` no PATH do processo e regista-as com `add_dll_directory`.
Sem isto, a primeira convolução falha com `CUDNN_BACKEND_API_FAILED` e cai para o CPU.

```bash
# Providers disponíveis (tem de aparecer CUDAExecutionProvider)
python -c "import onnxruntime as o; o.preload_dlls(); print(o.get_available_providers())"
```

- `--cpu` (`rank_views.py`, `extract_silhouettes.py`, `run.py`) **força o CPU**;
  sem a flag tenta CUDA e, se não estiver disponível, avisa e usa o CPU.
- Medido nesta máquina (RTX 3060, `isnet-general-use`): **~0,3 s/imagem na GPU** vs
  ~1,5 s no CPU; as máscaras diferem em ~1 px de binarização em 3,7 M (goldens gerados
  com CPU forçado para serem determinísticos).

Na primeira segmentação o rembg descarrega o modelo `isnet-general-use` (cerca de 170 MB)
para `~/.u2net/`. Depois corre localmente.

## Fotografias

O crawler recolhe URLs de imagem para `imageUrls`, mas não descarrega nem identifica a vista.
O extrator usa URLs cujo nome indique `side`/`lateral`, `front`/`frontal` ou `rear`/`traseira`.
Quando o fabricante usa URLs opacos, escolhe a imagem lateral de uma destas formas:

1. `input/<id>/side.jpg`, `front.jpg`, `rear.jpg` (também png ou webp);
2. `--side`, `--front`, `--rear` na linha de comandos;
3. no `veiculos.json`: `"images": { "side": "https://…", "front": "…", "rear": "…" }`.

Para atualizar só fichas textuais a partir da cache local, sem pedir imagens nem abrir o Chrome,
usa `COLLECT_IMAGES=0 BRANDS=BMW LIMIT=1 npm run dados`. Sem esta opção, as imagens continuam a
ser recolhidas nas páginas que ainda não as têm em cache.

Só a lateral é obrigatória. Usa vistas o mais ortogonais possível (imagens de "dimensões" ou
do configurador). Fotografias a 3/4 são rejeitadas quando a proporção se desvia mais de 8%.

## Executar

Os moldes já vêm gerados. O `veiculos.json` tem de ter o veículo (`npm run dados`); o `<id>` é o campo `id`.

```bash
python run.py <id>                    # segmenta (GPU), ajusta, exporta e grava modelUrl
python run.py <id> --nose right       # se a deteção da frente falhar
python run.py <id> --model birefnet-general   # recorte mais fino, mais pesado
python run.py <id> --cpu              # força a segmentação no CPU
python run.py --all                   # todos os que têm fotografias
```

Passos separados:

```bash
python extract_silhouettes.py <id>
blender --background --python fit_template_blender.py -- <id>
blender --background --python create_base_templates.py            # reexporta os .glb dos moldes
blender --background --python create_base_templates.py -- --force # regenera e APAGA edições
python tests/selftest.py              # precisa de bpy (pip); não faz parte dos goldens
```

### Goldens (sem rede, sem rembg, sem Blender)

A partir da raiz do projeto:

```powershell
scripts\mesh-fitter\.venv\Scripts\python.exe -m unittest discover -s scripts\mesh-fitter\tests -p "test_*.py" -v
```

ou, dentro de `scripts\mesh-fitter`:

```powershell
.\.venv\Scripts\python.exe -m unittest discover -s tests -p "test_*.py" -v
```

São **8 testes** (`tests/test_golden.py`) sobre `tests/golden/`: `judge` e `unique_urls`
(10 máscaras + diagnóstico do `bmw-ix3`), `aspect_error`/`analyse_side`/`analyse_end`
(perfil lateral e frente/traseira) e `flatten_alpha`. Ver
[`../../tests/golden/README.md`](../../tests/golden/README.md).

Depois de cada carro vê `work/<id>/side_mask.png` e `work/<id>/report.json`.
`p95TopoMm` mede a diferença entre o perfil da máscara e o do modelo; não deteta uma máscara errada.

## Esculpir moldes

Edita `templates/<Carroçaria>.blend` e volta a correr `create_base_templates.py` (sem `--force`)
para atualizar o `.glb` usado pela aplicação. Regras:

- uma só malha de carroçaria, com transformações aplicadas, frente em **-Y** e chão em Z = 0;
- quatro objetos `Wheel_FL`, `Wheel_FR`, `Wheel_RL`, `Wheel_RR`, com a origem no eixo;
- materiais `BodyPaint`, `Glass`, `Lights`, `Lights_Rear`, `Trim`, `Wheels`, `Wheels_Rim`;
- o `.glb` não guarda o Lattice: a fonte é o `.blend`. Se mudares o tamanho da malha, apaga o
  objeto `BodyCage` e o modificador; o ajuste cria outro.

## Limites

- A lateral define o perfil superior, os balanços e a altura ao solo. A frente e a traseira só
  ajustam a largura acima das rodas.
- Vidros, óticas, grelha e vincos são os do molde: não são reconstruídos a partir das fotografias.
- O diâmetro das rodas é o do molde.
- Antes de publicares os modelos, confirma que podes usar as fotografias dos fabricantes.

## Obter as fotografias

Diagnostica a recolha de um veículo, sem alterar o catálogo (a partir da raiz do projeto):

```powershell
Remove-Item Env:CI -ErrorAction SilentlyContinue
npm run diagnosticar -- bmw-ix3
```

O relatório fica em `.cache/diagnose/<id>.json`. Classifica as imagens pela silhueta
(sem relatório de diagnóstico, usa as `imageUrls` de `public/data/veiculos.json`;
`--cpu` força o CPU):

```powershell
cd scripts\mesh-fitter
python rank_views.py bmw-ix3
# ver work\bmw-ix3\candidatas.png
```

O `rank_views.py` achata as imagens com alfa (`flatten_alpha`: >5 % de pixels com alfa
<128 → compõe sobre branco) antes de segmentar, para a sombra do chão dos WebP do
configurador não entrar na máscara. Resultados reais:

- `bmw-ix3`: 149 candidatas no diagnóstico → 78 URLs únicas → 77 classificadas
  (15 laterais, 4 frente/trás, 58 rejeitadas);
- `bmw-ix2`: 95 candidatas → 72 URLs → 67 classificadas (15 laterais — melhor #053 a
  −2,2 % —, 0 frente/trás, 52 rejeitadas; 4 descarregamentos 403 + 1 imagem ilegível).

Confirma visualmente que a candidata é um perfil puro. Depois corre só a extração e inspeciona a máscara antes de ajustar a malha:

```powershell
python extract_silhouettes.py bmw-ix3 --side "<url>"
# ver work\bmw-ix3\side_mask.png; só se estiver correta:
python run.py bmw-ix3 --side "<url>"
```

### Recolha diária e imagens

`npm run recolher` (na raiz) corre o pipeline completo; para imagens usa
`rank_views.py` (até `--images-limit=3` veículos/execução, `--images-timeout-min=20`,
`--images-force` para repetir) e, opcionalmente:

- `--diagnose`: corre `diagnoseLive.ts <id>` antes (precisa de Chrome);
- `--extract`: extrai a silhueta da melhor lateral (sem `--fit`, não precisa de Blender);
- `--fit`: corre `run.py` (usa o Blender detetado automaticamente);
- `--cpu`: força a segmentação no CPU (por omissão tenta CUDA).

Ver [`../../docs/vehicle-data.md`](../../docs/vehicle-data.md#recolha-diária-npm-run-recolher).
