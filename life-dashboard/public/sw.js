// Service worker: mostra as notificações, inclusive as enviadas pelo servidor
// com o site fechado, e abre o site na página do aviso ao tocar nelas. Não guarda nada em cache.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))

// Só nomes simples de área (ex.: 'agenda', 'payables'); qualquer outra coisa abre o início.
const cleanArea = (area) => (typeof area === 'string' && /^[a-z]{1,20}$/.test(area) ? area : '')

self.addEventListener('push', (event) => {
  const { title, body, tag, area } = event.data.json()
  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      tag,
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      data: { area: cleanArea(area) },
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const area = cleanArea(event.notification.data?.area)
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (windows) => {
      // Site já aberto: traz para a frente e pede para ele abrir a página do aviso.
      if (windows.length) {
        const client = await windows[0].focus()
        if (area) (client ?? windows[0]).postMessage({ type: 'abrir-aviso', area })
        return
      }
      return self.clients.openWindow(area ? `/?abrir=${area}` : '/')
    }),
  )
})
