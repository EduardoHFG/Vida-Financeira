import { CloudOff } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { useAuthStore } from '../../store/useAuthStore'
import { toast } from '../../store/useToastStore'

/** Aviso enquanto está sem internet e confirmação quando as mudanças chegam na conta. */
export default function OfflineNotice() {
  const status = useAuthStore((s) => s.syncStatus)
  const wasOffline = useRef(false)

  useEffect(() => {
    if (status === 'offline') wasOffline.current = true
    else if (status === 'saved' && wasOffline.current) {
      wasOffline.current = false
      toast('Internet de volta. Tudo salvo na sua conta')
    }
  }, [status])

  return (
    <div role="status" className="mx-auto max-w-6xl">
      {status === 'offline' && (
        <p className="mb-4 flex items-start gap-2 rounded-2xl bg-ink/[.06] p-3 text-sm text-ink/75">
          <CloudOff size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
          Sem internet. Pode usar normalmente: as mudanças ficam guardadas aqui e vão para a sua conta quando a conexão voltar.
        </p>
      )}
    </div>
  )
}
