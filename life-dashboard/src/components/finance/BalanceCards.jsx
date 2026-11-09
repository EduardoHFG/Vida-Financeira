import { formatCurrency } from '../../utils/finance'

/**
 * Cards de resumo: saldo em destaque, receitas, despesas e gastos fixos mensais.
 *
 * Props:
 * - summary:    { income, expense, balance, fixedMonthlyExpense } (vem de calculateSummary)
 * - toReceive, toPay: totais pendentes (para o saldo previsto)
 *
 * Como o resumo é recalculado a cada mudança, o saldo está sempre em tempo real.
 */
export default function BalanceCards({ summary, toReceive = 0, toPay = 0 }) {
  const negative = summary.balance < 0
  const projected = summary.balance + toReceive - toPay
  const spentRatio = summary.income > 0 ? Math.min(summary.expense / summary.income, 1) : summary.expense > 0 ? 1 : 0

  return (
    <div className="space-y-3">
      {/* Saldo em destaque */}
      <div
        className={`relative overflow-hidden rounded-3xl p-5 text-white shadow-lg sm:p-6 ${
          negative
            ? 'bg-gradient-to-br from-rose-500 via-red-500 to-orange-500 shadow-red-500/25'
            : 'bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 shadow-indigo-500/30'
        }`}
      >
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute -bottom-16 right-16 h-40 w-40 rounded-full bg-white/10" />

        <p className="text-xs font-semibold uppercase tracking-wider text-white/70">Saldo atual</p>
        <p className="tabular mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">{formatCurrency(summary.balance)}</p>

        {(toReceive > 0 || toPay > 0) && (
          <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur">
            Previsto com contas a receber e a pagar: <strong className="tabular">{formatCurrency(projected)}</strong>
          </p>
        )}

        <div className="mt-5">
          <div className="mb-1 flex justify-between text-[11px] text-white/70">
            <span>Gasto das receitas</span>
            <span>{Math.round(spentRatio * 100)}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-white/20">
            <div className="h-full rounded-full bg-white transition-all duration-500" style={{ width: `${spentRatio * 100}%` }} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="stat">
          <p className="stat-label flex items-center gap-1.5">
            <span className="grid h-5 w-5 place-items-center rounded-md bg-emerald-100 text-[10px] text-emerald-600 dark:bg-emerald-500/15">▲</span>
            Receitas
          </p>
          <p className="stat-value text-emerald-600 dark:text-emerald-400">{formatCurrency(summary.income)}</p>
        </div>
        <div className="stat">
          <p className="stat-label flex items-center gap-1.5">
            <span className="grid h-5 w-5 place-items-center rounded-md bg-red-100 text-[10px] text-red-600 dark:bg-red-500/15">▼</span>
            Despesas
          </p>
          <p className="stat-value text-red-600 dark:text-red-400">{formatCurrency(summary.expense)}</p>
        </div>
      </div>

      {summary.fixedMonthlyExpense > 0 && (
        <p className="text-sm text-slate-500">
          🔁 Gastos fixos por mês: <strong className="tabular text-red-600 dark:text-red-400">{formatCurrency(summary.fixedMonthlyExpense)}</strong>
        </p>
      )}
    </div>
  )
}
