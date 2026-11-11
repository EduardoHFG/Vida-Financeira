// Cartão de crédito: em qual fatura cada compra cai, total de cada fatura e limite usado.
// Funções puras (sem React), usadas pelo site e pelo servidor de avisos.
import { addMonths, parseISODate, toISODate } from './dates.js'

const round2 = (value) => Math.round(value * 100) / 100

/** Data com o dia ajustado ao tamanho do mês (dia 31 em fevereiro vira 28/29). */
const clampDay = (year, monthIndex, day) => new Date(year, monthIndex, Math.min(day, new Date(year, monthIndex + 1, 0).getDate()))

const monthKey = (date) => toISODate(date).slice(0, 7)

/** Soma meses a uma chave 'YYYY-MM'. */
export function addMonthKey(key, months) {
  const [year, month] = key.split('-').map(Number)
  return monthKey(new Date(year, month - 1 + months, 1))
}

/** O vencimento cai no mesmo mês do fechamento quando o dia de vencimento vem depois; senão, no mês seguinte. */
const dueOffset = (card) => (card.dueDay > card.closingDay ? 0 : 1)

/**
 * Fatura em que cai uma compra feita em `iso`. A fatura é identificada pelo mês do vencimento ('YYYY-MM').
 * Compras feitas no dia do fechamento ou depois entram na fatura seguinte (o "melhor dia de compra").
 */
export function invoiceMonthFor(card, iso) {
  const date = parseISODate(iso)
  const closing = clampDay(date.getFullYear(), date.getMonth(), card.closingDay)
  const closeMonth = new Date(date.getFullYear(), date.getMonth() + (date >= closing ? 1 : 0), 1)
  return addMonthKey(monthKey(closeMonth), dueOffset(card))
}

/** Datas de fechamento e de vencimento de uma fatura. */
export function invoiceDates(card, key) {
  const [year, month] = key.split('-').map(Number)
  return {
    closing: toISODate(clampDay(year, month - 1 - dueOffset(card), card.closingDay)),
    due: toISODate(clampDay(year, month - 1, card.dueDay)),
  }
}

/** Divide o valor em parcelas sem perder centavos (a diferença fica na primeira). */
export function splitInstallments(amount, count) {
  const cents = Math.round(amount * 100)
  const base = Math.floor(cents / count)
  return Array.from({ length: count }, (_, i) => (base + (i === 0 ? cents - base * count : 0)) / 100)
}

/**
 * Todas as parcelas das compras de um cartão. Cada parcela sabe:
 * - month: a fatura em que cai;
 * - date:  o mês a que pertence o gasto (data da compra + i meses), usado nos limites por categoria.
 */
export function expandPurchases(card, purchases) {
  return purchases
    .filter((p) => p.cardId === card.id)
    .flatMap((p) => {
      const first = invoiceMonthFor(card, p.date)
      const start = parseISODate(p.date)
      return splitInstallments(p.amount, p.installments).map((amount, i) => ({
        ...p,
        purchaseId: p.id,
        purchaseDate: p.date,
        amount,
        installment: i + 1,
        month: addMonthKey(first, i),
        date: i === 0 ? p.date : toISODate(addMonths(start, i)),
      }))
    })
}

/** Situação da fatura em relação a hoje. */
function invoiceStatus({ total, remaining, closing, due }, todayISO) {
  if (total <= 0) return 'empty'
  if (remaining <= 0) return 'paid'
  if (todayISO > due) return 'overdue'
  if (todayISO >= closing) return 'closed'
  return 'open'
}

/** Uma fatura: parcelas, total, quanto já foi pago, quanto falta e a situação. */
export function summarizeInvoice(card, purchases, payments, key, todayISO = toISODate(new Date())) {
  const lines = expandPurchases(card, purchases)
    .filter((line) => line.month === key)
    .sort((a, b) => b.date.localeCompare(a.date))
  const invoicePayments = payments.filter((p) => p.cardId === card.id && p.month === key)
  const total = round2(lines.reduce((sum, line) => sum + line.amount, 0))
  const paid = round2(invoicePayments.reduce((sum, p) => sum + p.amount, 0))
  const summary = { key, lines, payments: invoicePayments, total, paid, remaining: Math.max(0, round2(total - paid)), ...invoiceDates(card, key) }
  return { ...summary, status: invoiceStatus(summary, todayISO) }
}

/** Faturas de um cartão que têm compras ou pagamentos, em ordem de vencimento. */
function invoiceKeys(card, purchases, payments) {
  const keys = new Set(expandPurchases(card, purchases).map((line) => line.month))
  payments.filter((p) => p.cardId === card.id).forEach((p) => keys.add(p.month))
  return [...keys].sort()
}

/** Limite: quanto está comprometido (parcelas ainda não pagas) e quanto sobra. */
export function cardUsage(card, purchases, payments) {
  const used = invoiceKeys(card, purchases, payments).reduce((sum, key) => sum + summarizeInvoice(card, purchases, payments, key).remaining, 0)
  return { used: round2(used), available: round2(card.limit - used) }
}

/**
 * Faturas com valor em aberto, no mesmo formato das contas a pagar
 * (assim entram no saldo previsto, no gráfico e nos avisos).
 */
export function pendingInvoices({ cards = [], purchases = [], payments = [] } = {}, todayISO = toISODate(new Date())) {
  return cards.flatMap((card) =>
    invoiceKeys(card, purchases, payments)
      .map((key) => summarizeInvoice(card, purchases, payments, key, todayISO))
      .filter((invoice) => invoice.remaining > 0)
      .map((invoice) => ({
        id: `${card.id}:${invoice.key}`,
        cardId: card.id,
        month: invoice.key,
        from: `Fatura ${card.name}`,
        amount: invoice.remaining,
        dueDate: invoice.due,
        status: 'pending',
      })),
  )
}
