import { addDays, addMonths, endOfMonth, parseISODate, startOfMonth, startOfWeek, toISODate } from './dates.js'

/** Formata um número como moeda brasileira. Ex.: 1234.5 -> "R$ 1.234,50" */
const currencyFormatter = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
export const formatCurrency = (value) => currencyFormatter.format(value)

/** Formata porcentagem com sinal. Ex.: 5.234 -> "+5,23%" */
export const formatPercent = (value) =>
  `${value >= 0 ? '+' : ''}${value.toFixed(2).replace('.', ',')}%`

// ---------------------------------------------------------------------------
// Recorrência: transforma 1 lançamento em N ocorrências
// ---------------------------------------------------------------------------

/**
 * Gera as ocorrências de um lançamento até a data limite (por padrão, hoje).
 * - once:         1 ocorrência (na data informada)
 * - weekly:       uma por semana, para sempre (no mesmo dia da semana do início)
 * - monthly:      uma por mês, para sempre (a partir da data de início)
 * - installments: uma por mês, durante N parcelas
 * Cada ocorrência recebe `occurrence` (1, 2, 3...) e `total` (nº de parcelas ou null).
 */
export function expandTransaction(transaction, until = new Date()) {
  const start = parseISODate(transaction.date)
  const recurrence = transaction.recurrence ?? 'once'
  const total = recurrence === 'installments' ? transaction.installments : recurrence === 'monthly' || recurrence === 'weekly' ? Infinity : 1
  const occurrences = []

  for (let i = 0; i < total; i++) {
    const date = recurrence === 'weekly' ? addDays(start, 7 * i) : addMonths(start, i)
    if (date > until) break // ainda não chegou (também evita loop infinito no "monthly" e no "weekly")
    occurrences.push({
      ...transaction,
      date: toISODate(date),
      occurrence: i + 1,
      total: recurrence === 'installments' ? total : null,
    })
  }
  return occurrences
}

/** Expande todos os lançamentos em uma única lista de ocorrências. */
export const expandAll = (transactions, until = new Date()) =>
  transactions.flatMap((t) => expandTransaction(t, until))

// ---------------------------------------------------------------------------
// Resumo e gráfico
// ---------------------------------------------------------------------------

/**
 * Resumo financeiro (receitas, despesas, saldo e gastos fixos mensais).
 * Considera todas as ocorrências já ocorridas, inclusive as recorrentes.
 */
export function calculateSummary(transactions) {
  const occurrences = expandAll(transactions)
  const sumOf = (type) =>
    occurrences.filter((o) => o.type === type).reduce((sum, o) => sum + o.amount, 0)

  const income = sumOf('income')
  const expense = sumOf('expense')
  const fixedMonthlyExpense = transactions
    .filter((t) => t.type === 'expense' && t.recurrence === 'monthly')
    .reduce((sum, t) => sum + t.amount, 0)

  return { income, expense, balance: income - expense, fixedMonthlyExpense }
}

/** Receita total do mês e despesas por categoria (mês inteiro, incluindo o que já está lançado para depois). */
export function summarizeMonth(transactions, anchor) {
  const prefix = toISODate(anchor).slice(0, 7)
  const occurrences = expandAll(transactions, endOfMonth(anchor)).filter((o) => o.date.startsWith(prefix))
  const expenseByCategory = {}
  let income = 0
  for (const o of occurrences) {
    if (o.type === 'income') income += o.amount
    else expenseByCategory[o.category] = (expenseByCategory[o.category] ?? 0) + o.amount
  }
  return { income, expenseByCategory }
}

/**
 * Gera os "baldes" do gráfico para o mês escolhido, com totais zerados.
 * - day:   todos os dias do mês (até o último)
 * - week:  as semanas que tocam o mês
 * - month: os 6 meses que terminam no mês escolhido
 */
function createBuckets(period, anchor) {
  const first = startOfMonth(anchor)
  const last = endOfMonth(anchor)
  const buckets = []
  const short = (date) => date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })

  if (period === 'day') {
    for (let date = first; date <= last; date = addDays(date, 1)) {
      buckets.push({ key: toISODate(date), label: short(date) })
    }
  } else if (period === 'week') {
    for (let monday = startOfWeek(first); monday <= last; monday = addDays(monday, 7)) {
      buckets.push({ key: toISODate(monday), label: short(monday) })
    }
  } else {
    for (let i = 5; i >= 0; i--) {
      const month = new Date(first.getFullYear(), first.getMonth() - i, 1)
      buckets.push({
        key: toISODate(month).slice(0, 7),
        label: month.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' }),
      })
    }
  }

  return buckets.map((b) => ({ ...b, receitas: 0, despesas: 0, receitasPrevistas: 0, despesasPrevistas: 0 }))
}

/** Descobre a qual balde uma data pertence, conforme o período. */
function getBucketKey(date, period) {
  if (period === 'day') return toISODate(date)
  if (period === 'week') return toISODate(startOfWeek(date))
  return toISODate(date).slice(0, 7)
}

/**
 * Transforma os lançamentos em dados prontos para o gráfico, até o fim do mês escolhido.
 * Separa o que já aconteceu do que está previsto: lançamentos futuros
 * e contas a pagar/receber ainda pendentes.
 */
export function buildChartData(transactions, period, anchor = new Date(), bills = {}) {
  const { receivables = [], payables = [] } = bills
  const buckets = createBuckets(period, anchor)
  const bucketsByKey = new Map(buckets.map((b) => [b.key, b]))
  const todayISO = toISODate(new Date())

  const add = (iso, field, amount) => {
    const bucket = bucketsByKey.get(getBucketKey(parseISODate(iso), period))
    if (bucket) bucket[field] += amount
  }

  for (const o of expandAll(transactions, endOfMonth(anchor))) {
    const future = o.date > todayISO
    if (o.type === 'income') add(o.date, future ? 'receitasPrevistas' : 'receitas', o.amount)
    else add(o.date, future ? 'despesasPrevistas' : 'despesas', o.amount)
  }
  for (const r of receivables) if (r.status !== 'done') add(r.dueDate, 'receitasPrevistas', r.amount)
  for (const p of payables) if (p.status !== 'done') add(p.dueDate, 'despesasPrevistas', p.amount)

  return buckets
}

// ---------------------------------------------------------------------------
// Investimentos
// ---------------------------------------------------------------------------

/** Rendimento de um investimento: ganho em R$ e em %. */
export function calculateReturn({ invested, current }) {
  const gain = current - invested
  const percent = invested > 0 ? (gain / invested) * 100 : 0
  return { gain, percent }
}

/** Totais da carteira: quanto aportou, quanto vale hoje e o rendimento geral. */
export function summarizeInvestments(investments) {
  const invested = investments.reduce((sum, i) => sum + i.invested, 0)
  const current = investments.reduce((sum, i) => sum + i.current, 0)
  return { invested, current, ...calculateReturn({ invested, current }) }
}
