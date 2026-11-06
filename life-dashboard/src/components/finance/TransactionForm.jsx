import { useState } from 'react'
import { FINANCE_CATEGORIES, TRANSACTION_RECURRENCES } from '../../constants'
import { toISODate } from '../../utils/dates'

/**
 * Formulário para registrar receitas e despesas.
 *
 * Repetição:
 * - Única vez:    aparece uma vez, na data escolhida.
 * - Fixa todo mês: aparece todo mês, a partir da data escolhida (ex.: Spotify, academia).
 * - Parcelada:    aparece N vezes, uma por mês (o valor informado é o de CADA parcela).
 *
 * Props:
 * - onAdd: chamada com { type, amount, category, date, description, recurrence, installments }.
 */
export default function TransactionForm({ onAdd }) {
  const [type, setType] = useState('expense')
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState(FINANCE_CATEGORIES.expense[0])
  const [date, setDate] = useState(toISODate(new Date()))
  const [description, setDescription] = useState('')
  const [recurrence, setRecurrence] = useState('once')
  const [installments, setInstallments] = useState(2)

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

    onAdd({ type, amount: value, category, date, description, recurrence, installments })
    setAmount('')
    setDescription('')
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      {/* Alternador receita/despesa */}
      <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
        {[
          { value: 'expense', label: 'Despesa' },
          { value: 'income', label: 'Receita' },
        ].map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => handleTypeChange(option.value)}
            className={`rounded-md py-1.5 text-sm font-medium transition ${
              type === option.value ? 'bg-white shadow-sm dark:bg-slate-700' : 'text-slate-500'
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <input className="input" type="number" step="0.01" min="0" placeholder={recurrence === 'installments' ? 'Valor de cada parcela (R$)' : 'Valor (R$)'} value={amount} onChange={(e) => setAmount(e.target.value)} aria-label="Valor" />
        <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Data (início)" />
        <select className="input" value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Categoria">
          {FINANCE_CATEGORIES[type].map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <input className="input" placeholder="Descrição (ex.: Spotify)" value={description} onChange={(e) => setDescription(e.target.value)} aria-label="Descrição" />

        <select className="input" value={recurrence} onChange={(e) => setRecurrence(e.target.value)} aria-label="Repetição">
          {TRANSACTION_RECURRENCES.map((r) => (
            <option key={r.value} value={r.value}>{r.label}</option>
          ))}
        </select>

        {recurrence === 'installments' && (
          <input className="input" type="number" min="2" max="120" value={installments} onChange={(e) => setInstallments(e.target.value)} aria-label="Quantidade de parcelas" placeholder="Nº de parcelas" />
        )}
      </div>

      <button type="submit" className="btn-primary w-full">
        Registrar {type === 'income' ? 'receita' : 'despesa'}
      </button>
    </form>
  )
}
