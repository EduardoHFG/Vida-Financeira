import { useState } from 'react'

/** Criar ou editar um compromisso. */
export default function AppointmentForm({ initial, defaultDate, onSubmit }) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const [date, setDate] = useState(initial?.date ?? defaultDate)
  const [time, setTime] = useState(initial?.time ?? '')
  const [location, setLocation] = useState(initial?.location ?? '')
  const [notes, setNotes] = useState(initial?.notes ?? '')
  const [alert, setAlert] = useState(initial?.alert ?? true)
  const canSubmit = title.trim() && date

  const handleSubmit = (event) => {
    event.preventDefault()
    if (canSubmit) onSubmit({ title: title.trim(), date, time, location: location.trim(), notes: notes.trim(), alert })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div>
        <label className="label" htmlFor="ap-title">Compromisso</label>
        <input id="ap-title" className="input" placeholder="Ex.: Consulta no dentista" value={title} onChange={(e) => setTitle(e.target.value)} autoFocus />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="ap-date">Dia</label>
          <input id="ap-date" className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="ap-time">Horário (opcional)</label>
          <input id="ap-time" className="input" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="ap-loc">Local (opcional)</label>
        <input id="ap-loc" className="input" value={location} onChange={(e) => setLocation(e.target.value)} />
      </div>
      <div>
        <label className="label" htmlFor="ap-notes">Observações (opcional)</label>
        <textarea id="ap-notes" className="input min-h-20" value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="h-4 w-4 accent-indigo-600" checked={alert} onChange={(e) => setAlert(e.target.checked)} />
        Receber alertas deste compromisso
      </label>
      <button type="submit" disabled={!canSubmit} className="btn-primary w-full">{initial ? 'Salvar alterações' : 'Adicionar compromisso'}</button>
    </form>
  )
}
