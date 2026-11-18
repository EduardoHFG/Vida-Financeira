import { Repeat } from 'lucide-react'
import { useState } from 'react'
import { APPOINTMENT_REPEATS } from '../../constants'
import { repeatOf } from '../../utils/agenda'
import { LIMITS, isFilled, isValidISODate, isValidTime } from '../../utils/validation'

/** Criar ou editar um compromisso. O primeiro campo recebe o foco ao abrir (feito pelo Modal). */
export default function AppointmentForm({ initial, defaultDate, onSubmit }) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const [date, setDate] = useState(initial?.date ?? defaultDate)
  const [time, setTime] = useState(initial?.time ?? '')
  const [location, setLocation] = useState(initial?.location ?? '')
  const [notes, setNotes] = useState(initial?.notes ?? '')
  const [alert, setAlert] = useState(initial?.alert ?? true)
  const [repeat, setRepeat] = useState(initial ? repeatOf(initial) : 'none')
  const [tried, setTried] = useState(false)

  const errors = {
    title: isFilled(title) ? null : 'Escreva o nome do compromisso.',
    date: isValidISODate(date) ? null : 'Escolha uma data válida.',
    time: isValidTime(time) ? null : 'Horário inválido.',
  }
  const show = (field) => (tried ? errors[field] : null)

  const handleSubmit = (event) => {
    event.preventDefault()
    setTried(true)
    if (Object.values(errors).some(Boolean)) return
    onSubmit({ title: title.trim(), date, time, location: location.trim(), notes: notes.trim(), alert, repeat })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div>
        <label className="label" htmlFor="ap-title">Compromisso</label>
        <input id="ap-title" className="input" placeholder="Ex.: Consulta no dentista" maxLength={LIMITS.title} value={title} onChange={(e) => setTitle(e.target.value)} aria-invalid={Boolean(show('title')) || undefined} />
        {show('title') && <p className="field-error">{show('title')}</p>}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="ap-date">{repeat === 'none' ? 'Dia' : 'Primeiro dia'}</label>
          <input id="ap-date" className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-invalid={Boolean(show('date')) || undefined} />
          {show('date') && <p className="field-error">{show('date')}</p>}
        </div>
        <div>
          <label className="label" htmlFor="ap-time">Horário (opcional)</label>
          <input id="ap-time" className="input" type="time" value={time} onChange={(e) => setTime(e.target.value)} aria-invalid={Boolean(show('time')) || undefined} />
          {show('time') && <p className="field-error">{show('time')}</p>}
        </div>
      </div>
      <div>
        <label className="label flex items-center gap-1.5" htmlFor="ap-repeat">
          <Repeat size={15} aria-hidden="true" />
          Repetir
        </label>
        <select id="ap-repeat" className="input" value={repeat} onChange={(e) => setRepeat(e.target.value)}>
          {APPOINTMENT_REPEATS.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="ap-loc">Local (opcional)</label>
        <input id="ap-loc" className="input" maxLength={LIMITS.text} value={location} onChange={(e) => setLocation(e.target.value)} />
      </div>
      <div>
        <label className="label" htmlFor="ap-notes">Observações (opcional)</label>
        <textarea id="ap-notes" className="input min-h-24 py-3" maxLength={LIMITS.notes} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>
      <label className="flex min-h-11 cursor-pointer items-center gap-3 text-base">
        <input type="checkbox" className="h-5 w-5 accent-highlight" checked={alert} onChange={(e) => setAlert(e.target.checked)} />
        Receber alertas deste compromisso
      </label>
      <button type="submit" className="btn-primary w-full">{initial ? 'Salvar alterações' : 'Adicionar compromisso'}</button>
    </form>
  )
}
