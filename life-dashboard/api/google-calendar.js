import { createClient } from '@supabase/supabase-js'
import { expandICS, isGoogleIcsUrl, parseICS } from '../src/utils/ics.js'

/**
 * Traz os eventos do Google Agenda para a agenda do site.
 * - O navegador não consegue ler o Google direto (bloqueio entre sites), então este servidor busca.
 * - Só para quem está logado (POST com Authorization: Bearer <token da sessão>).
 * - Só busca o endereço iCal do próprio Google Agenda: o servidor não serve para buscar outros sites.
 * Corpo: { url, tz }. Resposta: { events: [{ id, title, date, time, location }] }.
 */
const MAX_BYTES = 5 * 1024 * 1024

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Use POST' })
  }
  res.setHeader('Cache-Control', 'private, no-store')

  const { VITE_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env
  if (!VITE_SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) return res.status(503).json({ error: 'Servidor sem configuração' })

  const token = /^Bearer (.+)$/.exec(req.headers.authorization ?? '')?.[1]
  if (!token) return res.status(401).json({ error: 'Não autorizado' })
  const db = createClient(VITE_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } })
  const { data, error } = await db.auth.getUser(token)
  if (error || !data?.user) return res.status(401).json({ error: 'Sessão inválida' })

  let body = req.body ?? {}
  try {
    if (typeof body === 'string') body = JSON.parse(body || '{}')
  } catch {
    return res.status(400).json({ error: 'Pedido inválido' })
  }
  const { url, tz = 'America/Sao_Paulo' } = body
  if (!isGoogleIcsUrl(url)) return res.status(400).json({ error: 'Use o endereço iCal do Google Agenda (termina em basic.ics).' })

  let text
  try {
    const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(10_000) })
    if (response.status === 404 || response.status === 403) return res.status(400).json({ error: 'O Google não reconheceu este endereço. Copie de novo o endereço secreto.' })
    if (!response.ok) return res.status(502).json({ error: 'O Google não respondeu. Tente de novo daqui a pouco.' })
    if (Number(response.headers.get('content-length')) > MAX_BYTES) return res.status(413).json({ error: 'A agenda do Google é grande demais.' })
    text = await response.text()
    if (text.length > MAX_BYTES) return res.status(413).json({ error: 'A agenda do Google é grande demais.' })
  } catch {
    return res.status(502).json({ error: 'Não foi possível falar com o Google. Tente de novo daqui a pouco.' })
  }
  if (!text.includes('BEGIN:VCALENDAR')) return res.status(400).json({ error: 'O endereço não devolveu uma agenda.' })

  // De 60 dias atrás até 1 ano à frente.
  const today = Date.now()
  const iso = (ms) => new Date(ms).toISOString().slice(0, 10)
  const events = expandICS(parseICS(text), iso(today - 60 * 86_400_000), iso(today + 366 * 86_400_000), tz)
  return res.status(200).json({ events: events.slice(0, 3000) })
}
