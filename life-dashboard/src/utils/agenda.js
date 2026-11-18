import { APPOINTMENT_REPEATS } from '../constants.js'
import { addDays, addMonths, daysBetween, parseISODate, toISODate } from './dates.js'

/*
  Compromissos que se repetem. O compromisso guardado é um só (com a data de início);
  as repetições são calculadas na hora, sem gravar nada a mais.
*/

const REPEATS = new Set(APPOINTMENT_REPEATS.map((r) => r.value))

/** Tipo de repetição do compromisso ('none' quando não repete ou é antigo, sem o campo). */
export const repeatOf = (appointment) => (REPEATS.has(appointment.repeat) ? appointment.repeat : 'none')

/** Nome da repetição para mostrar na tela (ex.: "Toda semana"). */
export const repeatLabel = (appointment) => APPOINTMENT_REPEATS.find((r) => r.value === repeatOf(appointment)).label

/** Data da repetição número `i` (0 = a data de início). */
function nth(start, repeat, i) {
  if (repeat === 'daily') return addDays(start, i)
  if (repeat === 'weekly') return addDays(start, 7 * i)
  if (repeat === 'monthly') return addMonths(start, i)
  return addMonths(start, 12 * i)
}

/** Primeira repetição que pode cair em `fromISO` ou depois (pula direto, sem percorrer anos de dias). */
function firstIndex(start, repeat, fromISO) {
  const days = daysBetween(toISODate(start), fromISO)
  if (days <= 0) return 0
  if (repeat === 'daily') return days
  if (repeat === 'weekly') return Math.floor(days / 7)
  const from = parseISODate(fromISO)
  const months = (from.getFullYear() - start.getFullYear()) * 12 + from.getMonth() - start.getMonth()
  return Math.max(0, repeat === 'monthly' ? months - 1 : Math.floor(months / 12) - 1)
}

/** Datas (ISO) em que o compromisso acontece entre `fromISO` e `toISO`, inclusive. */
export function occurrenceDates(appointment, fromISO, toISO) {
  const repeat = repeatOf(appointment)
  if (repeat === 'none') return appointment.date >= fromISO && appointment.date <= toISO ? [appointment.date] : []
  const start = parseISODate(appointment.date)
  const dates = []
  // O limite de voltas só protege contra um intervalo enorme por engano.
  for (let i = firstIndex(start, repeat, fromISO), guard = 0; guard < 800; i++, guard++) {
    const iso = toISODate(nth(start, repeat, i))
    if (iso > toISO) break
    if (iso >= fromISO) dates.push(iso)
  }
  return dates
}

/** Se o compromisso foi concluído naquele dia (cada repetição é concluída separadamente). */
export const isDoneOn = (appointment, iso) => Array.isArray(appointment.doneDates) && appointment.doneDates.includes(iso)

/** Lista de dias concluídos depois de marcar ou desmarcar `iso`. */
export const toggleDoneDate = (appointment, iso) =>
  isDoneOn(appointment, iso) ? appointment.doneDates.filter((d) => d !== iso) : [...(appointment.doneDates ?? []), iso].sort()

/**
 * Todas as ocorrências entre duas datas, cada uma com a data do dia (`date`),
 * a data de início da série (`seriesDate`, para editar a série inteira) e `done`.
 */
export const expandAppointments = (appointments, fromISO, toISO) =>
  appointments.flatMap((a) =>
    occurrenceDates(a, fromISO, toISO).map((date) => ({
      ...a,
      date,
      seriesDate: a.date,
      done: isDoneOn(a, date),
    })),
  )

/**
 * Próxima vez que o compromisso acontece, a partir de hoje, sem contar os dias já concluídos (ou null).
 * Se `nowHM` for informado, um horário de hoje que já passou não conta.
 */
export function nextOccurrence(appointment, todayISO, nowHM) {
  const horizon = toISODate(addDays(parseISODate(todayISO), 400))
  return (
    occurrenceDates(appointment, todayISO, horizon).find(
      (iso) => !isDoneOn(appointment, iso) && !(nowHM && iso === todayISO && appointment.time && appointment.time < nowHM),
    ) ?? null
  )
}
