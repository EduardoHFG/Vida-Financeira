import { useMemo, useState } from 'react'
import { FINANCE_CATEGORIES, PLAN_COLORS } from '../../constants'
import { useFinanceStore } from '../../store/useFinanceStore'
import { usePlanStore } from '../../store/usePlanStore'
import { startOfMonth } from '../../utils/dates'
import { formatCurrency, summarizeMonth } from '../../utils/finance'
import MonthNav from '../ui/MonthNav'

const clampPercent = (value) => Math.min(100, Math.max(0, Number(value) || 0))

/** Divide as entradas do mês conforme as porcentagens escolhidas. */
export default function PlanningWidget() {
  const transactions = useFinanceStore((s) => s.transactions)
  const { buckets, addBucket, updateBucket, deleteBucket } = usePlanStore()
  const [month, setMonth] = useState(() => startOfMonth(new Date()))
  const [simulated, setSimulated] = useState('')

  const { income, expenseByCategory } = useMemo(() => summarizeMonth(transactions, month), [transactions, month])
  const base = simulated !== '' ? Number(simulated) || 0 : income
  const total = buckets.reduce((sum, b) => sum + b.percent, 0)
  const free = 100 - total

  return (
    <section className="card space-y-5" aria-label="Planejamento">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="card-title">
          <span className="icon-badge bg-violet-100 dark:bg-violet-500/15">🎯</span>
          Divisão das entradas
        </h2>
        <MonthNav value={month} onChange={setMonth} />
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="stat">
          <p className="stat-label">Entradas do mês</p>
          <p className="stat-value">{formatCurrency(income)}</p>
        </div>
        <div className="stat">
          <label className="stat-label" htmlFor="plan-sim">Simular outro valor</label>
          <input id="plan-sim" className="input tabular mt-1" type="number" min="0" step="0.01" placeholder="Usar entradas do mês" value={simulated} onChange={(e) => setSimulated(e.target.value)} />
        </div>
        <div className="stat">
          <p className="stat-label">{free < 0 ? 'Passou do limite' : 'Sem destino'}</p>
          <p className={`stat-value ${free < 0 ? 'text-red-600 dark:text-red-400' : ''}`}>{Math.abs(free)}%</p>
          <p className="tabular text-xs text-slate-400">{formatCurrency((base * Math.max(free, 0)) / 100)}</p>
        </div>
      </div>

      <div>
        <div className="flex h-3 gap-0.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800" aria-hidden>
          {buckets.filter((b) => b.percent > 0).map((b) => (
            <div key={b.id} className="transition-all" style={{ width: `${(b.percent / Math.max(total, 100)) * 100}%`, background: PLAN_COLORS[b.color % PLAN_COLORS.length] }} />
          ))}
        </div>
        {total > 100 && (
          <p className="mt-2 text-sm font-medium text-red-600 dark:text-red-400" role="alert">
            ⚠️ As divisões somam {total}%. Ajuste para chegar a 100%.
          </p>
        )}
      </div>

      <ul className="space-y-3">
        {buckets.map((b) => {
          const amount = (base * b.percent) / 100
          const used = b.category ? expenseByCategory[b.category] ?? 0 : null
          const over = used !== null && used > amount
          return (
            <li key={b.id} className="group space-y-3 rounded-2xl border border-slate-100 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-800/30">
              <div className="flex items-center gap-3">
                <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: PLAN_COLORS[b.color % PLAN_COLORS.length] }} aria-hidden />
                <input className="input min-w-0 flex-1 font-semibold" value={b.name} onChange={(e) => updateBucket(b.id, { name: e.target.value })} aria-label="Nome da divisão" />
                <p className="tabular whitespace-nowrap text-sm font-bold">{formatCurrency(amount)}</p>
                <button className="delete-btn" title="Excluir" aria-label={`Excluir ${b.name}`} onClick={() => deleteBucket(b.id)}>✕</button>
              </div>

              <div className="flex items-center gap-3">
                <input className="h-2 flex-1 cursor-pointer accent-indigo-600" type="range" min="0" max="100" value={b.percent} onChange={(e) => updateBucket(b.id, { percent: clampPercent(e.target.value) })} aria-label={`Porcentagem de ${b.name}`} />
                <div className="relative w-20">
                  <input className="input tabular pr-6 text-right" type="number" min="0" max="100" value={b.percent} onChange={(e) => updateBucket(b.id, { percent: clampPercent(e.target.value) })} aria-label={`Porcentagem de ${b.name} em número`} />
                  <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-sm text-slate-400">%</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <select className="input w-auto" value={b.category} onChange={(e) => updateBucket(b.id, { category: e.target.value })} aria-label={`Despesas acompanhadas em ${b.name}`}>
                  <option value="">Sem acompanhar gastos</option>
                  {FINANCE_CATEGORIES.expense.map((c) => <option key={c} value={c}>Acompanhar: {c}</option>)}
                </select>
                {used !== null && (
                  <p className={`tabular text-xs font-medium ${over ? 'text-red-600 dark:text-red-400' : 'text-slate-500 dark:text-slate-400'}`}>
                    {over && '⚠️ '}Usado {formatCurrency(used)} de {formatCurrency(amount)}
                  </p>
                )}
              </div>
            </li>
          )
        })}
      </ul>

      <button className="btn-outline w-full" onClick={addBucket}>+ Adicionar divisão</button>
    </section>
  )
}
