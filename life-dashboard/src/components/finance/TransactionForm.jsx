import { useState } from 'react'
import { FINANCE_CATEGORIES, TRANSACTION_RECURRENCES } from '../../constants'
import { toISODate } from '../../utils/dates'
import QuickAmounts from './QuickAmounts'

/**
 * Formulário para registrar receitas e despesas.
 *
 * Repetição:
 * - Única vez:    aparece uma vez, na data escolhida.
 * - Fixa todo mês: aparece todo mês, a partir da data escolhida (ex.: Spotify, academia).
 * - Parcelada:    aparece N vezes, uma por mês (o valor informado é o de CADA parcela).
 *
 * Props:
 * - initial: lançamento a editar (opcional)
 * - onSubmit: chamada com { type, amount, category, date, description, recurrence, installments }.
 */
export default function TransactionForm({ onSubmit, initial }) {
  const [type, setType] = useState(initial?.type ?? 'expense')
  const [amount, setAmount] = useState(initial ? String(initial.amount) : '')
  const [category, setCategory] = useState(initial?.category ?? FINANCE_CATEGORIES.expense[0])
  const [date, setDate] = useState(initial?.date ?? toISODate(new Date()))
  const [description, setDescription] = useState(initial?.description ?? '')
  const [recurrence, setRecurrence] = useState(initial?.recurrence ?? 'once')
  const [installments, setInstallments] = useState(initial?.recurrence === 'installments' ? initial.installments : 2)

  const isIncome = type === 'income'

  /** Ao trocar o tipo, as categorias mudam — então resetamos a categoria também. */
  const handleTypeChange = (newType) => {
    setType(newType)
    setCategory(FINANCE_CATEGORIES[newType][0])
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    const value = Number(amount)
    if (!value || value <= 0) return // validação: valor precisa ser positivo
    if (recurrence === 'installments' && Number(installments) < 2) return

    onSubmit({ type, amount: value, category, date, description, recurrence, installments })
    setAmount('')
    setDescription('')
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3 rounded-2xl border border-slate-100 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-800/30">
      {/* Alternador receita/despesa */}
      <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-200/60 p-1 dark:bg-slate-800">
        {[
          { value: 'expense', label: '▼ Despesa', active: 'bg-white text-red-600 shadow-sm dark:bg-slate-700 dark:text-red-400' },
          { value: 'income', label: '▲ Receita', active: 'bg-white text-emerald-600 shadow-sm dark:bg-slate-700 dark:text-emerald-400' },
        ].map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => handleTypeChange(option.value)}
            aria-pressed={type === option.value}
            className={`rounded-lg py-2 text-sm font-semibold transition ${type === option.value ? option.active : 'text-slate-500'}`}
          >
            {option.label}
          </button>
        ))}
      </div>

      <div>
        <div className="relative">
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-medium text-slate-400">R$</span>
          <input
            className="input tabular pl-10 text-base font-semibold"
            type="number"
            step="0.01"
            min="0"
            inputMode="decimal"
            placeholder={recurrence === 'installments' ? 'Valor de cada parcela' : '0,00'}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            aria-label="Valor"
          />
        </div>
        <div className="mt-2">
          <QuickAmounts value={amount} onChange={setAmount} />
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <input className="input" placeholder="Descrição (ex.: Spotify)" value={description} onChange={(e) => setDescription(e.target.value)} aria-label="Descrição" />
        <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Data (início)" />
        <select className="input" value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Categoria">
          {FINANCE_CATEGORIES[type].map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>

        <div className="flex gap-2">
          <select className="input" value={recurrence} onChange={(e) => setRecurrence(e.target.value)} aria-label="Repetição">
            {TRANSACTION_RECURRENCES.map((r) => (
              <option key={r.value} value={r.value}>{r.label}</option>
            ))}
          </select>
          {recurrence === 'installments' && (
            <input className="input w-24" type="number" min="2" max="120" value={installments} onChange={(e) => setInstallments(e.target.value)} aria-label="Quantidade de parcelas" placeholder="Nº" title="Nº de parcelas" />
          )}
        </div>
      </div>

      <button
        type="submit"
        className={`btn-primary w-full ${isIncome ? '!from-emerald-500 !to-teal-500 !shadow-emerald-500/25' : ''}`}
      >
        {initial ? 'Salvar alterações' : isIncome ? 'Registrar receita' : 'Registrar despesa'}
      </button>
    </form>
  )
}
