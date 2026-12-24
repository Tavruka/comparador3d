import { useState } from 'react'
import LegalModal from './LegalModal'

/** Aviso legal curto, sempre visível no comparador, com acesso à declaração completa de fontes. */
export default function Disclaimer({ className = '' }: { className?: string }) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <p className={`pointer-events-auto max-w-3xl text-center text-[10px] leading-snug opacity-65 ${className}`}>
        Projeto independente, sem ligação às marcas citadas; os nomes aparecem só em texto. As silhuetas são
        ilustrativas e não reproduzem o desenho de nenhum modelo. As medidas podem não estar certas e não dispensam
        consulta na fonte oficial.{' '}
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="cursor-pointer underline underline-offset-2 hover:opacity-100"
        >
          Fontes e Aviso Legal
        </button>
      </p>
      <LegalModal open={open} onClose={() => setOpen(false)} />
    </>
  )
}
