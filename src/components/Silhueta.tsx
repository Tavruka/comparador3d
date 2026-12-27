import { useState, type PointerEvent } from 'react'
import { spritesFor, type SpriteSet } from '../data/modelAssets'
import type { VehicleType } from '../lib/vehicleType'

// Imagens em public/silhuetas (300×156, mesma escala, fundo preto).
// O desportivo usa a imagem do coupé.
const FICHEIROS: Record<string, string> = {
  citadino: 'citadino',
  compacto: 'compacto',
  berlina: 'berlina',
  suv: 'suv',
  carrinha: 'carrinha',
  coupe: 'coupe',
  desportivo: 'coupe',
  comercial: 'comercial',
}

// Aceita o nome tal como aparece na app: "SUV / Crossover", "Coupé", etc.
function chave(tipo: string) {
  return tipo.split('/')[0].trim().normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
}

interface Props {
  /** Nome do tipo tal como aparece na app; escolhe a silhueta de recurso. */
  tipo: string
  className?: string
  /** Com o carro, usa as vistas pré-renderizadas do manifesto (data/models.json) quando existem. */
  carro?: { id: string; tipo: VehicleType; carroceria?: string }
  /** Vista inicial do sprite: perfil (como as silhuetas) ou 3/4 dianteiro. */
  vista?: 'lateral' | 'tres-quartos'
  /** Arrastar/passar o rato roda o carro (360°). */
  rodar?: boolean
}

function SilhuetaTipo({ tipo, className }: { tipo: string; className: string }) {
  return (
    <img
      src={`${import.meta.env.BASE_URL}silhuetas/${FICHEIROS[chave(tipo)] ?? 'berlina'}.webp`}
      alt=""
      width={300}
      height={156}
      loading="lazy"
      className={`h-auto mix-blend-screen ${className}`}
    />
  )
}

function Sprite({ sprites, tipo, className, vista, rodar }: { sprites: SpriteSet; tipo: string; className: string; vista: Props['vista']; rodar: boolean }) {
  const [falhou, setFalhou] = useState(false)
  const [frame, setFrame] = useState<number | null>(null)
  if (falhou) return <SilhuetaTipo tipo={tipo} className={className} />
  const count = sprites.frames.length
  const inicial = vista === 'tres-quartos' ? sprites.defaultFrame : sprites.sideFrame
  const atual = frame ?? inicial

  // Posição horizontal do ponteiro → vista, centrada na inicial (meio da imagem = vista inicial).
  const scrub = (event: PointerEvent<HTMLImageElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const x = rect.width > 0 ? (event.clientX - rect.left) / rect.width : 0.5
    setFrame((((inicial + Math.round((x - 0.5) * count)) % count) + count) % count)
  }

  return (
    <img
      src={sprites.frames[atual]}
      alt=""
      width={sprites.width}
      height={sprites.height}
      loading="lazy"
      draggable={false}
      onError={() => setFalhou(true)}
      title={rodar ? 'Passa o rato ou arrasta para rodar' : undefined}
      onPointerEnter={rodar ? () => sprites.frames.forEach((url) => { new Image().src = url }) : undefined}
      onPointerMove={rodar ? scrub : undefined}
      onPointerLeave={rodar ? () => setFrame(null) : undefined}
      className={`h-auto select-none ${rodar ? 'cursor-ew-resize touch-pan-y' : ''} ${className}`}
    />
  )
}

/** Sprite do modelo 3D quando registado; senão (ou se falhar a carregar) a silhueta do tipo. */
export default function Silhueta({ tipo, className = 'w-36', carro, vista = 'lateral', rodar = false }: Props) {
  const sprites = carro ? spritesFor(carro.id, carro.tipo, carro.carroceria) : undefined
  if (!sprites) return <SilhuetaTipo tipo={tipo} className={className} />
  // key: novo carro/modelo repõe o estado (erro e vista).
  return <Sprite key={sprites.frames[0]} sprites={sprites} tipo={tipo} className={className} vista={vista} rodar={rodar} />
}
