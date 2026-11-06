import { useState } from 'react'
import { PRIORITIES, TASK_CATEGORIES, TASK_RECURRENCES, WEEKDAYS } from '../../constants'

/**
 * Formulário de nova tarefa / hábito.
 *
 * Props:
 * - onAdd: chamada com { title, category, priority, recurrence, days } ao enviar.
 *
 * Quando a repetição é "dias da semana", aparecem 7 botões (D S T Q Q S S)
 * para escolher em quais dias o hábito deve aparecer.
 */
export default function TaskForm({ onAdd }) {
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState(TASK_CATEGORIES[0])
  const [priority, setPriority] = useState('medium')
  const [recurrence, setRecurrence] = useState('once')
  const [days, setDays] = useState([])

  const needsDays = recurrence === 'weekly'
  const canSubmit = title.trim() && (!needsDays || days.length > 0)

  /** Liga/desliga um dia da semana na seleção. */
  const toggleDay = (day) =>
    setDays((current) => (current.includes(day) ? current.filter((d) => d !== day) : [...current, day]))

  const handleSubmit = (event) => {
    event.preventDefault()
    if (!canSubmit) return

    onAdd({ title, category, priority, recurrence, days: needsDays ? days : [] })
    setTitle('') // mantém categoria/prioridade/repetição para agilizar o próximo cadastro
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          className="input sm:flex-1"
          placeholder="Tarefa ou hábito (ex.: Beber 2L de água)"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          aria-label="Título da tarefa"
        />
        <select className="input sm:w-32" value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Categoria">
          {TASK_CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <select className="input sm:w-28" value={priority} onChange={(e) => setPriority(e.target.value)} aria-label="Prioridade">
          {PRIORITIES.map((p) => (
            <option key={p.value} value={p.value}>{p.label}</option>
          ))}
        </select>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <select className="input w-auto" value={recurrence} onChange={(e) => setRecurrence(e.target.value)} aria-label="Repetição">
          {TASK_RECURRENCES.map((r) => (
            <option key={r.value} value={r.value}>{r.label}</option>
          ))}
        </select>

        {needsDays && (
          <div className="flex gap-1" role="group" aria-label="Dias da semana">
            {WEEKDAYS.map((d) => (
              <button
                key={d.value}
                type="button"
                title={d.label}
                onClick={() => toggleDay(d.value)}
                aria-pressed={days.includes(d.value)}
                className={`h-8 w-8 rounded-full text-xs font-semibold transition ${
                  days.includes(d.value)
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-500 dark:bg-slate-800'
                }`}
              >
                {d.short}
              </button>
            ))}
          </div>
        )}

        <button type="submit" disabled={!canSubmit} className="btn-primary ml-auto disabled:cursor-not-allowed disabled:opacity-50">
          Adicionar
        </button>
      </div>

      {needsDays && days.length === 0 && (
        <p className="text-xs text-amber-600 dark:text-amber-400">Escolha ao menos um dia da semana.</p>
      )}
    </form>
  )
}
