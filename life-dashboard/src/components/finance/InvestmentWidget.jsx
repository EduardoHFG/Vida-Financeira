import { AnimatePresence } from 'motion/react'
import { Info, PiggyBank, Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { playMoneySound } from '../../lib/sounds'
import { removeWithUndo } from '../../lib/undo'
import { useInvestmentStore } from '../../store/useInvestmentStore'
import { toast } from '../../store/useToastStore'
import { calculateSummary, formatCurrency, formatPercent, summarizeInvestments } from '../../utils/finance'
import { toISODate } from '../../utils/dates'
import { useFinanceStore } from '../../store/useFinanceStore'
import { LIMITS, isFilled, isValidAmount } from '../../utils/validation'
import AnimatedNumber from '../ui/AnimatedNumber'
import Modal from '../ui/Modal'
import MoneyInput from '../ui/MoneyInput'
import InvestmentChart from './InvestmentChart'
import InvestmentDetail from './InvestmentDetail'
import InvestmentItem from './InvestmentItem'

/** Cadastro e edição de um investimento. */
function InvestmentForm({ initial, onSubmit }) {
  const [name, setName] = useState(initial?.name ?? '')
  const [invested, setInvested] = useState(initial ? String(initial.invested) : '')
  const [current, setCurrent] = useState(initial ? String(initial.current) : '')
  const [tried, setTried] = useState(false)

  const errors = {
    name: isFilled(name) ? null : 'Dê um nome (ex.: CDB, Cofrinho).',
    invested: isValidAmount(invested, { allowZero: Boolean(initial) }) ? null : 'Digite quanto você colocou.',
    current: current === '' && !initial ? null : isValidAmount(current, { allowZero: true }) ? null : 'Digite quanto vale hoje.',
  }
  const show = (field) => (tried ? errors[field] : null)

  const handleSubmit = (event) => {
    event.preventDefault()
    setTried(true)
    if (Object.values(errors).some(Boolean)) return
    onSubmit({ name: name.trim(), invested: Number(invested), current: current === '' ? '' : Number(current) })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div>
        <label className="label" htmlFor="inv-name">Nome</label>
        <input id="inv-name" className="input" placeholder="Ex.: CDB, Cofrinho" maxLength={LIMITS.name} value={name} onChange={(e) => setName(e.target.value)} aria-invalid={Boolean(show('name')) || undefined} />
        {show('name') && <p className="field-error">{show('name')}</p>}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="inv-invested">{initial ? 'Total aportado' : 'Quanto você colocou'}</label>
          <MoneyInput id="inv-invested" value={invested} onChange={setInvested} invalid={Boolean(show('invested'))} />
          {show('invested') && <p className="field-error">{show('invested')}</p>}
        </div>
        <div>
          <label className="label" htmlFor="inv-current">{initial ? 'Valor atual' : 'Valor atual (opcional)'}</label>
          <MoneyInput id="inv-current" value={current} onChange={setCurrent} invalid={Boolean(show('current'))} />
          {show('current') && <p className="field-error">{show('current')}</p>}
        </div>
      </div>
      <button type="submit" className="btn-primary w-full">{initial ? 'Salvar alterações' : 'Adicionar investimento'}</button>
    </form>
  )
}

// Ligar os investimentos ao saldo da conta: preferência deste aparelho.
const LINK_KEY = 'vida-financeira:investir-da-conta'
function readLinked() {
  try {
    return localStorage.getItem(LINK_KEY) === 'sim'
  } catch {
    return false
  }
}

/**
 * Dinheiro guardado / investido (componente container): resumo com números grandes,
 * lista e o gráfico de rendimento em card próprio.
 */
export default function InvestmentWidget() {
  const investments = useInvestmentStore((s) => s.investments)
  const addInvestment = useInvestmentStore((s) => s.addInvestment)
  const updateInvestment = useInvestmentStore((s) => s.updateInvestment)
  const updateCurrent = useInvestmentStore((s) => s.updateCurrent)
  const addContribution = useInvestmentStore((s) => s.addContribution)
  const withdraw = useInvestmentStore((s) => s.withdraw)
  const transactions = useFinanceStore((s) => s.transactions)
  const addTransaction = useFinanceStore((s) => s.addTransaction)
  const [linked, setLinked] = useState(readLinked)
  const balance = useMemo(() => calculateSummary(transactions).balance, [transactions])

  const toggleLinked = (on) => {
    setLinked(on)
    try {
      localStorage.setItem(LINK_KEY, on ? 'sim' : 'nao')
    } catch {
      // Sem armazenamento: vale até recarregar.
    }
  }

  /**
   * Com a opção ligada, o dinheiro sai da conta ao investir (despesa "Investimentos")
   * e volta para a conta na retirada (receita "Investimentos").
   */
  const moveAccount = (type, amount, description) => {
    if (!linked) return
    addTransaction({ type, amount, category: 'Investimentos', date: toISODate(new Date()), description })
  }

  const [modal, setModal] = useState(null) // null | { item? }
  const [detailId, setDetailId] = useState(null)
  const detail = investments.find((i) => i.id === detailId)
  const summary = useMemo(() => summarizeInvestments(investments), [investments])
  const positive = summary.gain >= 0

  const remove = (investment) =>
    removeWithUndo(`Excluído: ${investment.name}`, [{ store: useInvestmentStore, field: 'investments', match: (i) => i.id === investment.id }])

  return (
    <>
      <section className="card space-y-6" aria-labelledby="invest-title">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="invest-title" className="card-title">
            <span className="icon-badge">
              <PiggyBank size={20} aria-hidden="true" />
            </span>
            Investimentos
          </h2>
          <button className="btn-primary" onClick={() => setModal({})}>
            <Plus size={18} aria-hidden="true" />
            Novo investimento
          </button>
        </header>

        <div className="stat-grid [--stat:100%] sm:[--stat:28%]">
          <div className="stat">
            <p className="stat-label">Total guardado</p>
            <AnimatedNumber value={summary.current} format={formatCurrency} className="stat-value block" />
          </div>
          <div className="stat">
            <p className="stat-label">Total aportado</p>
            <p className="stat-value">{formatCurrency(summary.invested)}</p>
          </div>
          <div className="stat">
            <p className="stat-label">Rendimento</p>
            <AnimatedNumber value={summary.percent} format={formatPercent} className={`stat-value block ${positive ? 'text-info' : 'text-loss'}`} />
            <p className="tabular text-sm font-medium text-muted">
              {positive ? '+' : '−'} {formatCurrency(Math.abs(summary.gain))}
            </p>
          </div>
        </div>

        <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-ink/10 p-3">
          <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-highlight" checked={linked} onChange={(e) => toggleLinked(e.target.checked)} />
          <span className="text-sm">
            <span className="block font-semibold text-ink">Tirar da conta ao investir</span>
            <span className="block text-ink/75">
              O aporte sai do saldo da conta e a retirada volta para ele (aparecem em Finanças como "Investimentos"). Saldo em conta:{' '}
              <strong className={`tabular ${balance < 0 ? 'text-loss' : 'text-ink'}`}>{formatCurrency(balance)}</strong>
            </span>
          </span>
        </label>

        {investments.length === 0 ? (
          <div className="empty">
            <p>Cadastre onde seu dinheiro está guardado para acompanhar o rendimento.</p>
            <button className="btn-outline mt-4" onClick={() => setModal({})}>
              Cadastrar o primeiro
            </button>
          </div>
        ) : (
          <>
            <p className="tile flex items-start gap-2.5 rounded-2xl p-3 text-sm text-ink/75">
              <Info size={18} className="mt-0.5 shrink-0 text-info" aria-hidden="true" />
              <span>
                <strong className="text-ink">Toque num investimento</strong> para ver mais informações: o gráfico dia a dia, quanto rendeu desde o começo, a
                média por dia e todas as atualizações.
              </span>
            </p>
            <ul className="divide-y divide-ink/10">
            <AnimatePresence initial={false}>
              {investments.map((inv) => (
                <InvestmentItem
                  key={inv.id}
                  investment={inv}
                  onUpdateCurrent={(id, v) => {
                    updateCurrent(id, v)
                    toast('Valor atualizado')
                  }}
                  onContribute={(id, v) => {
                    addContribution(id, v)
                    moveAccount('expense', v, `Aporte: ${inv.name}`)
                    toast(linked ? `Aporte de ${formatCurrency(v)} tirado da conta` : 'Aporte registrado')
                    playMoneySound()
                  }}
                  onWithdraw={(id, v) => {
                    withdraw(id, v)
                    moveAccount('income', v, `Retirada: ${inv.name}`)
                    toast(linked ? `Retirada de ${formatCurrency(v)} voltou para a conta` : `Retirada de ${formatCurrency(v)} registrada`)
                  }}
                  onOpen={(item) => setDetailId(item.id)}
                  onEdit={(item) => setModal({ item })}
                  onDelete={remove}
                />
              ))}
            </AnimatePresence>
            </ul>
          </>
        )}
      </section>

      <InvestmentChart investments={investments} onCreate={() => setModal({})} onOpen={setDetailId} />

      {detail && (
        <Modal title={detail.name} wide onClose={() => setDetailId(null)}>
          <InvestmentDetail investment={detail} />
        </Modal>
      )}

      {modal && (
        <Modal title={modal.item ? `Editar: ${modal.item.name}` : 'Novo investimento'} onClose={() => setModal(null)}>
          <InvestmentForm
            initial={modal.item}
            onSubmit={(data) => {
              if (modal.item) updateInvestment(modal.item.id, data)
              else {
                addInvestment(data) // valor atual vazio = igual ao aportado
                moveAccount('expense', data.invested, `Aporte: ${data.name}`)
              }
              setModal(null)
              toast(modal.item ? 'Alterações salvas' : 'Investimento adicionado')
              if (!modal.item) playMoneySound()
            }}
          />
        </Modal>
      )}
    </>
  )
}
