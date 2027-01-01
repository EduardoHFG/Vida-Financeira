import { ArrowDownRight, ArrowUpRight } from 'lucide-react'
import { useState } from 'react'
import { FINANCE_CATEGORIES, TRANSACTION_RECURRENCES } from '../../constants'
import { toISODate } from '../../utils/dates'
import { LIMITS, isValidAmount, isValidISODate, isValidInstallments } from '../../utils/validation'
import MoneyInput from '../ui/MoneyInput'
import QuickAmounts from './QuickAmounts'
import SlidingPill from '../ui/SlidingPill'

/**
 * Formulário para registrar (ou editar) receitas e despesas.
 *
 * Repetição:
 * - Única vez:     aparece uma vez, na data escolhida.
 * - Fixa todo mês: aparece todo mês, a partir da data escolhida (ex.: Spotify, academia).
 * - Parcelada:     aparece N vezes, uma por mês (o valor informado é o de CADA parcela).
 *
 * Props:
 * - initial:  lançamento a editar (opcional)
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
  const [tried, setTried] = useState(false)

  const isIncome = type === 'income'
  const errors = {
    amount: isValidAmount(amount) ? null : 'Digite um valor maior que zero.',
    date: isValidISODate(date) ? null : 'Escolha uma data válida.',
    installments: recurrence !== 'installments' || isValidInstallments(installments) ? null : 'Use de 2 a 120 parcelas.',
  }
  const show = (field) => (tried ? errors[field] : null)

  /** Ao trocar o tipo, as categorias mudam — então resetamos a categoria também. */
  const handleTypeChange = (newType) => {
    setType(newType)
    setCategory(FINANCE_CATEGORIES[newType][0])
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    setTried(true)
    if (Object.values(errors).some(Boolean)) return
    onSubmit({ type, amount: Number(amount), category, date, description: description.trim(), recurrence, installments: Number(installments) })
    if (!initial) {
      setAmount('')
      setDescription('')
      setTried(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div className="segmented grid w-full grid-cols-2" role="group" aria-label="Tipo de lançamento">
        <SlidingPill />
        <button type="button" aria-pressed={!isIncome} onClick={() => handleTypeChange('expense')} className="inline-flex items-center justify-center gap-1.5">
          <ArrowDownRight size={16} aria-hidden="true" />
          Despesa
        </button>
        <button type="button" aria-pressed={isIncome} onClick={() => handleTypeChange('income')} className="inline-flex items-center justify-center gap-1.5">
          <ArrowUpRight size={16} aria-hidden="true" />
          Receita
        </button>
      </div>

      <div>
        <label className="label" htmlFor="tx-amount">
          {recurrence === 'installments' ? 'Valor de cada parcela' : 'Valor'}
        </label>
        <MoneyInput id="tx-amount" value={amount} onChange={setAmount} invalid={Boolean(show('amount'))} aria-describedby={show('amount') ? 'tx-amount-error' : undefined} />
        {show('amount') && (
          <p id="tx-amount-error" className="field-error">
            {show('amount')}
          </p>
        )}
        <div className="mt-2">
          <QuickAmounts value={amount} onChange={setAmount} />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="tx-desc">Descrição</label>
          <input id="tx-desc" className="input" placeholder="Ex.: Spotify" maxLength={LIMITS.text} value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="tx-date">{recurrence === 'once' ? 'Data' : 'Data de início'}</label>
          <input id="tx-date" className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-invalid={Boolean(show('date')) || undefined} />
          {show('date') && <p className="field-error">{show('date')}</p>}
        </div>
        <div>
          <label className="label" htmlFor="tx-cat">Categoria</label>
          <select id="tx-cat" className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
            {FINANCE_CATEGORIES[type].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="tx-rec">Repetição</label>
          <div className="flex gap-2">
            <select id="tx-rec" className="input" value={recurrence} onChange={(e) => setRecurrence(e.target.value)}>
              {TRANSACTION_RECURRENCES.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
            {recurrence === 'installments' && (
              <input
                className="input w-24"
                type="number"
                inputMode="numeric"
                min={LIMITS.minInstallments}
                max={LIMITS.maxInstallments}
                value={installments}
                onChange={(e) => setInstallments(e.target.value)}
                aria-label="Quantidade de parcelas"
                aria-invalid={Boolean(show('installments')) || undefined}
              />
            )}
          </div>
          {show('installments') && <p className="field-error">{show('installments')}</p>}
        </div>
      </div>

      <button type="submit" className="btn-primary w-full">
        {initial ? 'Salvar alterações' : isIncome ? 'Registrar receita' : 'Registrar despesa'}
      </button>
    </form>
  )
}
