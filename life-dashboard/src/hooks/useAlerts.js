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
import { buildAlerts } from '../utils/alerts'
import { showNotification } from '../utils/notify'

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
      }).filter((a) => !settings.dismissed[a.id]),
    [tasks, appointments, payables, receivables, transactions, cards, purchases, payments, budgetLimits, settings, now],
  )

  // Som quando aparece um aviso novo com o site aberto (os que já estavam ao abrir não tocam).
  const seen = useRef(null)
  useEffect(() => {
    const ids = alerts.map((a) => a.id)
    if (seen.current === null) {
      seen.current = new Set(ids)
      return
    }
    const added = ids.filter((id) => !seen.current.has(id))
    ids.forEach((id) => seen.current.add(id))
    if (added.length) playAlertSound()
  }, [alerts])

  useEffect(() => {
    if (!settings.browser) return
    const fresh = alerts.filter((a) => !settings.notified[a.id])
    if (!fresh.length) return
    settings.markNotified(fresh.map((a) => a.id))
    playAlertSound()

    // Muitos avisos de uma vez viram uma notificação só.
    if (fresh.length > 3) {
      showNotification(`Você tem ${fresh.length} novos avisos`, {
        body: fresh.slice(0, 3).map((a) => a.title).join(' · '),
      })
    } else {
      fresh.forEach((a) => showNotification(a.title, { body: a.body, tag: a.id }))
    }
  }, [alerts, settings])

  return alerts
}
