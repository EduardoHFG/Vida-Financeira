// Metas com prazo: progresso, quanto falta e quanto guardar por mês para chegar lá.
import { parseISODate } from './dates.js'

/** Meses entre hoje e o prazo, contando o mês atual (mínimo 1 enquanto o prazo não passou). */
function monthsUntil(todayISO, deadlineISO) {
  const today = parseISODate(todayISO)
  const deadline = parseISODate(deadlineISO)
  const months = (deadline.getFullYear() - today.getFullYear()) * 12 + deadline.getMonth() - today.getMonth()
  return months + (deadline.getDate() >= today.getDate() ? 1 : 0)
}

/**
 * Progresso de uma meta.
 * status: 'done' (chegou lá) | 'late' (prazo passou sem chegar) | 'active'
 */
export function goalProgress(goal, todayISO) {
  const ratio = goal.target > 0 ? Math.min(goal.saved / goal.target, 1) : 0
  const remaining = Math.max(0, Math.round((goal.target - goal.saved) * 100) / 100)
  if (remaining === 0) return { ratio: 1, remaining, monthsLeft: 0, perMonth: 0, status: 'done' }
  if (goal.deadline < todayISO) return { ratio, remaining, monthsLeft: 0, perMonth: remaining, status: 'late' }
  const monthsLeft = Math.max(1, monthsUntil(todayISO, goal.deadline))
  return { ratio, remaining, monthsLeft, perMonth: Math.ceil((remaining / monthsLeft) * 100) / 100, status: 'active' }
}
