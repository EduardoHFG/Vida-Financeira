import { useState } from 'react'
import { ALERT_OFFSETS } from '../../constants'
import { pushAvailable, subscribePush, unsubscribePush } from '../../lib/push'
import { useAlertStore } from '../../store/useAlertStore'
import { useAuthStore } from '../../store/useAuthStore'
import { notificationsSupported, requestNotificationPermission, showNotification } from '../../utils/notify'

const SEVERITY = {
  danger: 'border-red-200 bg-red-50 dark:border-red-500/20 dark:bg-red-500/10',
  warning: 'border-amber-200 bg-amber-50 dark:border-amber-500/20 dark:bg-amber-500/10',
  info: 'border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/40',
}

/** Lista de avisos (também usada na visão geral). */
export function AlertList({ alerts, onOpen }) {
  const dismiss = useAlertStore((s) => s.dismiss)

  return (
    <ul className="space-y-2">
      {alerts.map((alert) => (
        <li key={alert.id} className={`flex items-start gap-3 rounded-2xl border p-3 ${SEVERITY[alert.severity]}`}>
          <span aria-hidden className="text-lg leading-6">{alert.icon}</span>
          <button className="min-w-0 flex-1 text-left" onClick={() => onOpen(alert.section)}>
            <p className="text-sm font-semibold">{alert.title}</p>
            <p className="text-xs text-slate-600 dark:text-slate-400">{alert.body}</p>
          </button>
          <button className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-slate-400 hover:bg-black/5 dark:hover:bg-white/10" title="Dispensar" aria-label={`Dispensar: ${alert.title}`} onClick={() => dismiss(alert.id)}>✕</button>
        </li>
      ))}
    </ul>
  )
}

