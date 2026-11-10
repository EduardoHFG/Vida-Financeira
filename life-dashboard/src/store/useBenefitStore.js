import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { mergeWith, sanitizeBenefits } from '../utils/sanitize'

/**
 * Benefícios (vale-alimentação, vale-refeição, vale-transporte...).
 * benefit: { id, name, monthlyAmount, firstCredit: 'YYYY-MM-DD', initialBalance }
 * entry:   { id, benefitId, type: 'spend' | 'credit', amount, date, description }
 * O saldo é calculado em utils/benefits.js e não entra no saldo em dinheiro.
 */
export const useBenefitStore = create(
  persist(
    (set) => ({
      benefits: [],
      entries: [],

      addBenefit: (data) => set((s) => ({ benefits: [...s.benefits, { id: crypto.randomUUID(), ...data }] })),
      updateBenefit: (id, data) =>
        set((s) => ({ benefits: s.benefits.map((b) => (b.id === id ? { ...b, ...data } : b)) })),
      deleteBenefit: (id) =>
        set((s) => ({
          benefits: s.benefits.filter((b) => b.id !== id),
          entries: s.entries.filter((e) => e.benefitId !== id),
        })),

      addEntry: (data) => set((s) => ({ entries: [{ id: crypto.randomUUID(), ...data }, ...s.entries] })),
      updateEntry: (id, data) => set((s) => ({ entries: s.entries.map((e) => (e.id === id ? { ...e, ...data } : e)) })),
      deleteEntry: (id) => set((s) => ({ entries: s.entries.filter((e) => e.id !== id) })),
    }),
    { name: 'life-dashboard:benefits', merge: mergeWith(sanitizeBenefits) },
  ),
)
