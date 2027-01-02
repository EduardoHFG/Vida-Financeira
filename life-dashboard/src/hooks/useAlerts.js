import { useEffect, useMemo, useRef, useState } from 'react'
import { playAlertSound } from '../lib/sounds'
import { useAgendaStore } from '../store/useAgendaStore'
import { useAlertStore } from '../store/useAlertStore'
import { useBudgetStore } from '../store/useBudgetStore'
import { useCardStore } from '../store/useCardStore'
import { useFinanceStore } from '../store/useFinanceStore'
import { usePayableStore } from '../store/usePayableStore'
import { useReceivableStore } from '../store/useReceivableStore'
import { useTaskStore } from '../store/useTaskStore'
import { buildAlerts, deliveryKey, isSnoozed, MAX_SEPARATE } from '../utils/alerts'
import { showNotification, useNotificationPermission } from '../utils/notify'

/**
 * Calcula os avisos ativos, reavalia a cada 30 segundos e
 * dispara a notificação do navegador uma única vez por aviso.
 */
export function useAlerts() {
  const tasks = useTaskStore((s) => s.tasks)
  const appointments = useAgendaStore((s) => s.appointments)
  const payables = usePayableStore((s) => s.items)
  const receivables = useReceivableStore((s) => s.items)
  const transactions = useFinanceStore((s) => s.transactions)
  const cards = useCardStore((s) => s.cards)
  const purchases = useCardStore((s) => s.purchases)
  const payments = useCardStore((s) => s.payments)
  const budgetLimits = useBudgetStore((s) => s.limits)
  const settings = useAlertStore()
  const permission = useNotificationPermission()
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const tick = () => setNow(new Date())
    const timer = setInterval(tick, 30000)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [])

  const alerts = useMemo(
    () =>
      buildAlerts({
        tasks,
        appointments,
        payables,
        receivables,
        transactions,
        cardData: { cards, purchases, payments },
        budgetLimits,
        settings,
        now,
      }).filter((a) => !settings.dismissed[a.id] && !isSnoozed(a, settings.snoozed, now.getTime())),
    [tasks, appointments, payables, receivables, transactions, cards, purchases, payments, budgetLimits, settings, now],
  )

  // Som quando aparece um aviso novo com o site aberto (os que já estavam ao abrir não tocam).
  // Um aviso adiado que volta conta como novo.
  const seen = useRef(null)
  useEffect(() => {
    const ids = alerts.map((a) => deliveryKey(a, settings.snoozed))
    if (seen.current === null) {
      seen.current = new Set(ids)
      return
    }
    const added = ids.filter((id) => !seen.current.has(id))
    ids.forEach((id) => seen.current.add(id))
    if (added.length) playAlertSound()
  }, [alerts, settings.snoozed])

  useEffect(() => {
    // Sem a permissão do aparelho nada aparece: não marca como avisado, para avisar quando ela for ligada.
    if (!settings.browser || permission !== 'granted') return
    const fresh = alerts.filter((a) => !settings.notified[deliveryKey(a, settings.snoozed)])
    if (!fresh.length) return
    settings.markNotified(fresh.map((a) => deliveryKey(a, settings.snoozed)))
    playAlertSound()

    // Muitos avisos de uma vez viram uma notificação só. Tocar na notificação abre a página do aviso.
    if (fresh.length > MAX_SEPARATE) {
      showNotification(`Você tem ${fresh.length} novos avisos`, {
        body: fresh.slice(0, 3).map((a) => a.title).join(' · '),
        tag: 'resumo',
        data: { area: 'alertas' },
      })
    } else {
      fresh.forEach((a) => showNotification(a.title, { body: a.body, tag: a.id, data: { area: a.section } }))
    }
  }, [alerts, settings, permission])

  return alerts
}
