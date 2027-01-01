import { AnimatePresence, m } from 'motion/react'
import { Pencil, Plus, Trash2, UtensilsCrossed } from 'lucide-react'
import { useMemo, useState } from 'react'
import { removeWithUndo } from '../../lib/undo'
import { useBenefitStore } from '../../store/useBenefitStore'
import { toast } from '../../store/useToastStore'
import { summarizeBenefit } from '../../utils/benefits'
import { formatDateBR, toISODate } from '../../utils/dates'
import { formatCurrency } from '../../utils/finance'
import { LIMITS, isFilled, isValidAmount, isValidISODate } from '../../utils/validation'
import Modal from '../ui/Modal'
import MoneyInput from '../ui/MoneyInput'
import { itemMotion } from '../ui/motion'
import QuickAmounts from './QuickAmounts'
import SlidingPill from '../ui/SlidingPill'

/** Criar ou editar um benefício. */
function BenefitForm({ initial, onSubmit }) {
  const [name, setName] = useState(initial?.name ?? '')
  const [monthlyAmount, setMonthlyAmount] = useState(initial ? String(initial.monthlyAmount) : '')
  const [firstCredit, setFirstCredit] = useState(initial?.firstCredit || toISODate(new Date()))
  const [initialBalance, setInitialBalance] = useState(initial?.initialBalance ? String(initial.initialBalance) : '')
  const [tried, setTried] = useState(false)

  const errors = {
    name: isFilled(name) ? null : 'Dê um nome (ex.: Vale-alimentação).',
    monthlyAmount: monthlyAmount === '' || isValidAmount(monthlyAmount, { allowZero: true }) ? null : 'Valor inválido.',
    firstCredit: isValidISODate(firstCredit) ? null : 'Escolha uma data válida.',
    initialBalance: initialBalance === '' || isValidAmount(initialBalance, { allowZero: true }) ? null : 'Valor inválido.',
  }
  const show = (field) => (tried ? errors[field] : null)

  const handleSubmit = (event) => {
    event.preventDefault()
    setTried(true)
    if (Object.values(errors).some(Boolean)) return
    onSubmit({ name: name.trim(), monthlyAmount: Number(monthlyAmount) || 0, firstCredit, initialBalance: Number(initialBalance) || 0 })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div>
        <label className="label" htmlFor="ben-name">Nome do benefício</label>
        <input id="ben-name" className="input" placeholder="Ex.: Vale-alimentação" maxLength={LIMITS.name} value={name} onChange={(e) => setName(e.target.value)} aria-invalid={Boolean(show('name')) || undefined} />
        {show('name') && <p className="field-error">{show('name')}</p>}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="ben-month">Valor recebido por mês</label>
          <MoneyInput id="ben-month" value={monthlyAmount} onChange={setMonthlyAmount} invalid={Boolean(show('monthlyAmount'))} />
          {show('monthlyAmount') && <p className="field-error">{show('monthlyAmount')}</p>}
        </div>
        <div>
          <label className="label" htmlFor="ben-first">Data do primeiro crédito</label>
          <input id="ben-first" className="input" type="date" value={firstCredit} onChange={(e) => setFirstCredit(e.target.value)} aria-invalid={Boolean(show('firstCredit')) || undefined} />
          {show('firstCredit') && <p className="field-error">{show('firstCredit')}</p>}
        </div>
      </div>
      <div>
        <label className="label" htmlFor="ben-initial">Saldo que já tinha antes (opcional)</label>
        <MoneyInput id="ben-initial" value={initialBalance} onChange={setInitialBalance} invalid={Boolean(show('initialBalance'))} />
      </div>
      <button type="submit" className="btn-primary w-full">{initial ? 'Salvar alterações' : 'Adicionar benefício'}</button>
    </form>
  )
}

/** Criar ou editar um uso/crédito do benefício. */
function EntryForm({ initial, onSubmit }) {
  const [type, setType] = useState(initial?.type ?? 'spend')
  const [amount, setAmount] = useState(initial ? String(initial.amount) : '')
  const [date, setDate] = useState(initial?.date ?? toISODate(new Date()))
  const [description, setDescription] = useState(initial?.description ?? '')
  const [tried, setTried] = useState(false)

  const errors = {
    amount: isValidAmount(amount) ? null : 'Digite um valor maior que zero.',
    date: isValidISODate(date) ? null : 'Escolha uma data válida.',
  }
  const show = (field) => (tried ? errors[field] : null)

  const handleSubmit = (event) => {
    event.preventDefault()
    setTried(true)
    if (Object.values(errors).some(Boolean)) return
    onSubmit({ type, amount: Number(amount), date, description: description.trim() })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div className="segmented grid w-full grid-cols-2" role="group" aria-label="Tipo">
        <SlidingPill />
        <button type="button" aria-pressed={type === 'spend'} onClick={() => setType('spend')}>Gasto</button>
        <button type="button" aria-pressed={type === 'credit'} onClick={() => setType('credit')}>Crédito extra</button>
      </div>
      <div>
        <label className="label" htmlFor="entry-amount">Valor</label>
        <MoneyInput id="entry-amount" value={amount} onChange={setAmount} invalid={Boolean(show('amount'))} />
        {show('amount') && <p className="field-error">{show('amount')}</p>}
        <div className="mt-2">
          <QuickAmounts value={amount} onChange={setAmount} />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="entry-desc">Descrição</label>
          <input id="entry-desc" className="input" placeholder="Ex.: Mercado" maxLength={LIMITS.text} value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="entry-date">Data</label>
          <input id="entry-date" className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-invalid={Boolean(show('date')) || undefined} />
          {show('date') && <p className="field-error">{show('date')}</p>}
        </div>
      </div>
      <button type="submit" className="btn-primary w-full">{initial ? 'Salvar alterações' : 'Registrar'}</button>
    </form>
  )
}

