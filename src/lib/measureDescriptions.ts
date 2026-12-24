/**
 * Descrições simples (PT-PT) das abreviaturas e medidas técnicas mostradas
 * nas cotas 3D e na ficha técnica, para que qualquer consumidor perceba o impacto real.
 */
export const DIMENSION_LEGEND = [
  {
    code: 'C',
    name: 'Comprimento',
    short: 'Do para-choques dianteiro ao traseiro.',
    why: 'Define se o carro cabe no comprimento da garagem ou num lugar em paralelo.',
  },
  {
    code: 'L',
    name: 'Largura (sem espelhos)',
    short: 'Largura apenas da carroçaria, excluindo espelhos retrovisores.',
    why: 'Atenção: numa garagem real, soma cerca de 20–30 cm para os espelhos abertos.',
  },
  {
    code: 'A',
    name: 'Altura',
    short: 'Do chão até ao ponto mais alto do tejadilho.',
    why: 'Importante para portões baixos, elevadores de garagem ou barras de tejadilho.',
  },
  {
    code: 'EE',
    name: 'Entre eixos',
    short: 'Distância entre o centro da roda dianteira e o da roda traseira.',
    why: 'Quanto maior, mais espaço costuma haver para as pernas atrás e maior estabilidade em estrada (mas menos agilidade a virar).',
  },
] as const

export const METRIC_DESCRIPTIONS: Record<string, string> = {
  Comprimento: 'Medida de ponta a ponta (para-choques a para-choques).',
  Largura: 'Largura da carroçaria sem os espelhos retrovisores.',
  'Largura com espelhos': 'Largura total com espelhos abertos — a mais útil para passar em portões.',
  Altura: 'Altura total do chão ao tejadilho.',
  'Entre eixos': 'Distância entre os centros das rodas da frente e de trás (influencia espaço interior).',
  'Autonomia WLTP': 'Distância estimada com uma carga completa segundo o ciclo europeu WLTP.',
  'Consumo WLTP': 'Energia ou combustível gasto por 100 km no ciclo homologado WLTP.',
  Bateria: 'Capacidade energética da bateria (maior costuma significar mais autonomia).',
  'Carregamento AC': 'Potência máxima em corrente alternada (casa ou postos normais).',
  'Carregamento DC': 'Potência máxima em corrente contínua (carregamento rápido em viagem).',
  'Carga 10–80%': 'Tempo aproximado num posto rápido para carregar de 10% a 80%.',
  'Emissões CO₂': 'Dióxido de carbono emitido por km no ciclo WLTP (0 g/km em 100% elétricos).',
  Potência: 'Força máxima do motor em cavalos (cv).',
  Binário: 'Força de arranque/retoma em Newton-metro (Nm).',
  '0–100 km/h': 'Tempo para acelerar de parado até aos 100 km/h.',
  'Velocidade máxima': 'Velocidade máxima homologada pelo fabricante.',
  'Peso/potência': 'Quantos kg cada cavalo tem de mover (menor = mais ágil).',
  'Peso (ordem de marcha)': 'Peso do carro com líquidos e condutor padrão (~75 kg).',
  'Tara (vazio)': 'Peso do carro vazio, sem condutor nem carga.',
  'Peso bruto máx.': 'Peso máximo permitido com ocupantes e bagagem.',
  Portas: 'Número de portas de acesso (incluindo a tampa da bagageira quando aplicável).',
  Lugares: 'Lotação máxima homologada de ocupantes.',
  Bagageira: 'Volume útil da mala traseira com os bancos na posição normal.',
  'Bagageira dianteira (frunk)': 'Espaço extra de arrumação debaixo do capô dianteiro.',
}
