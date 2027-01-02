import { AlarmClock, Bell, BellRing, CalendarDays, CreditCard, Gauge, Inbox, ListChecks, Send, TriangleAlert, Volume2, X } from 'lucide-react'
import { AnimatePresence, m } from 'motion/react'
import { useState } from 'react'
import { ALERT_MINUTES, ALERT_OFFSETS } from '../../constants'
import { enableNotifications, pushAvailable, testAllAlerts, unsubscribePush } from '../../lib/push'
import { playAlertSound, playMoneySound, playTabSound, setSoundEnabled, useSoundEnabled } from '../../lib/sounds'
import { useAlertStore } from '../../store/useAlertStore'
import { useAuthStore } from '../../store/useAuthStore'
import { toast } from '../../store/useToastStore'
import { foldMotion } from '../ui/motion'
import { TEST_ALERTS } from '../../utils/alerts'
import { notificationsSupported, showNotification, useNotificationPermission } from '../../utils/notify'

const SEVERITY = {
  danger: 'border-data-out/40 bg-data-out/10',
  warning: 'border-warn/40 bg-warn/10',
  info: 'border-ink/10 bg-ink/[.04]',
}

/** Ícone por tipo de aviso (os avisos vêm de utils/alerts.js). */
const TYPE_ICONS = { checkin: ListChecks, agenda: CalendarDays, payable: Send, receivable: Inbox, card: CreditCard, budget: Gauge }

const hm = (date) => date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })

/** Opções de "Adiar": cada uma devolve até quando o aviso fica escondido. */
const SNOOZE_OPTIONS = [
  { label: 'Em 1 hora', until: () => Date.now() + 3600_000 },
  { label: 'Em 3 horas', until: () => Date.now() + 3 * 3600_000 },
  {
    label: 'Amanhã às 8h',
    until: () => {
      const d = new Date()
      d.setDate(d.getDate() + 1)
      d.setHours(8, 0, 0, 0)
      return d.getTime()
    },
  },
]

