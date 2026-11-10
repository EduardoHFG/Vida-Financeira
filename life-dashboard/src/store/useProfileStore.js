import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { mergeWith, sanitizeProfile } from '../utils/sanitize'
import { LIMITS } from '../utils/validation'

/** Seu nome, usado na saudação e no avatar. Chave nova; não altera as outras. */
export const useProfileStore = create(
  persist(
    (set) => ({
      name: '',
      setName: (name) => set({ name: name.slice(0, LIMITS.name) }),
    }),
    { name: 'life-dashboard:profile', merge: mergeWith(sanitizeProfile) },
  ),
)
