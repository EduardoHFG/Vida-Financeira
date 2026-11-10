import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { mergeWith, sanitizePlan } from '../utils/sanitize'

/**
 * Divisão da renda em porcentagens.
 * bucket: { id, name, percent, color, category }
 * - color:    posição na paleta (PLAN_COLORS)
 * - category: despesa acompanhada nesta divisão ('' = nenhuma)
 */
const bucket = (name, percent, color, category = '') => ({ id: crypto.randomUUID(), name, percent, color, category })

export const usePlanStore = create(
  persist(
    (set) => ({
      buckets: [
        bucket('Contas essenciais', 50, 0),
        bucket('Investir', 20, 1),
        bucket('Guardar', 10, 2),
        bucket('Lazer', 20, 3, 'Lazer'),
      ],

      addBucket: () =>
        set((s) => ({ buckets: [...s.buckets, bucket('Nova divisão', 0, s.buckets.length % 6)] })),
      updateBucket: (id, patch) =>
        set((s) => ({ buckets: s.buckets.map((b) => (b.id === id ? { ...b, ...patch } : b)) })),
      deleteBucket: (id) => set((s) => ({ buckets: s.buckets.filter((b) => b.id !== id) })),
    }),
    { name: 'life-dashboard:plan', merge: mergeWith(sanitizePlan) },
  ),
)
