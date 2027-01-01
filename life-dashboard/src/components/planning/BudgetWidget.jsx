import { AnimatePresence, m } from 'motion/react'
import { Gauge, Pencil, Plus, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { removeWithUndo } from '../../lib/undo'
import { useAlertStore } from '../../store/useAlertStore'
import { useBudgetStore } from '../../store/useBudgetStore'
import { useCardStore } from '../../store/useCardStore'
import { useFinanceStore } from '../../store/useFinanceStore'
import { toast } from '../../store/useToastStore'
import { budgetStatus, spendingByCategory } from '../../utils/budgets'
import { addMonths, startOfMonth, toISODate } from '../../utils/dates'
import { formatCurrency } from '../../utils/finance'
import { isValidAmount } from '../../utils/validation'
import { PURCHASE_CATEGORIES } from '../cards/PurchaseForm'
import Modal from '../ui/Modal'
import MoneyInput from '../ui/MoneyInput'
import MonthNav from '../ui/MonthNav'
import { itemMotion } from '../ui/motion'

const LEVEL = {
  ok: { bar: 'bg-highlight', text: 'text-ink/75' },
  near: { bar: 'bg-warn', text: 'text-warn' },
  over: { bar: 'bg-data-out', text: 'text-loss' },
}

/** Criar ou trocar o limite de uma categoria. Mostra a média gasta nos últimos 3 meses como referência. */
function LimitForm({ initial, used, average, onSubmit }) {
  const options = initial ? [initial.category] : PURCHASE_CATEGORIES.filter((c) => !used.includes(c))
  const [category, setCategory] = useState(initial?.category ?? options[0])
  const [amount, setAmount] = useState(initial ? String(initial.amount) : '')
  const [tried, setTried] = useState(false)
  const error = isValidAmount(amount) ? null : 'Digite o limite do mês.'
  const avg = average(category)

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault()
        setTried(true)
        if (!error) onSubmit(category, Number(amount))
      }}
    >
      <div>
        <label className="label" htmlFor="limit-category">
          Categoria
        </label>
        <select id="limit-category" className="input" value={category} onChange={(e) => setCategory(e.target.value)} disabled={Boolean(initial)}>
          {options.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="limit-amount">
          Quanto quer gastar por mês
        </label>
        <MoneyInput id="limit-amount" value={amount} onChange={setAmount} invalid={tried && Boolean(error)} />
        {tried && error && <p className="field-error">{error}</p>}
        <p className="mt-1.5 text-sm text-muted">
          {avg > 0 ? `Nos últimos 3 meses você gastou em média ${formatCurrency(avg)} por mês nessa categoria.` : 'Ainda não há gastos nessa categoria nos últimos 3 meses.'}
        </p>
      </div>
      <button type="submit" className="btn-primary w-full">
        {initial ? 'Salvar limite' : 'Criar limite'}
      </button>
    </form>
  )
}

