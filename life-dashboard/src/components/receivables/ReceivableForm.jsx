import { useState } from 'react'
import { RECEIVABLE_CATEGORIES, RECEIVABLE_METHODS, RECEIVABLE_RECURRENCES } from '../../constants'
import { toISODate } from '../../utils/dates'
import { formatCurrency } from '../../utils/finance'
import QuickAmounts from '../finance/QuickAmounts'

/**
 * Formulário de novo valor a receber.
 *
 * Props:
 * - onAdd: chamada com { from, description, amount, category, method, dueDate, recurrence, installments }
 */
export default function ReceivableForm({ onAdd }) {
  const [from, setFrom] = useState('')
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState(RECEIVABLE_CATEGORIES[0])
  const [method, setMethod] = useState(RECEIVABLE_METHODS[0])
  const [dueDate, setDueDate] = useState(toISODate(new Date()))
  const [recurrence, setRecurrence] = useState('once')
  const [installments, setInstallments] = useState(2)

  const value = Number(amount)
  const count = recurrence === 'installments' ? Number(installments) : recurrence === 'monthly' ? 12 : 1
  const canSubmit = from.trim() && value > 0 && (recurrence !== 'installments' || count >= 2)

  const handleSubmit = (event) => {
    event.preventDefault()
    if (!canSubmit) return
    onAdd({ from, description, amount: value, category, method, dueDate, recurrence, installments })
    setFrom('')
    setDescription('')
    setAmount('')
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3 rounded-2xl border border-slate-100 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-800/30">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="rec-from">De quem?</label>
          <input id="rec-from" className="input" placeholder="Ex.: Cliente João, Empresa X" value={from} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="rec-desc">Descrição</label>
          <input id="rec-desc" className="input" placeholder="Ex.: Site institucional" value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>

        <div className="sm:col-span-2">
          <label className="label" htmlFor="rec-amount">{recurrence === 'once' ? 'Valor' : 'Valor de cada parcela'}</label>
          <div className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-medium text-slate-400">R$</span>
            <input id="rec-amount" className="input tabular pl-10 text-base font-semibold" type="number" step="0.01" min="0" inputMode="decimal" placeholder="0,00" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </div>
          <div className="mt-2">
            <QuickAmounts value={amount} onChange={setAmount} />
          </div>
        </div>

        <div>
          <label className="label" htmlFor="rec-due">Vencimento {count > 1 && '(1ª parcela)'}</label>
          <input id="rec-due" className="input" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="rec-cat">Categoria</label>
          <select id="rec-cat" className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
            {RECEIVABLE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
      </div>

      <div>
        <span className="label">Forma de recebimento</span>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Forma de recebimento">
          {RECEIVABLE_METHODS.map((m) => (
            <button key={m} type="button" onClick={() => setMethod(m)} aria-pressed={method === m}
              className={`chip ${method === m ? '!border-indigo-500 !bg-indigo-50 !text-indigo-700 dark:!bg-indigo-500/15 dark:!text-indigo-300' : ''}`}>
              {m}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div>
          <span className="label">Repetição</span>
          <div className="segmented" role="group" aria-label="Repetição">
            {RECEIVABLE_RECURRENCES.map((r) => (
              <button key={r.value} type="button" aria-pressed={recurrence === r.value} onClick={() => setRecurrence(r.value)}>
                {r.label}
              </button>
            ))}
          </div>
        </div>
        {recurrence === 'installments' && (
          <div className="w-28">
            <label className="label" htmlFor="rec-inst">Nº de parcelas</label>
            <input id="rec-inst" className="input" type="number" min="2" max="120" value={installments} onChange={(e) => setInstallments(e.target.value)} />
          </div>
        )}
      </div>

      {count > 1 && value > 0 && (
        <p className="text-xs text-slate-500">
          Serão criadas <strong>{count}</strong> parcelas de <strong>{formatCurrency(value)}</strong> — total de{' '}
          <strong className="text-emerald-600 dark:text-emerald-400">{formatCurrency(value * count)}</strong>.
        </p>
      )}

      <button type="submit" disabled={!canSubmit} className="btn-primary w-full">
        📥 Adicionar valor a receber
      </button>
    </form>
  )
}
