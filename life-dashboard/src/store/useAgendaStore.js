import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { mergeWith, sanitizeAgenda } from '../utils/sanitize'

/**
 * Compromissos da agenda.
 * { id, title, date: 'YYYY-MM-DD', time: 'HH:MM' | '', location, notes, alert: boolean }
 */
export const useAgendaStore = create(
  persist(
    (set) => ({
      appointments: [],

      addAppointment: (data) =>
        set((state) => ({ appointments: [{ id: crypto.randomUUID(), ...data }, ...state.appointments] })),

      updateAppointment: (id, data) =>
        set((state) => ({ appointments: state.appointments.map((a) => (a.id === id ? { ...a, ...data } : a)) })),

      deleteAppointment: (id) =>
        set((state) => ({ appointments: state.appointments.filter((a) => a.id !== id) })),
    }),
    { name: 'life-dashboard:agenda', merge: mergeWith(sanitizeAgenda) },
  ),
)
