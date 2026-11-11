import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

/** Sem as variáveis de ambiente, o app continua funcionando só no navegador. */
export const supabase = url && anonKey ? createClient(url, anonKey) : null

/**
 * Formas de entrar ligadas no painel do Supabase (ex.: { google: true }).
 * Usa o endpoint público de configurações; se falhar, nenhuma opção extra aparece.
 */
export async function fetchAuthProviders() {
  if (!supabase) return {}
  try {
    const response = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: anonKey } })
    if (!response.ok) return {}
    const settings = await response.json()
    return settings.external ?? {}
  } catch {
    return {}
  }
}
