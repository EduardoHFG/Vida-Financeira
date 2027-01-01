import { AnimatePresence, m } from 'motion/react'
import { ChevronLeft, ChevronRight, CreditCard, Package, Pencil, Plus, Trash2, Undo2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { removeWithUndo } from '../../lib/undo'
import { useCardStore } from '../../store/useCardStore'
import { useFinanceStore } from '../../store/useFinanceStore'
import { toast } from '../../store/useToastStore'
import { addMonthKey, cardUsage, invoiceMonthFor, summarizeInvoice } from '../../utils/cards'
import { formatDateBR, formatMonthLabel, parseISODate, toISODate } from '../../utils/dates'
import { formatCurrency } from '../../utils/finance'
import { isValidAmount, isValidISODate } from '../../utils/validation'
import { CATEGORY_ICONS } from '../finance/TransactionList'
import ConfirmDialog from '../ui/ConfirmDialog'
import Modal from '../ui/Modal'
import { fitNumber } from '../ui/fitNumber'
import MoneyInput from '../ui/MoneyInput'
import { itemMotion } from '../ui/motion'
import CardForm from './CardForm'
import PurchaseForm from './PurchaseForm'

const STATUS = {
  open: { label: 'Aberta', className: 'bg-info/15 text-info' },
  closed: { label: 'Fechada', className: 'bg-warn/15 text-warn' },
  overdue: { label: 'Atrasada', className: 'bg-data-out/15 text-loss' },
  paid: { label: 'Paga', className: 'bg-data-in/15 text-gain' },
  empty: { label: 'Sem compras', className: 'bg-ink/10 text-ink/75' },
}

const monthName = (key) => formatMonthLabel(parseISODate(`${key}-01`))
const shortDate = (iso) => parseISODate(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })

/** Pagamento da fatura: vira uma despesa "Cartão" nas finanças. */
function PayForm({ remaining, onSubmit }) {
  const [amount, setAmount] = useState(remaining.toFixed(2))
  const [date, setDate] = useState(toISODate(new Date()))
  const [tried, setTried] = useState(false)
  const errors = {
    amount: isValidAmount(amount) ? null : 'Digite o valor pago.',
    date: isValidISODate(date) ? null : 'Escolha uma data válida.',
  }
  const show = (field) => (tried ? errors[field] : null)

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault()
        setTried(true)
        if (!Object.values(errors).some(Boolean)) onSubmit({ amount: Number(amount), date })
      }}
    >
      <div>
        <label className="label" htmlFor="pay-amount">
          Valor pago
        </label>
        <MoneyInput id="pay-amount" value={amount} onChange={setAmount} invalid={Boolean(show('amount'))} />
        {show('amount') && <p className="field-error">{show('amount')}</p>}
        <p className="mt-1.5 text-sm text-muted">Pode ser menos que o total, se você pagou só uma parte.</p>
      </div>
      <div>
        <label className="label" htmlFor="pay-date">
          Data do pagamento
        </label>
        <input id="pay-date" className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-invalid={Boolean(show('date')) || undefined} />
        {show('date') && <p className="field-error">{show('date')}</p>}
      </div>
      <p className="rounded-2xl bg-ink/[.06] p-3 text-sm text-ink/75">O pagamento entra em Finanças como despesa na categoria Cartão.</p>
      <button type="submit" className="btn-primary w-full">
        Confirmar pagamento
      </button>
    </form>
  )
}

/** Miniatura de um cartão no seletor do topo. */
function CardTile({ card, active, invoice, available, onSelect }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={active}
      className={`flex w-60 shrink-0 snap-start flex-col gap-4 rounded-[28px] p-4 text-left transition duration-200 ease-soft active:scale-[.98] sm:w-64 ${
        active ? 'bg-ink text-canvas' : 'tile hover:bg-ink/10'
      }`}
    >
      <span className="flex items-start justify-between gap-2">
        <span className="min-w-0 text-base font-semibold leading-snug">{card.name}</span>
        <CreditCard size={20} aria-hidden="true" className="shrink-0 opacity-70" />
      </span>
      <span>
        <span className="block text-xs font-medium opacity-70">Fatura atual</span>
        <span className="tabular block text-xl font-semibold">{formatCurrency(invoice.total)}</span>
      </span>
      <span className="text-xs font-medium opacity-70">Disponível: {formatCurrency(available)}</span>
    </button>
  )
}

