import { create } from 'zustand'
import { persist } from 'zustand/middleware'

/** Remove registros com mais de 90 dias para o LocalStorage não crescer sem limite. */
const prune = (map) => {
  const limit = Date.now() - 90 * 86400000
  return Object.fromEntries(Object.entries(map).filter(([, at]) => at > limit))
}

/**
 * Preferências de alerta.
 * - offsets: com quantos dias de antecedência avisar (0 = no próprio dia)
 * - time:    a partir de que horas o aviso aparece
 * dismissed/notified guardam quais avisos já foram dispensados ou enviados.
 */
export const useAlertStore = create(
  persist(
    (set) => ({
      browser: false,
      checkin: { enabled: true, time: '20:00', onlyHigh: false },
      agenda: { enabled: true, time: '08:00', offsets: [7, 1, 0] },
      payables: { enabled: true, time: '09:00', offsets: [3, 1, 0], overdue: true },
      receivables: { enabled: true, time: '09:00', offsets: [1, 0], overdue: true },
      dismissed: {},
      notified: {},

      setBrowser: (browser) => set({ browser }),
      updateRule: (key, patch) => set((s) => ({ [key]: { ...s[key], ...patch } })),
      dismiss: (id) => set((s) => ({ dismissed: prune({ ...s.dismissed, [id]: Date.now() }) })),
      restoreAll: () => set({ dismissed: {} }),
      markNotified: (ids) =>
        set((s) => ({
          notified: prune({ ...s.notified, ...Object.fromEntries(ids.map((id) => [id, Date.now()])) }),
        })),
    }),
    { name: 'life-dashboard:alerts' },
  ),
)
