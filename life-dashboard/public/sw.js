// Service worker:
// - guarda os arquivos do app (nunca os dados da pessoa) para ele abrir sem internet;
// - mostra as notificações, inclusive as enviadas pelo servidor com o site fechado,
//   e abre o site na página do aviso ao tocar nelas.

// Preenchidos no build (vite.config.js). Vazios no `npm run dev`: nada é guardado.
const VERSION = ''
const FILES = []

const CACHE = `vida-financeira-${VERSION}`
const NETWORK_TIMEOUT = 4000

self.addEventListener('install', (event) => {
  self.skipWaiting()
  // `reload` ignora o cache comum do navegador: a versão guardada é sempre a que acabou de ser publicada.
  if (VERSION) event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES.map((url) => new Request(url, { cache: 'reload' })))))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys()
      await Promise.all(names.filter((name) => name.startsWith('vida-financeira-') && name !== CACHE).map((name) => caches.delete(name)))
      await self.clients.claim()
    })(),
  )
})

/** Página: tenta a internet primeiro (para pegar a versão nova); sem resposta, abre a guardada. */
async function openPage(request) {
  const saved = await caches.match('/', { cacheName: CACHE })
  if (!saved) return fetch(request)
  try {
    const response = await Promise.race([fetch(request), new Promise((_, reject) => setTimeout(reject, NETWORK_TIMEOUT))])
    return response.status >= 500 ? saved : response
  } catch {
    return saved
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (!VERSION || request.method !== 'GET' || url.origin !== self.location.origin) return
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/.well-known/') || url.pathname.endsWith('.apk')) return
  if (request.mode === 'navigate') event.respondWith(openPage(request))
  else if (FILES.includes(url.pathname)) event.respondWith(caches.match(url.pathname, { cacheName: CACHE }).then((saved) => saved ?? fetch(request)))
})

// Só nomes simples de área (ex.: 'agenda', 'payables'); qualquer outra coisa abre o início.
const cleanArea = (area) => (typeof area === 'string' && /^[a-z]{1,20}$/.test(area) ? area : '')

self.addEventListener('push', (event) => {
  const { title, body, tag, area } = event.data.json()
  event.waitUntil(
    (async () => {
      // O app aberto já mostrou este mesmo aviso? Então só atualiza, sem tocar duas vezes.
      // Testes e resumos sempre tocam.
      const shown = tag ? await self.registration.getNotifications({ tag }) : []
      const loud = shown.length === 0 || tag === 'resumo' || tag.startsWith('teste')
      await self.registration.showNotification(title, {
        body,
        tag,
        icon: '/icon-192.png',
        badge: '/icon-192.png',
        renotify: Boolean(tag) && loud,
        silent: !loud,
        ...(loud ? { vibrate: [200, 100, 200] } : {}),
        timestamp: Date.now(),
        data: { area: cleanArea(area) },
      })
    })(),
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
