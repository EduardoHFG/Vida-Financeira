import { supabase } from './supabase'

const publicKey = import.meta.env.VITE_VAPID_PUBLIC_KEY

/** O navegador e o projeto estão prontos para receber avisos com o site fechado? */
export const pushAvailable = () =>
  Boolean(supabase && publicKey && 'serviceWorker' in navigator && 'PushManager' in window)

/** A chave pública vem em base64url; o navegador espera bytes. */
function keyToBytes(key) {
  const base64 = (key + '='.repeat((4 - (key.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')
  return Uint8Array.from(atob(base64), (char) => char.charCodeAt(0))
}

/** Registra este aparelho na conta para receber avisos do servidor. */
export async function subscribePush(userId) {
  if (!pushAvailable()) return false
  const registration = await navigator.serviceWorker.ready
  const subscription =
    (await registration.pushManager.getSubscription()) ??
    (await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyToBytes(publicKey) }))

  const { endpoint, keys } = subscription.toJSON()
  const { error } = await supabase.from('push_subscriptions').upsert(
    {
      endpoint,
      user_id: userId,
      p256dh: keys.p256dh,
      auth: keys.auth,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    },
    { onConflict: 'endpoint' },
  )
  if (error) throw error
  return true
}

/** Para de receber avisos neste aparelho. */
export async function unsubscribePush() {
  if (!pushAvailable()) return
  const registration = await navigator.serviceWorker.ready
  const subscription = await registration.pushManager.getSubscription()
  if (!subscription) return
  await supabase.from('push_subscriptions').delete().eq('endpoint', subscription.endpoint)
  await subscription.unsubscribe()
}
