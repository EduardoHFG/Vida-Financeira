import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { isValidPhoto, mergeWith, sanitizeProfile } from '../utils/sanitize'
import { LIMITS } from '../utils/validation'

/**
 * Seu perfil: nome (saudação) e foto (avatar). Chave própria; não altera as outras.
 * photo: '' ou uma imagem pequena em base64 (veja lib/image.js).
 */
export const useProfileStore = create(
  persist(
    (set) => ({
      name: '',
      photo: '',
      setName: (name) => set({ name: name.slice(0, LIMITS.name) }),
      setPhoto: (photo) => set(isValidPhoto(photo) ? { photo } : {}),
    }),
    { name: 'life-dashboard:profile', merge: mergeWith(sanitizeProfile) },
  ),
)
