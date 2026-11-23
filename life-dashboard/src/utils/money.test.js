// Testes do cartão de crédito, dos limites por categoria e das metas. Rode com: npm test
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { budgetStatus, spendingByCategory } from './budgets.js'
import { cardUsage, invoiceDates, invoiceMonthFor, pendingInvoices, splitInstallments, summarizeInvoice } from './cards.js'
import { goalProgress } from './goals.js'

const nubank = { id: 'c1', name: 'Nubank', limit: 1000, closingDay: 3, dueDay: 10 } // vence no mesmo mês
const itau = { id: 'c2', name: 'Itaú', limit: 5000, closingDay: 28, dueDay: 5 } // vence no mês seguinte

test('compra antes do fechamento cai na fatura do mês; no dia do fechamento, na seguinte', () => {
  assert.equal(invoiceMonthFor(nubank, '2026-11-02'), '2026-11')
  assert.equal(invoiceMonthFor(nubank, '2026-11-03'), '2026-12')
  assert.equal(invoiceMonthFor(itau, '2026-11-27'), '2026-12')
  assert.equal(invoiceMonthFor(itau, '2026-11-28'), '2027-01')
  assert.equal(invoiceMonthFor(itau, '2026-12-30'), '2027-02') // virada de ano
})

test('fechamento no dia 31 se ajusta aos meses curtos', () => {
  const card = { id: 'c3', name: 'X', limit: 1, closingDay: 31, dueDay: 8 }
  assert.equal(invoiceMonthFor(card, '2027-02-27'), '2027-03')
  assert.equal(invoiceMonthFor(card, '2027-02-28'), '2027-04')
  assert.deepEqual(invoiceDates(card, '2027-03'), { closing: '2027-02-28', due: '2027-03-08' })
  assert.deepEqual(invoiceDates(itau, '2027-01'), { closing: '2026-12-28', due: '2027-01-05' })
})

test('parcelas somam exatamente o valor da compra', () => {
  assert.deepEqual(splitInstallments(100, 3), [33.34, 33.33, 33.33])
  assert.equal(splitInstallments(1234.57, 7).reduce((a, b) => a + b, 0).toFixed(2), '1234.57')
})

test('fatura: parcelas, pagamento parcial, situação e limite', () => {
  const purchases = [
    { id: 'p1', cardId: 'c1', description: 'TV', amount: 300, category: 'Lazer', date: '2026-11-02', installments: 3 },
    { id: 'p2', cardId: 'c1', description: 'Mercado', amount: 50, category: 'Alimentação', date: '2026-11-05', installments: 1 },
    { id: 'p3', cardId: 'c2', description: 'Outro cartão', amount: 999, category: 'Lazer', date: '2026-11-05', installments: 1 },
  ]
  const payments = [{ id: 'x', cardId: 'c1', month: '2026-11', amount: 60, date: '2026-11-08', transactionId: 't1' }]

  const nov = summarizeInvoice(nubank, purchases, payments, '2026-11', '2026-11-09')
  assert.equal(nov.total, 100)
  assert.equal(nov.remaining, 40)
  assert.equal(nov.status, 'closed')
  assert.equal(summarizeInvoice(nubank, purchases, payments, '2026-11', '2026-11-11').status, 'overdue')
  assert.equal(summarizeInvoice(nubank, purchases, payments, '2026-12', '2026-11-11').total, 150) // 2ª parcela + mercado
  assert.equal(summarizeInvoice(nubank, purchases, payments, '2026-12', '2026-11-11').status, 'open')

  assert.deepEqual(cardUsage(nubank, purchases, payments), { used: 290, available: 710 })

  const pending = pendingInvoices({ cards: [nubank], purchases, payments: [...payments, { id: 'y', cardId: 'c1', month: '2026-11', amount: 40, date: '2026-11-09' }] })
  assert.deepEqual(pending.map((p) => [p.month, p.amount, p.dueDate]), [['2026-12', 150, '2026-12-10'], ['2027-01', 100, '2027-01-10']])
})

