# AXIS // 3D — plataforma

Plataforma de comparação de carros à escala real: **Início**, **Explorar Catálogo**,
**Comparador 3D com Consultor IA**, **Rankings**, **Pesquisa rápida** (`Ctrl/⌘ + K`) e
**Minha Garagem**. Só entram carros reais vendidos em Portugal. No 3D cada carro é uma
**silhueta paramétrica genérica** (sem réplicas, fotos ou logótipos de marcas). A app lê
por omissão `public/data/veiculos-abertos.json` (dados abertos CC0, marcas sem autorização)
e junta-lhe os 15 presets locais e 1 demo (ver `docs/arquitetura-fontes.md`).

Este documento descreve a arquitetura da aplicação, as regras, a validação feita e o
estado real dos dados. A camada de dados e a recolha diária estão em
[`vehicle-data.md`](vehicle-data.md); o pipeline de imagens/malha em
[`../scripts/mesh-fitter/README.md`](../scripts/mesh-fitter/README.md); os golden sets em
[`../tests/golden/README.md`](../tests/golden/README.md).

## Identidade e estilo

- **Nome e tagline**: `BRAND_CONFIG` em `src/config/brand.ts` (`AXIS // 3D`,
  `Spatial Automotive Studio`). As cores de marca só existem aí:
  - Veículo A: azul-ardósia `#6f9bd1` → `--accent-a`;
  - Veículo B: areia `#e0a15a` → `--accent-b`.
- `src/main.tsx` publica `--accent-a`/`--accent-b` no `:root`; o CSS usa
  `var(--accent-a)`/`var(--accent-b)` (classes `.border-a` e `.border-b-accent`) e o
  Tailwind usa as utilities normais. Não há cores de marca duplicadas nos componentes.
- Tema **Obsidian**: fundo `#09090b`/`#05060a`, painéis `glass` (zinc translúcido com
  `backdrop-blur`), texto claro. Sem bounding boxes 3D.
- **Fontes** (pacotes `@fontsource`, servidas localmente, sem pedidos externos):
  Space Grotesk (títulos, `font-title`), Inter (texto, `font-sans`), JetBrains Mono
  (números, `.num`) e Instrument Serif (apenas `.title` do comparador).
- `index.html`: `lang="pt-PT"`, `theme-color #09090b`, descrição, título
  `AXIS // 3D — Spatial Automotive Studio` e favicon `public/favicon.svg`.
- Classes próprias em `@layer components` (`src/index.css`): `.glass`, `.field`, `.btn`,
  `.icon`, `.num`, `.border-a`, `.border-b-accent`, `.title`, `.cota`, `.modal`… para que
  as utilities do Tailwind (`@layer utilities`) possam sempre ganhar.
- `prefers-reduced-motion` desliga transições e animações.

## Mapa de código

```
src/
├── config/brand.ts            BRAND_CONFIG (nome, tagline, accentA, accentB)
├── lib/
│   ├── axisRules.ts           regras puras (sem runtime) testáveis com node --test
│   ├── axis.ts                reexporta/completa: realCars, load, ACCENT, nomes, fmt
│   └── theme.ts               atmosferas e tipo Slot ('A' | 'B')
├── views/
│   ├── HomeView.tsx           hero + seletores A/B + "Iniciar Duelo 3D" + 3 duelos
│   ├── CatalogView.tsx        filtros, grelha md:grid-cols-3, favorito, ações, dock
│   ├── RankingsView.tsx       3 separadores (tablist/tab/tabpanel) + teclado
│   └── ComparatorView.tsx     comparador 3D existente (lazy) + HUD, Dock, Consultor IA
├── components/
│   ├── BrandLogo.tsx          logótipo AXIS // 3D (SVG inline, usa BRAND_CONFIG)
│   ├── Picker.tsx             Spotlight (Ctrl/⌘+K): pesquisa e escolha em A ou B
│   └── hud/…                  Dock, ChatAssistant, SpecsDrawer, SearchModal, etc.
├── hooks/
│   ├── useCatalog.ts          catálogo (builtIn + presets + recolhidos + importados) + ready
│   ├── useFocusTrap.ts        foco preso em diálogos (Spotlight e Garagem)
│   └── useCarFiles.ts         .glb locais e orientação (IndexedDB)
├── data/
│   ├── cars.ts                carros fictícios de origem (filtrados de realCars)
│   └── showcase.ts            fichas demo da montra (CLA 250+ EQ e i4 eDrive40)
└── App.tsx                    estado, URL, atalhos, garagem, navegação
tests/
├── axisRules.test.ts          14 testes das regras puras
└── goldenSpecs.test.ts        8 testes do golden de fichas reais (tests/golden/specs)
```

