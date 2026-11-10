import { useRef, useState } from 'react'
import { PRIORITIES, TASK_CATEGORIES, TASK_RECURRENCES, WEEKDAYS } from '../../constants'
import { getRecurrence, getStartISO } from '../../utils/habits'
import { LIMITS, isFilled, isValidISODate } from '../../utils/validation'

/**
 * Formulário de tarefa / hábito (serve para criar e para editar).
 * Enter envia; os erros aparecem embaixo de cada campo depois da primeira tentativa.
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
  const [tried, setTried] = useState(false)
  const titleRef = useRef(null)

  // Ao criar, acompanha o dia aberto na tela até a pessoa escolher outro.
  const date = customDate ?? defaultDate
  const needsDays = recurrence === 'weekly'
  const prefix = initial ? `task-${initial.id}` : 'task-new'

  const errors = {
    title: isFilled(title) ? null : 'Escreva o nome da tarefa ou do hábito.',
    date: isValidISODate(date) ? null : 'Escolha uma data válida.',
    days: needsDays && days.length === 0 ? 'Escolha ao menos um dia da semana.' : null,
  }
  const show = (field) => (tried ? errors[field] : null)

  /** Liga/desliga um dia da semana na seleção. */
  const toggleDay = (day) =>
    setDays((current) => (current.includes(day) ? current.filter((d) => d !== day) : [...current, day]))

  const handleSubmit = (event) => {
    event.preventDefault()
    setTried(true)
    if (Object.values(errors).some(Boolean)) {
      if (errors.title) titleRef.current?.focus()
      return
    }
    onSubmit({ title: title.trim(), category, priority, recurrence, days: needsDays ? days : [], date })
    if (!initial) {
      setTitle('') // mantém categoria/prioridade/repetição para agilizar o próximo cadastro
      setCustomDate(null)
      setTried(false)
      titleRef.current?.focus()
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3" noValidate>
      <div>
        <input
          ref={titleRef}
          id={`${prefix}-title`}
          className="input"
          placeholder="Tarefa ou hábito (ex.: Beber 2L de água)"
          value={title}
          maxLength={LIMITS.title}
          onChange={(e) => setTitle(e.target.value)}
          aria-label="Título da tarefa"
          aria-invalid={Boolean(show('title')) || undefined}
          aria-describedby={show('title') ? `${prefix}-title-error` : undefined}
        />
        {show('title') && (
          <p id={`${prefix}-title-error`} className="field-error">
            {show('title')}
          </p>
        )}
      </div>

      <div className="grid gap-2 sm:grid-cols-3">
        <select className="input" value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Categoria">
          {TASK_CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <select className="input" value={priority} onChange={(e) => setPriority(e.target.value)} aria-label="Prioridade">
          {PRIORITIES.map((p) => (
            <option key={p.value} value={p.value}>
              Prioridade {p.label.toLowerCase()}
            </option>
          ))}
        </select>
        <select className="input" value={recurrence} onChange={(e) => setRecurrence(e.target.value)} aria-label="Repetição">
          {TASK_RECURRENCES.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          className="input w-auto"
          type="date"
          value={date ?? ''}
          onChange={(e) => setCustomDate(e.target.value)}
          aria-label={recurrence === 'once' ? 'Dia da tarefa' : 'Início do hábito'}
          title={recurrence === 'once' ? 'Dia da tarefa' : 'Início do hábito'}
          aria-invalid={Boolean(show('date')) || undefined}
        />

        {needsDays && (
          <div className="flex flex-wrap gap-1" role="group" aria-label="Dias da semana">
            {WEEKDAYS.map((d) => (
              <button key={d.value} type="button" title={d.label} aria-label={d.label} onClick={() => toggleDay(d.value)} aria-pressed={days.includes(d.value)} className="chip w-11 px-0">
                {d.short}
              </button>
            ))}
          </div>
        )}

        <button type="submit" className="btn-primary ml-auto">
          {initial ? 'Salvar' : 'Adicionar'}
        </button>
      </div>

      {(show('date') || show('days')) && <p className="field-error">{show('date') ?? show('days')}</p>}
    </form>
  )
}
