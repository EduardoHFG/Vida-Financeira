import { useState } from 'react'
import { BILL_METHODS, BILL_RECURRENCES } from '../../constants'
import { toISODate } from '../../utils/dates'
import { formatCurrency } from '../../utils/finance'
import QuickAmounts from '../finance/QuickAmounts'

/**
 * Formulário de conta a pagar/receber (criar e editar).
 *
 * Props:
 * - config:   textos e categorias (BILL_CONFIG)
 * - initial:  conta a editar (opcional). Ao editar, a mudança vale só para essa parcela.
 * - onSubmit: chamada com { from, description, amount, category, method, dueDate, recurrence, installments }
 */
export default function BillForm({ config, initial, onSubmit }) {
  const [from, setFrom] = useState(initial?.from ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [amount, setAmount] = useState(initial ? String(initial.amount) : '')
  const [category, setCategory] = useState(initial?.category ?? config.categories[0])
  const [method, setMethod] = useState(initial?.method ?? BILL_METHODS[0])
  const [dueDate, setDueDate] = useState(initial?.dueDate ?? toISODate(new Date()))
  const [recurrence, setRecurrence] = useState('once')
  const [installments, setInstallments] = useState(2)

  const value = Number(amount)
  const count = recurrence === 'installments' ? Number(installments) : recurrence === 'monthly' ? 12 : 1
  const canSubmit = from.trim() && value > 0 && dueDate && (recurrence !== 'installments' || count >= 2)

  const handleSubmit = (event) => {
    event.preventDefault()
    if (canSubmit) onSubmit({ from, description, amount: value, category, method, dueDate, recurrence, installments })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3 rounded-2xl border border-slate-100 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-800/30">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="bill-from">{config.partyLabel}</label>
          <input id="bill-from" className="input" placeholder={config.partyPlaceholder} value={from} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="bill-desc">Descrição</label>
          <input id="bill-desc" className="input" placeholder={config.descriptionPlaceholder} value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>

        <div className="sm:col-span-2">
          <label className="label" htmlFor="bill-amount">{recurrence === 'once' ? 'Valor' : 'Valor de cada parcela'}</label>
          <div className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-medium text-slate-400">R$</span>
            <input id="bill-amount" className="input tabular pl-10 text-base font-semibold" type="number" step="0.01" min="0" inputMode="decimal" placeholder="0,00" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </div>
          <div className="mt-2">
            <QuickAmounts value={amount} onChange={setAmount} />
          </div>
        </div>

        <div>
          <label className="label" htmlFor="bill-due">Vencimento {count > 1 && '(1ª parcela)'}</label>
          <input id="bill-due" className="input" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="bill-cat">Categoria</label>
          <select id="bill-cat" className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
            {config.categories.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
      </div>

      <div>
        <span className="label">{config.methodLabel}</span>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={config.methodLabel}>
          {BILL_METHODS.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMethod(m)}
              aria-pressed={method === m}
              className={`chip ${method === m ? '!border-indigo-500 !bg-indigo-50 !text-indigo-700 dark:!bg-indigo-500/15 dark:!text-indigo-300' : ''}`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {!initial && (
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <span className="label">Repetição</span>
            <div className="segmented" role="group" aria-label="Repetição">
              {BILL_RECURRENCES.map((r) => (
                <button key={r.value} type="button" aria-pressed={recurrence === r.value} onClick={() => setRecurrence(r.value)}>
                  {r.label}
                </button>
              ))}
            </div>
          </div>
          {recurrence === 'installments' && (
            <div className="w-28">
              <label className="label" htmlFor="bill-inst">Nº de parcelas</label>
              <input id="bill-inst" className="input" type="number" min="2" max="120" value={installments} onChange={(e) => setInstallments(e.target.value)} />
            </div>
          )}
        </div>
      )}

      {count > 1 && value > 0 && (
        <p className="text-xs text-slate-500">
          Serão criadas <strong>{count}</strong> parcelas de <strong>{formatCurrency(value)}</strong>, total de{' '}
          <strong>{formatCurrency(value * count)}</strong>.
        </p>
      )}

      <button type="submit" disabled={!canSubmit} className="btn-primary w-full">
        {initial ? 'Salvar alterações' : config.addLabel}
      </button>
    </form>
  )
}
