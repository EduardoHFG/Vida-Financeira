import { AnimatePresence, m } from 'motion/react'
import { CircleCheck, Undo2, X } from 'lucide-react'
import { createPortal } from 'react-dom'
import { useToastStore } from '../../store/useToastStore'

/** Área dos avisos rápidos. Fica acima da navegação do celular. */
export default function Toaster() {
  const toasts = useToastStore((s) => s.toasts)
  const remove = useToastStore((s) => s.remove)

  return createPortal(
    <div
      className="pointer-events-none fixed inset-x-0 bottom-[calc(6rem+env(safe-area-inset-bottom))] z-[60] flex flex-col items-center gap-2 px-4 md:bottom-6"
      role="status"
      aria-live="polite"
    >
      <AnimatePresence initial={false}>
        {toasts.map((t) => (
          <m.div
            key={t.id}
            layout
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.2, 0.7, 0.2, 1] }}
            className="pointer-events-auto flex min-h-12 w-full max-w-md items-center gap-2 rounded-full py-1 pl-4 pr-1 text-sm font-medium text-ink"
            style={{ background: 'var(--panel-solid)', boxShadow: 'inset 0 0 24px var(--glow), 0 16px 40px -16px rgb(0 0 0 / .55)' }}
          >
            <CircleCheck size={18} className="shrink-0 text-ink/75" aria-hidden="true" />
            <span className="flex-1 py-2">{t.message}</span>
            {t.action && (
              <button
                className="btn-ghost min-h-10 font-semibold text-ink"
                onClick={() => {
                  t.action.onClick()
                  remove(t.id)
                }}
              >
                <Undo2 size={16} aria-hidden="true" />
                {t.action.label}
              </button>
            )}
            <button className="icon-btn h-10 w-10" aria-label="Fechar aviso" onClick={() => remove(t.id)}>
              <X size={16} aria-hidden="true" />
            </button>
          </m.div>
        ))}
      </AnimatePresence>
    </div>,
    document.body,
  )
}
