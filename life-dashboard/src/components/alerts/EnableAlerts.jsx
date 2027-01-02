import { BellRing, X } from 'lucide-react'
import { useState } from 'react'
import { isInstalled } from '../../lib/install'
import { enableNotifications } from '../../lib/push'
import { useAlertStore } from '../../store/useAlertStore'
import { useAuthStore } from '../../store/useAuthStore'
import { toast } from '../../store/useToastStore'
import { notificationsSupported, useNotificationPermission } from '../../utils/notify'

// Preferência deste aparelho: não vai para a nuvem.
const HIDDEN_KEY = 'vida-financeira:avisos-oculto'

/** No app instalado, convida a ligar as notificações: sem a permissão do celular nenhum aviso aparece. */
export default function EnableAlerts() {
  const user = useAuthStore((s) => s.user)
  const browser = useAlertStore((s) => s.browser)
  const permission = useNotificationPermission()
  const [hidden, setHidden] = useState(() => !isInstalled() || !notificationsSupported() || localStorage.getItem(HIDDEN_KEY) === 'sim')
  const [error, setError] = useState('')

  if (hidden || (browser && permission === 'granted')) return null

  const enable = async () => {
    const problem = await enableNotifications(user?.id)
    setError(problem)
    if (!problem) toast('Notificações ligadas neste aparelho')
  }
  const close = () => {
    localStorage.setItem(HIDDEN_KEY, 'sim')
    setHidden(true)
  }

  return (
    <section className="card space-y-3" aria-labelledby="enable-alerts-title">
      <div className="flex items-start gap-3">
        <span className="icon-badge">
          <BellRing size={20} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="enable-alerts-title" className="text-base font-semibold">
            Ligue as notificações
          </h2>
          <p className="text-base text-ink/75">Receba os avisos de contas, agenda e check-ins com som, mesmo com o app fechado.</p>
        </div>
        <button type="button" className="icon-btn -mr-2 -mt-1" aria-label="Agora não" onClick={close}>
          <X size={18} aria-hidden="true" />
        </button>
      </div>
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
      <button type="button" className="btn-primary w-full sm:w-auto" onClick={enable}>
        Ligar notificações
      </button>
    </section>
  )
}
