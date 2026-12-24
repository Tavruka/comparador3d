import { useEffect, useRef } from 'react'

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * Foco preso dentro de um diálogo modal enquanto `active` for verdadeiro.
 * Foca o primeiro elemento ao abrir, prende Tab/Shift+Tab e devolve o foco ao fechar.
 */
export function useFocusTrap<T extends HTMLElement>(active: boolean) {
  const ref = useRef<T>(null)

  useEffect(() => {
    if (!active) return
    const node = ref.current
    if (!node) return
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null

    const items = () =>
      Array.from(node.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (element) => element.getAttribute('aria-hidden') !== 'true' && !element.hasAttribute('inert'),
      )

    const first = items()[0]
    first?.focus()

    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return
      const list = items()
      if (!list.length) {
        event.preventDefault()
        return
      }
      const head = list[0]
      const tail = list[list.length - 1]
      const current = document.activeElement
      if (event.shiftKey && (current === head || !node.contains(current))) {
        event.preventDefault()
        tail.focus()
      } else if (!event.shiftKey && (current === tail || !node.contains(current))) {
        event.preventDefault()
        head.focus()
      }
    }

    node.addEventListener('keydown', onKey)
    return () => {
      node.removeEventListener('keydown', onKey)
      if (previous?.isConnected) previous.focus()
    }
  }, [active])

  return ref
}
