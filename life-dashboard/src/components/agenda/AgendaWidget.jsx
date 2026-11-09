import { useMemo, useState } from 'react'
import { WEEKDAYS } from '../../constants'
import { useAgendaStore } from '../../store/useAgendaStore'
import { addDays, daysBetween, endOfMonth, formatDateBR, parseISODate, startOfMonth, toISODate } from '../../utils/dates'
import Modal from '../ui/Modal'
import MonthNav from '../ui/MonthNav'
import AppointmentForm from './AppointmentForm'

const byDateTime = (a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)

/** Dias exibidos no calendário: do domingo antes do dia 1 ao sábado depois do último. */
function calendarDays(month) {
  const first = startOfMonth(month)
  const last = endOfMonth(month)
  const days = []
  for (let d = addDays(first, -first.getDay()); d <= last || d.getDay() !== 0; d = addDays(d, 1)) days.push(toISODate(d))
  return days
}

function AppointmentRow({ item, onEdit, onDelete, showDate = false }) {
  return (
    <li className="group flex items-start gap-3 rounded-2xl px-2 py-2.5 transition hover:bg-slate-50 dark:hover:bg-slate-800/50">
      <span className="tabular mt-0.5 w-12 shrink-0 text-xs font-bold text-indigo-600 dark:text-indigo-400">{item.time || 'Dia todo'}</span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">{item.title}{item.alert === false && <span className="ml-1.5" title="Sem alertas">🔕</span>}</p>
        <p className="text-xs text-slate-400">{[showDate && formatDateBR(item.date), item.location].filter(Boolean).join(' · ')}</p>
        {item.notes && <p className="mt-0.5 whitespace-pre-line text-xs text-slate-500 dark:text-slate-400">{item.notes}</p>}
      </div>
      {onEdit && <button className="edit-btn" title="Editar" aria-label={`Editar ${item.title}`} onClick={() => onEdit(item)}>✎</button>}
      {onDelete && <button className="delete-btn" title="Excluir" aria-label={`Excluir ${item.title}`} onClick={() => onDelete(item.id)}>✕</button>}
    </li>
  )
}

/** Próximos compromissos, para a visão geral. */
export function UpcomingAppointments({ onOpen }) {
  const appointments = useAgendaStore((s) => s.appointments)
  const today = toISODate(new Date())
  const next = useMemo(() => appointments.filter((a) => a.date >= today).sort(byDateTime).slice(0, 4), [appointments, today])

  return (
    <section className="card space-y-3" aria-label="Próximos compromissos">
      <header className="flex items-center justify-between gap-3">
        <h2 className="card-title"><span className="icon-badge bg-sky-100 dark:bg-sky-500/15">📅</span>Próximos compromissos</h2>
        <button onClick={onOpen} className="btn-ghost text-xs font-semibold text-indigo-600 dark:text-indigo-400">Abrir agenda →</button>
      </header>
      {next.length === 0 ? <p className="empty">Nenhum compromisso marcado.</p> : <ul className="-mx-2">{next.map((a) => <AppointmentRow key={a.id} item={a} showDate />)}</ul>}
    </section>
  )
}

/** Agenda completa: calendário do mês e compromissos do dia escolhido. */
export default function AgendaWidget() {
  const { appointments, addAppointment, updateAppointment, deleteAppointment } = useAgendaStore()
  const today = toISODate(new Date())
  const [month, setMonth] = useState(() => startOfMonth(new Date()))
  const [selected, setSelected] = useState(today)
  const [modal, setModal] = useState(null)

  const byDay = useMemo(() => {
    const map = {}
    for (const a of [...appointments].sort(byDateTime)) (map[a.date] ??= []).push(a)
    return map
  }, [appointments])

  const monthPrefix = toISODate(month).slice(0, 7)
  const dayItems = byDay[selected] ?? []
  const diff = daysBetween(today, selected)
  const dayTitle = diff === 0 ? 'Hoje' : diff === 1 ? 'Amanhã' : formatDateBR(selected)
  const close = () => setModal(null)

  const pickDay = (iso) => {
    setSelected(iso)
    if (!iso.startsWith(monthPrefix)) setMonth(startOfMonth(parseISODate(iso)))
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      <section className="card space-y-4" aria-label="Calendário">
        <header className="flex flex-wrap items-center justify-between gap-2">
          <MonthNav value={month} onChange={setMonth} />
          <button className="btn-ghost text-xs font-semibold text-indigo-600 dark:text-indigo-400" onClick={() => { setMonth(startOfMonth(new Date())); setSelected(today) }}>Hoje</button>
        </header>

        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold uppercase text-slate-400">
          {WEEKDAYS.map((d) => <span key={d.value}>{d.label}</span>)}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {calendarDays(month).map((iso) => {
            const items = byDay[iso] ?? []
            const isSelected = iso === selected
            const outside = !iso.startsWith(monthPrefix)
            return (
              <button
                key={iso}
                type="button"
                onClick={() => pickDay(iso)}
                aria-pressed={isSelected}
                aria-label={`${formatDateBR(iso)}: ${items.length} compromisso(s)`}
                className={`flex min-h-14 flex-col items-start gap-0.5 overflow-hidden rounded-xl border p-1.5 text-left transition sm:min-h-20 ${
                  isSelected
                    ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/15'
                    : 'border-transparent hover:bg-slate-100 dark:hover:bg-slate-800'
                } ${outside ? 'opacity-40' : ''}`}
              >
                <span className={`tabular grid h-6 w-6 place-items-center rounded-full text-xs font-semibold ${iso === today ? 'bg-indigo-600 text-white' : ''}`}>
                  {parseISODate(iso).getDate()}
                </span>
                {items.slice(0, 2).map((a) => (
                  <span key={a.id} className="hidden w-full truncate rounded bg-indigo-100 px-1 text-[10px] font-medium text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200 sm:block">{a.title}</span>
                ))}
                {items.length > 2 && <span className="hidden text-[10px] text-slate-400 sm:block">+{items.length - 2}</span>}
                {items.length > 0 && <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 sm:hidden" aria-hidden />}
              </button>
            )
          })}
        </div>
      </section>

      <section className="card space-y-3" aria-label="Compromissos do dia">
        <header className="flex items-center justify-between gap-2">
          <h2 className="card-title">{dayTitle}</h2>
          <button className="btn-primary" onClick={() => setModal({})}>+ Novo</button>
        </header>
        {dayItems.length === 0 ? (
          <p className="empty">Nenhum compromisso neste dia.</p>
        ) : (
          <ul className="-mx-2">
            {dayItems.map((a) => <AppointmentRow key={a.id} item={a} onEdit={(item) => setModal({ item })} onDelete={deleteAppointment} />)}
          </ul>
        )}
      </section>

      {modal && (
        <Modal title={modal.item ? 'Editar compromisso' : 'Novo compromisso'} onClose={close}>
          <AppointmentForm
            initial={modal.item}
            defaultDate={selected}
            onSubmit={(data) => {
              if (modal.item) updateAppointment(modal.item.id, data)
              else addAppointment(data)
              pickDay(data.date)
              close()
            }}
          />
        </Modal>
      )}
    </div>
  )
}
