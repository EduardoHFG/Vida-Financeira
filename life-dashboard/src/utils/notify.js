// Notificações do aparelho. No celular elas só funcionam por meio do service worker.
import { useSyncExternalStore } from 'react'

export const notificationsSupported = () => typeof window !== 'undefined' && 'Notification' in window

const listeners = new Set()
const changed = () => listeners.forEach((listener) => listener())

export async function requestNotificationPermission() {
  if (!notificationsSupported()) return 'unsupported'
  const permission = await Notification.requestPermission()
  changed()
  return permission
}

/** Permissão atual do aparelho. Confere de novo ao voltar para o app (ela pode mudar nas configurações do celular). */
export const useNotificationPermission = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      document.addEventListener('visibilitychange', listener)
      return () => {
        listeners.delete(listener)
        document.removeEventListener('visibilitychange', listener)
      }
    },
    () => (notificationsSupported() ? Notification.permission : 'unsupported'),
  )

/** Toca e vibra. Com `renotify`, uma notificação que troca outra de mesmo nome também faz barulho. */
export async function showNotification(title, options = {}) {
  if (!notificationsSupported() || Notification.permission !== 'granted') return
  const registration = await navigator.serviceWorker?.getRegistration?.()
  const full = { icon: '/icon-192.png', vibrate: [200, 100, 200], renotify: Boolean(options.tag), ...options }
  if (registration) await registration.showNotification(title, full)
  else new Notification(title, options)
}
