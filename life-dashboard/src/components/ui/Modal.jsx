import { X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * Janela sobreposta (no celular, sobe da parte de baixo).
 * - vai direto para o <body> (portal), para não ficar presa dentro de um card;
 * - foca o primeiro campo ao abrir, mantém o Tab dentro dela e devolve o foco ao fechar;
 * - fecha com Esc ou clicando fora.
 */
export default function Modal({ title, onClose, wide = false, children }) {
  const dialogRef = useRef(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    const dialog = dialogRef.current
    const previous = document.activeElement
    const first = dialog.querySelector('input:not([type=hidden]):not([disabled]), select, textarea') ?? dialog.querySelector(FOCUSABLE)
    first?.focus()

    const onKey = (event) => {
      // Só a janela de cima responde (pode haver uma janela aberta sobre outra).
      if (dialog !== [...document.querySelectorAll('[role=dialog]')].at(-1)) return
      if (event.key === 'Escape') {
        event.stopPropagation()
        onCloseRef.current()
      }
      if (event.key === 'Tab') {
        const items = [...dialog.querySelectorAll(FOCUSABLE)]
        if (items.length === 0) return
        const [firstItem, lastItem] = [items[0], items.at(-1)]
        if (event.shiftKey && document.activeElement === firstItem) {
          event.preventDefault()
          lastItem.focus()
        } else if (!event.shiftKey && document.activeElement === lastItem) {
          event.preventDefault()
          firstItem.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
      previous?.focus?.()
    }
  }, [])

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center sm:p-4"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`enter max-h-[92vh] w-full overflow-y-auto rounded-t-[32px] p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:rounded-[40px] sm:p-8 ${wide ? 'sm:max-w-2xl' : 'sm:max-w-lg'}`}
        style={{ background: 'var(--panel-solid)', boxShadow: 'inset 0 0 40px var(--glow), 0 24px 64px -24px rgb(0 0 0 / .6)' }}
      >
        <header className="mb-5 flex items-center justify-between gap-3">
          <h2 className="text-xl font-semibold">{title}</h2>
          <button onClick={onClose} className="icon-btn" aria-label="Fechar">
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        {children}
      </div>
    </div>,
    document.body,
  )
}