test('limites: soma lançamentos e parcelas do cartão, sem contar o pagamento da fatura de novo', () => {
  const cardData = {
    cards: [nubank],
    purchases: [{ id: 'p1', cardId: 'c1', description: 'iFood', amount: 90, category: 'Alimentação', date: '2026-10-20', installments: 3 }],
    payments: [{ id: 'pay', cardId: 'c1', month: '2026-11', amount: 30, date: '2026-11-10', transactionId: 'fatura' }],
  }
  const transactions = [
    { id: 'a', type: 'expense', amount: 100, category: 'Alimentação', date: '2026-11-04', description: '' },
    { id: 'fatura', type: 'expense', amount: 30, category: 'Cartão', date: '2026-11-10', description: 'Fatura Nubank' },
    { id: 'b', type: 'income', amount: 5000, category: 'Salário', date: '2026-11-05', description: '' },
  ]
  const spending = spendingByCategory({ transactions, cardData, month: '2026-11' })
  assert.deepEqual(spending, { Alimentação: 130 })

  const status = budgetStatus(
    [
      { category: 'Alimentação', amount: 150 },
      { category: 'Lazer', amount: 200 },
      { category: 'Transporte', amount: 100 },
    ],
    { ...spending, Lazer: 210 },
    80,
  )
  assert.deepEqual(status.map((s) => [s.category, s.level, s.left]), [['Alimentação', 'near', 20], ['Lazer', 'over', -10], ['Transporte', 'ok', 100]])
})

test('metas: quanto falta e quanto guardar por mês', () => {
  const trip = { id: 'g', name: 'Viagem', target: 3000, saved: 1200, deadline: '2027-07-15' }
  assert.deepEqual(goalProgress(trip, '2026-11-11'), { ratio: 0.4, remaining: 1800, monthsLeft: 9, perMonth: 200, status: 'active' })
  assert.equal(goalProgress({ ...trip, saved: 3000 }, '2026-11-11').status, 'done')
  assert.equal(goalProgress(trip, '2027-08-01').status, 'late')
  assert.equal(goalProgress({ ...trip, deadline: '2026-11-30' }, '2026-11-11').perMonth, 1800)
})

test('avisos: fatura vencendo e limite perto do fim (as mesmas regras do servidor)', async () => {
  const { buildAlerts } = await import('./alerts.js')
  const { DEFAULT_ALERT_SETTINGS } = await import('../constants.js')
  const alerts = buildAlerts({
    tasks: [],
    appointments: [],
    payables: [],
    receivables: [],
    transactions: [{ id: 'a', type: 'expense', amount: 170, category: 'Lazer', date: '2026-12-02', description: '' }],
    cardData: { cards: [nubank], purchases: [{ id: 'p', cardId: 'c1', description: 'Show', amount: 120, category: 'Lazer', date: '2026-11-20', installments: 1 }], payments: [] },
    budgetLimits: [{ id: 'l', category: 'Lazer', amount: 200 }],
    settings: { ...DEFAULT_ALERT_SETTINGS, dismissed: {} },
    now: new Date(2026, 11, 9, 10, 0), // 09/12, um dia antes do vencimento
  })
  assert.deepEqual(
    alerts.map((a) => [a.type, a.severity, a.title]),
    [
      ['card', 'warning', 'Fatura do cartão: Fatura Nubank'],
      ['budget', 'warning', 'Limite quase no fim: Lazer'],
    ],
  )
})

test('a receber/a pagar parcelado pelo total: 2500 em 3x fecha certinho', () => {
  const parts = splitInstallments(2500, 3)
  assert.deepEqual(parts, [833.34, 833.33, 833.33])
  assert.equal(Math.round(parts.reduce((s, p) => s + p, 0) * 100), 250000)
  assert.deepEqual(splitInstallments(2500, 4), [625, 625, 625, 625])
})

test('a receber/a pagar: um grupo por pessoa, com o total que falta', async () => {
  const { groupBillsByPerson } = await import('./bills.js')
  const bill = (from, amount, dueDate, status = 'pending') => ({ id: from + dueDate, from, amount, dueDate, status, doneAt: status === 'done' ? dueDate : null })
  const groups = groupBillsByPerson(
    [bill('João', 833.34, '2026-11-01'), bill('Maria', 100, '2026-11-20'), bill(' joão ', 833.33, '2026-12-01'), bill('João', 833.33, '2026-10-01', 'done')],
    '2026-11-22',
  )
  assert.deepEqual(
    groups.map((g) => [g.name, g.items.length, g.pending, g.done, g.overdue]),
    [
      ['João', 3, 1666.67, 833.33, 1],
      ['Maria', 1, 100, 0, 1],
    ],
  )
})
