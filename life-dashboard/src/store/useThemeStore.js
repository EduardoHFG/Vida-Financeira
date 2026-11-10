import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { mergeWith, sanitizeTheme } from '../utils/sanitize'

/**
 * Store do tema (claro/escuro).
 *
 * - `persist` salva automaticamente o estado no LocalStorage.
 * - O tema inicial respeita a preferência do sistema operacional.
 * - A classe "dark" no <html> é o que ativa as variantes `dark:` do Tailwind.
 */
const systemPrefersDark = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches

/** Aplica (ou remove) a classe "dark" no elemento <html>. */
const applyTheme = (theme) => document.documentElement.classList.toggle('dark', theme === 'dark')

export const useThemeStore = create(
  persist(
    (set, get) => ({
      theme: systemPrefersDark() ? 'dark' : 'light',

      toggleTheme: () => {
        const next = get().theme === 'dark' ? 'light' : 'dark'
        applyTheme(next)
        set({ theme: next })
      },
    }),
    {
      name: 'life-dashboard:theme', // chave usada no LocalStorage
      merge: mergeWith(sanitizeTheme),
      // Ao recarregar a página, reaplica o tema que estava salvo.
      onRehydrateStorage: () => (state) => state && applyTheme(state.theme),
    },
  ),
)
