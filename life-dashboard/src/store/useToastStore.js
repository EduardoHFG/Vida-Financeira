import { create } from 'zustand'

/** Avisos rápidos na parte de baixo da tela (não são salvos). */
export const useToastStore = create((set) => ({
  toasts: [],
  add: (toast) => set((s) => ({ toasts: [...s.toasts.slice(-2), toast] })),
  remove: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}))

/**
 * Mostra um aviso. Com `action` (ex.: Desfazer), fica mais tempo na tela.
 * Ex.: toast('Tarefa adicionada') ou toast('Excluído', { action: { label: 'Desfazer', onClick } })
 */
export function toast(message, { action, duration } = {}) {
  const id = crypto.randomUUID()
  useToastStore.getState().add({ id, message, action })
  setTimeout(() => useToastStore.getState().remove(id), duration ?? (action ? 6000 : 3000))
  return id
}
