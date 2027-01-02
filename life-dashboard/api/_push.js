import { sendNotification, setVapidDetails } from 'web-push'

// Arquivos com "_" na frente não viram endereço na Vercel: isto é só código compartilhado.

// Prioridade alta: com o celular parado, o Android segura as de prioridade normal até a próxima vez que ele acordar.
// Validade de 12 h: um aviso de ontem não chega hoje só porque o celular ficou desligado.
const OPTIONS = { urgency: 'high', TTL: 12 * 3600, timeout: 10_000 }

/** Lê as chaves do servidor. Devolve false se faltar alguma. */
export function setupPush() {
  const { VITE_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT } = process.env
  if (!VITE_VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY || !VAPID_SUBJECT) return false
  setVapidDetails(VAPID_SUBJECT, VITE_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY)
  return true
}

/** Envia para todos os aparelhos. Aparelhos que cancelaram são removidos. `pause` (ms) separa um aviso do outro. */
export async function deliver(db, subscriptions, payloads, pause = 0) {
  const counts = await Promise.all(
    subscriptions.map(async (sub) => {
      const target = { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }
      let delivered = 0
      for (const [i, payload] of payloads.entries()) {
        if (pause && i > 0) await new Promise((resolve) => setTimeout(resolve, pause))
        try {
          await sendNotification(target, JSON.stringify(payload), OPTIONS)
          delivered++
        } catch (error) {
          if (error.statusCode === 404 || error.statusCode === 410) {
            await db.from('push_subscriptions').delete().eq('endpoint', sub.endpoint)
            break
          }
          console.error('Falha ao enviar notificação', error.statusCode ?? error.message)
        }
      }
      return delivered
    }),
  )
  return counts.reduce((sum, n) => sum + n, 0)
}
