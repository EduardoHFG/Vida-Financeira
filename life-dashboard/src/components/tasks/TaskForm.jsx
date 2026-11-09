import { useState } from 'react'
import { PRIORITIES, TASK_CATEGORIES, TASK_RECURRENCES, WEEKDAYS } from '../../constants'
import { getRecurrence, getStartISO } from '../../utils/habits'

/**
 * Formulário de tarefa / hábito (serve para criar e para editar).
 *
 * Props:
 * - onSubmit:    chamada com { title, category, priority, recurrence, days, date }
 * - initial:     tarefa a editar (opcional)
 * - defaultDate: dia sugerido ao criar
 */
export default function TaskForm({ onSubmit, initial, defaultDate }) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const [category, setCategory] = useState(initial?.category ?? TASK_CATEGORIES[0])
  const [priority, setPriority] = useState(initial?.priority ?? 'medium')
  const [recurrence, setRecurrence] = useState(initial ? getRecurrence(initial) : 'once')
  const [days, setDays] = useState(initial?.days ?? [])
  const [customDate, setCustomDate] = useState(initial ? getStartISO(initial) : null)

  // Ao criar, acompanha o dia aberto na tela até a pessoa escolher outro.
  const date = customDate ?? defaultDate
  const needsDays = recurrence === 'weekly'
  const canSubmit = title.trim() && date && (!needsDays || days.length > 0)

  /** Liga/desliga um dia da semana na seleção. */
  const toggleDay = (day) =>
    setDays((current) => (current.includes(day) ? current.filter((d) => d !== day) : [...current, day]))

  const handleSubmit = (event) => {
    event.preventDefault()
    if (!canSubmit) return

    onSubmit({ title, category, priority, recurrence, days: needsDays ? days : [], date })
    if (!initial) {
      setTitle('') // mantém categoria/prioridade/repetição para agilizar o próximo cadastro
      setCustomDate(null)
    }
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

        <input
          className="input w-auto"
          type="date"
          value={date}
          onChange={(e) => setCustomDate(e.target.value)}
          aria-label={recurrence === 'once' ? 'Dia da tarefa' : 'Início do hábito'}
          title={recurrence === 'once' ? 'Dia da tarefa' : 'Início do hábito'}
        />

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

        <button type="submit" disabled={!canSubmit} className="btn-primary ml-auto">
          {initial ? 'Salvar' : 'Adicionar'}
        </button>
      </div>

      {needsDays && days.length === 0 && (
        <p className="text-xs text-amber-600 dark:text-amber-400">Escolha ao menos um dia da semana.</p>
      )}
    </form>
  )
}
