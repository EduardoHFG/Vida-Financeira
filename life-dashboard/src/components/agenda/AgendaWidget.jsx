import { AnimatePresence, m } from 'motion/react'
import { BellOff, CalendarDays, MapPin, PartyPopper, Pencil, Plus, Repeat, Trash2 } from 'lucide-react'
import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { WEEKDAYS } from '../../constants'
import { useGoogleEvents } from '../../hooks/useGoogleEvents'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { removeWithUndo } from '../../lib/undo'
import { useAgendaStore } from '../../store/useAgendaStore'
import { toast } from '../../store/useToastStore'
import { expandAppointments, nextOccurrence, repeatLabel, repeatOf } from '../../utils/agenda'
import { addDays, daysBetween, endOfMonth, formatDateBR, parseISODate, startOfMonth, toISODate } from '../../utils/dates'
import { holidayKindLabel, holidayOn } from '../../utils/holidays'
import Checkbox from '../ui/Checkbox'
import Modal from '../ui/Modal'
import MonthNav from '../ui/MonthNav'
import { itemMotion } from '../ui/motion'
import AppointmentForm from './AppointmentForm'
import GoogleCalendarCard from './GoogleCalendarCard'

const byDateTime = (a, b) => `${a.date}${a.time ?? ''}`.localeCompare(`${b.date}${b.time ?? ''}`)

// Feriado nacional em vermelho (como nos calendários impressos); ponto facultativo em amarelo.
const HOLIDAY_TEXT = { holiday: 'text-loss', optional: 'text-warn' }
const HOLIDAY_CHIP = { holiday: 'bg-loss/10 text-loss', optional: 'bg-warn/10 text-warn' }

/** Dias exibidos no calendário: do domingo antes do dia 1 ao sábado depois do último. */
function calendarDays(month) {
  const first = startOfMonth(month)
  const last = endOfMonth(month)
  const days = []
  for (let d = addDays(first, -first.getDay()); d <= last || d.getDay() !== 0; d = addDays(d, 1)) days.push(toISODate(d))
  return days
}

/**
 * Uma ocorrência na lista. Com `onToggle`, mostra a caixa de concluído
 * (num compromisso que se repete, vale só para aquele dia).
 */
