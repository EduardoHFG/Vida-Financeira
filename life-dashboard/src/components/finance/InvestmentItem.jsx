import { m } from 'motion/react'
import { ChevronRight, Pencil, Trash2 } from 'lucide-react'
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
 * - onWithdraw(id, v):        retirada (tira do aportado e do atual)
 * - onOpen(investment):      abre a evolução dia a dia
 * - onEdit(investment), onDelete(investment)
 */
export default function InvestmentItem({ investment, onUpdateCurrent, onContribute, onWithdraw, onOpen, onEdit, onDelete }) {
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
    if (action === onWithdraw && Number(value) > investment.current + 0.001) {
      setError(`Dá para retirar no máximo ${formatCurrency(investment.current)} daqui.`)
      return
    }
    action(investment.id, Number(value))
    setValue('')
    setError('')
  }

  return (
    <m.li {...itemMotion} className="group space-y-3 py-4">
      <div className="flex items-start gap-2">
        {/* Nome, valor e rendimento: tocar abre a evolução dia a dia. */}
        <button type="button" onClick={() => onOpen(investment)} className="group/open -m-2 min-w-0 flex-1 rounded-2xl p-2 text-left transition-colors duration-200 hover:bg-ink/[.06]">
          <span className="flex items-center gap-1 text-base font-semibold">
            <span className="min-w-0 leading-snug">{investment.name}</span>
            <ChevronRight size={16} className="shrink-0 text-muted transition-transform duration-200 group-hover/open:translate-x-0.5" aria-hidden="true" />
          </span>
          <span className="mt-0.5 flex flex-wrap items-baseline gap-x-2">
            <span className="tabular text-lg font-semibold">{formatCurrency(investment.current)}</span>
            <span className={`tabular whitespace-nowrap text-sm font-semibold ${positive ? 'text-info' : 'text-loss'}`}>
              {positive ? '+' : '−'} {formatCurrency(Math.abs(gain))} ({formatPercent(percent)})
            </span>
          </span>
          <span className="block text-sm text-muted">
            Aportado: {formatCurrency(investment.invested)}
            <span className="sr-only"> (ver evolução)</span>
          </span>
        </button>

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
          <MoneyInput id={inputId} value={value} onChange={setValue} invalid={Boolean(error)} size="base" />
        </div>
        <div className="grid grid-cols-3 gap-2 sm:flex">
          <button type="button" onClick={() => run(onUpdateCurrent)} className="btn-outline px-1.5 text-sm sm:px-3">
            Valor atual
          </button>
          <button type="button" onClick={() => run(onContribute)} className="btn-outline px-1.5 text-sm sm:px-3">
            + Aporte
          </button>
          <button type="button" onClick={() => run(onWithdraw)} className="btn-outline px-1.5 text-sm sm:px-3">
            − Retirada
          </button>
        </div>
      </div>
      {error && <p className="field-error">{error}</p>}
    </m.li>
  )
}