## Regras (`src/lib/axisRules.ts`)

Funções puras importadas por `axis.ts` e pela UI; não têm dependências de runtime,
por isso `node --test` corre `tests/axisRules.test.ts` diretamente.

| Função | Regra |
|---|---|
| `foldText` | minúsculas e sem acentos (`"Citroën"` → `"citroen"`), para pesquisas tolerantes |
| `displayName` | `marca + modelo` com espaços normalizados |
| `fuelOf` | normaliza `motorizacao` em `Elétrico`, `Híbrido` ou `Combustão` (vazio → `undefined`) |
| `rangeOf` | só devolve valor de `autonomia_ou_consumo` quando `tipo === 'autonomia'` |
| `dedupeCars` | remove os IDs fictícios; agrupa por nome normalizado; **ficha real ganha sempre a uma demo**; entre iguais fica a com mais campos úteis (preço, potência, autonomia, `modelUrl`) e, a empatar, a primeira |
| `applyPick` | `id` vazio limpa o slot; escolher num slot o carro que está no **outro** troca-os (nunca A = B); senão coloca |
| `resolvePick` | ID inexistente mas que é duplicado escondido de um carro público (ex.: `demo-bmw-i4-edrive40` → `preset-bmw-i4-2024`) devolve o ID público |
| `prunePicks` | corrige IDs vindos do URL, remove inválidos e, se A = B, remove B |
| `resolvePair` | par mostrado no comparador: usa o que está em `picks`; se faltar, prefere o duelo da montra (CLA 250+ vs i4 eDrive40) e nunca devolve A = B |
| `parseQuery` / `buildQuery` | URL canónico: `view` só aparece fora de `home`; sem `view`, ter `a`/`b` implica `compare`; parâmetros desconhecidos são ignorados |

Exemplos verificados no browser (ver “Validação”):

| Entrada | URL final |
|---|---|
| `/?view=compare&a=demo-mercedes-cla-250-eq&b=demo-bmw-i4-edrive40&lixo=1` | `/?view=compare&a=demo-mercedes-cla-250-eq&b=preset-bmw-i4-2024` |
| `/?a=aurora-terra&b=cat-bmw-ix3` | `/?view=compare&b=cat-bmw-ix3` |
| `/?a=preset-bmw-i4-2024&b=preset-bmw-i4-2024` | `/?view=compare&a=preset-bmw-i4-2024` |

No `App.tsx`, a mudança de vista faz `pushState` e a troca de carros faz `replaceState`;
`popstate` repõe o estado. A canonicalização dos IDs só corre quando `catalog.ready`
é `true` (depois de o `veiculos.json` ser lido), para não expulsar IDs que ainda vão
chegar do ficheiro.

## Views

### Início (`/`)

- Hero com tagline, título e texto; fundo com dois brilhos radiais (ciano à esquerda,
  âmbar à direita).
- Dois `<select>` “Veículo A / Veículo B” com os **32 carros** públicos (mais o
  placeholder) e a cor de cada slot. Escolher num slot o carro do outro troca-os.
- Botão **Iniciar Duelo 3D** (desativado até haver A e B diferentes; aviso se iguais).
- **Duelos em Destaque** (3): `CLA 250+ vs i4`, `SUVs Elétricos` e `Citadinos`. O primeiro
  inclui a ficha demo do CLA; o i4 é o preset oficial porque a demo homónima foi absorvida.

### Explorar Catálogo (`/?view=catalog`)

- Filtros: pesquisa de texto sem acentos/maiúsculas (`aria-label="Pesquisar no catálogo"`),
  Marca, Motorização (`Elétrico`, `Híbrido`, `Combustão`) e ordenação por Preço (omissão),
  Autonomia ou Potência (carros sem o campo ficam no fim).
