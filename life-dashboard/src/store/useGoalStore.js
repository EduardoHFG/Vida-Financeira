import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { mergeWith, sanitizeGoals } from '../utils/sanitize'

/**
 * Metas: { id, name, target, saved, deadline: 'YYYY-MM-DD' }.
 * O progresso e quanto guardar por mês são calculados em utils/goals.js.
 */
export const useGoalStore = create(
  persist(
    (set) => ({
      goals: [],
      addGoal: ({ name, target, saved = 0, deadline }) =>
        set((s) => ({ goals: [...s.goals, { id: crypto.randomUUID(), name: name.trim(), target: Number(target), saved: Number(saved) || 0, deadline }] })),
      updateGoal: (id, { name, target, saved, deadline }) =>
        set((s) => ({ goals: s.goals.map((g) => (g.id === id ? { ...g, name: name.trim(), target: Number(target), saved: Number(saved) || 0, deadline } : g)) })),
      /** Guarda (valor positivo) ou retira (negativo). Nunca fica abaixo de zero. */
      addToGoal: (id, amount) =>
        set((s) => ({ goals: s.goals.map((g) => (g.id === id ? { ...g, saved: Math.max(0, Math.round((g.saved + Number(amount)) * 100) / 100) } : g)) })),
    }),
    { name: 'life-dashboard:goals', merge: mergeWith(sanitizeGoals) },
  ),
)
