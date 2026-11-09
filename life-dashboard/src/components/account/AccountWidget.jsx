import { useState } from 'react'
import { signOutAndClear } from '../../lib/cloudSync'
import { supabase } from '../../lib/supabase'
import { useAuthStore } from '../../store/useAuthStore'

const MODES = {
  login: { title: 'Entrar', action: 'Entrar' },
  signup: { title: 'Criar conta', action: 'Criar conta' },
  forgot: { title: 'Recuperar senha', action: 'Enviar link' },
}

const STATUS = {
  idle: 'Aguardando',
  saving: 'Salvando…',
  saved: 'Tudo salvo na sua conta',
  error: 'Não foi possível salvar. Vamos tentar de novo quando você voltar para esta aba.',
}

const friendlyError = (error) => {
  const message = error.message ?? ''
  if (/invalid login/i.test(message)) return 'E-mail ou senha incorretos.'
  if (/already registered/i.test(message)) return 'Este e-mail já tem conta. Use a opção Entrar.'
  if (/email not confirmed/i.test(message)) return 'Confirme seu e-mail pelo link que enviamos antes de entrar.'
  if (/rate limit/i.test(message)) return 'Muitas tentativas. Aguarde um pouco e tente de novo.'
  return 'Não foi possível concluir. Verifique os dados e tente de novo.'
}

/** Formulário de nova senha, aberto pelo link recebido por e-mail. */
function NewPasswordForm() {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = async (event) => {
    event.preventDefault()
    const { error: failure } = await supabase.auth.updateUser({ password })
    if (failure) setError(friendlyError(failure))
    else useAuthStore.setState({ recovery: false })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <h3 className="text-sm font-semibold">Defina sua nova senha</h3>
      <input className="input" type="password" autoComplete="new-password" minLength={6} required placeholder="Nova senha" aria-label="Nova senha" value={password} onChange={(e) => setPassword(e.target.value)} />
      {error && <p className="text-sm text-red-600 dark:text-red-400" role="alert">{error}</p>}
      <button className="btn-primary w-full">Salvar senha</button>
    </form>
  )
}

function AuthForm() {
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)

  const switchMode = (next) => {
    setMode(next)
    setError('')
    setInfo('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    setInfo('')
    const redirectTo = window.location.origin
    let result
    if (mode === 'login') {
      result = await supabase.auth.signInWithPassword({ email, password })
    } else if (mode === 'signup') {
      result = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: redirectTo } })
      if (!result.error && !result.data.session) setInfo('Conta criada! Abra o link enviado para o seu e-mail para confirmar.')
    } else {
      result = await supabase.auth.resetPasswordForEmail(email, { redirectTo })
      if (!result.error) setInfo('Se este e-mail tiver conta, você vai receber um link para criar uma nova senha.')
    }
    if (result.error) setError(friendlyError(result.error))
    setBusy(false)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      {mode !== 'forgot' && (
        <div className="segmented w-fit" role="group" aria-label="Entrar ou criar conta">
          <button type="button" aria-pressed={mode === 'login'} onClick={() => switchMode('login')}>Entrar</button>
          <button type="button" aria-pressed={mode === 'signup'} onClick={() => switchMode('signup')}>Criar conta</button>
        </div>
      )}
      <div>
        <label className="label" htmlFor="auth-email">E-mail</label>
        <input id="auth-email" className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      {mode !== 'forgot' && (
        <div>
          <label className="label" htmlFor="auth-password">Senha (mínimo de 6 caracteres)</label>
          <input id="auth-password" className="input" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={6} required value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
      )}
      {error && <p className="text-sm text-red-600 dark:text-red-400" role="alert">{error}</p>}
      {info && <p className="text-sm text-emerald-700 dark:text-emerald-400" role="status">{info}</p>}
      <button className="btn-primary w-full" disabled={busy}>{busy ? 'Aguarde…' : MODES[mode].action}</button>
      <button type="button" className="btn-ghost w-full text-xs" onClick={() => switchMode(mode === 'forgot' ? 'login' : 'forgot')}>
        {mode === 'forgot' ? 'Voltar para o login' : 'Esqueci minha senha'}
      </button>
    </form>
  )
}

/** Tela da conta: login, situação da sincronização e saída. */
export default function AccountWidget() {
  const user = useAuthStore((s) => s.user)
  const ready = useAuthStore((s) => s.ready)
  const recovery = useAuthStore((s) => s.recovery)
  const syncStatus = useAuthStore((s) => s.syncStatus)
  const [leaving, setLeaving] = useState(false)

  return (
    <section className="card mx-auto max-w-md space-y-4" aria-label="Conta">
      <h2 className="card-title"><span className="icon-badge bg-indigo-100 dark:bg-indigo-500/15">👤</span>Sua conta</h2>

      {!supabase ? (
        <p className="empty px-4">A conta online ainda não foi ativada neste site. Seus dados continuam salvos neste navegador.</p>
      ) : !ready ? (
        <p className="empty">Carregando…</p>
      ) : recovery ? (
        <NewPasswordForm />
      ) : user ? (
        <div className="space-y-3">
          <div className="stat">
            <p className="stat-label">Conectado como</p>
            <p className="mt-1 break-all text-sm font-semibold">{user.email}</p>
          </div>
          <p className={`text-sm ${syncStatus === 'error' ? 'text-red-600 dark:text-red-400' : 'text-slate-500 dark:text-slate-400'}`} role="status">
            {STATUS[syncStatus]}
          </p>
          <button
            className="btn-outline w-full"
            disabled={leaving}
            onClick={() => {
              setLeaving(true)
              signOutAndClear()
            }}
          >
            {leaving ? 'Saindo…' : 'Sair da conta'}
          </button>
          <p className="text-xs text-slate-400">Ao sair, os dados são removidos deste navegador e continuam guardados na sua conta.</p>
        </div>
      ) : (
        <>
          <p className="text-sm text-slate-500 dark:text-slate-400">Entre para ver seus dados em qualquer aparelho e receber avisos com o site fechado.</p>
          <AuthForm />
        </>
      )}
    </section>
  )
}
