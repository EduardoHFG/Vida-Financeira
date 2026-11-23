import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { toISODate } from '../utils/dates'
import { historyOf, recordPoint } from '../utils/investments'
import { mergeWith, sanitizeInvestments } from '../utils/sanitize'

/**
 * Store de dinheiro guardado / investido.
 *
 * Formato de um investimento:
 * { id, name, invested, current, updatedAt, history }
 * - invested: quanto você colocou ao todo (aportes)
 * - current:  quanto vale hoje
 * - history:  [{ date: 'YYYY-MM-DD', invested, current }], um ponto por dia em que algo mudou
 *             (os investimentos antigos, sem esse campo, continuam válidos)
 * O rendimento (R$ e %) é calculado em utils/finance.js e utils/investments.js, nunca guardado.
 */

/** Aplica a mudança e registra o ponto do dia no histórico. */
const change = (investment, values) => {
  const next = { ...investment, ...values, updatedAt: new Date().toISOString() }
  const point = { date: toISODate(new Date()), invested: next.invested, current: next.current }
  return { ...next, history: recordPoint(historyOf(investment), point) }
}

export const useInvestmentStore = create(
  persist(
    (set) => ({
      investments: [],

      /** Cria um investimento. Se o valor atual não for informado, assume o valor aportado. */
      addInvestment: ({ name, invested, current }) =>
        set((state) => {
          const value = { invested: Number(invested), current: current === '' || current == null ? Number(invested) : Number(current) }
          return { investments: [change({ id: crypto.randomUUID(), name: name.trim(), history: [] }, value), ...state.investments] }
        }),

      /** Edita nome, total aportado e valor atual. */
      updateInvestment: (id, { name, invested, current }) =>
        set((state) => ({
          investments: state.investments.map((i) =>
            i.id === id ? change(i, { name: name.trim(), invested: Number(invested), current: Number(current) }) : i,
          ),
        })),

      /** Atualiza quanto o investimento vale hoje (ex.: após ver o extrato). */
      updateCurrent: (id, current) =>
        set((state) => ({
          investments: state.investments.map((i) => (i.id === id ? change(i, { current: Number(current) }) : i)),
        })),

      /** Novo aporte: soma o valor ao aportado E ao valor atual (não conta como rendimento). */
      addContribution: (id, amount) =>
        set((state) => ({
          investments: state.investments.map((i) =>
            i.id === id ? change(i, { invested: i.invested + Number(amount), current: i.current + Number(amount) }) : i,
          ),
        })),

      /**
       * Retirada: tira o valor do que vale hoje e do aportado (não conta como perda).
       * Se tirar mais do que foi aportado (parte do rendimento), o aportado fica em zero.
       */
      withdraw: (id, amount) =>
        set((state) => ({
          investments: state.investments.map((i) =>
            i.id === id ? change(i, { invested: Math.max(0, i.invested - Number(amount)), current: Math.max(0, i.current - Number(amount)) }) : i,
          ),
        })),

      deleteInvestment: (id) =>
        set((state) => ({ investments: state.investments.filter((i) => i.id !== id) })),
    }),
    { name: 'life-dashboard:investments', merge: mergeWith(sanitizeInvestments) },
  ),
)
