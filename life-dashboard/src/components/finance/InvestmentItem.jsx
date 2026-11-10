import { m } from 'motion/react'
import { Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { calculateReturn, formatCurrency, formatPercent } from '../../utils/finance'
import { isValidAmount } from '../../utils/validation'
import MoneyInput from '../ui/MoneyInput'
import { itemMotion } from '../ui/motion'

/**
 * Uma linha de investimento, com ações rápidas.
 *
 * Props:
 * - investment:              { id, name, invested, current }
 * - onUpdateCurrent(id, v):  informa quanto vale hoje
 * - onContribute(id, v):     novo aporte (soma no aportado e no atual)
 * - onEdit(investment), onDelete(investment)
 */
export default function InvestmentItem({ investment, onUpdateCurrent, onContribute, onEdit, onDelete }) {
  const [value, setValue] = useState('')
  const [error, setError] = useState('')
  const { gain, percent } = calculateReturn(investment)
  const positive = gain >= 0
  const inputId = `inv-value-${investment.id}`

  /** Executa a ação escolhida com o valor digitado e limpa o campo. */
  const run = (action) => {
    if (!isValidAmount(value)) {
      setError('Digite um valor maior que zero.')
      return
    }
    action(investment.id, Number(value))
    setValue('')
    setError('')
  }

  return (
    <m.li {...itemMotion} className="group space-y-3 py-4">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-base font-semibold">{investment.name}</p>
          <p className="text-sm text-muted">Aportado: {formatCurrency(investment.invested)}</p>
        </div>

        <div className="text-right">
          <p className="tabular text-lg font-semibold">{formatCurrency(investment.current)}</p>
          <p className={`tabular text-sm font-semibold ${positive ? 'text-info' : 'text-loss'}`}>
            {positive ? '+' : '−'} {formatCurrency(Math.abs(gain))} ({formatPercent(percent)})
          </p>
        </div>

        <button onClick={() => onEdit(investment)} className="edit-btn" aria-label={`Editar ${investment.name}`} title="Editar">
          <Pencil size={16} aria-hidden="true" />
        </button>
        <button onClick={() => onDelete(investment)} className="delete-btn" aria-label={`Excluir ${investment.name}`} title="Excluir">
          <Trash2 size={16} aria-hidden="true" />
        </button>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="sm:flex-1">
          <label htmlFor={inputId} className="sr-only">
            Valor para {investment.name}
          </label>
          <MoneyInput id={inputId} value={value} onChange={setValue} invalid={Boolean(error)} className="text-base" />
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <button type="button" onClick={() => run(onUpdateCurrent)} className="btn-outline px-4 text-sm">
            Valor atual
          </button>
          <button type="button" onClick={() => run(onContribute)} className="btn-outline px-4 text-sm">
            + Aporte
          </button>
        </div>
      </div>
      {error && <p className="field-error">{error}</p>}
    </m.li>
  )
}
