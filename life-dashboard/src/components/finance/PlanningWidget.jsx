import { AnimatePresence, m } from 'motion/react'
import { Plus, Target, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { FINANCE_CATEGORIES, PLAN_COLORS } from '../../constants'
import { removeWithUndo } from '../../lib/undo'
import { useFinanceStore } from '../../store/useFinanceStore'
import { usePlanStore } from '../../store/usePlanStore'
import { startOfMonth } from '../../utils/dates'
import { formatCurrency, summarizeMonth } from '../../utils/finance'
import { LIMITS } from '../../utils/validation'
import MoneyInput from '../ui/MoneyInput'
import MonthNav from '../ui/MonthNav'
import { itemMotion } from '../ui/motion'

const clampPercent = (value) => Math.min(100, Math.max(0, Math.round(Number(value) || 0)))

/** Divide as entradas do mês conforme as porcentagens escolhidas (tudo editável na própria linha). */
export default function PlanningWidget() {
  const transactions = useFinanceStore((s) => s.transactions)
  const { buckets, addBucket, updateBucket } = usePlanStore()
  const [month, setMonth] = useState(() => startOfMonth(new Date()))
  const [simulated, setSimulated] = useState('')

  const { income, expenseByCategory } = useMemo(() => summarizeMonth(transactions, month), [transactions, month])
  const base = simulated !== '' ? Number(simulated) || 0 : income
  const total = buckets.reduce((sum, b) => sum + b.percent, 0)
  const free = 100 - total

  const remove = (bucket) =>
    removeWithUndo(`Excluído: ${bucket.name}`, [{ store: usePlanStore, field: 'buckets', match: (b) => b.id === bucket.id }])

  return (
    <section className="card space-y-6" aria-labelledby="plan-title">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h3 id="plan-title" className="card-title">
          <span className="icon-badge">
            <Target size={20} aria-hidden="true" />
          </span>
          Divisão das entradas
        </h3>
        <MonthNav value={month} onChange={setMonth} />
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="stat">
          <p className="stat-label">Entradas do mês</p>
          <p className="stat-value">{formatCurrency(income)}</p>
        </div>
        <div className="stat">
          <label className="stat-label" htmlFor="plan-sim">
            Simular outro valor
          </label>
          <div className="mt-1">
            <MoneyInput id="plan-sim" value={simulated} onChange={setSimulated} className="text-base" />
          </div>
        </div>
        <div className="stat">
          <p className="stat-label">{free < 0 ? 'Passou do limite' : 'Sem destino'}</p>
          <p className={`stat-value ${free < 0 ? 'text-loss' : ''}`}>{Math.abs(free)}%</p>
          <p className="tabular text-sm text-muted">{formatCurrency((base * Math.max(free, 0)) / 100)}</p>
        </div>
      </div>

      <div>
        <div className="flex h-4 gap-0.5 overflow-hidden rounded-full bg-ink/10" aria-hidden="true">
          {buckets
            .filter((b) => b.percent > 0)
            .map((b) => (
              <div key={b.id} className="transition-[width] duration-300 ease-soft" style={{ width: `${(b.percent / Math.max(total, 100)) * 100}%`, background: PLAN_COLORS[b.color % PLAN_COLORS.length] }} />
            ))}
        </div>
        {total > 100 && (
          <p className="mt-2 text-sm font-semibold text-loss" role="alert">
            As divisões somam {total}%. Ajuste para chegar a 100%.
          </p>
        )}
      </div>

      <ul className="space-y-3">
        <AnimatePresence initial={false}>
          {buckets.map((b) => {
            const amount = (base * b.percent) / 100
            const used = b.category ? expenseByCategory[b.category] ?? 0 : null
            const over = used !== null && used > amount
            return (
              <m.li key={b.id} {...itemMotion} className="tile group space-y-3 rounded-3xl p-4 sm:p-5">
                <div className="flex items-center gap-3">
                  <span className="h-3.5 w-3.5 shrink-0 rounded-full" style={{ background: PLAN_COLORS[b.color % PLAN_COLORS.length] }} aria-hidden="true" />
                  <input className="input min-w-0 flex-1 font-semibold" value={b.name} maxLength={LIMITS.name} onChange={(e) => updateBucket(b.id, { name: e.target.value })} aria-label="Nome da divisão" />
                  <p className="tabular whitespace-nowrap text-lg font-semibold">{formatCurrency(amount)}</p>
                  <button className="delete-btn" title="Excluir" aria-label={`Excluir ${b.name}`} onClick={() => remove(b)}>
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                </div>

                <div className="flex items-center gap-3">
                  <input className="h-2 flex-1 cursor-pointer accent-highlight" type="range" min="0" max="100" value={b.percent} onChange={(e) => updateBucket(b.id, { percent: clampPercent(e.target.value) })} aria-label={`Porcentagem de ${b.name}`} />
                  <div className="relative w-24">
                    <input className="input tabular pr-8 text-right" type="number" inputMode="numeric" min="0" max="100" value={b.percent} onChange={(e) => updateBucket(b.id, { percent: clampPercent(e.target.value) })} aria-label={`Porcentagem de ${b.name} em número`} />
                    <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-base text-muted">%</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <select className="input w-auto" value={b.category} onChange={(e) => updateBucket(b.id, { category: e.target.value })} aria-label={`Despesas acompanhadas em ${b.name}`}>
                    <option value="">Sem acompanhar gastos</option>
                    {FINANCE_CATEGORIES.expense.map((c) => (
                      <option key={c} value={c}>
                        Acompanhar: {c}
                      </option>
                    ))}
                  </select>
                  {used !== null && (
                    <p className={`tabular text-sm font-semibold ${over ? 'text-loss' : 'text-ink/75'}`}>
                      {over ? 'Passou: ' : ''}usado {formatCurrency(used)} de {formatCurrency(amount)}
                    </p>
                  )}
                </div>
              </m.li>
            )
          })}
        </AnimatePresence>
      </ul>

      <button className="btn-outline w-full" onClick={addBucket}>
        <Plus size={18} aria-hidden="true" />
        Adicionar divisão
      </button>
    </section>
  )
}
