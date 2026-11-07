import { addDays, parseISODate, toISODate } from './dates'

// Funções puras para os valores a receber.

/** Situação de um item no dia informado: recebido, atrasado, vence hoje ou pendente. */
export function getReceivableStatus(item, todayISO = toISODate(new Date())) {
  if (item.status === 'received') return 'received'
  if (item.dueDate < todayISO) return 'overdue'
  if (item.dueDate === todayISO) return 'today'
  return 'pending'
}

/** Quantos dias faltam (positivo) ou passaram (negativo) do vencimento. */
export function daysUntil(iso, todayISO = toISODate(new Date())) {
  const ms = parseISODate(iso) - parseISODate(todayISO)
  return Math.round(ms / 86400000)
}

/** Texto amigável do prazo. Ex.: "Vence em 3 dias", "Atrasado há 2 dias". */
export function describeDue(item, todayISO = toISODate(new Date())) {
  const days = daysUntil(item.dueDate, todayISO)
  if (days === 0) return 'Vence hoje'
  if (days === 1) return 'Vence amanhã'
  if (days > 1) return `Vence em ${days} dias`
  if (days === -1) return 'Atrasado há 1 dia'
  return `Atrasado há ${Math.abs(days)} dias`
}

/** Totais para os cards do topo. */
export function summarizeReceivables(receivables, todayISO = toISODate(new Date())) {
  const in30 = toISODate(addDays(parseISODate(todayISO), 30))
  const month = todayISO.slice(0, 7)
  const sum = (list) => list.reduce((s, r) => s + r.amount, 0)

  const pending = receivables.filter((r) => r.status !== 'received')
  const overdue = pending.filter((r) => r.dueDate < todayISO)
  const next30 = pending.filter((r) => r.dueDate >= todayISO && r.dueDate <= in30)
  const receivedThisMonth = receivables.filter((r) => r.status === 'received' && r.receivedAt?.startsWith(month))

  return {
    pending: sum(pending),
    pendingCount: pending.length,
    overdue: sum(overdue),
    overdueCount: overdue.length,
    next30: sum(next30),
    next30Count: next30.length,
    receivedThisMonth: sum(receivedThisMonth),
  }
}

/** Aplica o filtro da lista e ordena (atrasados/próximos primeiro; recebidos pelo mais recente). */
export function filterReceivables(receivables, filter, todayISO = toISODate(new Date())) {
  const list = receivables.filter((r) => {
    const status = getReceivableStatus(r, todayISO)
    if (filter === 'pending') return status !== 'received'
    if (filter === 'overdue') return status === 'overdue'
    if (filter === 'received') return status === 'received'
    return true
  })
  return list.sort((a, b) => {
    const aDone = a.status === 'received'
    const bDone = b.status === 'received'
    if (aDone !== bDone) return aDone ? 1 : -1
    if (aDone) return (b.receivedAt ?? '').localeCompare(a.receivedAt ?? '')
    return a.dueDate.localeCompare(b.dueDate)
  })
}
