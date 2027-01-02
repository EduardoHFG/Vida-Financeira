import { nextOccurrence } from './agenda.js'
import { budgetStatus, spendingByCategory } from './budgets.js'
import { pendingInvoices } from './cards.js'
import { daysBetween, formatDateBR, formatMonthLabel, parseISODate, toISODate } from './dates.js'
import { formatCurrency } from './finance.js'
import { isTaskDone, tasksForDay } from './habits.js'

const pad = (n) => String(n).padStart(2, '0')

const whenText = (days) => (days === 0 ? 'hoje' : days === 1 ? 'amanhã' : `em ${days} dias`)

/**
 * Qual antecedência já foi atingida. Usa a mais próxima do evento, para que quem
 * ficou dias sem abrir o site ainda veja o aviso. Retorna null se ainda é cedo.
 */
function reachedOffset(offsets, daysLeft, time, nowHM) {
  const reached = offsets.filter((k) => k > daysLeft || (k === daysLeft && nowHM >= time))
  return reached.length ? Math.min(...reached) : null
}

/** Minutos até o horário do compromisso (pode ser negativo se acabou de começar). */
function minutesUntil(dateISO, time, now) {
  const start = parseISODate(dateISO)
  const [h, m] = time.split(':').map(Number)
  start.setHours(h, m, 0, 0)
  return Math.round((start - now) / 60000)
}

function startsInText(left) {
  if (left <= 0) return 'Começa agora'
  if (left < 60) return `Começa em ${left} min`
  const h = Math.floor(left / 60)
  const m = left % 60
  return `Começa em ${h} h${m ? ` ${m} min` : ''}`
}

/** Até esta quantidade, cada aviso novo vira a própria notificação; acima disso, um resumo só. */
export const MAX_SEPARATE = 6

/** Um exemplo de cada tipo, para o teste das notificações. `rule` é a regra em DEFAULT_ALERT_SETTINGS. */
export const TEST_ALERTS = [
  { rule: 'checkin', area: 'tasks', title: 'Teste: check-ins', body: 'Assim chega o aviso de check-ins pendentes.' },
  { rule: 'agenda', area: 'agenda', title: 'Teste: agenda', body: 'Assim chega o lembrete de um compromisso.' },
  { rule: 'payables', area: 'payables', title: 'Teste: conta a pagar', body: 'Assim chega o aviso de vencimento.' },
  { rule: 'receivables', area: 'receivables', title: 'Teste: valor a receber', body: 'Assim chega o aviso de recebimento.' },
  { rule: 'cards', area: 'cards', title: 'Teste: fatura do cartão', body: 'Assim chega o aviso da fatura.' },
  { rule: 'budgets', area: 'budgets', title: 'Teste: limite de gastos', body: 'Assim chega o aviso de limite perto do fim.' },
]

/** Aviso adiado que ainda não chegou a hora de voltar. `nowMs` é o relógio real (Date.now()). */
export const isSnoozed = (alert, snoozed = {}, nowMs = Date.now()) => (snoozed[alert.id] ?? 0) > nowMs

/**
 * Chave usada para saber se o aviso já foi enviado. Um aviso adiado ganha uma chave nova,
 * para voltar a notificar (uma vez) quando o adiamento acaba.
 */
export const deliveryKey = (alert, snoozed = {}) => (snoozed[alert.id] ? `${alert.id}~${snoozed[alert.id]}` : alert.id)

/** Textos de cada tipo de conta. */
const BILL_TEXT = {
  payable: { label: 'Conta a pagar', overdue: 'Conta a pagar atrasada', icon: '📤' },
  receivable: { label: 'Valor a receber', overdue: 'Valor a receber atrasado', icon: '📥' },
  card: { label: 'Fatura do cartão', overdue: 'Fatura atrasada', icon: '💳' },
}

function billAlerts(items, rule, type, section, todayISO, nowHM) {
  const text = BILL_TEXT[type]
  if (!rule.enabled) return []
  const alerts = []
  for (const item of items) {
    if (item.status === 'done') continue
    const daysLeft = daysBetween(todayISO, item.dueDate)
    const money = formatCurrency(item.amount)

    if (daysLeft < 0) {
      if (!rule.overdue) continue
      alerts.push({
        id: `${type}:${item.id}:${item.dueDate}:overdue`,
        type,
        section,
        severity: 'danger',
        icon: '⚠️',
        title: `${text.overdue}: ${item.from}`,
        body: `${money} · venceu em ${formatDateBR(item.dueDate)}`,
      })
      continue
    }

    const offset = reachedOffset(rule.offsets, daysLeft, rule.time, nowHM)
    if (offset === null) continue
    alerts.push({
      id: `${type}:${item.id}:${item.dueDate}:${offset}`,
      type,
      section,
      severity: daysLeft <= 1 ? 'warning' : 'info',
      icon: text.icon,
      title: `${text.label}: ${item.from}`,
      body: `${money} · vence ${whenText(daysLeft)} (${formatDateBR(item.dueDate)})`,
    })
  }
  return alerts
}

