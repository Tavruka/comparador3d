import { useState, type PointerEvent } from 'react'
import { spritesFor, type SpriteSet } from '../data/modelAssets'
import type { VehicleType } from '../lib/vehicleType'

interface Props {
  className?: string
  /** Com o carro, usa as vistas pré-renderizadas do manifesto (data/models.json) quando existem. */
  carro?: { id: string; tipo: VehicleType; carroceria?: string }
  /** Vista inicial do sprite: perfil ou 3/4 dianteiro. */
  vista?: 'lateral' | 'tres-quartos'
  /** Arrastar/passar o rato roda o carro (360°). */
  rodar?: boolean
}

/** Sem vista do modelo (ou se falhar a carregar): reserva o espaço, sem desenho. */
function SemImagem({ className }: { className: string }) {
  return <span aria-hidden="true" className={`block aspect-[16/9] ${className}`} />
}

function Sprite({ sprites, className, vista, rodar }: { sprites: SpriteSet; className: string; vista: Props['vista']; rodar: boolean }) {
  const [falhou, setFalhou] = useState(false)
  const [frame, setFrame] = useState<number | null>(null)
  if (falhou) return <SemImagem className={className} />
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

/** Vista pré-renderizada do modelo 3D do carro (ou do genérico do tipo). */
export default function Silhueta({ className = 'w-36', carro, vista = 'lateral', rodar = false }: Props) {
  const sprites = carro ? spritesFor(carro.id, carro.tipo, carro.carroceria) : undefined
  if (!sprites) return <SemImagem className={className} />
  // key: novo carro/modelo repõe o estado (erro e vista).
  return <Sprite key={sprites.frames[0]} sprites={sprites} className={className} vista={vista} rodar={rodar} />
}
