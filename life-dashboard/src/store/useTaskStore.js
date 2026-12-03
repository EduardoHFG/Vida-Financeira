import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { mergeWith, sanitizeTasks } from '../utils/sanitize'
import { toISODate } from '../utils/dates'
import { getRecurrence, MAX_NOTE } from '../utils/habits'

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
 *   list?: 'treino' | id de aba criada    // aba do check-in; sem o campo = Geral
 *   details?: string                      // ex.: "4 x 12 · 20 kg" num exercício
 *   notes?: { 'YYYY-MM-DD': string }      // comentário de cada dia (ex.: "Peguei 40 kg")
 * }
 * lists: [{ id, name }]                   // abas criadas pela pessoa (Geral e Treino são fixas)
 *
 * Princípio: a store guarda apenas os DADOS e as AÇÕES que os alteram.
 * Filtros e "o que aparece em cada dia" são estado derivado e ficam nos componentes.
 */
export const useTaskStore = create(
  persist(
    (set) => ({
      tasks: [],
      lists: [],

      /** Adiciona uma nova tarefa/hábito no topo da lista. */
      addTask: ({ title, category, priority, recurrence = 'once', days = [], date, list, details = '' }) =>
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
              ...(list && list !== 'geral' ? { list } : {}),
              ...(details.trim() ? { details: details.trim() } : {}),
            },
            ...state.tasks,
          ],
        })),

      /** Edita os dados da tarefa, mantendo o histórico de check-ins. */
      updateTask: (id, { title, category, priority, recurrence, days, date, details = '' }) =>
        set((state) => ({
          tasks: state.tasks.map((t) => {
            if (t.id !== id) return t
            const { details: _old, ...rest } = t
            return { ...rest, title: title.trim(), category, priority, recurrence, days, date, ...(details.trim() ? { details: details.trim() } : {}) }
          }),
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

      /** Grava (ou apaga, com texto vazio) o comentário de um dia. */
      setNote: (id, dateISO, text) =>
        set((state) => ({
          tasks: state.tasks.map((task) => {
            if (task.id !== id) return task
            const notes = { ...task.notes }
            const clean = text.trim().slice(0, MAX_NOTE)
            if (clean) notes[dateISO] = clean
            else delete notes[dateISO]
            return { ...task, notes }
          }),
        })),

      /** Cria uma aba no check-in e devolve o id dela. */
      addList: (name) => {
        const id = crypto.randomUUID()
        set((state) => ({ lists: [...state.lists, { id, name: name.trim() }] }))
        return id
      },

      renameList: (id, name) => set((state) => ({ lists: state.lists.map((l) => (l.id === id ? { ...l, name: name.trim() } : l)) })),

      /** Apaga a aba e tudo o que estava nela. */
      deleteList: (id) =>
        set((state) => ({ lists: state.lists.filter((l) => l.id !== id), tasks: state.tasks.filter((t) => t.list !== id) })),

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
