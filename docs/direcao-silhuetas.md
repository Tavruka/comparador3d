# Direção: silhuetas genéricas (2026-12-24)

## Decisão
Por causa dos direitos de autor (design dos carros, logótipos, fotos) e porque a app terá anúncios (uso comercial), o comparador **não usa réplicas** de carros reais. Mostra silhuetas paramétricas genéricas, com aspeto de maquete, à escala real.

## O que mudou no código
- `src/three/silhouette.ts`: 4 tipos (citadino, berlina, SUV, carrinha) gerados a partir de comprimento, largura, altura, entre eixos e rodas. Materiais mate, sem faróis, grelhas, jantes ou logótipos. `Coupe` usa o perfil de berlina.
- `src/components/CarModel.tsx`: só desenha a silhueta. Já não carrega `modelUrl`, uploads `.glb` nem moldes. O código antigo foi removido deste ficheiro (existe nas cópias em `_arquivo/`).
- Cores: `accentA #6f9bd1` (azul-ardósia) e `accentB #e0a15a` (areia), nossas, em `config/brand.ts` e `index.css`. Não se usam cores de catálogos de fabricantes.
- Bloom em `Scene3D.tsx`: `threshold 1.2`, `intensity 0.12` (era 1 e 0.6).
- Cotas (`Scene3D.tsx`): marcam "(estimado)"; sem entre eixos mostram "n/d (proporção assumida)".
- `components/hud/SizeDelta.tsx`: "+12 cm de comprimento" etc., com asterisco se a medida for estimada.
- `components/hud/Disclaimer.tsx`: sem ligação às marcas, silhuetas ilustrativas, medidas podem estar erradas.
- `CarSummary.tsx`: ligação "Ver o carro real na página oficial" quando existe `fonte.url`. Nenhuma foto é mostrada.

## Medidas (`veiculos.json`, 16 carros)
Comprimento, largura e altura: 16/16 lidos da fonte. Entre eixos: 13 lidos, 3 estimados. O ficheiro nunca tem valores em falta (o normalizador estima e regista em `estimated`); a interface usa esse campo. O diâmetro das rodas, a distância ao solo e os balanços **não existem nos dados**: a silhueta usa proporções típicas e é ilustrativa.

## Material de terceiros encontrado
Ver `quarentena/LEIA-ME.md`. Ainda por tratar:
- `public/models/templates/*.glb` (5 moldes criados por `scripts/mesh-fitter/create_base_templates.py`): já não são usados, mas continuam a ser copiados para o build.
- `public/data/veiculos.json`: `imageUrls` já removido (ver limpeza abaixo). A app passou a ler `public/data/veiculos-abertos.json` (dados abertos CC0).
- Os `.zip` de export/handoff em `comparador-3d-v5/` e na raiz: não abertos.
- `scripts/mesh-fitter/` e o crawler com `collectImages: true` continuam no repositório. O crawler continua a recolher URLs de imagens; sugiro pôr `collectImages: false`.

## Parado
Réplicas 3D (TRELLIS.2, Direct3D-V3, mesh-fitter). Não se corre nenhum destes. Nada foi apagado.

## Verificado
`tsc --noEmit` sem erros, 82 testes a passar (24/12/2026), `vite build` ok. **Não foi verificado visualmente** no browser.

## Pendente
- `ImportModal` e `useCarFiles` ainda aceitam `.glb` no IndexedDB, mas `CarModel` ignora-os.
- `scripts/mesh-fitter/`, `public/draco/` e `public/data/catalogo/` continuam no projeto sem uso na app.

## Limpeza de seguimento (2026-12-24)
- Moldes `public/models/templates/*.glb` movidos para `quarentena/moldes-nao-usados/templates/` (já não entram no build). `scripts/mesh-fitter/create_base_templates.py` ainda escreve lá se for corrido.
- `imageUrls` removido dos 2 carros de `public/data/veiculos.json` (os únicos que o tinham). Cópia original em `quarentena/dados/veiculos.com-imageUrls.json`.
- `collectImages` do crawler passou a `false` em `manufacturerCrawler.ts`.
- Apagados 7 `.zip` (3 exports, 2 handoffs, `v4` e `v5` na raiz), a pedido, sem terem sido abertos.
