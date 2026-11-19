import { Plus, ReceiptText } from 'lucide-react'
import { useMemo, useState } from 'react'
import { playMoneySound } from '../../lib/sounds'
import { removeWithUndo } from '../../lib/undo'
import { useFinanceStore } from '../../store/useFinanceStore'
import { useCardStore } from '../../store/useCardStore'
import { usePayableStore } from '../../store/usePayableStore'
import { useReceivableStore } from '../../store/useReceivableStore'
import { toast } from '../../store/useToastStore'
import { sumPending } from '../../utils/bills'
import { pendingInvoices } from '../../utils/cards'
import { calculateSummary, expandAll } from '../../utils/finance'
import Modal from '../ui/Modal'
import AllTransactions from './AllTransactions'
import BalanceCards from './BalanceCards'
import FinanceChart from './FinanceChart'
import TransactionForm from './TransactionForm'
import TransactionList from './TransactionList'

const billStores = [useReceivableStore, usePayableStore]

/**
 * Módulo financeiro (componente container): resumo, gráfico e lançamentos, cada um no seu card.
 * Um botão principal por área: "Novo lançamento".
 */
export default function FinanceWidget() {
  const transactions = useFinanceStore((s) => s.transactions)
  const addTransaction = useFinanceStore((s) => s.addTransaction)
  const updateTransaction = useFinanceStore((s) => s.updateTransaction)
  const receivables = useReceivableStore((s) => s.items)
  const payables = usePayableStore((s) => s.items)
  const cards = useCardStore((s) => s.cards)
  const purchases = useCardStore((s) => s.purchases)
  const payments = useCardStore((s) => s.payments)

  const [creating, setCreating] = useState(false)
  const [editing, setEditing] = useState(null)
  const [showAll, setShowAll] = useState(false)

  // Saldo em tempo real: recalculado sempre que os lançamentos mudam.
  const summary = useMemo(() => calculateSummary(transactions), [transactions])
  // Faturas do cartão em aberto entram como contas a pagar no saldo previsto e no gráfico.
  const invoices = useMemo(() => pendingInvoices({ cards, purchases, payments }), [cards, purchases, payments])
  const bills = useMemo(() => ({ receivables, payables: [...payables, ...invoices] }), [receivables, payables, invoices])

  // Ocorrências já ocorridas (fixas e parcelas incluídas), da mais recente para a mais antiga.
  const recent = useMemo(() => expandAll(transactions).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8), [transactions])

  /** A edição vale para o lançamento inteiro; por isso abre o original, não a ocorrência. */
  const startEdit = (occurrence) => setEditing(transactions.find((t) => t.id === occurrence.id) ?? null)

  const handleEdit = (data) => {
    updateTransaction(editing.id, data)
    // Mantém a conta paga/recebida ligada a este lançamento com o mesmo valor.
    for (const store of billStores) {
      const { items, setAmount } = store.getState()
      items.filter((b) => b.transactionId === editing.id).forEach((b) => setAmount(b.id, Math.abs(Number(data.amount))))
    }
    useCardStore.getState().setPaymentAmountByTransaction(editing.id, Math.abs(Number(data.amount)))
    setEditing(null)
    toast('Alterações salvas')
  }

  /** Exclui com "Desfazer". Se veio de uma conta, ela volta a ficar pendente; se era o pagamento de uma fatura, o pagamento sai também. */
  const handleDelete = (id) => {
    const affected = []
    for (const store of billStores) {
      const { items, markPending } = store.getState()
      items
        .filter((b) => b.transactionId === id)
        .forEach((b) => {
          affected.push({ store, item: b })
          markPending(b.id)
        })
    }
    removeWithUndo(
      'Lançamento excluído',
      [
        { store: useFinanceStore, field: 'transactions', match: (t) => t.id === id },
        { store: useCardStore, field: 'payments', match: (p) => p.transactionId === id },
      ],
      {
        onUndo: () => affected.forEach(({ store, item }) => store.setState((s) => ({ items: s.items.map((b) => (b.id === item.id ? item : b)) }))),
      },
    )
  }

  return (
    <>
      <BalanceCards summary={summary} toReceive={sumPending(receivables)} toPay={sumPending(bills.payables)} />
      <FinanceChart transactions={transactions} bills={bills} onCreate={() => setCreating(true)} />

      <section className="card space-y-4" aria-labelledby="tx-title">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="tx-title" className="card-title">
            <span className="icon-badge">
              <ReceiptText size={20} aria-hidden="true" />
            </span>
            Últimas transações
          </h2>
          <button className="btn-primary" onClick={() => setCreating(true)}>
            <Plus size={18} aria-hidden="true" />
            Novo lançamento
          </button>
        </header>

        <TransactionList transactions={recent} onEdit={startEdit} onDelete={handleDelete} />

        {transactions.length > 0 && (
          <button className="btn-outline w-full" onClick={() => setShowAll(true)}>
            Ver todas as transações
          </button>
        )}
      </section>

      {creating && (
        <Modal title="Novo lançamento" onClose={() => setCreating(false)}>
          <TransactionForm
            onSubmit={(data) => {
              addTransaction(data)
              setCreating(false)
              toast(data.type === 'income' ? 'Receita registrada' : 'Despesa registrada')
              if (data.type === 'income') playMoneySound()
            }}
          />
        </Modal>
      )}
      {showAll && <AllTransactions transactions={transactions} onEdit={startEdit} onDelete={handleDelete} onClose={() => setShowAll(false)} />}
      {editing && (
        <Modal title="Editar lançamento" onClose={() => setEditing(null)}>
          {(editing.recurrence ?? 'once') !== 'once' && (
            <p className="mb-4 rounded-2xl bg-warn/10 p-3 text-sm font-medium text-warn">Esta alteração vale para todas as ocorrências deste lançamento.</p>
          )}
          <TransactionForm initial={editing} onSubmit={handleEdit} />
        </Modal>
      )}
    </>
  )
}
