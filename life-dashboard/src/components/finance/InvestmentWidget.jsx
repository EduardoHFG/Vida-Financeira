import { useMemo, useState } from 'react'
import { useInvestmentStore } from '../../store/useInvestmentStore'
import { formatCurrency, formatPercent, summarizeInvestments } from '../../utils/finance'
import InvestmentChart from './InvestmentChart'
import InvestmentItem from './InvestmentItem'

/**
 * Widget de dinheiro guardado / investido (componente container).
 * Mostra o total, o rendimento geral, um gráfico em % por investimento e a lista.
 */
export default function InvestmentWidget() {
  const investments = useInvestmentStore((s) => s.investments)
  const addInvestment = useInvestmentStore((s) => s.addInvestment)
  const updateCurrent = useInvestmentStore((s) => s.updateCurrent)
  const addContribution = useInvestmentStore((s) => s.addContribution)
  const deleteInvestment = useInvestmentStore((s) => s.deleteInvestment)
  const updateInvestment = useInvestmentStore((s) => s.updateInvestment)

  const [name, setName] = useState('')
  const [invested, setInvested] = useState('')
  const [current, setCurrent] = useState('')

  const summary = useMemo(() => summarizeInvestments(investments), [investments])
  const positive = summary.gain >= 0

  const handleSubmit = (event) => {
    event.preventDefault()
    if (!name.trim() || !Number(invested) || Number(invested) <= 0) return
    addInvestment({ name, invested, current }) // valor atual vazio = igual ao aportado
    setName('')
    setInvested('')
    setCurrent('')
  }

  return (
    <section className="card space-y-5" aria-labelledby="invest-title">
      <h2 id="invest-title" className="card-title">
        <span className="icon-badge bg-amber-100 dark:bg-amber-500/15">🏦</span>
        Guardado e investimentos
      </h2>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 xl:grid-cols-1 2xl:grid-cols-3">
        <div className="stat">
          <p className="stat-label">Total guardado</p>
          <p className="stat-value text-indigo-600 dark:text-indigo-400">{formatCurrency(summary.current)}</p>
        </div>
        <div className="stat">
          <p className="stat-label">Total aportado</p>
          <p className="stat-value">{formatCurrency(summary.invested)}</p>
        </div>
        <div className="stat">
          <p className="stat-label">Rendimento</p>
          <p className={`stat-value ${positive ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
            {formatPercent(summary.percent)}
          </p>
          <p className="text-xs text-slate-400">{positive ? '+' : '−'} {formatCurrency(Math.abs(summary.gain))}</p>
        </div>
      </div>

      {investments.length > 0 && <InvestmentChart investments={investments} />}

      <form onSubmit={handleSubmit} className="grid gap-2 rounded-2xl border border-slate-100 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-800/30 sm:grid-cols-2">
        <input className="input" placeholder="Nome (ex.: CDB, Cofrinho)" value={name} onChange={(e) => setName(e.target.value)} aria-label="Nome do investimento" />
        <input className="input" type="number" step="0.01" min="0" placeholder="Quanto colocou (R$)" value={invested} onChange={(e) => setInvested(e.target.value)} aria-label="Valor aportado" />
        <input className="input" type="number" step="0.01" min="0" placeholder="Valor atual (opcional)" value={current} onChange={(e) => setCurrent(e.target.value)} aria-label="Valor atual" />
        <button type="submit" className="btn-primary">Adicionar</button>
      </form>

      {investments.length === 0 ? (
        <p className="empty">Cadastre onde seu dinheiro está guardado para acompanhar o rendimento.</p>
      ) : (
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {investments.map((inv) => (
            <InvestmentItem key={inv.id} investment={inv} onUpdateCurrent={updateCurrent} onContribute={addContribution} onEdit={updateInvestment} onDelete={deleteInvestment} />
          ))}
        </ul>
      )}
    </section>
  )
}
