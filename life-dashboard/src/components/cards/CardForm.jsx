import { useState } from 'react'
import { LIMITS, isFilled, isValidAmount } from '../../utils/validation'
import MoneyInput from '../ui/MoneyInput'

const DAYS = Array.from({ length: 31 }, (_, i) => i + 1)

/**
 * Cadastro e edição de um cartão.
 * onSubmit recebe { name, limit, closingDay, dueDay }.
 */
export default function CardForm({ initial, onSubmit }) {
  const [name, setName] = useState(initial?.name ?? '')
  const [limit, setLimit] = useState(initial ? String(initial.limit) : '')
  const [closingDay, setClosingDay] = useState(initial?.closingDay ?? 1)
  const [dueDay, setDueDay] = useState(initial?.dueDay ?? 10)
  const [tried, setTried] = useState(false)

  const errors = {
    name: isFilled(name) ? null : 'Dê um nome ao cartão (ex.: Nubank).',
    limit: isValidAmount(limit) ? null : 'Digite o limite do cartão.',
  }
  const show = (field) => (tried ? errors[field] : null)

  const handleSubmit = (event) => {
    event.preventDefault()
    setTried(true)
    if (Object.values(errors).some(Boolean)) return
    onSubmit({ name: name.trim(), limit: Number(limit), closingDay: Number(closingDay), dueDay: Number(dueDay) })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div>
        <label className="label" htmlFor="card-name">
          Nome do cartão
        </label>
        <input id="card-name" className="input" placeholder="Ex.: Nubank, Itaú Click" maxLength={LIMITS.name} value={name} onChange={(e) => setName(e.target.value)} aria-invalid={Boolean(show('name')) || undefined} />
        {show('name') && <p className="field-error">{show('name')}</p>}
      </div>

      <div>
        <label className="label" htmlFor="card-limit">
          Limite
        </label>
        <MoneyInput id="card-limit" value={limit} onChange={setLimit} invalid={Boolean(show('limit'))} />
        {show('limit') && <p className="field-error">{show('limit')}</p>}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="card-closing">
            Dia do fechamento
          </label>
          <select id="card-closing" className="input" value={closingDay} onChange={(e) => setClosingDay(e.target.value)}>
            {DAYS.map((d) => (
              <option key={d} value={d}>
                Dia {d}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="card-due">
            Dia do vencimento
          </label>
          <select id="card-due" className="input" value={dueDay} onChange={(e) => setDueDay(e.target.value)}>
            {DAYS.map((d) => (
              <option key={d} value={d}>
                Dia {d}
              </option>
            ))}
          </select>
        </div>
      </div>
      <p className="text-sm text-muted">
        Você encontra essas datas no app do banco. Compras feitas a partir do dia do fechamento entram na fatura seguinte.
      </p>

      <button type="submit" className="btn-primary w-full">
        {initial ? 'Salvar alterações' : 'Cadastrar cartão'}
      </button>
    </form>
  )
}
