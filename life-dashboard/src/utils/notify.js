// Notificações do navegador. No celular elas só funcionam por meio do service worker.

export const notificationsSupported = () => typeof window !== 'undefined' && 'Notification' in window

export async function requestNotificationPermission() {
  if (!notificationsSupported()) return 'unsupported'
  return Notification.requestPermission()
}

export async function showNotification(title, options = {}) {
  if (!notificationsSupported() || Notification.permission !== 'granted') return
  const registration = await navigator.serviceWorker?.getRegistration?.()
  if (registration) await registration.showNotification(title, options)
  else new Notification(title, options)
}