/** Lista de avisos (também usada na área "Hoje"). */
export function AlertList({ alerts, onOpen }) {
  const dismiss = useAlertStore((s) => s.dismiss)
  const snooze = useAlertStore((s) => s.snooze)
  const [snoozing, setSnoozing] = useState(null)

  const snoozeFor = (alert, option) => {
    const until = option.until()
    snooze(alert.id, until)
    setSnoozing(null)
    const date = new Date(until)
    toast(date.toDateString() === new Date().toDateString() ? `Aviso adiado até ${hm(date)}` : `Aviso adiado para amanhã às ${hm(date)}`)
  }

  return (
    <ul className="space-y-2">
      {alerts.map((alert) => {
        const Icon = alert.severity === 'danger' ? TriangleAlert : TYPE_ICONS[alert.type] ?? Bell
        const open = snoozing === alert.id
        return (
          <li key={alert.id} className={`glass rounded-3xl border p-3 sm:p-4 ${SEVERITY[alert.severity]}`}>
            <div className="flex flex-wrap items-start gap-x-3">
              <span className={`icon-badge ${alert.severity === 'danger' ? 'text-loss' : alert.severity === 'warning' ? 'text-warn' : ''}`} aria-hidden="true">
                <Icon size={20} />
              </span>
              <button className="min-w-0 flex-1 basis-48 rounded-2xl py-1 text-left" onClick={() => onOpen(alert.section)}>
                <p className="text-base font-semibold">{alert.title}</p>
                <p className="text-sm text-ink/75">{alert.body}</p>
              </button>
              <div className="ml-auto flex shrink-0 items-center">
                <button
                  className="icon-btn"
                  title="Adiar"
                  aria-label={`Adiar: ${alert.title}`}
                  aria-expanded={open}
                  onClick={() => setSnoozing(open ? null : alert.id)}
                >
                  <AlarmClock size={18} aria-hidden="true" />
                </button>
                <button className="icon-btn" title="Dispensar" aria-label={`Dispensar: ${alert.title}`} onClick={() => dismiss(alert.id)}>
                  <X size={18} aria-hidden="true" />
                </button>
              </div>
            </div>
            <AnimatePresence initial={false}>
              {open && (
                <m.div key="adiar" className="overflow-hidden" {...foldMotion}>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5 pl-1 sm:pl-14" role="group" aria-label={`Adiar: ${alert.title}`}>
                    <span className="mr-1 text-sm text-muted">Lembrar de novo:</span>
                    {SNOOZE_OPTIONS.map((option) => (
                      <button key={option.label} type="button" className="chip" onClick={() => snoozeFor(alert, option)}>
                        {option.label}
                      </button>
                    ))}
                  </div>
                </m.div>
              )}
            </AnimatePresence>
          </li>
        )
      })}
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
    <article className="stat space-y-4">
      <label className="flex cursor-pointer items-start justify-between gap-3">
        <span>
          <span className="block text-base font-semibold">{title}</span>
          <span className="block text-sm text-muted">{description}</span>
        </span>
        <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-highlight" checked={rule.enabled} onChange={(e) => updateRule(ruleKey, { enabled: e.target.checked })} aria-label={`Ativar: ${title}`} />
      </label>

      {rule.enabled && (
        <>
          {offsets && (
            <div>
              <span className="label">Quando avisar</span>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label={`Quando avisar: ${title}`}>
                {ALERT_OFFSETS.map((o) => (
                  <button key={o.value} type="button" aria-pressed={rule.offsets.includes(o.value)} onClick={() => toggleOffset(o.value)} className="chip">
                    {o.label}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <label className="flex items-center gap-2 text-base">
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

/** Limites por categoria: a partir de quantos % do limite avisar. */
function BudgetRule() {
  const rule = useAlertStore((s) => s.budgets)
  const updateRule = useAlertStore((s) => s.updateRule)
  return (
    <article className="stat space-y-4">
      <label className="flex cursor-pointer items-start justify-between gap-3">
        <span>
          <span className="block text-base font-semibold">Limites de gastos</span>
          <span className="block text-sm text-muted">Quando uma categoria chega perto do limite do mês e quando passa dele.</span>
        </span>
        <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-highlight" checked={rule.enabled} onChange={(e) => updateRule('budgets', { enabled: e.target.checked })} aria-label="Ativar: Limites de gastos" />
      </label>
      {rule.enabled && (
        <div>
          <span className="label">Avisar quando chegar a</span>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Avisar quando chegar a">
            {[70, 80, 90].map((value) => (
              <button key={value} type="button" className="chip" aria-pressed={rule.threshold === value} onClick={() => updateRule('budgets', { threshold: value })}>
                {value}% do limite
              </button>
            ))}
          </div>
        </div>
      )}
    </article>
  )
}

const Check = ({ checked, onChange, label }) => (
  <label className="flex min-h-11 cursor-pointer items-center gap-2 text-base">
    <input type="checkbox" className="h-5 w-5 accent-highlight" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    {label}
  </label>
)

/** Sons do site neste aparelho. Ao ligar, toca o som para a pessoa ouvir como é. */
function SoundSettings() {
  const alertOn = useSoundEnabled('alert')
  const tabOn = useSoundEnabled('tab')
  const moneyOn = useSoundEnabled('money')
  return (
    <div className="stat space-y-1">
      <p className="flex items-center gap-2 text-base font-semibold">
        <Volume2 size={18} aria-hidden="true" />
        Sons
      </p>
      <Check
        checked={alertOn}
        onChange={(on) => {
          setSoundEnabled('alert', on)
          if (on) playAlertSound()
        }}
        label="Tocar um aviso quando chegar notificação"
      />
      <Check
        checked={tabOn}
        onChange={(on) => {
          setSoundEnabled('tab', on)
          if (on) playTabSound()
        }}
        label="Toque baixinho ao trocar de aba"
      />
      <Check
        checked={moneyOn}
        onChange={(on) => {
          setSoundEnabled('money', on)
          if (on) playMoneySound()
        }}
        label="Caixa registradora quando entra dinheiro"
      />
      <p className="text-sm text-ink/75">Valem só neste aparelho e tocam com o site aberto. Com o site fechado, a notificação usa o som do celular.</p>
    </div>
  )
}

/** Avisos ativos e preferências: o que avisar e quando. */
export default function AlertsWidget({ alerts, onOpen }) {
  const permission = useNotificationPermission()
  // Ligado de verdade: a escolha da pessoa E a permissão do aparelho.
  const browser = useAlertStore((s) => s.browser) && permission === 'granted'
  const setBrowser = useAlertStore((s) => s.setBrowser)
  const restoreAll = useAlertStore((s) => s.restoreAll)
  const hasDismissed = useAlertStore((s) => Object.keys(s.dismissed).length > 0 || Object.values(s.snoozed).some((until) => until > Date.now()))
  const user = useAuthStore((s) => s.user)
  const [message, setMessage] = useState('')
  const [testing, setTesting] = useState(false)
  const closedSite = Boolean(user) && pushAvailable()

  const disableBrowser = () => {
    setBrowser(false)
    unsubscribePush().catch(() => {})
  }

  const enableBrowser = async () => setMessage(await enableNotifications(user?.id))

  /** Teste completo: o servidor espera 10 segundos e manda um exemplo de cada tipo ligado. */
  const testAll = async () => {
    setMessage('')
    setTesting(true)
    try {
      const settings = useAlertStore.getState()
      const { delivered } = await testAllAlerts(
        user.id,
        TEST_ALERTS.map((t) => t.rule).filter((rule) => settings[rule].enabled),
        () => toast('Feche o app agora. Os avisos chegam em 10 segundos', { duration: 8000 }),
      )
      if (delivered === 0) setMessage('O servidor não conseguiu entregar. Desative e ative as notificações e tente de novo.')
      else toast('Teste enviado')
    } catch (error) {
      setMessage(error.message)
    } finally {
      setTesting(false)
    }
  }

  return (
    <div className="grid items-start gap-6 xl:grid-cols-2">
      <section className="card space-y-4" aria-labelledby="active-alerts-title">
        <header className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="active-alerts-title" className="card-title">
            <span className="icon-badge">
              <Bell size={20} aria-hidden="true" />
            </span>
            Avisos ativos
          </h2>
          {hasDismissed && (
            <button className="btn-ghost" onClick={restoreAll}>
              Mostrar dispensados e adiados
            </button>
          )}
        </header>
        {alerts.length === 0 ? <p className="empty">Nenhum aviso agora.</p> : <AlertList alerts={alerts} onOpen={onOpen} />}
      </section>

      <section className="card space-y-4" aria-labelledby="alert-settings-title">
        <h2 id="alert-settings-title" className="card-title">
          O que avisar e quando
        </h2>

        <div className="stat space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-base font-semibold">Notificações neste aparelho</p>
            {!notificationsSupported() ? (
              <span className="text-sm text-muted">Não disponível neste navegador</span>
            ) : browser ? (
              <button className="btn-outline" onClick={disableBrowser}>
                Desativar
              </button>
            ) : (
              <button className="btn-primary" onClick={enableBrowser}>
                Ativar
              </button>
            )}
          </div>
          <p className="text-sm text-ink/75">
            {closedSite
              ? 'Chegam com som mesmo com o app fechado. Os avisos são verificados a cada 10 minutos.'
              : 'Funcionam com o site aberto, mesmo em outra aba. Entre na sua conta para receber também com o site fechado.'}{' '}
            Tocar na notificação abre a página do aviso.
          </p>
          {browser && (
            <button
              type="button"
              className="btn-ghost -ml-2"
              disabled={testing}
              onClick={
                closedSite
                  ? testAll
                  : () => {
                      playAlertSound()
                      showNotification('Teste do Vida Financeira', { body: 'Se você está vendo isto, as notificações funcionam neste aparelho.', tag: 'teste', data: { area: 'alertas' } })
                      toast('Notificação de teste enviada')
                    }
              }
            >
              <BellRing size={18} aria-hidden="true" />
              {testing ? 'Enviando o teste…' : closedSite ? 'Testar todos os avisos' : 'Enviar notificação de teste'}
            </button>
          )}
          {browser && closedSite && (
            <details className="text-sm text-ink/75">
              <summary className="min-h-11 cursor-pointer py-3 font-medium text-ink">O aviso não chegou ou não tocou?</summary>
              <ul className="list-disc space-y-1.5 pl-5">
                <li>Veja se o celular não está no silencioso ou no modo Não perturbe.</li>
                <li>Nas configurações do celular, abra Notificações, procure Vida Financeira e deixe ligados o som e a exibição na tela.</li>
                <li>Em Bateria, deixe o Chrome e o Vida Financeira sem restrições. Em Xiaomi, Redmi e POCO, ligue também o Início automático dos dois.</li>
              </ul>
            </details>
          )}
          {message && (
            <p className="field-error" role="alert">
              {message}
            </p>
          )}
        </div>

        <SoundSettings />

        <RuleCard ruleKey="checkin"title="Check-ins pendentes" description="Mostra o que falta para finalizar o dia." hint="Avisar a partir das" offsets={false}>
          {(rule, update) => <Check checked={rule.onlyHigh} onChange={(onlyHigh) => update({ onlyHigh })} label="Só prioridade alta" />}
        </RuleCard>
        <RuleCard ruleKey="agenda" title="Compromissos da agenda" description="Avisos antes de cada compromisso." hint="Horário do aviso">
          {(rule, update) => (
            <div className="w-full">
              <span className="label">Lembrete pouco antes (compromissos com horário)</span>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Lembrete pouco antes do compromisso">
                {ALERT_MINUTES.map((o) => {
                  const minutes = rule.minutes ?? []
                  const on = minutes.includes(o.value)
                  return (
                    <button
                      key={o.value}
                      type="button"
                      className="chip"
                      aria-pressed={on}
                      onClick={() => update({ minutes: on ? minutes.filter((m) => m !== o.value) : [...minutes, o.value] })}
                    >
                      {o.label}
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </RuleCard>
        <RuleCard ruleKey="payables" title="Contas a pagar" description="Vencimentos das suas contas." hint="Horário do aviso">
          {(rule, update) => <Check checked={rule.overdue} onChange={(overdue) => update({ overdue })} label="Avisar contas atrasadas" />}
        </RuleCard>
        <RuleCard ruleKey="receivables" title="Valores a receber" description="Datas previstas de recebimento." hint="Horário do aviso">
          {(rule, update) => <Check checked={rule.overdue} onChange={(overdue) => update({ overdue })} label="Avisar valores atrasados" />}
        </RuleCard>
        <RuleCard ruleKey="cards" title="Faturas do cartão" description="Vencimento das faturas com valor em aberto." hint="Horário do aviso">
          {(rule, update) => <Check checked={rule.overdue} onChange={(overdue) => update({ overdue })} label="Avisar faturas atrasadas" />}
        </RuleCard>
        <BudgetRule />
      </section>
    </div>
  )
}
