import { useState } from 'react'
import { calculateReturn, formatCurrency, formatPercent } from '../../utils/finance'

/**
 * Uma linha de investimento, com ações rápidas.
 *
 * Props:
 * - investment:     { id, name, invested, current }
 * - onUpdateCurrent(id, valor): informa quanto vale hoje
 * - onContribute(id, valor):    novo aporte (soma no aportado e no atual)
 * - onDelete(id)
 */
export default function InvestmentItem({ investment, onUpdateCurrent, onContribute, onDelete }) {
  const [value, setValue] = useState('')
  const { gain, percent } = calculateReturn(investment)
  const positive = gain >= 0

  /** Executa a ação escolhida com o valor digitado e limpa o campo. */
  const run = (action) => {
    const number = Number(value)
    if (!number || number < 0) return
    action(investment.id, number)
    setValue('')
  }

  return (
    <li className="group space-y-2 py-4">
      <div className="flex items-center gap-3">
        <div className="flex-1">
          <p className="text-sm font-medium">{investment.name}</p>
          <p className="text-xs text-slate-400">Aportado: {formatCurrency(investment.invested)}</p>
        </div>

        <div className="text-right">
          <p className="tabular text-sm font-bold">{formatCurrency(investment.current)}</p>
          <p className={`text-xs font-medium ${positive ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
            {positive ? '+' : '−'} {formatCurrency(Math.abs(gain))} ({formatPercent(percent)})
          </p>
        </div>

        <button onClick={() => onDelete(investment.id)} className="delete-btn" aria-label={`Excluir ${investment.name}`}>
          ✕
        </button>
      </div>

      <div className="flex flex-wrap gap-2 sm:flex-nowrap">
        <input className="input" type="number" step="0.01" min="0" placeholder="Valor (R$)" value={value} onChange={(e) => setValue(e.target.value)} aria-label={`Valor para ${investment.name}`} />
        <button type="button" onClick={() => run(onUpdateCurrent)} className="btn-outline whitespace-nowrap">
          Atualizar valor atual
        </button>
        <button type="button" onClick={() => run(onContribute)} className="btn-outline whitespace-nowrap">
          + Aporte
        </button>
      </div>
    </li>
  )
}
