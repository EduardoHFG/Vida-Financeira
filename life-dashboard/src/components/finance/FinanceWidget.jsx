import { useMemo, useState } from 'react'
import { useFinanceStore } from '../../store/useFinanceStore'
import { usePayableStore } from '../../store/usePayableStore'
import { useReceivableStore } from '../../store/useReceivableStore'
import { sumPending } from '../../utils/bills'
import { calculateSummary, expandAll } from '../../utils/finance'
import Modal from '../ui/Modal'
import AllTransactions from './AllTransactions'
import BalanceCards from './BalanceCards'
import FinanceChart from './FinanceChart'
import TransactionForm from './TransactionForm'
import TransactionList from './TransactionList'

const billStores = [useReceivableStore, usePayableStore]

/**
 * Widget completo do módulo financeiro (componente container).
 *
 * Props:
 * - compact: na visão geral mostra menos itens na lista de transações.
 */
export default function FinanceWidget({ compact = false }) {
  const transactions = useFinanceStore((s) => s.transactions)
  const addTransaction = useFinanceStore((s) => s.addTransaction)
  const updateTransaction = useFinanceStore((s) => s.updateTransaction)
  const deleteTransaction = useFinanceStore((s) => s.deleteTransaction)
  const receivables = useReceivableStore((s) => s.items)
  const payables = usePayableStore((s) => s.items)

  const [editing, setEditing] = useState(null)
  const [showAll, setShowAll] = useState(false)

  // Saldo em tempo real: recalculado sempre que os lançamentos mudam.
  const summary = useMemo(() => calculateSummary(transactions), [transactions])
  const bills = useMemo(() => ({ receivables, payables }), [receivables, payables])

  // Ocorrências já ocorridas (fixas e parcelas incluídas), da mais recente para a mais antiga.
  const recent = useMemo(
    () =>
      expandAll(transactions)
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, compact ? 5 : 15),
    [transactions, compact],
  )

  /** A edição vale para o lançamento inteiro; por isso abre o original, não a ocorrência. */
  const startEdit = (occurrence) => setEditing(transactions.find((t) => t.id === occurrence.id) ?? null)

  const handleEdit = (data) => {
    updateTransaction(editing.id, data)
    // Mantém a conta paga/recebida ligada a este lançamento com o mesmo valor.
    for (const store of billStores) {
      const { items, setAmount } = store.getState()
      items.filter((b) => b.transactionId === editing.id).forEach((b) => setAmount(b.id, Math.abs(Number(data.amount))))
    }
    setEditing(null)
  }

  /** Se o lançamento veio de uma conta, a conta volta a ficar pendente. */
  const handleDelete = (id) => {
    deleteTransaction(id)
    for (const store of billStores) {
      const { items, markPending } = store.getState()
      items.filter((b) => b.transactionId === id).forEach((b) => markPending(b.id))
    }
  }

  return (
    <section className="card space-y-6" aria-labelledby="finance-title">
      <h2 id="finance-title" className="card-title">
        <span className="icon-badge bg-indigo-100 dark:bg-indigo-500/15">💰</span>
        Finanças
      </h2>

      <BalanceCards summary={summary} toReceive={sumPending(receivables)} toPay={sumPending(payables)} />
      <FinanceChart transactions={transactions} bills={bills} />

      <div>
        <h3 className="mb-3 text-sm font-semibold">Novo lançamento</h3>
        <TransactionForm onSubmit={addTransaction} />
      </div>

      <div>
        <div className="mb-1 flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold">Últimas transações</h3>
          {transactions.length > 0 && (
            <button className="btn-ghost text-xs font-semibold text-indigo-600 dark:text-indigo-400" onClick={() => setShowAll(true)}>
              Ver tudo →
            </button>
          )}
        </div>
        <TransactionList transactions={recent} onEdit={startEdit} onDelete={handleDelete} />
      </div>

      {showAll && (
        <AllTransactions transactions={transactions} onEdit={startEdit} onDelete={handleDelete} onClose={() => setShowAll(false)} />
      )}
      {editing && (
        <Modal title="Editar lançamento" onClose={() => setEditing(null)}>
          {(editing.recurrence ?? 'once') !== 'once' && (
            <p className="mb-3 text-xs text-amber-600 dark:text-amber-400">Esta alteração vale para todas as ocorrências deste lançamento.</p>
          )}
          <TransactionForm initial={editing} onSubmit={handleEdit} />
        </Modal>
      )}
    </section>
  )
}
