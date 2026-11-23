import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { mergeWith, sanitizeBills } from '../utils/sanitize'
import { addMonths, parseISODate, toISODate } from '../utils/dates'

/**
 * Cria uma store de contas. A pagar e a receber têm exatamente o mesmo formato:
 * {
 *   id, from, description, amount, category, method,
 *   dueDate: 'YYYY-MM-DD',
 *   status: 'pending' | 'done',
 *   doneAt: 'YYYY-MM-DD' | null,
 *   transactionId: string | null,   // lançamento criado nas Finanças ao concluir
 *   group, occurrence, total        // parcela 1/3, 2/3...
 * }
 * Cada parcela é uma linha própria, pois pode ser concluída separadamente.
 */
export const createBillStore = (storageKey) =>
  create(
    persist(
      (set) => ({
        items: [],

        /**
         * Cria uma conta. Parcelado/mensal gera várias linhas, uma por mês.
         * `amounts` (opcional): o valor de cada parcela, quando o total foi dividido (ex.: 833,34 + 833,33 + 833,33).
         */
        addBill: ({ from, description, amount, amounts, category, method, dueDate, recurrence = 'once', installments = 1 }) =>
          set((state) => {
            const total = recurrence === 'installments' ? Number(installments) : recurrence === 'monthly' ? 12 : 1
            const group = total > 1 ? crypto.randomUUID() : null
            const start = parseISODate(dueDate)
            const created = Array.from({ length: total }, (_, i) => ({
              id: crypto.randomUUID(),
              from: from.trim(),
              description: description.trim(),
              amount: Math.abs(Number(amounts?.[i] ?? amount)),
              category,
              method,
              dueDate: toISODate(addMonths(start, i)),
              status: 'pending',
              doneAt: null,
              transactionId: null,
              group,
              recurrence,
              occurrence: i + 1,
              total,
            }))
            return { items: [...created, ...state.items] }
          }),

        /** Edita uma linha (no caso de parcelas, só a parcela escolhida). */
        updateBill: (id, { from, description, amount, category, method, dueDate }) =>
          set((state) => ({
            items: state.items.map((r) =>
              r.id === id
                ? { ...r, from: from.trim(), description: description.trim(), amount: Math.abs(Number(amount)), category, method, dueDate }
                : r,
            ),
          })),

        /** Atualiza só o valor (usado quando o lançamento ligado é editado nas Finanças). */
        setAmount: (id, amount) =>
          set((state) => ({ items: state.items.map((r) => (r.id === id ? { ...r, amount } : r)) })),

        markDone: (id, transactionId, doneAt) =>
          set((state) => ({
            items: state.items.map((r) => (r.id === id ? { ...r, status: 'done', doneAt, transactionId } : r)),
          })),

        markPending: (id) =>
          set((state) => ({
            items: state.items.map((r) => (r.id === id ? { ...r, status: 'pending', doneAt: null, transactionId: null } : r)),
          })),

        deleteBill: (id) => set((state) => ({ items: state.items.filter((r) => r.id !== id) })),
      }),
      {
        name: storageKey,
        merge: mergeWith(sanitizeBills),
        version: 1,
        // Dados salvos pela versão anterior da seção "A receber".
        migrate: (saved) => ({
          items: (saved.receivables ?? saved.items ?? []).map((r) => ({
            ...r,
            status: r.status === 'received' ? 'done' : r.status,
            doneAt: r.doneAt ?? r.receivedAt ?? null,
          })),
        }),
      },
    ),
  )
