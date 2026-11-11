// Limites de gasto por categoria: quanto já foi gasto no mês e quão perto está do limite.
// Funções puras, usadas pelo site e pelo servidor de avisos.
import { parseISODate } from './dates.js'
import { expandPurchases } from './cards.js'
import { summarizeMonth } from './finance.js'

/**
 * Gastos por categoria no mês 'YYYY-MM'.
 * - lançamentos do mês (inclusive os já agendados para depois de hoje);
 * - parcelas do cartão, pela categoria da compra;
 * - o pagamento da fatura não conta de novo (as compras já foram contadas).
 */
export function spendingByCategory({ transactions = [], cardData = {}, month }) {
  const { cards = [], purchases = [], payments = [] } = cardData
  const invoicePayments = new Set(payments.map((p) => p.transactionId).filter(Boolean))
  const anchor = parseISODate(`${month}-01`)
  const { expenseByCategory } = summarizeMonth(
    transactions.filter((t) => !invoicePayments.has(t.id)),
    anchor,
  )
  const spending = { ...expenseByCategory }
  for (const card of cards) {
    for (const line of expandPurchases(card, purchases)) {
      if (line.date.startsWith(month)) spending[line.category] = (spending[line.category] ?? 0) + line.amount
    }
  }
  return spending
}

/**
 * Situação de cada limite: gasto, quanto sobra e o nível.
 * level: 'ok' | 'near' (passou do aviso, ex.: 80%) | 'over' (estourou)
 */
export function budgetStatus(limits, spending, threshold = 80) {
  return limits.map((limit) => {
    const spent = Math.round((spending[limit.category] ?? 0) * 100) / 100
    const ratio = limit.amount > 0 ? spent / limit.amount : 0
    const level = ratio >= 1 ? 'over' : ratio * 100 >= threshold ? 'near' : 'ok'
    return { ...limit, spent, ratio, left: Math.round((limit.amount - spent) * 100) / 100, level }
  })
}
