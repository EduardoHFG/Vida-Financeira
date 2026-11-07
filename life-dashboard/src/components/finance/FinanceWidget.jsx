import { useMemo } from 'react'
import { useFinanceStore } from '../../store/useFinanceStore'
import { useReceivableStore } from '../../store/useReceivableStore'
import { calculateSummary, expandAll } from '../../utils/finance'
import BalanceCards from './BalanceCards'
import FinanceChart from './FinanceChart'
import TransactionForm from './TransactionForm'
import TransactionList from './TransactionList'

/**
 * Widget completo do módulo financeiro (componente container).
 *
 * Props:
 * - compact: na visão geral mostra menos itens na lista de transações.
 */
export default function FinanceWidget({ compact = false }) {
  const transactions = useFinanceStore((s) => s.transactions)
  const addTransaction = useFinanceStore((s) => s.addTransaction)
  const deleteTransaction = useFinanceStore((s) => s.deleteTransaction)
  const receivables = useReceivableStore((s) => s.receivables)

  // Saldo em tempo real: recalculado sempre que os lançamentos mudam.
  const summary = useMemo(() => calculateSummary(transactions), [transactions])
  const toReceive = useMemo(
    () => receivables.filter((r) => r.status !== 'received').reduce((s, r) => s + r.amount, 0),
    [receivables],
  )

  // Ocorrências já ocorridas (fixas e parcelas incluídas), da mais recente para a mais antiga.
  const recent = useMemo(
    () =>
      expandAll(transactions)
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, compact ? 5 : 15),
    [transactions, compact],
  )

  return (
    <section className="card space-y-6" aria-labelledby="finance-title">
      <h2 id="finance-title" className="card-title">
        <span className="icon-badge bg-indigo-100 dark:bg-indigo-500/15">💰</span>
        Finanças
      </h2>

      <BalanceCards summary={summary} toReceive={toReceive} />
      <FinanceChart transactions={transactions} />

      <div>
        <h3 className="mb-3 text-sm font-semibold">Novo lançamento</h3>
        <TransactionForm onAdd={addTransaction} />
      </div>

      <div>
        <h3 className="mb-1 text-sm font-semibold">Últimas transações</h3>
        <TransactionList transactions={recent} onDelete={deleteTransaction} />
      </div>
    </section>
  )
}
