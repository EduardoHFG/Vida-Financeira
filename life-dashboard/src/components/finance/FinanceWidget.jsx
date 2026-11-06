import { useMemo } from 'react'
import { useFinanceStore } from '../../store/useFinanceStore'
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

  // Saldo em tempo real: recalculado sempre que os lançamentos mudam.
  const summary = useMemo(() => calculateSummary(transactions), [transactions])

  // Ocorrências já ocorridas (fixas e parcelas incluídas), da mais recente para a mais antiga.
  const recent = useMemo(
    () =>
      expandAll(transactions)
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, compact ? 5 : 15),
    [transactions, compact],
  )

  return (
    <section className="card space-y-5" aria-labelledby="finance-title">
      <h2 id="finance-title" className="text-lg font-semibold">💰 Finanças</h2>

      <BalanceCards summary={summary} />
      <FinanceChart transactions={transactions} />
      <TransactionForm onAdd={addTransaction} />

      <div>
        <h3 className="mb-1 text-sm font-semibold">Últimas transações</h3>
        <TransactionList transactions={recent} onDelete={deleteTransaction} />
      </div>
    </section>
  )
}