/**
 * Cartões de crédito: escolha o cartão, veja a fatura de cada mês, as parcelas e o limite.
 * Pagar a fatura cria a despesa nas finanças; excluir essa despesa desfaz o pagamento.
 */
export default function CardsWidget() {
  const cards = useCardStore((s) => s.cards)
  const purchases = useCardStore((s) => s.purchases)
  const payments = useCardStore((s) => s.payments)
  const { addCard, updateCard, addPurchase, updatePurchase, addPayment } = useCardStore.getState()
  const addTransaction = useFinanceStore((s) => s.addTransaction)

  const today = toISODate(new Date())
  const [selectedId, setSelectedId] = useState(null)
  const [months, setMonths] = useState({}) // fatura aberta na tela, por cartão
  const [modal, setModal] = useState(null) // { type: 'card' | 'purchase' | 'pay' | 'delete', item? }

  const card = cards.find((c) => c.id === selectedId) ?? cards[0]
  const month = card ? months[card.id] ?? invoiceMonthFor(card, today) : null

  const overview = useMemo(
    () =>
      cards.map((c) => ({
        card: c,
        invoice: summarizeInvoice(c, purchases, payments, invoiceMonthFor(c, today), today),
        usage: cardUsage(c, purchases, payments),
      })),
    [cards, purchases, payments, today],
  )
  const invoice = useMemo(() => (card ? summarizeInvoice(card, purchases, payments, month, today) : null), [card, purchases, payments, month, today])
  const usage = overview.find((o) => o.card.id === card?.id)?.usage
  const close = () => setModal(null)

  const setMonth = (key) => setMonths((current) => ({ ...current, [card.id]: key }))

  const deletePurchase = (line) =>
    removeWithUndo(line.installments > 1 ? `Compra excluída (as ${line.installments} parcelas)` : 'Compra excluída', [
      { store: useCardStore, field: 'purchases', match: (p) => p.id === line.purchaseId },
    ])

  const undoPayment = (payment) =>
    removeWithUndo('Pagamento desfeito', [
      { store: useCardStore, field: 'payments', match: (p) => p.id === payment.id },
      { store: useFinanceStore, field: 'transactions', match: (t) => t.id === payment.transactionId },
    ])

  const deleteCard = (target) =>
    removeWithUndo(`Cartão excluído: ${target.name}`, [
      { store: useCardStore, field: 'cards', match: (c) => c.id === target.id },
      { store: useCardStore, field: 'purchases', match: (p) => p.cardId === target.id },
      { store: useCardStore, field: 'payments', match: (p) => p.cardId === target.id },
    ])

  const pay = ({ amount, date }) => {
    const transactionId = crypto.randomUUID()
    addTransaction({ id: transactionId, type: 'expense', amount, category: 'Cartão', date, description: `Fatura ${card.name} (${monthName(month)})` })
    addPayment({ cardId: card.id, month, amount, date, transactionId })
    close()
    toast(amount >= invoice.remaining ? 'Fatura paga' : 'Pagamento registrado')
  }

  if (!card) {
    return (
      <section className="card space-y-4 text-center" aria-labelledby="cards-empty-title">
        <span className="icon-badge mx-auto h-14 w-14">
          <CreditCard size={26} aria-hidden="true" />
        </span>
        <h2 id="cards-empty-title" className="text-xl font-semibold">
          Nenhum cartão cadastrado
        </h2>
        <p className="mx-auto max-w-md text-base text-muted">Cadastre seu cartão para acompanhar a fatura de cada mês, as compras parceladas e quanto ainda tem de limite.</p>
        <button className="btn-primary" onClick={() => setModal({ type: 'card' })}>
          <Plus size={18} aria-hidden="true" />
          Cadastrar cartão
        </button>
        {modal?.type === 'card' && (
          <Modal title="Novo cartão" onClose={close}>
            <CardForm
              onSubmit={(data) => {
                setSelectedId(addCard(data))
                close()
                toast('Cartão cadastrado')
              }}
            />
          </Modal>
        )}
      </section>
    )
  }

  const status = STATUS[invoice.status]
  const usedRatio = card.limit > 0 ? Math.min(1, Math.max(0, usage.used / card.limit)) : 0

  return (
    <>
      <div className="-mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:scroll-px-0 sm:px-0 [&::-webkit-scrollbar]:hidden" role="group" aria-label="Seus cartões">
        {overview.map((o) => (
          <CardTile key={o.card.id} card={o.card} invoice={o.invoice} available={o.usage.available} active={o.card.id === card.id} onSelect={() => setSelectedId(o.card.id)} />
        ))}
        <button type="button" className="tile flex w-40 shrink-0 snap-start flex-col items-center justify-center gap-2 rounded-[28px] p-4 text-sm font-medium text-ink/75 transition hover:bg-ink/10 hover:text-ink" onClick={() => setModal({ type: 'card' })}>
          <Plus size={22} aria-hidden="true" />
          Novo cartão
        </button>
      </div>

      <section className="card space-y-5" aria-labelledby="invoice-title">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="icon-badge">
              <CreditCard size={20} aria-hidden="true" />
            </span>
            <h2 id="invoice-title" className="min-w-0 text-lg font-medium">
              Fatura {card.name}
            </h2>
          </div>
          <div className="flex items-center gap-1">
            <button type="button" className="icon-btn" onClick={() => setMonth(addMonthKey(month, -1))} aria-label="Fatura anterior">
              <ChevronLeft size={20} aria-hidden="true" />
            </button>
            <span className="min-w-36 text-center text-base font-semibold first-letter:uppercase" aria-live="polite">
              {monthName(month)}
            </span>
            <button type="button" className="icon-btn" onClick={() => setMonth(addMonthKey(month, 1))} aria-label="Próxima fatura">
              <ChevronRight size={20} aria-hidden="true" />
            </button>
          </div>
        </header>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0 grow basis-64 [container-type:inline-size]">
            <span className={`badge ${status.className}`}>{status.label}</span>
            <p className="big-number mt-3 whitespace-nowrap" style={fitNumber(formatCurrency(invoice.total), 'clamp(2.5rem, 6vw, 4.5rem)')}>{formatCurrency(invoice.total)}</p>
            <p className="mt-2 text-base text-ink/75">
              Fecha em {formatDateBR(invoice.closing)} · vence em {formatDateBR(invoice.due)}
            </p>
            {invoice.paid > 0 && (
              <p className="mt-1 text-base font-medium text-gain">
                Pago: {formatCurrency(invoice.paid)}
                {invoice.remaining > 0 && <span className="text-ink/75"> · falta {formatCurrency(invoice.remaining)}</span>}
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <button className="btn-primary" onClick={() => setModal({ type: 'purchase' })}>
              <Plus size={18} aria-hidden="true" />
              Nova compra
            </button>
            {invoice.remaining > 0 && (
              <button className="btn-outline" onClick={() => setModal({ type: 'pay' })}>
                {invoice.paid > 0 ? 'Pagar o restante' : 'Pagar fatura'}
              </button>
            )}
          </div>
        </div>

        <div>
          <div className="mb-2 flex flex-wrap justify-between gap-2 text-sm font-medium text-ink/75">
            <span>
              Limite usado: <span className="tabular">{formatCurrency(usage.used)}</span> de <span className="tabular">{formatCurrency(card.limit)}</span>
            </span>
            <span className={`tabular ${usage.available < 0 ? 'text-loss' : ''}`}>Disponível: {formatCurrency(usage.available)}</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-ink/10" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(usedRatio * 100)} aria-label="Limite usado">
            <div className={`h-full rounded-full transition-[width] duration-500 ease-soft ${usedRatio >= 0.9 ? 'bg-data-out' : 'bg-highlight'}`} style={{ width: `${usedRatio * 100}%` }} />
          </div>
        </div>

        {invoice.lines.length === 0 ? (
          <p className="empty">Nenhuma compra nesta fatura.</p>
        ) : (
          <ul className="-mx-2" aria-label={`Compras da fatura de ${monthName(month)}`}>
            <AnimatePresence initial={false}>
              {invoice.lines.map((line) => {
                const Icon = CATEGORY_ICONS[line.category] ?? Package
                const label = line.description || line.category
                return (
                  <m.li key={`${line.purchaseId}-${line.installment}`} {...itemMotion} className="list-row group flex items-start gap-3 px-2 py-2.5">
                    <span className="hidden h-11 w-11 shrink-0 place-items-center rounded-2xl bg-ink/10 sm:grid" aria-hidden="true">
                      <Icon size={20} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                        <p className="min-w-0 flex-1 basis-32 text-base font-medium leading-snug">{label}</p>
                        <span className="tabular ml-auto shrink-0 whitespace-nowrap text-base font-semibold">{formatCurrency(line.amount)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <p className="min-w-0 flex-1 text-sm text-muted">
                          {line.category} · {shortDate(line.purchaseDate)}
                          {line.installments > 1 && ` · parcela ${line.installment}/${line.installments}`}
                        </p>
                        <div className="-mr-1.5 flex shrink-0 items-center">
                          <button className="edit-btn h-10 w-10" title="Editar" aria-label={`Editar ${label}`} onClick={() => setModal({ type: 'purchase', item: purchases.find((p) => p.id === line.purchaseId) })}>
                            <Pencil size={16} aria-hidden="true" />
                          </button>
                          <button className="delete-btn h-10 w-10" title="Excluir compra" aria-label={`Excluir ${label}`} onClick={() => deletePurchase(line)}>
                            <Trash2 size={16} aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </m.li>
                )
              })}
            </AnimatePresence>
          </ul>
        )}

        {invoice.payments.length > 0 && (
          <div className="space-y-2 border-t border-ink/10 pt-4">
            <h3 className="text-base font-semibold">Pagamentos desta fatura</h3>
            <ul className="space-y-1">
              {invoice.payments.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 text-base">
                  <span>
                    {formatCurrency(p.amount)} <span className="text-muted">em {formatDateBR(p.date)}</span>
                  </span>
                  <button className="btn-ghost" onClick={() => undoPayment(p)}>
                    <Undo2 size={16} aria-hidden="true" />
                    Desfazer
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex flex-wrap gap-2 border-t border-ink/10 pt-4">
          <button className="btn-ghost" onClick={() => setModal({ type: 'card', item: card })}>
            <Pencil size={16} aria-hidden="true" />
            Editar cartão
          </button>
          <button className="btn-ghost hover:text-loss" onClick={() => setModal({ type: 'delete' })}>
            <Trash2 size={16} aria-hidden="true" />
            Excluir cartão
          </button>
        </div>
      </section>

      {modal?.type === 'card' && (
        <Modal title={modal.item ? 'Editar cartão' : 'Novo cartão'} onClose={close}>
          <CardForm
            initial={modal.item}
            onSubmit={(data) => {
              if (modal.item) updateCard(modal.item.id, data)
              else setSelectedId(addCard(data))
              close()
              toast(modal.item ? 'Alterações salvas' : 'Cartão cadastrado')
            }}
          />
        </Modal>
      )}
      {modal?.type === 'purchase' && (
        <Modal title={modal.item ? 'Editar compra' : 'Nova compra no cartão'} onClose={close}>
          <PurchaseForm
            cards={cards}
            defaultCardId={card.id}
            initial={modal.item}
            onSubmit={(data) => {
              if (modal.item) updatePurchase(modal.item.id, data)
              else addPurchase(data)
              setSelectedId(data.cardId)
              close()
              toast(modal.item ? 'Alterações salvas' : 'Compra adicionada')
            }}
          />
        </Modal>
      )}
      {modal?.type === 'pay' && (
        <Modal title={`Pagar fatura de ${monthName(month)}`} onClose={close}>
          <PayForm remaining={invoice.remaining} onSubmit={pay} />
        </Modal>
      )}
      {modal?.type === 'delete' && (
        <ConfirmDialog
          title={`Excluir ${card.name}?`}
          message="As compras e os pagamentos deste cartão também serão apagados. As despesas já lançadas em Finanças continuam lá."
          actions={[{ label: 'Excluir cartão', tone: 'danger', onClick: () => deleteCard(card) }]}
          onClose={close}
        />
      )}
    </>
  )
}
