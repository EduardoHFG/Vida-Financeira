import { createClient } from '@supabase/supabase-js'
import { timingSafeEqual } from 'node:crypto'
import { buildICS } from '../src/utils/ics.js'

/**
 * Link da agenda do site para assinar no Google Agenda (ou no celular).
 * GET /api/calendar?u=<id da pessoa>&t=<chave secreta>&tz=<fuso>
 * - A chave é criada na tela da agenda e fica junto com os dados da pessoa;
 *   "Gerar novo link" troca a chave e o link antigo para de funcionar.
 * - Sem a chave certa, responde como se o link não existisse.
 */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const TOKEN = /^[0-9a-f]{40,64}$/

const sameToken = (a, b) => typeof a === 'string' && a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b))

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET')
    return res.status(405).send('Use GET')
  }
  const { VITE_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env
  if (!VITE_SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) return res.status(503).send('Servidor sem configuração')

  const { u, t, tz } = req.query ?? {}
  const notFound = () => res.status(404).send('Agenda não encontrada')
  if (!UUID.test(u ?? '') || !TOKEN.test(t ?? '')) return notFound()

  const db = createClient(VITE_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } })
  const { data, error } = await db.from('user_state').select('data').eq('user_id', u).eq('key', 'agenda').maybeSingle()
  if (error) return res.status(500).send('Falha ao ler a agenda')
  if (!data || !sameToken(data.data?.feedToken, t)) return notFound()

  const appointments = Array.isArray(data.data.appointments) ? data.data.appointments.filter((a) => a && typeof a.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(a.date)) : []
  res.setHeader('Content-Type', 'text/calendar; charset=utf-8')
  res.setHeader('Content-Disposition', 'inline; filename="vida-financeira.ics"')
  res.setHeader('Cache-Control', 'private, max-age=300')
  return res.status(200).send(buildICS(appointments, { timeZone: typeof tz === 'string' ? tz : undefined }))
}