/** Limites de gasto por categoria, com barra de progresso e aviso perto do limite. */
export default function BudgetWidget() {
  const limits = useBudgetStore((s) => s.limits)
  const setLimit = useBudgetStore((s) => s.setLimit)
  const transactions = useFinanceStore((s) => s.transactions)
  const cards = useCardStore((s) => s.cards)
  const purchases = useCardStore((s) => s.purchases)
  const payments = useCardStore((s) => s.payments)
  const threshold = useAlertStore((s) => s.budgets.threshold)
  const [month, setMonth] = useState(() => startOfMonth(new Date()))
  const [modal, setModal] = useState(null) // { item? }

  const cardData = useMemo(() => ({ cards, purchases, payments }), [cards, purchases, payments])
  const spendingOf = (date) => spendingByCategory({ transactions, cardData, month: toISODate(date).slice(0, 7) })
  const status = useMemo(
    () => budgetStatus(limits, spendingByCategory({ transactions, cardData, month: toISODate(month).slice(0, 7) }), threshold),
    [limits, transactions, cardData, month, threshold],
  )
  const total = status.reduce((acc, b) => ({ spent: acc.spent + b.spent, amount: acc.amount + b.amount }), { spent: 0, amount: 0 })

  /** Média dos 3 meses anteriores ao atual. */
  const average = (category) => {
    const start = startOfMonth(new Date())
    const sums = [1, 2, 3].map((i) => spendingOf(addMonths(start, -i))[category] ?? 0)
    return Math.round((sums.reduce((a, b) => a + b, 0) / 3) * 100) / 100
  }

  const remove = (limit) => removeWithUndo(`Limite removido: ${limit.category}`, [{ store: useBudgetStore, field: 'limits', match: (l) => l.id === limit.id }])

  return (
    <section className="card space-y-5" aria-labelledby="budgets-title">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="budgets-title" tabIndex={-1} className="card-title outline-none">
          <span className="icon-badge">
            <Gauge size={20} aria-hidden="true" />
          </span>
          Limites por categoria
        </h2>
        {limits.length < PURCHASE_CATEGORIES.length && (
          <button className="btn-primary min-h-10 px-4 text-sm" onClick={() => setModal({})}>
            <Plus size={18} aria-hidden="true" />
            Novo limite
          </button>
        )}
      </header>

      {limits.length === 0 ? (
        <p className="empty">Escolha quanto quer gastar por mês em cada categoria (ex.: R$ 800 em Alimentação). Você recebe um aviso quando chegar perto.</p>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <MonthNav value={month} onChange={setMonth} />
            <p className="text-base text-ink/75">
              Total: <strong className="tabular text-ink">{formatCurrency(total.spent)}</strong> de <span className="tabular">{formatCurrency(total.amount)}</span>
            </p>
          </div>
          <ul className="space-y-2">
            <AnimatePresence initial={false}>
              {status.map((b) => {
                const style = LEVEL[b.level]
                const percent = Math.round(b.ratio * 100)
                return (
                  <m.li key={b.id} {...itemMotion} className="group rounded-3xl p-3 transition-colors hover:bg-ink/[.04]">
                    <div className="flex items-center gap-2">
                      <p className="min-w-0 flex-1 text-base font-semibold leading-snug">{b.category}</p>
                      <button className="edit-btn" title="Editar" aria-label={`Editar limite de ${b.category}`} onClick={() => setModal({ item: b })}>
                        <Pencil size={16} aria-hidden="true" />
                      </button>
                      <button className="delete-btn" title="Remover" aria-label={`Remover limite de ${b.category}`} onClick={() => remove(b)}>
                        <Trash2 size={16} aria-hidden="true" />
                      </button>
                    </div>
                    <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-ink/10" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(percent, 100)} aria-label={`${b.category}: ${percent}% do limite`}>
                      <div className={`h-full rounded-full transition-[width] duration-500 ease-soft ${style.bar}`} style={{ width: `${Math.min(b.ratio, 1) * 100}%` }} />
                    </div>
                    <div className="mt-1.5 flex flex-wrap justify-between gap-x-3 text-sm">
                      <p className={`font-medium ${style.text}`}>
                        {b.level === 'over' ? `Passou ${formatCurrency(-b.left)} (${percent}%)` : `Restam ${formatCurrency(b.left)} · ${percent}%`}
                      </p>
                      <p className="tabular">
                        <strong>{formatCurrency(b.spent)}</strong> <span className="text-muted">de {formatCurrency(b.amount)}</span>
                      </p>
                    </div>
                  </m.li>
                )
              })}
            </AnimatePresence>
          </ul>
          <p className="text-sm text-muted">Conta os lançamentos de Finanças e as parcelas do cartão de cada mês.</p>
        </>
      )}

      {modal && (
        <Modal title={modal.item ? `Limite de ${modal.item.category}` : 'Novo limite'} onClose={() => setModal(null)}>
          <LimitForm
            initial={modal.item}
            used={limits.map((l) => l.category)}
            average={average}
            onSubmit={(category, amount) => {
              setLimit(category, amount)
              setModal(null)
              toast(modal.item ? 'Limite alterado' : 'Limite criado')
            }}
          />
        </Modal>
      )}
    </section>
  )
}
