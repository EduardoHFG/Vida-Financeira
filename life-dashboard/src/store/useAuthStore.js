import { create } from 'zustand'

/**
 * Estado da conta (não é salvo no navegador: quem guarda a sessão é o Supabase).
 * syncStatus: 'idle' | 'saving' | 'saved' | 'offline' | 'error'
 * recovery:   true quando a pessoa abriu o link de redefinir senha
 */
export const useAuthStore = create(() => ({
  user: null,
  ready: false,
  syncStatus: 'idle',
  recovery: false,
}))
