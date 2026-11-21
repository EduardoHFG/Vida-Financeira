import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { toggleDoneDate } from '../utils/agenda'
import { mergeWith, sanitizeAgenda } from '../utils/sanitize'

/**
 * Compromissos da agenda.
 * { id, title, date: 'YYYY-MM-DD', time: 'HH:MM' | '', location, notes, alert: boolean,
 *   repeat?: 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly'   // `date` é o primeiro dia
 *   doneDates?: ['YYYY-MM-DD'] }                                    // dias marcados como concluídos
 * googleIcs: ''   // endereço iCal do Google Agenda, para mostrar os eventos de lá aqui
 * feedToken: ''   // chave do link que o Google Agenda assina (vazio = sem link)
 */
export const useAgendaStore = create(
  persist(
    (set) => ({
      appointments: [],
      googleIcs: '',
      feedToken: '',

      setGoogleIcs: (googleIcs) => set({ googleIcs }),
      /** Cria (ou troca) a chave do link da agenda; o link anterior para de funcionar. */
      newFeedToken: () => {
        const bytes = crypto.getRandomValues(new Uint8Array(24))
        set({ feedToken: [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('') })
      },
      clearFeedToken: () => set({ feedToken: '' }),

      addAppointment: (data) =>
        set((state) => ({ appointments: [{ id: crypto.randomUUID(), ...data }, ...state.appointments] })),

      updateAppointment: (id, data) =>
        set((state) => ({ appointments: state.appointments.map((a) => (a.id === id ? { ...a, ...data } : a)) })),

      /** Marca ou desmarca como concluído naquele dia. */
      toggleDone: (id, iso) =>
        set((state) => ({
          appointments: state.appointments.map((a) => (a.id === id ? { ...a, doneDates: toggleDoneDate(a, iso) } : a)),
        })),

      deleteAppointment: (id) =>
        set((state) => ({ appointments: state.appointments.filter((a) => a.id !== id) })),
    }),
    { name: 'life-dashboard:agenda', merge: mergeWith(sanitizeAgenda) },
  ),
)
