import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { mergeWith, sanitizeAlerts } from '../utils/sanitize'
import { DEFAULT_ALERT_SETTINGS } from '../constants'

/** Remove registros com mais de 90 dias para o LocalStorage não crescer sem limite. */
const prune = (map) => {
  const limit = Date.now() - 90 * 86400000
  return Object.fromEntries(Object.entries(map).filter(([, at]) => at > limit))
}

/** Adiamentos que acabaram há mais de 2 dias já não fazem diferença. */
const pruneSnoozed = (map) => {
  const limit = Date.now() - 2 * 86400000
  return Object.fromEntries(Object.entries(map).filter(([, until]) => until > limit))
}

/**
 * Preferências de alerta.
 * - offsets: com quantos dias de antecedência avisar (0 = no próprio dia)
 * - minutes: lembrete pouco antes de um compromisso com horário (agenda)
 * - time:    a partir de que horas o aviso aparece
 * dismissed/notified guardam quais avisos já foram dispensados ou enviados.
 * snoozed: { id do aviso: até quando (ms) } avisos adiados.
 */
export const useAlertStore = create(
  persist(
    (set) => ({
      browser: false,
      ...DEFAULT_ALERT_SETTINGS,
      dismissed: {},
      notified: {},
      snoozed: {},

      setBrowser: (browser) => set({ browser }),
      updateRule: (key, patch) => set((s) => ({ [key]: { ...s[key], ...patch } })),
      dismiss: (id) => set((s) => ({ dismissed: prune({ ...s.dismissed, [id]: Date.now() }) })),
      snooze: (id, until) => set((s) => ({ snoozed: pruneSnoozed({ ...s.snoozed, [id]: until }) })),
      restoreAll: () => set({ dismissed: {}, snoozed: {} }),
      markNotified: (ids) =>
        set((s) => ({
          notified: prune({ ...s.notified, ...Object.fromEntries(ids.map((id) => [id, Date.now()])) }),
        })),
    }),
    { name: 'life-dashboard:alerts', merge: mergeWith(sanitizeAlerts) },
  ),
)
