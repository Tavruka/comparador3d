import { useState } from 'react'
import LegalModal from './LegalModal'

/** Aviso legal curto, sempre visível no comparador, com acesso à declaração completa de fontes. */
export default function Disclaimer({ className = '' }: { className?: string }) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <p className={`pointer-events-auto max-w-3xl text-center text-[10px] leading-snug opacity-65 ${className}`}>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="cursor-pointer underline underline-offset-2 hover:opacity-100"
        >
          Fontes e aviso legal
        </button>
      </p>
      <LegalModal open={open} onClose={() => setOpen(false)} />
    </>
  )
}
