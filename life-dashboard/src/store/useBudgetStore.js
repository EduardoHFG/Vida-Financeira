import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { mergeWith, sanitizeBudgets } from '../utils/sanitize'

/**
 * Limite de gasto por categoria, por mês: { id, category, amount }.
 * O quanto já foi gasto é calculado em utils/budgets.js.
 */
export const useBudgetStore = create(
  persist(
    (set) => ({
      limits: [],
      /** Cria o limite da categoria ou troca o valor, se ela já tiver um. */
      setLimit: (category, amount) =>
        set((s) =>
          s.limits.some((l) => l.category === category)
            ? { limits: s.limits.map((l) => (l.category === category ? { ...l, amount: Number(amount) } : l)) }
            : { limits: [...s.limits, { id: crypto.randomUUID(), category, amount: Number(amount) }] },
        ),
    }),
    { name: 'life-dashboard:budgets', merge: mergeWith(sanitizeBudgets) },
  ),
)
