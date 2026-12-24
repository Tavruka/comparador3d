import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'

interface LegalModalProps {
  open: boolean
  onClose: () => void
}

/** Declaração completa de fontes, licenças de dados abertos e aviso de independência. */
export default function LegalModal({ open, onClose }: LegalModalProps) {
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    closeRef.current?.focus({ preventScroll: true })
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        onClose()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      className="pointer-events-auto fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="flex max-h-[85dvh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#0b0e15] text-white shadow-2xl">
        <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-6 py-4">
          <h2 id="legal-modal-title" className="font-serif text-2xl">
            Fontes e Aviso Legal
          </h2>
          <button
            ref={closeRef}
            type="button"
            className="icon"
            title="Fechar (Esc)"
            aria-label="Fechar Fontes e Aviso Legal"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto px-6 py-5 text-xs leading-relaxed text-white/80">
          <section className="space-y-1.5">
            <h3 className="text-[11px] font-semibold tracking-[0.14em] text-white uppercase">
              Independência e marcas
            </h3>
            <p>
              O AXIS // 3D é um projeto independente, sem ligação, patrocínio, aprovação ou associação a qualquer
              fabricante ou importador automóvel. Todos os nomes de marcas e modelos aparecem apenas em texto para
              identificação informativa e comparação dimensional.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-[11px] font-semibold tracking-[0.14em] text-white uppercase">
              Silhuetas 3D ilustrativas
            </h3>
            <p>
              Os volumes 3D apresentados são maquetes paramétricas genéricas por tipo de carroçaria (citadino, berlina,
              SUV e carrinha), geradas exclusivamente a partir do comprimento, largura, altura e distância entre eixos.
              Não reproduzem o desenho, grelhas, faróis, jantes ou logótipos de nenhum modelo real. Parâmetros não
              presentes nos dados (diâmetro de roda, altura ao solo e balanços) usam proporções típicas ilustrativas.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-[11px] font-semibold tracking-[0.14em] text-white uppercase">
              Fontes de dados e selos de validação
            </h3>
            <p>
              As especificações técnicas e ligações oficiais são recolhidas a partir de documentação pública de referência
              e podem variar consoante a versão, o nível de equipamento, o ano-modelo ou atualizações do fabricante. Os
              valores têm carácter meramente informativo e não dispensam a consulta da ficha oficial da marca (ligação
              direta disponível na ficha de cada carro).
            </p>
            <ul className="list-disc space-y-1 pl-4 text-white/70">
              <li>
                <strong className="text-white">Verificada:</strong> medida confirmada por validação cruzada entre a fonte
                de referência e registo independente de homologação.
              </li>
              <li>
                <strong className="text-white">A confirmar:</strong> valor obtido de uma única fonte pública, ainda sem
                validação cruzada registada.
              </li>
              <li>
                <strong className="text-white">Estimada / Em falta:</strong> medida aproximada por proporção típica ou
                ausente nos dados de origem.
              </li>
            </ul>
            <p className="text-white/65">
              Quando aplicável, o cruzamento de dimensões baseia-se em registos públicos europeus de homologação
              automóvel em domínio público (CC0). Caso sejam incorporados dados do registo finlandês{' '}
              <em>Ajoneuvojen avoin data</em> da Traficom, estes são tratados e filtrados sob licença{' '}
              <a
                href="https://creativecommons.org/licenses/by/4.0/"
                target="_blank"
                rel="noreferrer"
                className="underline hover:text-white"
              >
                CC BY 4.0
              </a>
              .
            </p>
          </section>
        </div>

        <div className="flex shrink-0 justify-end border-t border-white/10 px-6 py-3">
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Fechar
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