/** Administração dos benefícios. O saldo é separado do saldo em dinheiro. */
export default function BenefitsWidget() {
  const { benefits, entries, addBenefit, updateBenefit, addEntry, updateEntry } = useBenefitStore()
  const [modal, setModal] = useState(null)
  const today = toISODate(new Date())

  const sorted = useMemo(() => [...entries].sort((a, b) => b.date.localeCompare(a.date)), [entries])
  const close = () => setModal(null)

  const removeBenefit = (benefit) =>
    removeWithUndo(`Excluído: ${benefit.name}`, [
      { store: useBenefitStore, field: 'benefits', match: (b) => b.id === benefit.id },
      { store: useBenefitStore, field: 'entries', match: (e) => e.benefitId === benefit.id },
    ])
  const removeEntry = (entry) =>
    removeWithUndo('Registro excluído', [{ store: useBenefitStore, field: 'entries', match: (e) => e.id === entry.id }])

  return (
    <section className="card space-y-6" aria-labelledby="benefits-title">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="benefits-title" className="card-title">
          <span className="icon-badge">
            <UtensilsCrossed size={20} aria-hidden="true" />
          </span>
          Benefícios
        </h2>
        <button className="btn-primary" onClick={() => setModal({ kind: 'benefit' })}>
          <Plus size={18} aria-hidden="true" />
          Novo benefício
        </button>
      </header>
      <p className="text-base text-muted">Vale-alimentação, refeição, transporte e outros. O saldo fica separado do seu dinheiro e o crédito mensal entra sozinho.</p>

      {benefits.length === 0 ? (
        <div className="empty">
          <p>Nenhum benefício cadastrado.</p>
          <button className="btn-outline mt-4" onClick={() => setModal({ kind: 'benefit' })}>
            Cadastrar o primeiro
          </button>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {benefits.map((benefit) => {
            const summary = summarizeBenefit(benefit, entries, today)
            const own = sorted.filter((e) => e.benefitId === benefit.id).slice(0, 5)
            return (
              <article key={benefit.id} className="stat group space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-base font-semibold leading-snug">{benefit.name}</h3>
                    <p className={`tabular mt-1 text-3xl font-bold ${summary.balance < 0 ? 'text-loss' : ''}`}>
                      {summary.balance < 0 ? '−' : ''}
                      {formatCurrency(Math.abs(summary.balance))}
                    </p>
                  </div>
                  <div className="flex">
                    <button className="edit-btn" title="Editar" aria-label={`Editar ${benefit.name}`} onClick={() => setModal({ kind: 'benefit', item: benefit })}>
                      <Pencil size={16} aria-hidden="true" />
                    </button>
                    <button className="delete-btn" title="Excluir" aria-label={`Excluir ${benefit.name}`} onClick={() => removeBenefit(benefit)}>
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <dl className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <dt className="text-muted">Gasto no mês</dt>
                    <dd className="tabular font-semibold">{formatCurrency(summary.spentThisMonth)}</dd>
                  </div>
                  <div>
                    <dt className="text-muted">Próximo crédito</dt>
                    <dd className="tabular font-semibold">{summary.next ? `${formatCurrency(benefit.monthlyAmount)} em ${formatDateBR(summary.next)}` : 'Sem crédito mensal'}</dd>
                  </div>
                </dl>

                <button className="btn-outline w-full" onClick={() => setModal({ kind: 'entry', benefitId: benefit.id })}>
                  Registrar uso
                </button>

                {own.length > 0 && (
                  <ul className="divide-y divide-ink/10">
                    <AnimatePresence initial={false}>
                      {own.map((entry) => (
                        <m.li key={entry.id} {...itemMotion} className="group/row flex items-center gap-2 py-2 text-sm">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-baseline justify-between gap-3">
                              <p className="min-w-0 font-medium leading-snug">{entry.description || (entry.type === 'spend' ? 'Gasto' : 'Crédito extra')}</p>
                              <span className={`tabular shrink-0 whitespace-nowrap font-semibold ${entry.type === 'spend' ? 'text-loss' : 'text-gain'}`}>
                                {entry.type === 'spend' ? '−' : '+'} {formatCurrency(entry.amount)}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <p className="min-w-0 flex-1 text-muted">{formatDateBR(entry.date)}</p>
                              <div className="-mr-2.5 flex shrink-0 items-center">
                                <button className="edit-btn h-10 w-10" title="Editar" aria-label="Editar registro" onClick={() => setModal({ kind: 'entry', benefitId: benefit.id, item: entry })}>
                                  <Pencil size={16} aria-hidden="true" />
                                </button>
                                <button className="delete-btn h-10 w-10" title="Excluir" aria-label="Excluir registro" onClick={() => removeEntry(entry)}>
                                  <Trash2 size={16} aria-hidden="true" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </m.li>
                      ))}
                    </AnimatePresence>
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
              toast(modal.item ? 'Alterações salvas' : 'Benefício adicionado')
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
              toast(modal.item ? 'Alterações salvas' : 'Registro salvo')
            }}
          />
        </Modal>
      )}
    </section>
  )
}
