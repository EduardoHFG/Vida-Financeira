import { useState } from 'react'
import { BILL_METHODS, BILL_RECURRENCES } from '../../constants'
import { toISODate } from '../../utils/dates'
import { splitInstallments } from '../../utils/cards'
import { formatCurrency } from '../../utils/finance'
import { LIMITS, isFilled, isValidAmount, isValidISODate, isValidInstallments } from '../../utils/validation'
import QuickAmounts from '../finance/QuickAmounts'
import MoneyInput from '../ui/MoneyInput'
import SlidingPill from '../ui/SlidingPill'

/**
 * Formulário de conta a pagar/receber (criar e editar).
 *
 * Props:
 * - config:   textos e categorias (BILL_CONFIG)
 * - initial:  conta a editar (opcional). Ao editar, a mudança vale só para essa parcela.
 * - onSubmit: chamada com { from, description, amount, amounts?, category, method, dueDate, recurrence, installments }
 *   (no parcelado pelo valor total, `amounts` traz o valor de cada parcela)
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
  // Parcelado: a pessoa digita o valor total (padrão) ou o valor de cada parcela.
  const [amountMode, setAmountMode] = useState('total')
  const [tried, setTried] = useState(false)

  const value = Number(amount)
  const count = recurrence === 'installments' ? Number(installments) : recurrence === 'monthly' ? 12 : 1
  const byTotal = recurrence === 'installments' && amountMode === 'total'
  const errors = {
    from: isFilled(from) ? null : 'Diga para quem ou de quem é.',
    amount: isValidAmount(amount) ? null : 'Digite um valor maior que zero.',
    dueDate: isValidISODate(dueDate) ? null : 'Escolha uma data válida.',
    installments: recurrence !== 'installments' || isValidInstallments(installments) ? null : 'Use de 2 a 120 parcelas.',
  }
  if (!errors.amount && !errors.installments && byTotal && value < count * 0.01) errors.amount = 'O valor total é pequeno demais para tantas parcelas.'
  // Divide o total sem perder centavos: a diferença fica na 1ª parcela.
  const parts = byTotal && !errors.amount && !errors.installments ? splitInstallments(value, count) : null
  const show = (field) => (tried ? errors[field] : null)

  const handleSubmit = (event) => {
    event.preventDefault()
    setTried(true)
    if (Object.values(errors).some(Boolean)) return
    onSubmit({
      from: from.trim(),
      description: description.trim(),
      amount: parts ? parts[0] : value,
      ...(parts ? { amounts: parts } : {}),
      category,
      method,
      dueDate,
      recurrence,
      installments: Number(installments),
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="bill-from">{config.partyLabel}</label>
          <input id="bill-from" className="input" placeholder={config.partyPlaceholder} maxLength={LIMITS.text} value={from} onChange={(e) => setFrom(e.target.value)} aria-invalid={Boolean(show('from')) || undefined} />
          {show('from') && <p className="field-error">{show('from')}</p>}
        </div>
        <div>
          <label className="label" htmlFor="bill-desc">Descrição</label>
          <input id="bill-desc" className="input" placeholder={config.descriptionPlaceholder} maxLength={LIMITS.text} value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
      </div>

      <div>
        <label className="label" htmlFor="bill-amount">{recurrence === 'once' ? 'Valor' : byTotal ? 'Valor total' : recurrence === 'monthly' ? 'Valor de cada mês' : 'Valor de cada parcela'}</label>
        <MoneyInput id="bill-amount" value={amount} onChange={setAmount} invalid={Boolean(show('amount'))} />
        {show('amount') && <p className="field-error">{show('amount')}</p>}
        <div className="mt-2">
          <QuickAmounts value={amount} onChange={setAmount} />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="bill-due">Vencimento {count > 1 && '(1ª parcela)'}</label>
          <input id="bill-due" className="input" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} aria-invalid={Boolean(show('dueDate')) || undefined} />
          {show('dueDate') && <p className="field-error">{show('dueDate')}</p>}
        </div>
        <div>
          <label className="label" htmlFor="bill-cat">Categoria</label>
          <select id="bill-cat" className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
            {config.categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <span className="label">{config.methodLabel}</span>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={config.methodLabel}>
          {BILL_METHODS.map((m) => (
            <button key={m} type="button" onClick={() => setMethod(m)} aria-pressed={method === m} className="chip">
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
              <SlidingPill />
              {BILL_RECURRENCES.map((r) => (
                <button key={r.value} type="button" aria-pressed={recurrence === r.value} onClick={() => setRecurrence(r.value)}>
                  {r.label}
                </button>
              ))}
            </div>
          </div>
          {recurrence === 'installments' && (
            <div>
              <span className="label">O valor digitado é</span>
              <div className="segmented" role="group" aria-label="O valor digitado é">
                <SlidingPill />
                <button type="button" aria-pressed={amountMode === 'total'} onClick={() => setAmountMode('total')}>
                  O total
                </button>
                <button type="button" aria-pressed={amountMode === 'each'} onClick={() => setAmountMode('each')}>
                  De cada parcela
                </button>
              </div>
            </div>
          )}
          {recurrence === 'installments' && (
            <div className="w-28">
              <label className="label" htmlFor="bill-inst">Nº de parcelas</label>
              <input id="bill-inst" className="input" type="number" inputMode="numeric" min={LIMITS.minInstallments} max={LIMITS.maxInstallments} value={installments} onChange={(e) => setInstallments(e.target.value)} aria-invalid={Boolean(show('installments')) || undefined} />
            </div>
          )}
        </div>
      )}
      {show('installments') && <p className="field-error">{show('installments')}</p>}

      {parts && (
        <p className="tile rounded-2xl p-3 text-sm text-ink/75" role="status">
          {parts[0] === parts.at(-1) ? (
            <>
              <strong className="text-ink">{count}x de {formatCurrency(parts[0])}</strong>
            </>
          ) : (
            <>
              <strong className="text-ink">1ª de {formatCurrency(parts[0])}</strong> e <strong className="text-ink">{count - 1}x de {formatCurrency(parts[1])}</strong>
            </>
          )}{' '}
          · total de <strong className="text-ink">{formatCurrency(value)}</strong>
        </p>
      )}
      {!parts && count > 1 && value > 0 && !errors.installments && !errors.amount && (
        <p className="text-sm text-ink/75">
          Serão criadas <strong>{count}</strong> parcelas de <strong>{formatCurrency(value)}</strong>, total de <strong>{formatCurrency(value * count)}</strong>.
        </p>
      )}

      <button type="submit" className="btn-primary w-full">
        {initial ? 'Salvar alterações' : config.addLabel}
      </button>
    </form>
  )
}
