# Documentação

## Estado e regras

- [Estado do branch `sol`](handoffs/handoff-sol.md) — trabalho concluído, cobertura e passos para retomar.
- [`estado-dados.md`](estado-dados.md) — estado gerado do catálogo público (não editar à mão; regenerado por `npm run dados:validar`).
- [`propriedade-dados.md`](propriedade-dados.md) — quem manda em cada campo / o que pode ser publicado.
- [`curadoria-catalogo.md`](curadoria-catalogo.md) — curadoria, exclusões e overrides.
- [`arquitetura-fontes.md`](arquitetura-fontes.md) — fontes e pipeline de dados.

## Crawler / arquivo

- [`handoff-2026-12-28.md`](handoff-2026-12-28.md) — estado atual e próximos passos.
- [`arquivo-por-marca.md`](arquivo-por-marca.md) — mapa local do arquivo por marca → secção → tipo → veículo (`npm run dados:secoes`).
- [`kia-pdf.md`](kia-pdf.md) — piloto Kia: fichas de produto em PDF → layout/tabelas (Python) → parser TS e relatório por veículo (`npm run dados:kia-pdf`).
- [`arvore-crawler.md`](arvore-crawler.md) — árvore local do site do fabricante (`.cache/site-tree.json`).
- [`curadoria-crawler.md`](curadoria-crawler.md) — inventário/curadoria do crawler.
- [`cruzamento-astra.md`](cruzamento-astra.md) — cruzamento ASTRA.

## Produto / 3D

- [`axis-3d.md`](axis-3d.md) — regras do produto AXIS // 3D.
- [`3d-pipeline.md`](3d-pipeline.md) — pipeline 3D.
- [`vehicle-data.md`](vehicle-data.md) — camada de dados de veículos.

## Arquivo

- [`handoffs/`](handoffs/) — handoffs antigos movidos da raiz.
- Notas de investigação/variantes (`variantes-*.md`, `revisao-fases-3-4.md`, `direcao-silhuetas.md`) são histórico; confirmar contra o código atual antes de usar.
