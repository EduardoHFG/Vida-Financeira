import { AnimatePresence, m } from 'motion/react'
import { Download, Share, SquarePlus, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

// Preferência deste aparelho: fica fora das chaves `life-dashboard:` para não ir para a nuvem.
const HIDDEN_KEY = 'vida-financeira:instalar-oculto'
const HIDE_FOR = 30 * 86_400_000

const isInstalled = () => window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true

/** iPhone e iPad (o iPad novo se apresenta como Mac com tela de toque). */
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

function wasHidden() {
  try {
    return Date.now() - Number(localStorage.getItem(HIDDEN_KEY) || 0) < HIDE_FOR
  } catch {
    return false
  }
}

function hide() {
  try {
    localStorage.setItem(HIDDEN_KEY, String(Date.now()))
  } catch {
    // Sem armazenamento (aba anônima): o aviso só volta ao recarregar.
  }
}

/**
 * Convite para instalar o site como app na tela inicial.
 * - Android e computador (Chrome, Edge): botão que abre o pedido de instalação do navegador.
 * - iPhone e iPad: o Safari não tem esse pedido, então mostramos o caminho pelo Compartilhar.
 * Some depois de instalado, e por 30 dias quando a pessoa fecha.
 */
export default function InstallPrompt() {
  const [mode, setMode] = useState(null) // null | 'prompt' | 'ios'
  const [event, setEvent] = useState(null)

  useEffect(() => {
    if (isInstalled() || wasHidden()) return undefined
    const onPrompt = (e) => {
      e.preventDefault()
      setEvent(e)
      setMode('prompt')
    }
    const onInstalled = () => setMode(null)
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    // Espera um pouco no iPhone para não aparecer junto com a tela carregando.
    const timer = isIOS() ? setTimeout(() => setMode('ios'), 2500) : undefined
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
      clearTimeout(timer)
    }
  }, [])

  const close = () => {
    hide()
    setMode(null)
  }

  const install = async () => {
    if (!event) return
    event.prompt()
    const { outcome } = await event.userChoice
    setEvent(null)
    if (outcome === 'accepted') setMode(null)
    else close()
  }

  return createPortal(
    <AnimatePresence>
      {mode && (
        <m.aside
          key="install"
          aria-labelledby="install-title"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          transition={{ duration: 0.25, ease: [0.2, 0.7, 0.2, 1] }}
          className="fixed inset-x-3 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-50 mx-auto max-w-md rounded-3xl p-4 text-ink lg:inset-x-auto lg:bottom-6 lg:right-6 lg:mx-0 lg:w-96"
          style={{ background: 'var(--panel-solid)', boxShadow: 'inset 0 0 24px var(--glow), 0 16px 40px -16px rgb(0 0 0 / .55)' }}
        >
          <div className="flex items-start gap-3">
            <img src="/icon-192.png" alt="" width="48" height="48" className="h-12 w-12 shrink-0 rounded-xl" />
            <div className="min-w-0 flex-1">
              <h2 id="install-title" className="font-semibold">
                Instale o Vida Financeira
              </h2>
              {mode === 'prompt' ? (
                <p className="text-sm text-ink/75">Abra direto da tela inicial, em tela cheia, como um app.</p>
              ) : (
                <p className="text-sm text-ink/75">
                  Toque em <Share size={15} className="inline align-[-2px]" aria-label="Compartilhar" /> <strong className="text-ink">Compartilhar</strong> e depois em{' '}
                  <SquarePlus size={15} className="inline align-[-2px]" aria-hidden="true" /> <strong className="text-ink">Adicionar à Tela de Início</strong>.
                </p>
              )}
            </div>
            <button className="icon-btn -mr-1 -mt-1 h-10 w-10 shrink-0" aria-label="Fechar convite para instalar" onClick={close}>
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          {mode === 'prompt' && (
            <div className="mt-3 flex justify-end gap-2">
              <button className="btn-ghost min-h-11" onClick={close}>
                Agora não
              </button>
              <button className="btn-primary min-h-11" onClick={install}>
                <Download size={18} aria-hidden="true" />
                Instalar app
              </button>
            </div>
          )}
        </m.aside>
      )}
    </AnimatePresence>,
    document.body,
  )
}
