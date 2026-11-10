import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { mergeWith, sanitizeTasks } from '../utils/sanitize'
import { toISODate } from '../utils/dates'
import { getRecurrence } from '../utils/habits'

/**
 * Store de tarefas e hábitos.
 *
 * Formato de uma tarefa:
 * {
 *   id, title, category, priority, createdAt,
 *   recurrence: 'once' | 'daily' | 'weekly',
 *   date: 'YYYY-MM-DD',                   // dia da tarefa ou início do hábito
 *   days: number[],                       // dias da semana (hábito semanal)
 *   completed: boolean, completedOn,      // tarefa de "uma vez"
 *   completions: { 'YYYY-MM-DD': true }   // hábito: um check por dia
 * }
 *
 * Princípio: a store guarda apenas os DADOS e as AÇÕES que os alteram.
 * Filtros e "o que aparece em cada dia" são estado derivado e ficam nos componentes.
 */
export const useTaskStore = create(
  persist(
    (set) => ({
      tasks: [],

      /** Adiciona uma nova tarefa/hábito no topo da lista. */
      addTask: ({ title, category, priority, recurrence = 'once', days = [], date }) =>
        set((state) => ({
          tasks: [
            {
              id: crypto.randomUUID(),
              title: title.trim(),
              category,
              priority,
              recurrence,
              days,
              date: date ?? toISODate(new Date()),
              completed: false,
              completedOn: null,
              completions: {},
              createdAt: new Date().toISOString(),
            },
            ...state.tasks,
          ],
        })),

      /** Edita os dados da tarefa, mantendo o histórico de check-ins. */
      updateTask: (id, { title, category, priority, recurrence, days, date }) =>
        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id === id ? { ...t, title: title.trim(), category, priority, recurrence, days, date } : t,
          ),
        })),

      /**
       * Marca/desmarca a tarefa.
       * - Tarefa de uma vez: alterna `completed` e guarda o dia da conclusão.
       * - Hábito: alterna o check do dia informado (`dateISO`).
       */
      toggleTask: (id, dateISO) =>
        set((state) => ({
          tasks: state.tasks.map((task) => {
            if (task.id !== id) return task
            if (getRecurrence(task) === 'once') {
              return { ...task, completed: !task.completed, completedOn: task.completed ? null : dateISO }
            }
            const completions = { ...task.completions }
            if (completions[dateISO]) delete completions[dateISO]
            else completions[dateISO] = true
            return { ...task, completions }
          }),
        })),

      /** Remove uma tarefa pelo id. */
      deleteTask: (id) => set((state) => ({ tasks: state.tasks.filter((t) => t.id !== id) })),

      /** Remove as tarefas de "uma vez" já concluídas (hábitos nunca são apagados aqui). */
      clearCompleted: () =>
        set((state) => ({
          tasks: state.tasks.filter((t) => getRecurrence(t) !== 'once' || !t.completed),
        })),
    }),
    { name: 'life-dashboard:tasks', merge: mergeWith(sanitizeTasks) },
  ),
)
