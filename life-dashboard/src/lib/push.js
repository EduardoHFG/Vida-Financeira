import { useAlertStore } from '../store/useAlertStore'
import { requestNotificationPermission, showNotification } from '../utils/notify'
import { isInstalled } from './install'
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

/** Pede a permissão e liga os avisos neste aparelho. Devolve '' se deu certo ou a mensagem do problema. */
export async function enableNotifications(userId) {
  const permission = await requestNotificationPermission()
  if (permission !== 'granted') {
    return isInstalled()
      ? 'O celular não permitiu. Abra as configurações do celular, procure o app Vida Financeira e ligue as notificações.'
      : 'O navegador não permitiu. Libere as notificações deste site nas configurações do navegador.'
  }
  useAlertStore.getState().setBrowser(true)
  showNotification('Notificações ligadas', { body: 'Os avisos que você escolheu vão aparecer aqui.', tag: 'ligadas' })
  if (userId) {
    try {
      await subscribePush(userId)
    } catch {
      return 'Os avisos com o app fechado não puderam ser ligados. Verifique a internet e tente de novo.'
    }
  }
  return ''
}

/**
 * Pede ao servidor um exemplo de cada tipo de aviso, pelo mesmo caminho dos avisos de verdade.
 * `onSent` avisa que o pedido saiu: daí em diante ele continua mesmo se a pessoa fechar o app. Lança erro com a mensagem pronta.
 */
export async function testAllAlerts(userId, types, onSent) {
  if (!navigator.onLine) throw new Error('Conecte à internet para testar.')
  if (!(await subscribePush(userId))) throw new Error('Este aparelho não recebe avisos com o app fechado.')
  const { data } = await supabase.auth.getSession()
  const request = fetch('/api/test-alerts', {
    method: 'POST',
    keepalive: true,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${data.session?.access_token}` },
    body: JSON.stringify({ types }),
  })
  onSent?.()
  const response = await request.catch(() => null)
  if (!response) throw new Error('Não foi possível falar com o servidor. Tente de novo.')
  const body = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(body.error || 'O servidor não conseguiu enviar o teste.')
  return body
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
