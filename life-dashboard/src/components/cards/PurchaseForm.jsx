import { useState } from 'react'
import { FINANCE_CATEGORIES } from '../../constants'
import { addMonthKey, invoiceDates, invoiceMonthFor, splitInstallments } from '../../utils/cards'
import { formatDateBR, formatMonthLabel, parseISODate, toISODate } from '../../utils/dates'
import { formatCurrency } from '../../utils/finance'
import { LIMITS, isValidAmount, isValidISODate } from '../../utils/validation'
import MoneyInput from '../ui/MoneyInput'

/** Categorias de uma compra no cartão ("Cartão" é usada só para o pagamento da fatura). */
export const PURCHASE_CATEGORIES = FINANCE_CATEGORIES.expense.filter((c) => c !== 'Cartão')
const INSTALLMENTS = Array.from({ length: 24 }, (_, i) => i + 1)

const monthName = (key) => formatMonthLabel(parseISODate(`${key}-01`))

/**
 * Nova compra no cartão (ou edição). O valor é o TOTAL; as parcelas são calculadas.
 * onSubmit recebe { cardId, description, amount, category, date, installments }.
 */
export default function PurchaseForm({ cards, defaultCardId, initial, onSubmit }) {
  const [cardId, setCardId] = useState(initial?.cardId ?? defaultCardId ?? cards[0].id)
  const [description, setDescription] = useState(initial?.description ?? '')
  const [amount, setAmount] = useState(initial ? String(initial.amount) : '')
  const [category, setCategory] = useState(initial?.category ?? PURCHASE_CATEGORIES[0])
  const [date, setDate] = useState(initial?.date ?? toISODate(new Date()))
  const [installments, setInstallments] = useState(initial?.installments ?? 1)
  const [tried, setTried] = useState(false)

  const card = cards.find((c) => c.id === cardId) ?? cards[0]
  const errors = {
    amount: isValidAmount(amount) ? null : 'Digite o valor da compra.',
    date: isValidISODate(date) ? null : 'Escolha uma data válida.',
  }
  const show = (field) => (tried ? errors[field] : null)

  const value = Number(amount)
  const count = Number(installments)
  const firstInvoice = !errors.date ? invoiceMonthFor(card, date) : null
  const parts = value > 0 ? splitInstallments(value, count) : []

  const handleSubmit = (event) => {
    event.preventDefault()
    setTried(true)
    if (Object.values(errors).some(Boolean)) return
    onSubmit({ cardId: card.id, description: description.trim(), amount: value, category, date, installments: count })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {cards.length > 1 && (
        <div>
          <span className="label">Cartão</span>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Cartão">
            {cards.map((c) => (
              <button key={c.id} type="button" className="chip" aria-pressed={c.id === card.id} onClick={() => setCardId(c.id)}>
                {c.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <div>
        <label className="label" htmlFor="purchase-desc">
          O que você comprou
        </label>
        <input id="purchase-desc" className="input" placeholder="Ex.: Mercado, Tênis, iFood" maxLength={LIMITS.text} value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>

      <div>
        <label className="label" htmlFor="purchase-amount">
          Valor total da compra
        </label>
        <MoneyInput id="purchase-amount" value={amount} onChange={setAmount} invalid={Boolean(show('amount'))} />
        {show('amount') && <p className="field-error">{show('amount')}</p>}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="purchase-installments">
            Parcelas
          </label>
          <select id="purchase-installments" className="input" value={installments} onChange={(e) => setInstallments(e.target.value)}>
            {INSTALLMENTS.map((n) => (
              <option key={n} value={n}>
                {n === 1 ? 'À vista (1x)' : value > 0 ? `${n}x de ${formatCurrency(splitInstallments(value, n)[n - 1])}` : `${n}x`}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="purchase-date">
            Data da compra
          </label>
          <input id="purchase-date" className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-invalid={Boolean(show('date')) || undefined} />
          {show('date') && <p className="field-error">{show('date')}</p>}
        </div>
      </div>

      <div>
        <label className="label" htmlFor="purchase-category">
          Categoria
        </label>
        <select id="purchase-category" className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
          {PURCHASE_CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>

      {firstInvoice && (
        <p className="rounded-2xl bg-ink/[.06] p-3 text-sm text-ink/75">
          Entra na fatura de <strong className="text-ink">{monthName(firstInvoice)}</strong> (vence {formatDateBR(invoiceDates(card, firstInvoice).due)})
          {count > 1 && parts.length > 0 && (
            <>
              . Última parcela na fatura de <strong className="text-ink">{monthName(addMonthKey(firstInvoice, count - 1))}</strong>.
            </>
          )}
        </p>
      )}

      <button type="submit" className="btn-primary w-full">
        {initial ? 'Salvar alterações' : 'Adicionar compra'}
      </button>
    </form>
  )
}