- Grelha `grid-cols-1 md:grid-cols-3`; cada cartão mostra marca, modelo, potência,
  autonomia, preço (ou `—`), etiquetas de demo/estimativas, coração (favorito na garagem),
  **Ver em 3D** e **+ Comparar**.
- Estado vazio com botão **Limpar filtros**.
- Dock flutuante (`role="region" aria-label="Dock de comparação"`) quando há A ou B:
  slots clicáveis para limpar, botão **Comparar Agora** (desativado até A e B diferentes)
  e indicador de contagem no cartão.
- `+ Comparar` preenche A, depois B; se ambos estiverem cheios substitui B; clicar num
  carro já escolhido retira-o. `Ver em 3D` garante que B ≠ A (usa o outro slot ou o par
  de omissão do comparador).

### Comparador 3D (`/?view=compare&a=…&b=…`)

- `ComparatorView` é carregado com `lazy`/`Suspense` (o bundle do three.js só é pedido
  nesta vista). Recebe o catálogo, os **carros reais** e as seleções; resolve o par com
  `resolvePair` para nunca mostrar o mesmo carro dos dois lados.
- Mantém o estúdio 3D: garagem 5000 × 2500 mm, cotas finas (com estado da medida),
  vistas 3D / lateral / frente / topo, `lado a lado` e `sobreposição holográfica`,
  atmosferas (Obsidian por omissão), Dock com **Consultor IA** (chat translúcido),
  **Especificações**, pesquisa online, modo cinema e teste de garagem.
- Cada carro é uma silhueta genérica (`CarModel.tsx` → `buildSilhouette`), nas medidas
  do catálogo. Não há modelos reais nem `.glb` na cena (`docs/direcao-silhuetas.md`).
- `settings.mode === 'overlay'` liga automaticamente as cotas.
- Resumo, cálculos e estados das fases 3 e 4, revisão do painel e sincronização do
  tamanho do canvas: ver [`revisao-fases-3-4.md`](revisao-fases-3-4.md).

### Rankings (`/?view=rankings`)

- Três separadores com `role="tablist"`, `role="tab"`, `role="tabpanel"`
  (`aria-controls`/`aria-labelledby`), navegação por setas, `Home` e `End`; só o separador
  ativo tem `tabIndex=0`.
- **Maior Autonomia WLTP** (valor decrescente): só entram carros com autonomia registada.
- **Melhor Preço / Potência** (`preço € / cv`): só carros com preço e potência.
- **Mais Compactos para Cidade** (comprimento): só carros com dimensões.
- Cada separador conta **todos** os carros que têm o dado (não só os que cabem na lista),
  os que ficam de fora por falta de dados e, na autonomia, avisa que o crawler ainda não
  recolhe WLTP na maioria das fichas.
- A lista mostra os **10 primeiros** e assinala-o quando há mais («Lista limitada aos 10
  primeiros.»). Cada linha tem **Comparar no Estúdio** (põe o carro em A e usa o outro
  slot como B, ou o par de omissão, sem A = B). Fichas demo são assinaladas.

Números reais atuais (catálogo de 32 carros): autonomia **14** carros (18 sem dados),
preço/potência **16** carros (16 sem dados), comprimento **32** carros. As listas mostram
os 10 primeiros.

### Spotlight (`Ctrl + K` / `⌘ + K`)

- Abre em qualquer vista (exceto se a Garagem estiver aberta); fecha com `Esc`, clique no
  fundo ou ao escolher.
- `role="dialog" aria-modal="true" aria-labelledby="spotlight-title"`, foco preso e
  colocado no campo; lista filtrável (até 8), cada linha com botões **A** e **B** com
  `aria-label` completo; `Enter` escolhe o primeiro para A. Escolher abre o comparador.
- O atalho mostrado na navegação depende da plataforma (`⌘K` em Mac, `Ctrl K` noutras).

### Minha Garagem

- Favoritos em `localStorage` (`axis:garage`), lista de IDs; o contador aparece na barra
  de navegação (`aria-label="Minha Garagem (N guardados)"`).
- Painel lateral com `role="dialog" aria-modal="true" aria-labelledby="garage-title"`,
  foco preso, botões A/B para abrir o comparador (sem nunca A = B), remover e fechar.
- Quando o catálogo fica pronto, IDs que já não existem são removidos da garagem.