function AppointmentRow({ item, onToggle, onEdit, onDelete, showDate = false }) {
  const repeats = repeatOf(item) !== 'none'
  return (
    <m.li {...itemMotion} className={`list-row group flex items-start gap-1.5 py-3 pr-2 ${onToggle ? 'pl-0' : 'pl-2'}`}>
      {onToggle && (
        <span className="-my-2.5">
          <Checkbox checked={Boolean(item.done)} onChange={() => onToggle(item)} label={`Concluído: ${item.title}`} title="Marcar como concluído" />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex min-h-6 items-center gap-2">
          <p className="tabular min-w-0 flex-1 text-sm font-semibold text-muted">
            {showDate && `${formatDateBR(item.date)} · `}
            {item.time || 'Dia todo'}
          </p>
          {(onEdit || onDelete) && (
            <div className="-my-2 -mr-1.5 flex shrink-0 items-center">
              {onEdit && (
                <button className="edit-btn h-10 w-10" title="Editar" aria-label={`Editar ${item.title}`} onClick={() => onEdit(item)}>
                  <Pencil size={16} aria-hidden="true" />
                </button>
              )}
              {onDelete && (
                <button className="delete-btn h-10 w-10" title="Excluir" aria-label={`Excluir ${item.title}`} onClick={() => onDelete(item)}>
                  <Trash2 size={16} aria-hidden="true" />
                </button>
              )}
            </div>
          )}
        </div>
        <p className={`flex flex-wrap items-center gap-x-1.5 text-base font-semibold ${item.done ? 'text-muted line-through' : ''}`}>
          <span className="min-w-0">{item.title}</span>
          {item.google && <span className="badge tile px-2 py-0.5 text-xs font-semibold text-ink/75 no-underline">Google</span>}
          {item.alert === false && (
            <>
              <BellOff size={14} className="text-muted" aria-hidden="true" />
              <span className="sr-only">(sem alertas)</span>
            </>
          )}
        </p>
        <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted">
          {repeats && (
            <span className="inline-flex items-center gap-1">
              <Repeat size={13} aria-hidden="true" />
              {repeatLabel(item)}
            </span>
          )}
          {item.location && (
            <span className="inline-flex min-w-0 items-center gap-1">
              <MapPin size={13} className="shrink-0" aria-hidden="true" />
              <span className="min-w-0">{item.location}</span>
            </span>
          )}
        </p>
        {item.notes && <p className="mt-1 whitespace-pre-line text-sm text-ink/75">{item.notes}</p>}
      </div>
    </m.li>
  )
}

/** Próximos compromissos, para a área "Hoje". */
export function UpcomingAppointments({ onOpen }) {
  const appointments = useAgendaStore((s) => s.appointments)
  const toggleDone = useAgendaStore((s) => s.toggleDone)
  const google = useGoogleEvents().events
  const today = toISODate(new Date())
  // Um item por compromisso: a próxima vez que ele acontece (os que se repetem não enchem a lista).
  // Os eventos do Google Agenda entram junto, já separados por dia.
  const next = useMemo(
    () =>
      [
        ...appointments
          .map((a) => {
            const date = nextOccurrence(a, today)
            return date && { ...a, date, done: false }
          })
          .filter(Boolean),
        ...google.filter((e) => e.date >= today).map((e) => ({ ...e, google: true })),
      ]
        .sort(byDateTime)
        .slice(0, 4),
    [appointments, google, today],
  )

  return (
    <section className="card space-y-4" aria-labelledby="upcoming-title">
      <header className="flex items-center justify-between gap-3">
        <h2 id="upcoming-title" className="card-title">
          <span className="icon-badge">
            <CalendarDays size={20} aria-hidden="true" />
          </span>
          Próximos compromissos
        </h2>
      </header>
      {next.length === 0 ? (
        <p className="empty">Nenhum compromisso marcado.</p>
      ) : (
        <ul className="-mx-2">
          <AnimatePresence initial={false}>
            {next.map((a) => (
              <AppointmentRow key={a.id} item={a} showDate onToggle={a.google ? undefined : (item) => toggleDone(item.id, item.date)} />
            ))}
          </AnimatePresence>
        </ul>
      )}
      <button onClick={onOpen} className="btn-outline w-full">
        Abrir agenda
      </button>
    </section>
  )
}

/** Ao trocar de mês, os dias entram pelo lado para onde a pessoa foi. */
function useMonthSlide(monthPrefix) {
  const ref = useRef(null)
  const previous = useRef(monthPrefix)
  const reduced = useReducedMotion()
  useLayoutEffect(() => {
    if (previous.current === monthPrefix) return
    const from = monthPrefix > previous.current ? 28 : -28
    previous.current = monthPrefix
    if (!reduced)
      ref.current?.animate([{ opacity: 0, transform: `translateX(${from}px)` }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.7,.2,1)' })
  }, [monthPrefix, reduced])
  return ref
}

/** Agenda completa: calendário do mês e compromissos do dia escolhido. */
export default function AgendaWidget() {
  const { appointments, addAppointment, updateAppointment, toggleDone } = useAgendaStore()
  const google = useGoogleEvents().events
  const today = toISODate(new Date())
  const [month, setMonth] = useState(() => startOfMonth(new Date()))
  const [selected, setSelected] = useState(today)
  const [modal, setModal] = useState(null)

  const days = calendarDays(month)
  // Ocorrências dos dias à vista (e do dia escolhido), já com as repetições.
  const from = selected < days[0] ? selected : days[0]
  const to = selected > days.at(-1) ? selected : days.at(-1)
  const byDay = useMemo(() => {
    const map = {}
    const googleInRange = google.filter((e) => e.date >= from && e.date <= to).map((e) => ({ ...e, google: true }))
    for (const a of [...expandAppointments(appointments, from, to), ...googleInRange].sort(byDateTime)) (map[a.date] ??= []).push(a)
    return map
  }, [appointments, google, from, to])

  const monthPrefix = toISODate(month).slice(0, 7)
  const gridRef = useMonthSlide(monthPrefix)
  const dayItems = byDay[selected] ?? []
  const selectedHoliday = holidayOn(selected)
  const diff = daysBetween(today, selected)
  const dayTitle = diff === 0 ? 'Hoje' : diff === 1 ? 'Amanhã' : formatDateBR(selected)
  const close = () => setModal(null)

  const pickDay = (iso) => {
    setSelected(iso)
    if (!iso.startsWith(monthPrefix)) setMonth(startOfMonth(parseISODate(iso)))
  }

  const remove = (item) =>
    removeWithUndo(`Excluído: ${item.title}${repeatOf(item) !== 'none' ? ' (todas as repetições)' : ''}`, [{ store: useAgendaStore, field: 'appointments', match: (a) => a.id === item.id }])

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      <section className="card space-y-4" aria-label="Calendário">
        <header className="flex flex-wrap items-center justify-between gap-2">
          <MonthNav value={month} onChange={setMonth} />
          <button
            className="btn-ghost font-semibold text-ink"
            onClick={() => {
              setMonth(startOfMonth(new Date()))
              setSelected(today)
            }}
          >
            Hoje
          </button>
        </header>

        <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold uppercase text-muted" aria-hidden="true">
          {WEEKDAYS.map((d) => (
            <span key={d.value}>{d.label}</span>
          ))}
        </div>
        <div ref={gridRef} className="grid grid-cols-7 gap-1">
          {days.map((iso) => {
            const items = byDay[iso] ?? []
            const isSelected = iso === selected
            const outside = !iso.startsWith(monthPrefix)
            const holiday = holidayOn(iso)
            const shown = holiday ? 1 : 2
            return (
              <button
                key={iso}
                type="button"
                onClick={() => pickDay(iso)}
                aria-pressed={isSelected}
                aria-label={`${formatDateBR(iso)}${holiday ? `, ${holiday.name} (${holidayKindLabel(holiday).toLowerCase()})` : ''}: ${items.length} compromisso(s)`}
                title={holiday?.name}
                className={`flex min-h-14 flex-col items-center gap-0.5 overflow-hidden rounded-2xl border px-0 py-1.5 text-left sm:items-start sm:px-1.5 transition duration-200 ease-soft sm:min-h-20 ${
                  isSelected ? 'border-ink/50 bg-ink/10' : 'border-transparent hover:bg-ink/[.06]'
                } ${outside ? 'opacity-40' : ''}`}
              >
                <span
                  className={`tabular grid h-7 w-7 place-items-center rounded-full text-sm font-semibold ${
                    iso === today ? 'bg-ink text-canvas' : holiday ? `${HOLIDAY_TEXT[holiday.kind]} font-bold` : ''
                  }`}
                >
                  {parseISODate(iso).getDate()}
                </span>
                {holiday && (
                  <span className={`hidden w-full truncate rounded-md px-1 text-[11px] font-semibold sm:block ${HOLIDAY_CHIP[holiday.kind]}`}>{holiday.name}</span>
                )}
                {items.slice(0, shown).map((a) => (
                  <span key={a.id} className={`hidden w-full truncate rounded-md px-1 text-[11px] font-medium sm:block ${a.google ? 'border border-dashed border-ink/30' : 'bg-ink/10'} ${a.done ? 'text-muted line-through' : ''}`}>
                    {a.title}
                  </span>
                ))}
                {items.length > shown && <span className="hidden text-[11px] text-muted sm:block">+{items.length - shown}</span>}
                {items.length > 0 && <span className="h-1.5 w-1.5 rounded-full bg-highlight sm:hidden" aria-hidden="true" />}
              </button>
            )
          })}
        </div>
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-loss" aria-hidden="true" />
            Feriado nacional
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-warn" aria-hidden="true" />
            Ponto facultativo
          </span>
        </p>
      </section>

      <section className="card space-y-4" aria-labelledby="day-title">
        <header className="flex items-center justify-between gap-2">
          <h2 id="day-title" className="card-title">
            {dayTitle}
          </h2>
          <button className="btn-primary" onClick={() => setModal({})}>
            <Plus size={18} aria-hidden="true" />
            Novo
          </button>
        </header>
        {selectedHoliday && (
          <p className={`flex items-center gap-2 rounded-2xl p-3 text-sm font-semibold ${HOLIDAY_CHIP[selectedHoliday.kind]}`}>
            <PartyPopper size={18} aria-hidden="true" />
            {holidayKindLabel(selectedHoliday)}: {selectedHoliday.name}
          </p>
        )}
        {dayItems.length === 0 ? (
          <div className="empty">
            <p>Nenhum compromisso neste dia.</p>
          </div>
        ) : (
          <ul className="-mx-2">
            <AnimatePresence initial={false}>
              {dayItems.map((a) => (
                <AppointmentRow
                  key={a.id}
                  item={a}
                  onToggle={a.google ? undefined : (item) => toggleDone(item.id, item.date)}
                  onEdit={a.google ? undefined : (item) => setModal({ item: { ...item, date: item.seriesDate } })}
                  onDelete={a.google ? undefined : remove}
                />
              ))}
            </AnimatePresence>
          </ul>
        )}
      </section>

      <GoogleCalendarCard />

      {modal && (
        <Modal title={modal.item ? 'Editar compromisso' : 'Novo compromisso'} onClose={close}>
          {modal.item && repeatOf(modal.item) !== 'none' && (
            <p className="mb-4 rounded-2xl bg-warn/10 p-3 text-sm font-medium text-warn">Esta alteração vale para todas as repetições deste compromisso.</p>
          )}
          <AppointmentForm
            initial={modal.item}
            defaultDate={selected}
            onSubmit={(data) => {
              if (modal.item) updateAppointment(modal.item.id, data)
              else addAppointment(data)
              if (data.repeat === 'none') pickDay(data.date)
              close()
              toast(modal.item ? 'Alterações salvas' : 'Compromisso adicionado')
            }}
          />
        </Modal>
      )}
    </div>
  )
}
