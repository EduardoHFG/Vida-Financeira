// Service worker mínimo: permite mostrar notificações (inclusive no celular)
// e abrir o site ao tocar nelas. Não guarda nada em cache.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
      if (windows.length) return windows[0].focus()
      return self.clients.openWindow('/')
    }),
  )
})