## Acessibilidade e atalhos

- `useFocusTrap(active)` prende o `Tab`/`Shift+Tab` dentro de diálogos e devolve o foco
  ao fechar.
- `aria-modal`, `aria-labelledby`, `aria-label` em selects, botões e ícones; `aria-pressed`
  nos favoritos e botões de comparação; `aria-current="page"` no separador de navegação.
- Navegação fixa `h-16` (64 px) e `<main class="pt-16">`, o que deixa o conteúdo começar
  aos 64 px em desktop e mobile, sem overflow horizontal (testado a 1440 × 900 e 390 × 844).
- Alvos de toque e grelhas responsivas (`md:grid-cols-3` no catálogo; filtros em
  `md:grid-cols-4`).

## Dados atuais do catálogo público

`realCars` = todos os carros menos os fictícios de `src/data/cars.ts`, deduplicados por
nome. `useCatalog` lê `public/data/veiculos-abertos.json` por omissão (em `dev` e em
`build`); com `LOCAL_CATALOG=1 npm run dev` lê `data/sources/merged-local.json` através de
`/__local/catalog`. Estado em 24/12/2026:

- **32 carros** = 15 presets locais (`preset-…`) + 16 recolhidos no modo público
  (`cat-…`, dados abertos CC0) + 1 ficha demo da montra (Mercedes-Benz CLA 250+ EQ). A
  demo `demo-bmw-i4-edrive40` é absorvida pelo preset oficial `preset-bmw-i4-2024`.
- **7 marcas** com modelos recolhidos: BMW (5), Polestar, Toyota (2), CUPRA (3), Lexus,
  MINI, XPENG (3). Marcas dos presets: Tesla, BYD, Dacia, Volvo, Peugeot, Renault, BMW,
  Hyundai, MG, Toyota, Volkswagen.
- Preços: **16 carros** (15 presets + demo CLA). Os 16 recolhidos têm `priceEur: null`
  porque as marcas não estão autorizadas (`BRAND_ACCESS`).
- Potência: 29 carros (15 presets + 13 recolhidos + demo). Autonomia WLTP: 14 carros (13
  recolhidos da base aberta + demo CLA). Comprimento: todos os 32.
- Nenhum carro tem imagens, `modelUrl` ou material de marcas; todos os 16 recolhidos estão
  com `source: "preset"` no ficheiro público e medidas marcadas `to_confirm`.
- `public/data/veiculos.json` e `data/sources/official.json` continuam como fonte privada
  (16 veículos, 7 preços, 0 `imageUrls`, 0 `modelUrl`).

**Qualidade dos dados a rever** (não corrigir às cegas):

- `cupra-born` e `cupra-formentor` têm `priceEur: 435000` em `veiculos.json`/`official.json`
  (provável preço de gama ou parsing errado; `cupra-raval` tem 26990 e está correto).
  Não entram no catálogo público, mas aparecem com `LOCAL_CATALOG=1`.
- `bmw-ix2` está como `bodyStyle: "Sedan"` (é um SUV coupé) e `cupra-formentor` como
  `Sedan`.
- Só 5 dos 16 veículos da fonte privada (os BMW) têm análise de texto correspondente ao
  `sourceUrl` na cache atual; os preços dessa fonte não são verificáveis offline.
- `parseSpecs` ainda não extrai autonomia WLTP de forma fiável; no catálogo público o
  valor vem da base aberta (`data/sources/rdw.json`).
- `npm run analisar` só completa preço, potência e peso em falta na fonte privada.

## Recolha, automação e goldens (resumo)

- `npm run recolher` corre catálogo → fichas → análise → catálogo dividido → imagens,
  com trava de instância, log e resumo JSON (ver [`vehicle-data.md`](vehicle-data.md)).
- `scripts/run-daily.cmd` + `scripts/register-daily-task.ps1` permitem agendar no Task
  Scheduler; **a tarefa não foi registada** nesta entrega (validação só com `-DryRun`).
- `tests/golden/` guarda 7 fichas reais, 10 máscaras do classificador e 3 perfis do
  `bmw-ix3`; vê [`../tests/golden/README.md`](../tests/golden/README.md).

## Validação

Última corrida: **24/12/2026**, sobre o estado descrito acima.

