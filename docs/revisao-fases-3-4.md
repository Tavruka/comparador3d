# Fases 3 e 4 e revisão — comparador 3D

Data: 2026-12-25. Âmbito: `src/lib/compare.ts`, `src/components/hud/SpecsDrawer.tsx`,
`src/components/Scene3D.tsx` e validação no browser.

## O que mudou

### Fase 3 (resumo e cálculos)
- Aba **Resumo** como primeira aba do painel, tabela semântica (`th scope`), letras A/B
  explícitas nos cabeçalhos e nas células (não dependem da cor).
- `src/lib/compare.ts` passou a ser o único sítio dos cálculos: diferenças B − A antes de
  arredondar, formatação `Intl.NumberFormat` em pt-PT com agrupamento também nos milhares
  de 4 dígitos. `src/lib/format.ts` usa a mesma regra.
- Estados distintos: **Sem dados**, **Não aplicável**, **Estimado**, **A confirmar** e
  **Verificada**. "Melhor" só aparece em critérios com direção clara (preço, consumo,
  potência, bagageira, autonomia, carregamento); comprimento, largura, peso e bateria
  ficam sem vencedor.
- Largura com espelhos em linha própria, nunca comparada com a largura sem espelhos.
- Secção do elétrico (autonomia, consumo, bateria, carregamento AC/DC e 10–80%) só aparece
  se pelo menos um carro for 100% elétrico; o outro mostra "Não aplicável".
- Custo por 100 km só com consumos na mesma unidade e tarifas explícitas editáveis no
  painel (€/kWh, €/L); o custo é sempre marcado como **Estimado**.
- Conclusão principal: diferença de preço; sem preço, usa a primeira métrica comparável
  (potência, consumo/autonomia, bagageira, comprimento, largura) e explica qual usou.

### Fase 4 (casos-limite e validação)
- Script `scripts/validatePhase4.ts`: verificações no browser (Chrome headless + CDP).
- Casos cobertos: par Sandero Stepway vs CLA 250+ EQ e inversão A/B, dois elétricos, dois
  gasolina, dados incompletos, nomes longos, carro sem modelo, teclado/foco, ausência de
  imagens de carros, sem deslocamento horizontal a 1920 e 390.
- Capturas em `capturas/fase4/` (26 PNG): 1920×1080, 1366×768 e 390×844; lateral,
  sobreposição e 3D livre; painel aberto e fechado; casos-limite e medição.

### Revisão das fases 3 e 4 (commit `6532765`)
- **`compare.ts` mais simples**
  - Formatação decimal reutiliza `num`/`signed` de `format.ts`; os quatro formatadores de
    euros nascem de uma única função.
  - `buildRow` usa `diffBA`; o vencedor sai numa expressão.
  - `Consumption` indica o campo de origem (`consumo_wltp` ou `autonomia_ou_consumo`).
    "Estimado" só aparece quando esse campo está na lista `estimados`; antes bastava um dos
    dois.
  - `CostEntry` ficou só com os campos usados (slot, tipo de tarifa, rótulo, unidade e
    custo).
  - `electricRows` sem chamadas repetidas a `isElectric`; `energyCell` isola o caso
    "consumo ou autonomia".
  - Removidos `ratioBA`, `originLabel`, `mmToMetres` e `kgLabel` (sem uso na app).
    Origem e estado de cada valor passam por `sourceDetail(car, cell)`.
- **Sem efeitos colaterais**
  - `compare.ts` só tem funções puras: não altera carros, células nem tarifas.
  - O painel deixou de escrever tarifas num `useEffect` a cada render (incluindo a
    montagem). A escrita em `localStorage` só acontece no `onChange` do campo de tarifa.
  - `loadTariffs` só lê o armazenamento; valores inválidos caem nas tarifas por omissão.
  - Testes novos com objetos congelados (`Object.freeze` profundo) confirmam que
    `summaryRows`, `electricRows`, `conclusionFor` e `costPer100Km` não alteram carros nem
    tarifas.
- **Painel (`SpecsDrawer.tsx`)**
  - Removidas props mortas (`open`, `reports`), `inert={!open}` (o painel só existe aberto)
    e a prop `showDelta`, que nunca mudava o resultado.
  - Removida a IIFE no render: `presentMetrics`, `hiddenCount` e `metricUnit` são
    calculados uma vez no corpo do componente.
  - Aba Energia reutiliza `rangeOf`, `consumptionOf` e a unidade do consumo vem de
    `consumptionOf` (também para o campo de recurso `autonomia_ou_consumo`).
  - "Ver fontes" usa `sourceDetail`; a deteção de fichas de demonstração usa a constante
    `DEMO_IDS` (marcas fictícias) mais `car.demo`.
  - `ComparatorView` deixou de passar `open` e `reports`.

