import { createClient } from '@supabase/supabase-js'

/**
 * Exclui a conta de quem está logado (LGPD: direito de apagar os próprios dados).
 * - Só aceita POST com o token da sessão da própria pessoa (Authorization: Bearer ...).
 * - O token é conferido no Supabase; o id vem dele, nunca do corpo da requisição.
 * - Apagar o usuário apaga junto user_state, push_subscriptions e sent_alerts
 *   (todas as tabelas usam "on delete cascade").
 * A chave service_role só existe aqui no servidor, nunca no site.
 */
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Use POST' })
  }

  const { VITE_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env
  if (!VITE_SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    return res.status(503).json({ error: 'Servidor sem configuração' })
  }

  const token = /^Bearer (.+)$/.exec(req.headers.authorization ?? '')?.[1]
  if (!token) return res.status(401).json({ error: 'Não autorizado' })

  const db = createClient(VITE_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } })
  const { data, error } = await db.auth.getUser(token)
  if (error || !data?.user) return res.status(401).json({ error: 'Sessão inválida' })

  const { error: deleteError } = await db.auth.admin.deleteUser(data.user.id)
  if (deleteError) {
    console.error('Falha ao excluir conta', deleteError.message)
    return res.status(500).json({ error: 'Falha ao excluir a conta' })
  }
  return res.status(200).json({ deleted: true })
}