| Verificação | Resultado |
|---|---|
| `npx tsc --noEmit` | exit 0, sem erros |
| `npm test` | **82/82** (13 ficheiros, inclui 8 golden de fichas) |
| `python -m unittest discover -s tests -p "test_*.py"` em `scripts/mesh-fitter` | **8/8** (4 views + 2 silhouettes + 2 flatten_alpha) |
| `npm run build` | exit 0; `index` 655,58 kB, `ComparatorView` 1 261,28 kB (lazy), sem aviso de chunk (limite 1500 em `vite.config.ts`) |
| `npm run recolher -- --dry-run` | plano impresso, exit 0, sem alterações |
| Arranque limpo do Vite | servidor novo em `http://localhost:5173` (o processo antigo de 23/12, que servia CSS desatualizado, foi terminado) |
| Harness CDP (Chrome headless, `.cache/check-axis.mjs`) | **39/39 PASS**, 0 erros/avisos de consola (exceto avisos conhecidos do three.js) |

O que o harness CDP cobre (1440 × 900 e 390 × 844):

- Início: título, URL limpo, hero, 32 carros + placeholder nos dois selects, sem
  fictícios, 3 duelos, CTA desativado sem seleção, nav 64 px, sem overflow, troca A/B
  com URL sincronizado, CTA → comparador com canvas e HUD.
- Deep links: demo i4 → preset oficial e lixo removido; fictício removido + `view=compare`;
  A = B fica só A.
- Catálogo: 32 carros, pesquisa `BMW` → 6, pesquisa sem resultados + Limpar filtros,
  marca CUPRA → 3, Híbrido → 5, + Comparar bloqueia CTA com um só carro e ativa com dois,
  `Ver em 3D` com A ≠ B.
- Rankings: 3 separadores, contagens (1 de 32 com autonomia e aviso de 31 sem dados;
  23 de 32 com preço/potência e 9 sem dados; 32 de 32 com comprimento; listas limitadas
  aos 10 primeiros), setas do teclado mudam separador e foco.
- Spotlight: `Ctrl+K`, foco no campo, `aria-modal`, pesquisa `dacia` → 2, `Esc` fecha,
  escolher em B abre `?view=compare&b=…`.
- Garagem: favorito em `localStorage`, diálogo modal, botões A/B rotulados, colocar como
  A abre comparador sem A = B.
- Mobile: sem overflow horizontal em Início/Catálogo/Rankings, nav fixa de 64 px e
  conteúdo a começar aos 64 px.
- Regressão do comparador: botões-chave presentes (Trocar, Cotas, Sobreposição, Consultor
  IA, Especificações, Cinema…).

Notas: o harness CDP e o Chrome estão em `.cache/`/máquina local (não versionados);
`Dock.tsx`/`Scene3D.tsx` continuam a emitir avisos do three.js (`THREE.Clock`) que não
afetam o resultado. O `public/data/catalogo/` foi gerado por `npm run dividir` em
23/12/2026 21:15 UTC (7 marcas, 16 variantes, 40 ficheiros) e não é usado pela UI
diretamente.

## Limitações e próximos passos

- **Ordem das secções**: a decisão de usar só silhuetas genéricas (sem réplicas,
  fotos ou logótipos de marcas) está em `docs/direcao-silhuetas.md`. `ImportModal` e
  `useCarFiles` ainda aceitam `.glb` no IndexedDB, mas `CarModel` ignora-os.
- **Sem preços nas marcas recolhidas**: `BRAND_ACCESS` está a `false` para as 7 marcas;
  o catálogo público só mostra preços nos presets e na demo. Para publicar preços é
  preciso autorização escrita.
- `scripts/mesh-fitter/`, `public/draco/` e `public/data/catalogo/` continuam no projeto
  mas já não são usados pela app; material de terceiros está em `quarentena/` (fora do
  build e ignorado pelo git).
- A recolha completa ao vivo (38 marcas) e o registo da tarefa agendada continuam por
  fazer. O passo de imagens e `--fit` (Blender/CUDA) servem apenas o pipeline antigo.
- Próximas melhorias sugeridas: corrigir os preços CUPRA e o `bodyStyle` do
  iX2/Formentor na fonte privada, rever a importação de `.glb` e obter autorizações
  de marcas para voltar a mostrar preços.
