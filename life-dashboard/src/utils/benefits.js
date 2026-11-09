import { addMonths, parseISODate, toISODate } from './dates'

// Funções puras para benefícios (vale-alimentação, vale-refeição etc.).

/** Datas de crédito automático até `limitISO`, e a primeira depois dele. */
function walkCredits(benefit, limitISO) {
  const done = []
  if (!benefit.monthlyAmount || !benefit.firstCredit) return { done, next: null }
  const start = parseISODate(benefit.firstCredit)
  for (let i = 0; i < 1200; i++) {
    const iso = toISODate(addMonths(start, i))
    if (iso > limitISO) return { done, next: iso }
    done.push(iso)
  }
  return { done, next: null }
}

/** Saldo e totais de um benefício. */
export function summarizeBenefit(benefit, entries, todayISO) {
  const own = entries.filter((e) => e.benefitId === benefit.id && e.date <= todayISO)
  const sum = (list) => list.reduce((s, e) => s + e.amount, 0)
  const month = todayISO.slice(0, 7)
  const { done, next } = walkCredits(benefit, todayISO)
  const extra = sum(own.filter((e) => e.type === 'credit'))
  const spent = sum(own.filter((e) => e.type === 'spend'))

  return {
    balance: (benefit.initialBalance || 0) + done.length * benefit.monthlyAmount + extra - spent,
    spentThisMonth: sum(own.filter((e) => e.type === 'spend' && e.date.startsWith(month))),
    next,
  }
}
