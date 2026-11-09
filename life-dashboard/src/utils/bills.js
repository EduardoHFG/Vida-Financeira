import { addDays, daysBetween, parseISODate, toISODate } from './dates'

// Funções puras para contas a receber e a pagar (as duas têm o mesmo formato).

const today = () => toISODate(new Date())

/** Situação de um item: concluído, atrasado, vence hoje ou pendente. */
export function getBillStatus(item, todayISO = today()) {
  if (item.status === 'done') return 'done'
  if (item.dueDate < todayISO) return 'overdue'
  if (item.dueDate === todayISO) return 'today'
  return 'pending'
}

/** Texto amigável do prazo. Ex.: "Vence em 3 dias", "Atrasado há 2 dias". */
export function describeDue(item, todayISO = today()) {
  const days = daysBetween(todayISO, item.dueDate)
  if (days === 0) return 'Vence hoje'
  if (days === 1) return 'Vence amanhã'
  if (days > 1) return `Vence em ${days} dias`
  if (days === -1) return 'Atrasado há 1 dia'
  return `Atrasado há ${Math.abs(days)} dias`
}

/** Total ainda pendente. */
export const sumPending = (items) => items.filter((r) => r.status !== 'done').reduce((s, r) => s + r.amount, 0)

/** Totais para os cards do topo. */
export function summarizeBills(items, todayISO = today()) {
  const in30 = toISODate(addDays(parseISODate(todayISO), 30))
  const month = todayISO.slice(0, 7)
  const sum = (list) => list.reduce((s, r) => s + r.amount, 0)

  const pending = items.filter((r) => r.status !== 'done')
  const overdue = pending.filter((r) => r.dueDate < todayISO)
  const next30 = pending.filter((r) => r.dueDate >= todayISO && r.dueDate <= in30)
  const doneThisMonth = items.filter((r) => r.status === 'done' && r.doneAt?.startsWith(month))

  return {
    pending: sum(pending),
    pendingCount: pending.length,
    overdue: sum(overdue),
    overdueCount: overdue.length,
    next30: sum(next30),
    next30Count: next30.length,
    doneThisMonth: sum(doneThisMonth),
  }
}

/** Aplica o filtro da lista e ordena (próximos primeiro; concluídos pelo mais recente). */
export function filterBills(items, filter, todayISO = today()) {
  const list = items.filter((r) => {
    const status = getBillStatus(r, todayISO)
    if (filter === 'pending') return status !== 'done'
    if (filter === 'overdue') return status === 'overdue'
    if (filter === 'done') return status === 'done'
    return true
  })
  return list.sort((a, b) => {
    const aDone = a.status === 'done'
    const bDone = b.status === 'done'
    if (aDone !== bDone) return aDone ? 1 : -1
    if (aDone) return (b.doneAt ?? '').localeCompare(a.doneAt ?? '')
    return a.dueDate.localeCompare(b.dueDate)
  })
}
