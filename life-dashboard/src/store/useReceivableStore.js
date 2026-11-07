import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { addMonths, parseISODate, toISODate } from '../utils/dates'

/**
 * Store de valores a receber (dinheiro que alguém te deve ou que vai entrar).
 *
 * Formato de um item:
 * {
 *   id, from, description, amount, category, method,
 *   dueDate: 'YYYY-MM-DD',
 *   status: 'pending' | 'received',
 *   receivedAt: 'YYYY-MM-DD' | null,
 *   transactionId: string | null,   // receita criada nas Finanças ao marcar como recebido
 *   group: string | null,           // liga as parcelas de um mesmo lançamento
 *   occurrence, total               // parcela 1/3, 2/3...
 * }
 *
 * Diferente das transações, cada parcela é uma linha própria,
 * porque cada uma pode ser recebida (ou não) separadamente.
 */
export const useReceivableStore = create(
  persist(
    (set) => ({
      receivables: [],

      /** Cria um valor a receber. Parcelado/mensal gera várias linhas, uma por mês. */
      addReceivable: ({ from, description, amount, category, method, dueDate, recurrence = 'once', installments = 1 }) =>
        set((state) => {
          const total = recurrence === 'installments' ? Number(installments) : recurrence === 'monthly' ? 12 : 1
          const group = total > 1 ? crypto.randomUUID() : null
          const start = parseISODate(dueDate)
          const items = Array.from({ length: total }, (_, i) => ({
            id: crypto.randomUUID(),
            from: from.trim(),
            description: description.trim(),
            amount: Math.abs(Number(amount)),
            category,
            method,
            dueDate: toISODate(addMonths(start, i)),
            status: 'pending',
            receivedAt: null,
            transactionId: null,
            group,
            recurrence,
            occurrence: i + 1,
            total,
          }))
          return { receivables: [...items, ...state.receivables] }
        }),

      /** Marca como recebido e guarda o id da receita criada nas Finanças. */
      markReceived: (id, transactionId, receivedAt) =>
        set((state) => ({
          receivables: state.receivables.map((r) =>
            r.id === id ? { ...r, status: 'received', receivedAt, transactionId } : r,
          ),
        })),

      /** Desfaz o recebimento (volta para pendente). */
      markPending: (id) =>
        set((state) => ({
          receivables: state.receivables.map((r) =>
            r.id === id ? { ...r, status: 'pending', receivedAt: null, transactionId: null } : r,
          ),
        })),

      deleteReceivable: (id) =>
        set((state) => ({ receivables: state.receivables.filter((r) => r.id !== id) })),
    }),
    { name: 'life-dashboard:receivables' },
  ),
)
