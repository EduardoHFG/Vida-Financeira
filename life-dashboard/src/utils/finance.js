import { addDays, addMonths, parseISODate, startOfWeek, toISODate } from './dates'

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
 * Gera as ocorrências de um lançamento que já "aconteceram" até hoje.
 * - once:         1 ocorrência (na data informada)
 * - monthly:      uma por mês, para sempre (a partir da data de início)
 * - installments: uma por mês, durante N parcelas
 * Cada ocorrência recebe `occurrence` (1, 2, 3...) e `total` (nº de parcelas ou null).
 */
export function expandTransaction(transaction, until = new Date()) {
  const start = parseISODate(transaction.date)
  const recurrence = transaction.recurrence ?? 'once'
  const total = recurrence === 'installments' ? transaction.installments : recurrence === 'monthly' ? Infinity : 1
  const occurrences = []

  for (let i = 0; i < total; i++) {
    const date = addMonths(start, i)
    if (date > until) break // ainda não chegou (também evita loop infinito no "monthly")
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
export const expandAll = (transactions) => transactions.flatMap((t) => expandTransaction(t))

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

/**
 * Gera os "baldes" (buckets) do gráfico: um por dia, semana ou mês, com totais zerados.
 * Criar os baldes antes garante que períodos sem movimento apareçam no gráfico.
 */
function createBuckets(period) {
  const today = new Date()
  const buckets = []

  if (period === 'day') {
    for (let i = 13; i >= 0; i--) {
      const date = addDays(today, -i) // últimos 14 dias
      buckets.push({
        key: toISODate(date),
        label: date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
      })
    }
  } else if (period === 'week') {
    const thisMonday = startOfWeek(today)
    for (let i = 7; i >= 0; i--) {
      const monday = addDays(thisMonday, -7 * i) // últimas 8 semanas
      buckets.push({
        key: toISODate(monday),
        label: monday.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
      })
    }
  } else {
    for (let i = 5; i >= 0; i--) {
      const first = new Date(today.getFullYear(), today.getMonth() - i, 1) // últimos 6 meses
      buckets.push({
        key: toISODate(first).slice(0, 7),
        label: first.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' }),
      })
    }
  }

  return buckets.map((b) => ({ ...b, receitas: 0, despesas: 0 }))
}

/** Descobre a qual balde uma data pertence, conforme o período. */
function getBucketKey(date, period) {
  if (period === 'day') return toISODate(date)
  if (period === 'week') return toISODate(startOfWeek(date))
  return toISODate(date).slice(0, 7)
}

/**
 * Transforma os lançamentos em dados prontos para o gráfico:
 * [{ label: '10/03', receitas: 500, despesas: 120 }, ...]
 * Usa as ocorrências, então gastos mensais/parcelados aparecem em cada mês.
 */
export function buildChartData(transactions, period) {
  const buckets = createBuckets(period)
  const bucketsByKey = new Map(buckets.map((b) => [b.key, b]))

  for (const o of expandAll(transactions)) {
    const bucket = bucketsByKey.get(getBucketKey(parseISODate(o.date), period))
    if (!bucket) continue // fora da janela exibida
    if (o.type === 'income') bucket.receitas += o.amount
    else bucket.despesas += o.amount
  }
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