/** Configuração de um tipo de aviso. */
function RuleCard({ ruleKey, title, description, hint, children, offsets = true }) {
  const rule = useAlertStore((s) => s[ruleKey])
  const updateRule = useAlertStore((s) => s.updateRule)

  const toggleOffset = (value) => {
    const next = rule.offsets.includes(value) ? rule.offsets.filter((o) => o !== value) : [...rule.offsets, value]
    updateRule(ruleKey, { offsets: next })
  }

  return (
    <article className="space-y-3 rounded-2xl border border-slate-100 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-800/30">
      <label className="flex cursor-pointer items-start justify-between gap-3">
        <span>
          <span className="block text-sm font-semibold">{title}</span>
          <span className="block text-xs text-slate-500 dark:text-slate-400">{description}</span>
        </span>
        <input type="checkbox" className="mt-0.5 h-5 w-5 accent-indigo-600" checked={rule.enabled} onChange={(e) => updateRule(ruleKey, { enabled: e.target.checked })} aria-label={`Ativar: ${title}`} />
      </label>

      {rule.enabled && (
        <>
          {offsets && (
            <div>
              <span className="label">Quando avisar</span>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label={`Quando avisar: ${title}`}>
                {ALERT_OFFSETS.map((o) => (
                  <button
                    key={o.value}
                    type="button"
                    aria-pressed={rule.offsets.includes(o.value)}
                    onClick={() => toggleOffset(o.value)}
                    className={`chip ${rule.offsets.includes(o.value) ? '!border-indigo-500 !bg-indigo-50 !text-indigo-700 dark:!bg-indigo-500/15 dark:!text-indigo-300' : ''}`}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <label className="flex items-center gap-2 text-sm">
              {hint}
              <input className="input w-auto" type="time" value={rule.time} onChange={(e) => e.target.value && updateRule(ruleKey, { time: e.target.value })} />
            </label>
            {children?.(rule, (patch) => updateRule(ruleKey, patch))}
          </div>
        </>
      )}
    </article>
  )
}

const Check = ({ checked, onChange, label }) => (
  <label className="flex items-center gap-2 text-sm">
    <input type="checkbox" className="h-4 w-4 accent-indigo-600" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    {label}
  </label>
)

/** Tela de alertas: avisos ativos e preferências. */
export default function AlertsWidget({ alerts, onOpen }) {
  const browser = useAlertStore((s) => s.browser)
  const setBrowser = useAlertStore((s) => s.setBrowser)
  const restoreAll = useAlertStore((s) => s.restoreAll)
  const hasDismissed = useAlertStore((s) => Object.keys(s.dismissed).length > 0)
  const user = useAuthStore((s) => s.user)
  const [message, setMessage] = useState('')
  const closedSite = Boolean(user) && pushAvailable()

  const disableBrowser = () => {
    setBrowser(false)
    unsubscribePush().catch(() => {})
  }

  const enableBrowser = async () => {
    const permission = await requestNotificationPermission()
    if (permission === 'granted') {
      setBrowser(true)
      setMessage('')
      showNotification('Notificações ativadas', { body: 'Os avisos que você escolheu vão aparecer aqui.' })
      if (user) {
        subscribePush(user.id).catch(() => setMessage('As notificações com o site fechado não puderam ser ativadas neste aparelho.'))
      }
    } else {
      setMessage('O navegador não permitiu. Libere as notificações deste site nas configurações do navegador.')
    }
  }

  return (
    <div className="grid items-start gap-6 xl:grid-cols-2">
      <section className="card space-y-4" aria-label="Avisos ativos">
        <header className="flex items-center justify-between gap-2">
          <h2 className="card-title"><span className="icon-badge bg-amber-100 dark:bg-amber-500/15">🔔</span>Avisos ativos</h2>
          {hasDismissed && <button className="btn-ghost text-xs" onClick={restoreAll}>Restaurar dispensados</button>}
        </header>
        {alerts.length === 0 ? <p className="empty">Nenhum aviso agora 🎉</p> : <AlertList alerts={alerts} onOpen={onOpen} />}
      </section>

      <section className="card space-y-4" aria-label="Preferências de alerta">
        <h2 className="card-title">O que avisar e quando</h2>

        <div className="space-y-2 rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4 dark:border-indigo-500/20 dark:bg-indigo-500/10">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold">Notificações do navegador</p>
            {!notificationsSupported() ? (
              <span className="text-xs text-slate-500">Não disponível neste navegador</span>
            ) : browser ? (
              <button className="btn-outline" onClick={disableBrowser}>Desativar</button>
            ) : (
              <button className="btn-primary" onClick={enableBrowser}>Ativar</button>
            )}
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            {closedSite
              ? 'Chegam neste aparelho mesmo com o site fechado. Os avisos são verificados a cada 10 minutos.'
              : 'Funcionam com o site aberto, mesmo em outra aba. Entre na sua conta para receber também com o site fechado.'}
          </p>
          {message && <p className="text-xs font-medium text-red-600 dark:text-red-400" role="alert">{message}</p>}
        </div>

        <RuleCard ruleKey="checkin" title="Check-ins pendentes" description="Mostra o que falta para finalizar o dia." hint="Avisar a partir das" offsets={false}>
          {(rule, update) => <Check checked={rule.onlyHigh} onChange={(onlyHigh) => update({ onlyHigh })} label="Só prioridade alta" />}
        </RuleCard>
        <RuleCard ruleKey="agenda" title="Compromissos da agenda" description="Avisos antes de cada compromisso." hint="Horário do aviso" />
        <RuleCard ruleKey="payables" title="Contas a pagar" description="Vencimentos das suas contas." hint="Horário do aviso">
          {(rule, update) => <Check checked={rule.overdue} onChange={(overdue) => update({ overdue })} label="Avisar contas atrasadas" />}
        </RuleCard>
        <RuleCard ruleKey="receivables" title="Valores a receber" description="Datas previstas de recebimento." hint="Horário do aviso">
          {(rule, update) => <Check checked={rule.overdue} onChange={(overdue) => update({ overdue })} label="Avisar valores atrasados" />}
        </RuleCard>
      </section>
    </div>
  )
}
