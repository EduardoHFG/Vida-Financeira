import { createClient } from '@supabase/supabase-js'
import { TEST_ALERTS } from '../src/utils/alerts.js'
import { deliver, setupPush } from './_push.js'

/**
 * Teste de verdade das notificações: espera a pessoa fechar o app e envia, pelo mesmo caminho
 * dos avisos reais, um exemplo de cada tipo ligado. Só para os aparelhos de quem está logado.
 * POST com Authorization: Bearer <token da sessão>. Corpo: { types: ['agenda', ...] }.
 */
export const config = { maxDuration: 30 }
const WAIT = 10_000
const PAUSE = 1500

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Use POST' })
  }
  const { VITE_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env
  if (!VITE_SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !setupPush()) return res.status(503).json({ error: 'Servidor sem configuração' })

  const token = /^Bearer (.+)$/.exec(req.headers.authorization ?? '')?.[1]
  if (!token) return res.status(401).json({ error: 'Não autorizado' })
  const db = createClient(VITE_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } })
  const { data, error } = await db.auth.getUser(token)
  if (error || !data?.user) return res.status(401).json({ error: 'Sessão inválida' })

  const wanted = Array.isArray(req.body?.types) ? req.body.types : []
  const payloads = TEST_ALERTS.filter((t) => wanted.includes(t.rule)).map(({ title, body, area, rule }) => ({ title, body, area, tag: `teste-${rule}` }))
  if (payloads.length === 0) return res.status(400).json({ error: 'Ligue pelo menos um tipo de aviso para testar.' })

  const { data: subscriptions, error: readError } = await db.from('push_subscriptions').select('*').eq('user_id', data.user.id)
  if (readError) return res.status(500).json({ error: 'Falha ao ler os aparelhos' })
  if (subscriptions.length === 0) return res.status(409).json({ error: 'Nenhum aparelho com notificações ligadas.' })

  await new Promise((resolve) => setTimeout(resolve, WAIT))
  const delivered = await deliver(db, subscriptions, payloads, PAUSE)
  return res.status(200).json({ devices: subscriptions.length, types: payloads.length, delivered })
}