/** Limites por categoria: avisa quando passa do aviso escolhido (ex.: 80%) e quando estoura. */
function budgetAlerts({ transactions, cardData, budgetLimits, rule, now }) {
  if (!rule.enabled || budgetLimits.length === 0) return []
  const month = toISODate(now).slice(0, 7)
  const monthName = formatMonthLabel(now).split(' de ')[0]
  const spending = spendingByCategory({ transactions, cardData, month })
  return budgetStatus(budgetLimits, spending, rule.threshold)
    .filter((b) => b.level !== 'ok')
    .map((b) => ({
      id: `budget:${b.category}:${month}:${b.level}`,
      type: 'budget',
      section: 'budgets',
      severity: b.level === 'over' ? 'danger' : 'warning',
      icon: '📊',
      title: b.level === 'over' ? `Limite estourado: ${b.category}` : `Limite quase no fim: ${b.category}`,
      body: `${formatCurrency(b.spent)} de ${formatCurrency(b.amount)} em ${monthName} (${Math.round(b.ratio * 100)}%)`,
    }))
}

/** Monta a lista de avisos ativos. Função pura: tudo vem por parâmetro. */
export function buildAlerts({ tasks, appointments, payables, receivables, transactions = [], cardData = {}, budgetLimits = [], settings, now = new Date() }) {
  const todayISO = toISODate(now)
  const nowHM = `${pad(now.getHours())}:${pad(now.getMinutes())}`
  const alerts = []

  if (settings.checkin.enabled && nowHM >= settings.checkin.time) {
    const pending = tasksForDay(tasks, todayISO, todayISO).filter(
      (t) => !isTaskDone(t, todayISO) && (!settings.checkin.onlyHigh || t.priority === 'high'),
    )
    if (pending.length) {
      alerts.push({
        id: `checkin:${todayISO}`,
        type: 'checkin',
        section: 'tasks',
        severity: 'warning',
        icon: '✅',
        title: `${pending.length === 1 ? 'Falta 1 check-in' : `Faltam ${pending.length} check-ins`} para finalizar o dia`,
        body: pending.map((t) => t.title).join(', '),
      })
    }
  }

  if (settings.agenda.enabled) {
    for (const appointment of appointments) {
      if (appointment.alert === false) continue
      // Compromissos que se repetem avisam da próxima vez; concluídos e horários que já passaram não contam.
      const date = nextOccurrence(appointment, todayISO, nowHM)
      if (!date) continue
      const a = { ...appointment, date }
      // Pouco antes do horário: um lembrete próprio, que toma o lugar do aviso do dia.
      const minutes = settings.agenda.minutes ?? []
      if (a.time && minutes.length) {
        const left = minutesUntil(a.date, a.time, now)
        const reached = minutes.filter((m) => m >= left)
        if (reached.length) {
          alerts.push({
            id: `agenda:${a.id}:${a.date}:m${Math.min(...reached)}`,
            type: 'agenda',
            section: 'agenda',
            severity: 'warning',
            icon: '⏰',
            title: a.title,
            body: `${startsInText(left)} · às ${a.time}${a.location ? ` · ${a.location}` : ''}`,
          })
          continue
        }
      }
      const daysLeft = daysBetween(todayISO, a.date)
      const offset = reachedOffset(settings.agenda.offsets, daysLeft, settings.agenda.time, nowHM)
      if (offset === null) continue
      const when = whenText(daysLeft)
      alerts.push({
        id: `agenda:${a.id}:${a.date}:${offset}`,
        type: 'agenda',
        section: 'agenda',
        severity: daysLeft <= 1 ? 'warning' : 'info',
        icon: '📅',
        title: a.title,
        body: `${when[0].toUpperCase()}${when.slice(1)}${a.time ? ` às ${a.time}` : ''} · ${formatDateBR(a.date)}${a.location ? ` · ${a.location}` : ''}`,
      })
    }
  }

  alerts.push(...billAlerts(payables, settings.payables, 'payable', 'payables', todayISO, nowHM))
  alerts.push(...billAlerts(receivables, settings.receivables, 'receivable', 'receivables', todayISO, nowHM))
  alerts.push(...billAlerts(pendingInvoices(cardData, todayISO), settings.cards, 'card', 'cards', todayISO, nowHM))
  alerts.push(...budgetAlerts({ transactions, cardData, budgetLimits, rule: settings.budgets, now }))

  const weight = { danger: 0, warning: 1, info: 2 }
  return alerts.sort((a, b) => weight[a.severity] - weight[b.severity])
}
