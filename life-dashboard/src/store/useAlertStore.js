import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { mergeWith, sanitizeAlerts } from '../utils/sanitize'
import { DEFAULT_ALERT_SETTINGS } from '../constants'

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
      ...DEFAULT_ALERT_SETTINGS,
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
    { name: 'life-dashboard:alerts', merge: mergeWith(sanitizeAlerts) },
  ),
)
