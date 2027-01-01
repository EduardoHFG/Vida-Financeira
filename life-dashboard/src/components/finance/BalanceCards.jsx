import { ArrowDownRight, ArrowUpRight, Wallet } from 'lucide-react'
import { formatCurrency } from '../../utils/finance'
import AnimatedNumber from '../ui/AnimatedNumber'
import { fitNumber } from '../ui/fitNumber'

/** "−R$ 10,00" para negativos; o sinal nunca depende só da cor. */
const signed = (value) => `${value < -0.004 ? '−' : ''}${formatCurrency(Math.abs(value))}`

/**
 * Resumo do saldo: número grande, receitas e despesas, saldo previsto e gastos fixos.
 *
 * Props:
 * - summary:          { income, expense, balance, fixedMonthlyExpense } (vem de calculateSummary)
 * - toReceive, toPay: totais pendentes (para o saldo previsto)
 */
export default function BalanceCards({ summary, toReceive = 0, toPay = 0 }) {
  const projected = summary.balance + toReceive - toPay
  const spentRatio = summary.income > 0 ? Math.min(summary.expense / summary.income, 1) : summary.expense > 0 ? 1 : 0

  return (
    <section className="card space-y-6" aria-labelledby="balance-title">
      <h2 id="balance-title" className="card-title">
        <span className="icon-badge">
          <Wallet size={20} aria-hidden="true" />
        </span>
        Resumo
      </h2>

      <div className="[container-type:inline-size]">
        <p className="stat-label text-base">Saldo atual</p>
        <AnimatedNumber value={summary.balance} format={signed} style={fitNumber(signed(summary.balance), 'clamp(2.5rem, 6vw, 4.5rem)')} className={`big-number mt-2 block whitespace-nowrap ${summary.balance < 0 ? 'text-loss' : ''}`} />
        {(toReceive > 0 || toPay > 0) && (
          <p className="mt-3 text-base text-ink/75">
            Previsto com contas e faturas do cartão: <strong className={`tabular ${projected < 0 ? 'text-loss' : 'text-ink'}`}>{signed(projected)}</strong>
          </p>
        )}
      </div>

      <div className="stat-grid [--stat:100%] sm:[--stat:40%]">
        <div className="stat">
          <p className="stat-label flex items-center gap-1.5">
            <ArrowUpRight size={16} className="text-gain" aria-hidden="true" />
            Receitas
          </p>
          <p className="stat-value text-gain">+ {formatCurrency(summary.income)}</p>
        </div>
        <div className="stat">
          <p className="stat-label flex items-center gap-1.5">
            <ArrowDownRight size={16} className="text-loss" aria-hidden="true" />
            Despesas
          </p>
          <p className="stat-value text-loss">− {formatCurrency(summary.expense)}</p>
        </div>
      </div>

      <div>
        <div className="mb-2 flex justify-between text-sm font-medium text-ink/75">
          <span>Quanto das receitas já foi gasto</span>
          <span className="tabular">{Math.round(spentRatio * 100)}%</span>
        </div>
        <div className="h-2.5 overflow-hidden rounded-full bg-ink/10" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(spentRatio * 100)} aria-label="Quanto das receitas já foi gasto">
          <div className="h-full rounded-full bg-highlight transition-[width] duration-500 ease-soft" style={{ width: `${spentRatio * 100}%` }} />
        </div>
      </div>

      {summary.fixedMonthlyExpense > 0 && (
        <p className="text-base text-ink/75">
          Gastos fixos por mês: <strong className="tabular text-loss">− {formatCurrency(summary.fixedMonthlyExpense)}</strong>
        </p>
      )}
    </section>
  )
}
