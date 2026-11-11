import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { mergeWith, sanitizeCards } from '../utils/sanitize'

/**
 * Cartões de crédito, compras e pagamentos de fatura.
 *
 * card:     { id, name, limit, closingDay, dueDay }
 * purchase: { id, cardId, description, amount, category, date: 'YYYY-MM-DD', installments }
 *           (o valor é o TOTAL da compra; as parcelas são calculadas em utils/cards.js)
 * payment:  { id, cardId, month: 'YYYY-MM' (fatura), amount, date, transactionId }
 *           (cada pagamento vira uma despesa nas finanças, ligada por transactionId)
 *
 * O total de cada fatura nunca é guardado: é calculado a partir das compras.
 */
export const useCardStore = create(
  persist(
    (set) => ({
      cards: [],
      purchases: [],
      payments: [],

      addCard: ({ name, limit, closingDay, dueDay }) => {
        const id = crypto.randomUUID()
        set((s) => ({ cards: [...s.cards, { id, name: name.trim(), limit: Number(limit), closingDay: Number(closingDay), dueDay: Number(dueDay) }] }))
        return id
      },
      updateCard: (id, { name, limit, closingDay, dueDay }) =>
        set((s) => ({
          cards: s.cards.map((c) => (c.id === id ? { ...c, name: name.trim(), limit: Number(limit), closingDay: Number(closingDay), dueDay: Number(dueDay) } : c)),
        })),

      addPurchase: ({ cardId, description, amount, category, date, installments }) =>
        set((s) => ({
          purchases: [
            { id: crypto.randomUUID(), cardId, description: description.trim(), amount: Number(amount), category, date, installments: Number(installments) },
            ...s.purchases,
          ],
        })),
      updatePurchase: (id, { cardId, description, amount, category, date, installments }) =>
        set((s) => ({
          purchases: s.purchases.map((p) =>
            p.id === id ? { ...p, cardId, description: description.trim(), amount: Number(amount), category, date, installments: Number(installments) } : p,
          ),
        })),

      addPayment: ({ cardId, month, amount, date, transactionId }) =>
        set((s) => ({ payments: [...s.payments, { id: crypto.randomUUID(), cardId, month, amount: Number(amount), date, transactionId }] })),
      /** Mantém o pagamento igual à despesa ligada a ele quando ela é editada nas finanças. */
      setPaymentAmountByTransaction: (transactionId, amount) =>
        set((s) => ({ payments: s.payments.map((p) => (p.transactionId === transactionId ? { ...p, amount: Number(amount) } : p)) })),
    }),
    { name: 'life-dashboard:cards', merge: mergeWith(sanitizeCards) },
  ),
)
