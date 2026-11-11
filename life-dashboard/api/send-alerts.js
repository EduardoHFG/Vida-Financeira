import { createClient } from '@supabase/supabase-js'
import { sendNotification, setVapidDetails } from 'web-push'
import { DEFAULT_ALERT_SETTINGS } from '../src/constants.js'
import { buildAlerts } from '../src/utils/alerts.js'

/**
 * Chamado de tempos em tempos pelo agendador do Supabase (pg_cron).
 * Calcula os avisos de cada pessoa com as MESMAS regras do site
 * e envia para os aparelhos, uma única vez por aviso.
 */

const FALLBACK_TIMEZONE = 'America/Sao_Paulo'

/** O servidor roda em UTC; os alertas precisam do relógio de quem vai receber. */
function nowInTimezone(now, timezone) {
  try {
    return new Date(now.toLocaleString('en-US', { timeZone: timezone }))
  } catch {
    return new Date(now.toLocaleString('en-US', { timeZone: FALLBACK_TIMEZONE }))
  }
}

function buildPayloads(alerts) {
  if (alerts.length > 3) {
    return [{ title: `Você tem ${alerts.length} novos avisos`, body: alerts.slice(0, 3).map((a) => a.title).join(' · '), tag: 'resumo' }]
  }
  return alerts.map((a) => ({ title: a.title, body: a.body, tag: a.id }))
}

/** Envia para todos os aparelhos. Aparelhos que cancelaram são removidos. */
async function deliver(db, subscriptions, payloads) {
  let delivered = 0
  for (const sub of subscriptions) {
    const target = { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }
    for (const payload of payloads) {
      try {
        await sendNotification(target, JSON.stringify(payload))
        delivered++
      } catch (error) {
        if (error.statusCode === 404 || error.statusCode === 410) {
          await db.from('push_subscriptions').delete().eq('endpoint', sub.endpoint)
          break
        }
        console.error('Falha ao enviar notificação', error.statusCode ?? error.message)
      }
    }
  }
  return delivered
}

async function processUser(db, userId, subscriptions, rows, now) {
  const docs = Object.fromEntries(rows.map((r) => [r.key, r.data]))
  const settings = { ...DEFAULT_ALERT_SETTINGS, dismissed: {}, ...docs.alerts }
  const alerts = buildAlerts({
    tasks: docs.tasks?.tasks ?? [],
    appointments: docs.agenda?.appointments ?? [],
    payables: docs.payables?.items ?? [],
    receivables: docs.receivables?.items ?? [],
    transactions: docs.finance?.transactions ?? [],
    cardData: docs.cards ?? {},
    budgetLimits: docs.budgets?.limits ?? [],
    settings,
    now: nowInTimezone(now, subscriptions[0].timezone),
  }).filter((a) => !settings.dismissed[a.id])
  if (alerts.length === 0) return 0

  const { data: sent, error } = await db
    .from('sent_alerts')
    .select('alert_id')
    .eq('user_id', userId)
    .in('alert_id', alerts.map((a) => a.id))
  if (error) throw error

  const alreadySent = new Set(sent.map((s) => s.alert_id))
  const fresh = alerts.filter((a) => !alreadySent.has(a.id))
  if (fresh.length === 0) return 0

  // Só registra como enviado se chegou a algum aparelho; senão tenta na próxima rodada.
  const delivered = await deliver(db, subscriptions, buildPayloads(fresh))
  if (delivered > 0) {
    const { error: insertError } = await db
      .from('sent_alerts')
      .upsert(fresh.map((a) => ({ user_id: userId, alert_id: a.id })))
    if (insertError) throw insertError
  }
  return delivered
}

export default async function handler(req, res) {
  const { CRON_SECRET, VITE_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, VITE_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT } = process.env

  if (!CRON_SECRET || req.headers.authorization !== `Bearer ${CRON_SECRET}`) {
    return res.status(401).json({ error: 'Não autorizado' })
  }
  if (!VITE_SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !VITE_VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY || !VAPID_SUBJECT) {
    return res.status(503).json({ error: 'Variáveis de ambiente incompletas' })
  }

  setVapidDetails(VAPID_SUBJECT, VITE_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY)
  const db = createClient(VITE_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } })

  const { data: subscriptions, error } = await db.from('push_subscriptions').select('*')
  if (error) {
    console.error(error.message)
    return res.status(500).json({ error: 'Falha ao ler os aparelhos' })
  }

  const byUser = new Map()
  for (const sub of subscriptions) byUser.set(sub.user_id, [...(byUser.get(sub.user_id) ?? []), sub])
  const { data: rows, error: stateError } = byUser.size
    ? await db.from('user_state').select('user_id,key,data').in('user_id', [...byUser.keys()])
    : { data: [], error: null }
  if (stateError) {
    console.error(stateError.message)
    return res.status(500).json({ error: 'Falha ao ler os dados' })
  }

  const now = new Date()
  let delivered = 0
  let failures = 0
  for (const [userId, userSubscriptions] of byUser) {
    try {
      delivered += await processUser(db, userId, userSubscriptions, rows.filter((r) => r.user_id === userId), now)
    } catch (failure) {
      failures++
      console.error('Falha ao processar um usuário', failure.message)
    }
  }

  return res.status(200).json({ users: byUser.size, delivered, failures })
}
