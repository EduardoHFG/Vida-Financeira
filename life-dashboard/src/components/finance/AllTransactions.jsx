import { useMemo, useState } from 'react'
import { endOfMonth, parseISODate } from '../../utils/dates'
import { expandAll } from '../../utils/finance'
import Modal from '../ui/Modal'
import TransactionList from './TransactionList'
import SlidingPill from '../ui/SlidingPill'

const TYPES = [
  { value: 'all', label: 'Todas' },
  { value: 'income', label: 'Receitas' },
  { value: 'expense', label: 'Despesas' },
]

/** Histórico completo, com busca e filtros. Vai até o fim do mês atual (ou do mês escolhido). */
export default function AllTransactions({ transactions, onEdit, onDelete, onClose }) {
  const [type, setType] = useState('all')
  const [month, setMonth] = useState('')
  const [search, setSearch] = useState('')

  const list = useMemo(() => {
    const until = endOfMonth(month ? parseISODate(`${month}-01`) : new Date())
    const term = search.trim().toLowerCase()
    return expandAll(transactions, until)
      .filter((t) => type === 'all' || t.type === type)
      .filter((t) => !month || t.date.startsWith(month))
      .filter((t) => !term || `${t.description} ${t.category}`.toLowerCase().includes(term))
      .sort((a, b) => b.date.localeCompare(a.date))
  }, [transactions, type, month, search])

  return (
    <Modal title="Todas as transações" onClose={onClose} wide>
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="segmented" role="group" aria-label="Tipo">
            <SlidingPill />
            {TYPES.map((t) => (
              <button key={t.value} type="button" aria-pressed={type === t.value} onClick={() => setType(t.value)}>{t.label}</button>
            ))}
          </div>
          <input className="input w-auto" type="month" value={month} onChange={(e) => setMonth(e.target.value)} aria-label="Filtrar por mês" />
        </div>
        <input className="input" placeholder="Buscar por descrição ou categoria" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Buscar transações" />
        <p className="text-xs text-muted">{list.length} {list.length === 1 ? 'transação' : 'transações'}</p>
        <TransactionList transactions={list} onEdit={onEdit} onDelete={onDelete} />
      </div>
    </Modal>
  )
}
