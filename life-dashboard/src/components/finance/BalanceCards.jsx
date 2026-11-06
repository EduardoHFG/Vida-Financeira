import { formatCurrency } from '../../utils/finance'

/**
 * Cards de resumo: receitas, despesas e saldo, mais o total de gastos fixos mensais.
 *
 * Props:
 * - summary: { income, expense, balance, fixedMonthlyExpense } (vem de calculateSummary)
 *
 * Como o resumo é recalculado a cada mudança, o saldo está sempre em tempo real.
 */
export default function BalanceCards({ summary }) {
  const cards = [
    { label: 'Receitas', value: summary.income, color: 'text-emerald-600 dark:text-emerald-400' },
    { label: 'Despesas', value: summary.expense, color: 'text-red-600 dark:text-red-400' },
    {
      label: 'Saldo',
      value: summary.balance,
      color: summary.balance >= 0 ? 'text-indigo-600 dark:text-indigo-400' : 'text-red-600 dark:text-red-400',
    },
  ]

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {cards.map((card) => (
          <div key={card.label} className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
            <p className="text-xs uppercase tracking-wide text-slate-500">{card.label}</p>
            <p className={`mt-1 text-xl font-bold ${card.color}`}>{formatCurrency(card.value)}</p>
          </div>
        ))}
      </div>

      {summary.fixedMonthlyExpense > 0 && (
        <p className="text-sm text-slate-500">
          🔁 Gastos fixos por mês: <strong className="text-red-600 dark:text-red-400">{formatCurrency(summary.fixedMonthlyExpense)}</strong>
        </p>
      )}
    </div>
  )
}
