import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { mergeWith, sanitizeInvestments } from '../utils/sanitize'

/**
 * Store de dinheiro guardado / investido.
 *
 * Formato de um investimento:
 * { id, name, invested, current, updatedAt }
 * - invested: quanto você colocou ao todo (aportes)
 * - current:  quanto vale hoje
 * O rendimento (R$ e %) é calculado em utils/finance.js, nunca guardado.
 */
export const useInvestmentStore = create(
  persist(
    (set) => ({
      investments: [],

      /** Cria um investimento. Se o valor atual não for informado, assume o valor aportado. */
      addInvestment: ({ name, invested, current }) =>
        set((state) => ({
          investments: [
            {
              id: crypto.randomUUID(),
              name: name.trim(),
              invested: Number(invested),
              current: current === '' || current == null ? Number(invested) : Number(current),
              updatedAt: new Date().toISOString(),
            },
            ...state.investments,
          ],
        })),

      /** Edita nome, total aportado e valor atual. */
      updateInvestment: (id, { name, invested, current }) =>
        set((state) => ({
          investments: state.investments.map((i) =>
            i.id === id
              ? { ...i, name: name.trim(), invested: Number(invested), current: Number(current), updatedAt: new Date().toISOString() }
              : i,
          ),
        })),

      /** Atualiza quanto o investimento vale hoje (ex.: após ver o extrato). */
      updateCurrent: (id, current) =>
        set((state) => ({
          investments: state.investments.map((i) =>
            i.id === id ? { ...i, current: Number(current), updatedAt: new Date().toISOString() } : i,
          ),
        })),

      /** Novo aporte: soma o valor ao aportado E ao valor atual (não conta como rendimento). */
      addContribution: (id, amount) =>
        set((state) => ({
          investments: state.investments.map((i) =>
            i.id === id
              ? {
                  ...i,
                  invested: i.invested + Number(amount),
                  current: i.current + Number(amount),
                  updatedAt: new Date().toISOString(),
                }
              : i,
          ),
        })),

      deleteInvestment: (id) =>
        set((state) => ({ investments: state.investments.filter((i) => i.id !== id) })),
    }),
    { name: 'life-dashboard:investments', merge: mergeWith(sanitizeInvestments) },
  ),
)
