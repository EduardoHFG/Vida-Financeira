import { useMemo, useState } from 'react'
import { useBenefitStore } from '../../store/useBenefitStore'
import { summarizeBenefit } from '../../utils/benefits'
import { formatDateBR, toISODate } from '../../utils/dates'
import { formatCurrency } from '../../utils/finance'
import Modal from '../ui/Modal'
import QuickAmounts from './QuickAmounts'

/** Criar ou editar um benefício. */
function BenefitForm({ initial, onSubmit }) {
  const [name, setName] = useState(initial?.name ?? '')
  const [monthlyAmount, setMonthlyAmount] = useState(initial ? String(initial.monthlyAmount) : '')
  const [firstCredit, setFirstCredit] = useState(initial?.firstCredit ?? toISODate(new Date()))
  const [initialBalance, setInitialBalance] = useState(initial?.initialBalance ? String(initial.initialBalance) : '')

  const handleSubmit = (event) => {
    event.preventDefault()
    if (!name.trim()) return
    onSubmit({ name: name.trim(), monthlyAmount: Number(monthlyAmount) || 0, firstCredit, initialBalance: Number(initialBalance) || 0 })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div>
        <label className="label" htmlFor="ben-name">Nome do benefício</label>
        <input id="ben-name" className="input" placeholder="Ex.: Vale-alimentação" value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="ben-month">Valor recebido por mês (R$)</label>
          <input id="ben-month" className="input" type="number" step="0.01" min="0" placeholder="0,00" value={monthlyAmount} onChange={(e) => setMonthlyAmount(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="ben-first">Data do primeiro crédito</label>
          <input id="ben-first" className="input" type="date" value={firstCredit} onChange={(e) => setFirstCredit(e.target.value)} />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="ben-initial">Saldo que já tinha antes (R$, opcional)</label>
        <input id="ben-initial" className="input" type="number" step="0.01" min="0" placeholder="0,00" value={initialBalance} onChange={(e) => setInitialBalance(e.target.value)} />
      </div>
      <button type="submit" disabled={!name.trim()} className="btn-primary w-full">{initial ? 'Salvar alterações' : 'Adicionar benefício'}</button>
    </form>
  )
}

/** Criar ou editar um uso/crédito do benefício. */
function EntryForm({ initial, onSubmit }) {
  const [type, setType] = useState(initial?.type ?? 'spend')
  const [amount, setAmount] = useState(initial ? String(initial.amount) : '')
  const [date, setDate] = useState(initial?.date ?? toISODate(new Date()))
  const [description, setDescription] = useState(initial?.description ?? '')
  const value = Number(amount)

  const handleSubmit = (event) => {
    event.preventDefault()
    if (value > 0 && date) onSubmit({ type, amount: value, date, description: description.trim() })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="segmented" role="group" aria-label="Tipo">
        <button type="button" aria-pressed={type === 'spend'} onClick={() => setType('spend')}>Gasto</button>
        <button type="button" aria-pressed={type === 'credit'} onClick={() => setType('credit')}>Crédito extra</button>
      </div>
      <div>
        <label className="label" htmlFor="entry-amount">Valor (R$)</label>
        <input id="entry-amount" className="input tabular font-semibold" type="number" step="0.01" min="0" placeholder="0,00" value={amount} onChange={(e) => setAmount(e.target.value)} />
        <div className="mt-2"><QuickAmounts value={amount} onChange={setAmount} /></div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="entry-desc">Descrição</label>
          <input id="entry-desc" className="input" placeholder="Ex.: Mercado" value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="entry-date">Data</label>
          <input id="entry-date" className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
      </div>
      <button type="submit" disabled={!(value > 0)} className="btn-primary w-full">{initial ? 'Salvar alterações' : 'Registrar'}</button>
    </form>
  )
}

/** Administração dos benefícios. O saldo é separado do saldo em dinheiro. */
export default function BenefitsWidget() {
  const { benefits, entries, addBenefit, updateBenefit, deleteBenefit, addEntry, updateEntry, deleteEntry } = useBenefitStore()
  const [modal, setModal] = useState(null)
  const today = toISODate(new Date())

  const sorted = useMemo(() => [...entries].sort((a, b) => b.date.localeCompare(a.date)), [entries])
  const close = () => setModal(null)

  return (
    <section className="card space-y-5" aria-label="Benefícios">
      <header className="flex items-center justify-between gap-3">
        <h2 className="card-title">
          <span className="icon-badge bg-lime-100 dark:bg-lime-500/15">🍽️</span>
          Benefícios
        </h2>
        <button className="btn-primary" onClick={() => setModal({ kind: 'benefit' })}>+ Novo</button>
      </header>
      <p className="text-sm text-slate-500 dark:text-slate-400">
        Vale-alimentação, refeição, transporte e outros. O saldo fica separado do seu dinheiro e o crédito mensal entra sozinho.
      </p>

      {benefits.length === 0 ? (
        <div className="empty">
          <p>Nenhum benefício cadastrado.</p>
          <button className="btn-outline mt-3" onClick={() => setModal({ kind: 'benefit' })}>Cadastrar o primeiro</button>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {benefits.map((benefit) => {
            const summary = summarizeBenefit(benefit, entries, today)
            const own = sorted.filter((e) => e.benefitId === benefit.id).slice(0, 5)
            return (
              <article key={benefit.id} className="group space-y-3 rounded-2xl border border-slate-100 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-800/30">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-semibold">{benefit.name}</h3>
                    <p className={`tabular mt-0.5 text-2xl font-extrabold tracking-tight ${summary.balance < 0 ? 'text-red-600 dark:text-red-400' : ''}`}>{formatCurrency(summary.balance)}</p>
                  </div>
                  <div className="flex gap-0.5">
                    <button className="edit-btn" title="Editar" aria-label={`Editar ${benefit.name}`} onClick={() => setModal({ kind: 'benefit', item: benefit })}>✎</button>
                    <button
                      className="delete-btn"
                      title="Excluir"
                      aria-label={`Excluir ${benefit.name}`}
                      onClick={() => confirm(`Excluir "${benefit.name}" e todo o histórico dele?`) && deleteBenefit(benefit.id)}
                    >✕</button>
                  </div>
                </div>

                <dl className="grid grid-cols-2 gap-2 text-xs">
                  <div><dt className="text-slate-400">Gasto no mês</dt><dd className="tabular font-semibold">{formatCurrency(summary.spentThisMonth)}</dd></div>
                  <div><dt className="text-slate-400">Próximo crédito</dt><dd className="tabular font-semibold">{summary.next ? `${formatCurrency(benefit.monthlyAmount)} em ${formatDateBR(summary.next)}` : 'Sem crédito mensal'}</dd></div>
                </dl>

                <button className="btn-outline w-full" onClick={() => setModal({ kind: 'entry', benefitId: benefit.id })}>Registrar uso</button>

                {own.length > 0 && (
                  <ul>
                    {own.map((entry) => (
                      <li key={entry.id} className="group/row flex items-center gap-2 py-1.5 text-sm">
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium">{entry.description || (entry.type === 'spend' ? 'Gasto' : 'Crédito extra')}</p>
                          <p className="text-xs text-slate-400">{formatDateBR(entry.date)}</p>
                        </div>
                        <span className="tabular whitespace-nowrap font-semibold">{entry.type === 'spend' ? '−' : '+'} {formatCurrency(entry.amount)}</span>
                        <button className="edit-btn" title="Editar" aria-label="Editar registro" onClick={() => setModal({ kind: 'entry', benefitId: benefit.id, item: entry })}>✎</button>
                        <button className="delete-btn" title="Excluir" aria-label="Excluir registro" onClick={() => deleteEntry(entry.id)}>✕</button>
                      </li>
                    ))}
                  </ul>
                )}
              </article>
            )
          })}
        </div>
      )}

      {modal?.kind === 'benefit' && (
        <Modal title={modal.item ? 'Editar benefício' : 'Novo benefício'} onClose={close}>
          <BenefitForm
            initial={modal.item}
            onSubmit={(data) => {
              if (modal.item) updateBenefit(modal.item.id, data)
              else addBenefit(data)
              close()
            }}
          />
        </Modal>
      )}
      {modal?.kind === 'entry' && (
        <Modal title={modal.item ? 'Editar registro' : 'Registrar uso'} onClose={close}>
          <EntryForm
            initial={modal.item}
            onSubmit={(data) => {
              if (modal.item) updateEntry(modal.item.id, data)
              else addEntry({ ...data, benefitId: modal.benefitId })
              close()
            }}
          />
        </Modal>
      )}
    </section>
  )
}
