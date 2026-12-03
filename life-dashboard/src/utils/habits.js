import { WEEKDAYS } from '../constants.js'
import { addDays, parseISODate, toISODate } from './dates.js'

// Funções puras para tarefas e hábitos.
//
// Modelo de uma tarefa:
// - recurrence:  'once' | 'daily' | 'weekly'  (tarefas antigas sem o campo = 'once')
// - list:        aba do check-in ('treino' ou uma aba criada); sem o campo = 'geral'
// - date:        dia da tarefa, ou início do hábito (tarefas antigas: dia de criação)
// - days:        [0..6] dias da semana (só para 'weekly')
// - completed / completedOn: usados pelas tarefas de "uma vez"
// - completions: { 'YYYY-MM-DD': true } usado pelos hábitos (um check por dia)
// - notes:       { 'YYYY-MM-DD': 'texto' } comentário de cada dia (opcional)

export const getRecurrence = (task) => task.recurrence ?? 'once'

/** Dia da tarefa ou início do hábito. */
export const getStartISO = (task) => task.date ?? toISODate(new Date(task.createdAt))

/**
 * A tarefa aparece no dia informado?
 * Uma tarefa única aparece no seu dia e, enquanto estiver pendente, continua em "hoje".
 */
export function isTaskScheduled(task, iso, todayISO = toISODate(new Date())) {
  const recurrence = getRecurrence(task)
  const start = getStartISO(task)

  if (recurrence === 'once') {
    if (iso === start || iso === task.completedOn) return true
    return !task.completed && iso === todayISO && start < todayISO
  }
  if (iso < start) return false
  if (recurrence === 'weekly') return task.days.includes(parseISODate(iso).getDay())
  return true
}

/** A tarefa está concluída no dia informado? */
export function isTaskDone(task, iso) {
  return getRecurrence(task) === 'once' ? task.completed : Boolean(task.completions?.[iso])
}

/** Tarefas programadas para um dia. */
export const tasksForDay = (tasks, iso, todayISO) => tasks.filter((t) => isTaskScheduled(t, iso, todayISO))

/** Texto curto que descreve a repetição. Ex.: "Todo dia", "Seg, Qua, Sex". */
export function describeSchedule(task) {
  const recurrence = getRecurrence(task)
  if (recurrence === 'daily') return 'Todo dia'
  if (recurrence === 'weekly') {
    return WEEKDAYS.filter((d) => task.days.includes(d.value)).map((d) => d.label).join(', ')
  }
  return ''
}

/**
 * Sequência (streak) de dias seguidos em que o hábito foi cumprido.
 * Só conta os dias em que o hábito estava programado, e se hoje ainda
 * não foi marcado a sequência não "quebra" — ela só quebra se ontem falhou.
 */
export function getStreak(task, todayISO) {
  if (getRecurrence(task) === 'once') return 0

  const startISO = getStartISO(task)
  let streak = 0
  let cursor = parseISODate(todayISO)

  for (let i = 0; i < 365; i++) {
    const iso = toISODate(cursor)
    if (iso < startISO) break

    if (isTaskScheduled(task, iso, todayISO)) {
      if (task.completions?.[iso]) streak++
      else if (iso !== todayISO) break
    }
    cursor = addDays(cursor, -1)
  }
  return streak
}

/** Aba do check-in em que a tarefa fica (as antigas, sem o campo, ficam na Geral). */
export const taskList = (task) => task.list || 'geral'

/** Tamanho máximo de um comentário do check-in. */
export const MAX_NOTE = 500

/** Comentário do dia (ex.: "Peguei 40 kg") ou ''. */
export const noteOn = (task, iso) => task.notes?.[iso] ?? ''

/** Último comentário antes do dia, para lembrar como foi da última vez: { date, text } ou null. */
export function lastNoteBefore(task, iso) {
  const date = Object.keys(task.notes ?? {})
    .filter((d) => d < iso)
    .sort()
    .at(-1)
  return date ? { date, text: task.notes[date] } : null
}
