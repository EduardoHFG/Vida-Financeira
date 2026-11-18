import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { mergeWith, sanitizeFinance } from '../utils/sanitize'

/**
 * Store financeira.
 *
 * Formato de uma transação:
 * {
 *   id, type: 'income' | 'expense', amount, category, date: 'YYYY-MM-DD', description,
 *   recurrence: 'once' | 'weekly' | 'monthly' | 'installments',
 *   installments: number   // só para 'installments' (quantidade de parcelas)
 * }
 *
 * Aqui guardamos UMA linha por lançamento. As repetições (todo mês / parcelas)
 * são geradas na hora por `expandAll` em utils/finance.js — assim, apagar
 * ou editar o lançamento atualiza todas as ocorrências de uma vez.
 *
 * O saldo também NÃO é guardado: é calculado a partir da lista, para nunca
 * ficar dessincronizado.
 */
export const useFinanceStore = create(
  persist(
    (set) => ({
      transactions: [],

      /** Registra um novo lançamento. O valor é sempre salvo como número positivo. */
      addTransaction: ({ id, type, amount, category, date, description = '', recurrence = 'once', installments = 1 }) =>
        set((state) => ({
          transactions: [
            {
              id: id ?? crypto.randomUUID(),
              type,
              amount: Math.abs(Number(amount)),
              category,
              date,
              description: description.trim(),
              recurrence,
              installments: recurrence === 'installments' ? Number(installments) : 1,
            },
            ...state.transactions,
          ],
        })),

      /** Edita um lançamento (e, portanto, todas as suas ocorrências). */
      updateTransaction: (id, { type, amount, category, date, description = '', recurrence = 'once', installments = 1 }) =>
        set((state) => ({
          transactions: state.transactions.map((t) =>
            t.id === id
              ? {
                  ...t,
                  type,
                  amount: Math.abs(Number(amount)),
                  category,
                  date,
                  description: description.trim(),
                  recurrence,
                  installments: recurrence === 'installments' ? Number(installments) : 1,
                }
              : t,
          ),
        })),

      /** Remove um lançamento (e, portanto, todas as suas ocorrências). */
      deleteTransaction: (id) =>
        set((state) => ({ transactions: state.transactions.filter((t) => t.id !== id) })),
    }),
    { name: 'life-dashboard:finance', merge: mergeWith(sanitizeFinance) },
  ),
)