## Largura antiga do canvas ao fechar o painel

### Sintoma
Em algumas capturas a 1920 px com o painel fechado, o cabeçalho e o rodapé ocupavam
1920 px, mas o canvas e a cena mantinham 1360 px (a largura com o painel aberto).

### Causa
O `Canvas` do React Three Fiber mede o contentor com `useMeasure`. Nessa versão, o
`ResizeObserver` chama a medição através de um temporizador com atraso de 50 ms
(`debounce.scroll`). Com Chrome headless e renderização por software (SwiftShader), esse
temporizador pode ficar muito atrasado: numa sonda, não disparou em 1,2 s em vários ciclos,
enquanto um evento `resize` da janela corrigia o tamanho de imediato. O temporizador de
50 ms era o único caminho para atualizar a largura; sem ele, o canvas ficava com o valor
antigo até algo externo provocar nova medição. O React também pode atrasar o commit
(~650 ms observados no mesmo ambiente), pelo que só desligar o temporizador não chegava.

### Correção
- `Canvas` com `resize={{ scroll: false, debounce: 0 }}`: a medição do `useMeasure` passa a
  ser síncrona, sem temporizador.
- Novo componente `CanvasSizeSync` dentro do `Canvas`:
  - um `ResizeObserver` no contentor do canvas mede o retângulo e chama `setSize` no
    instante da mudança, sem passar por temporizadores nem por re-renders;
  - o `setSize` atualiza o estado do R3F, o que faz o renderer redimensionar o canvas
    (atributo e estilo) e a câmara atualizar o aspeto;
  - `useFrame` compara o tamanho guardado com o tamanho atual do estado do R3F e corrige-o
    se outra configuração do React tiver reposto um valor antigo;
  - a câmara ortográfica e a câmara 3D leem `size` de `useThree` (`CameraDirector.tsx`), por
    isso voltam a enquadrar o conjunto com a nova largura.

### Verificação
- Sonda temporária (removida depois, não ficou no repositório): 62 ciclos de abrir/fechar
  a 1920 px (30 simples, 20 com fecho/abertura rápida e 12 com captura de ecrã pelo meio).
  Resultado: **0 falhas**. Antes da correção, a sonda falhava em cerca de 4 de 62 ciclos.
- Teste permanente em `scripts/validatePhase4.ts`: 8 ciclos alternados de abrir e fechar,
  com o canvas a coincidir com o contentor e com 1920/1360 px conforme o painel.

## Validação (25/12/2026)

| Verificação | Resultado |
|---|---|
| `npx tsc --noEmit` | sem erros |
| `npm test` | **94/94** (92 + 2 novos em `tests/compare.test.ts`) |
| `npm run build` | ok |
| `npx tsx scripts/validatePhase4.ts` | **34/34 PASS** |

O `validatePhase4.ts` corre com o Vite em `http://127.0.0.1:5201` e Chrome headless.
Cobre: valores do par de teste (+38 900 €, +621 mm/+62,1 cm, +162 cv), inversão A/B,
KpiStrip, letras A/B, ausência de imagens, teclado e foco (32 paragens), reenquadramento
do canvas (8 ciclos), razão dos comprimentos na lateral ortográfica (1,1508; erro 0,05%,
frentes alinhadas com 0 px), dois elétricos, dois gasolina, dados incompletos, nomes
longos, sem modelo e ausência de deslocamento horizontal a 1920 e 390.

As abas Energia, Performance, Praticidade e Equipamento foram ainda abertas por script no
browser headless, depois da revisão, para confirmar que continuam a renderizar.

## Limitações

- Toda a validação foi feita em Chrome headless com SwiftShader (sem GPU). Não foi medida
  num browser com GPU real nem com rato a arrastar a órbita 3D.
- A medição do canvas é exata; em máquinas muito lentas, o reenquadramento da câmara pode
  aparecer um ou dois frames depois da mudança de largura.
- As capturas de `capturas/fase4/` não foram refeitas depois da revisão. A revisão não
  devia mudar o aspeto do painel, mas não foi feita nova revisão visual por imagem.
- As silhuetas continuam a ser ilustrativas e geradas por código; as limitações de malhas
  e hologramas estão descritas na entrega da fase 4.

## Ficheiros e commits

- `c137a18`, `313100f`, `154e5a1`: fases 1 a 3.
- `362d68f`: fase 4 (validação, capturas, casos-limite).
- `6532765`: revisão das fases 3 e 4 (este documento foi acrescentado depois).
- Ficheiros revistos: `src/lib/compare.ts`, `src/components/hud/SpecsDrawer.tsx`,
  `src/components/Scene3D.tsx`, `src/views/ComparatorView.tsx`, `tests/compare.test.ts`,
  `scripts/validatePhase4.ts`.
- `public/data/veiculos.json` não foi alterado. Sem push.
