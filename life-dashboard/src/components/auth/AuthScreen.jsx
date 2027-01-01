import { Eye, EyeOff, MailCheck } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { fetchAuthProviders, supabase } from '../../lib/supabase'
import { useAuthStore } from '../../store/useAuthStore'
import { useProfileStore } from '../../store/useProfileStore'
import { toast } from '../../store/useToastStore'
import { LIMITS } from '../../utils/validation'
import Brand from '../layout/Brand'
import ThemeToggle from '../layout/ThemeToggle'
import AvatarPicker from '../ui/AvatarPicker'
import SlidingPill from '../ui/SlidingPill'

export const MIN_PASSWORD = 8
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const RESEND_WAIT = 60 // segundos entre um reenvio de e-mail e outro

/** Mensagens do Supabase traduzidas para algo que a pessoa entende. */
export function friendlyError(error) {
  const text = `${error?.code ?? ''} ${error?.message ?? ''}`
  if (/not.?confirmed/i.test(text)) return 'Confirme seu e-mail pelo link que enviamos antes de entrar.'
  if (/invalid.?login|invalid_credentials/i.test(text)) return 'E-mail ou senha incorretos.'
  if (/already.?(registered|exists)/i.test(text)) return 'Este e-mail já tem conta. Use a opção Entrar.'
  if (/rate.?limit|too many/i.test(text)) return 'Muitas tentativas seguidas. Aguarde alguns minutos e tente de novo.'
  if (/should be different|same_password/i.test(text)) return 'A nova senha precisa ser diferente da atual.'
  if (/weak|password should|at least/i.test(text)) return `Senha fraca. Use pelo menos ${MIN_PASSWORD} caracteres, com letras e números.`
  if (/signups? not allowed|signup_disabled/i.test(text)) return 'A criação de novas contas está desativada no momento.'
  if (/email_address_invalid|invalid.*email|validate email/i.test(text)) return 'Este e-mail não parece válido.'
  if (/fetch|network/i.test(text)) return 'Sem conexão. Verifique sua internet e tente de novo.'
  return 'Não foi possível concluir. Tente de novo em instantes.'
}

/** Valida a senha nova (cadastro e troca de senha). Devolve os erros por campo. */
export function checkNewPassword(password, confirm) {
  const errors = {}
  if (password.length < MIN_PASSWORD) errors.password = `Use pelo menos ${MIN_PASSWORD} caracteres.`
  else if (!/[a-z]/i.test(password) || !/\d/.test(password)) errors.password = 'Misture letras e números.'
  if (confirm !== password) errors.confirm = 'As senhas não são iguais.'
  return errors
}

/** Campo de texto com rótulo e erro ligados ao campo (leitores de tela leem os dois). */
function Field({ id, label, error, hint, ...input }) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined
  return (
    <div>
      <label className="label" htmlFor={id}>
        {label}
      </label>
      <input id={id} className="input" aria-invalid={error ? true : undefined} aria-describedby={describedBy} {...input} />
      {error ? (
        <p id={`${id}-error`} className="field-error">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="mt-1.5 text-sm text-muted">
            {hint}
          </p>
        )
      )}
    </div>
  )
}

/** Campo de senha com botão para mostrar ou esconder o que foi digitado. */
export function PasswordField({ id, label, value, onChange, error, hint, autoComplete }) {
  const [visible, setVisible] = useState(false)
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined
  return (
    <div>
      <label className="label" htmlFor={id}>
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          className="input pr-12"
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
        />
        <button
          type="button"
          className="icon-btn absolute right-0.5 top-1/2 h-10 w-10 -translate-y-1/2"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Esconder senha' : 'Mostrar senha'}
          aria-pressed={visible}
        >
          {visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
        </button>
      </div>
      {error ? (
        <p id={`${id}-error`} className="field-error">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="mt-1.5 text-sm text-muted">
            {hint}
          </p>
        )
      )}
    </div>
  )
}

/** Aviso de erro geral do formulário. */
function FormError({ message }) {
  if (!message) return null
  return (
    <p className="rounded-2xl bg-data-out/10 px-4 py-3 text-sm font-medium text-loss" role="alert">
      {message}
    </p>
  )
}

/** Reenviar o e-mail de confirmação, com espera entre um envio e outro. */
function ResendButton({ email }) {
  const [wait, setWait] = useState(0)
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (wait <= 0) return
    const timer = setTimeout(() => setWait((w) => w - 1), 1000)
    return () => clearTimeout(timer)
  }, [wait])

  const resend = async () => {
    setWait(RESEND_WAIT)
    const { error } = await supabase.auth.resend({ type: 'signup', email, options: { emailRedirectTo: window.location.origin } })
    setMessage(error ? friendlyError(error) : 'E-mail reenviado. Veja também a caixa de spam.')
  }

  return (
    <div className="space-y-2">
      <button type="button" className="btn-outline w-full" onClick={resend} disabled={wait > 0}>
        {wait > 0 ? `Reenviar em ${wait}s` : 'Reenviar e-mail de confirmação'}
      </button>
      {message && (
        <p className="text-center text-sm text-ink/75" role="status">
          {message}
        </p>
      )}
    </div>
  )
}

/** Logo do Google (as cores oficiais são exigidas no botão de entrar). */
function GoogleLogo() {
  return (
    <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3c-1.6 4.7-6.1 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2c-2 1.5-4.5 2.4-7.2 2.4-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z" />
    </svg>
  )
}

/** Entrar (ou criar conta) com o Google: o site vai para a página do Google e volta já logado. */
function GoogleButton() {
  const [failure, setFailure] = useState('')
  const [busy, setBusy] = useState(false)

  const signIn = async () => {
    setBusy(true)
    setFailure('')
    const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } })
    if (error) {
      setFailure(friendlyError(error))
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <button type="button" className="btn-outline w-full" onClick={signIn} disabled={busy}>
        <GoogleLogo />
        {busy ? 'Abrindo o Google…' : 'Continuar com Google'}
      </button>
      <FormError message={failure} />
      <div className="flex items-center gap-3 text-sm text-muted" aria-hidden="true">
        <span className="h-px flex-1 bg-ink/15" />
        ou com e-mail
        <span className="h-px flex-1 bg-ink/15" />
      </div>
    </div>
  )
}

function LoginForm({ email, setEmail, onForgot }) {
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState({})
  const [failure, setFailure] = useState(null)
  const [busy, setBusy] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    const next = {}
    if (!EMAIL_PATTERN.test(email.trim())) next.email = 'Digite um e-mail válido.'
    if (!password) next.password = 'Digite sua senha.'
    setErrors(next)
    setFailure(null)
    if (Object.keys(next).length) return
    setBusy(true)
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    setBusy(false)
    if (error) setFailure(error)
    // Com sucesso, o App troca para o site sozinho (onAuthStateChange).
  }

  const notConfirmed = failure && /not.?confirmed/i.test(`${failure.code} ${failure.message}`)

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <Field id="login-email" label="E-mail" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} />
      <div>
        <PasswordField id="login-password" label="Senha" autoComplete="current-password" value={password} onChange={setPassword} error={errors.password} />
        <button type="button" className="btn-ghost -ml-4 mt-1" onClick={onForgot}>
          Esqueci minha senha
        </button>
      </div>
      <FormError message={failure && friendlyError(failure)} />
      {notConfirmed && <ResendButton email={email.trim()} />}
      <button className="btn-primary w-full" disabled={busy}>
        {busy ? 'Entrando…' : 'Entrar'}
      </button>
    </form>
  )
}

function SignupForm({ email, setEmail, onSent }) {
  const [name, setName] = useState('')
  const [photo, setPhoto] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState({})
  const [failure, setFailure] = useState('')
  const [busy, setBusy] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    const next = checkNewPassword(password, confirm)
    if (!name.trim()) next.name = 'Digite como quer ser chamado(a).'
    if (!EMAIL_PATTERN.test(email.trim())) next.email = 'Digite um e-mail válido.'
    setErrors(next)
    setFailure('')
    if (Object.keys(next).length) return

    setBusy(true)
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      // O nome vai junto na conta: aparece na saudação mesmo se ela for confirmada em outro aparelho.
      options: { emailRedirectTo: window.location.origin, data: { name: name.trim() } },
    })
    setBusy(false)
    if (error) return setFailure(friendlyError(error))
    // Com a confirmação de e-mail ligada, um e-mail já cadastrado volta sem identidades.
    if (data.user && data.user.identities?.length === 0) return setFailure('Este e-mail já tem conta. Use a opção Entrar.')

    const profile = useProfileStore.getState()
    profile.setName(name.trim())
    if (photo) profile.setPhoto(photo)
    if (!data.session) onSent()
    // Com sessão, o App troca para o site sozinho e envia nome e foto para a conta.
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <AvatarPicker photo={photo} name={name} onChange={setPhoto} />
      <Field id="signup-name" label="Como quer ser chamado(a)?" autoComplete="given-name" maxLength={LIMITS.name} value={name} onChange={(e) => setName(e.target.value)} error={errors.name} />
      <Field id="signup-email" label="E-mail" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} />
      <PasswordField id="signup-password" label="Senha" autoComplete="new-password" value={password} onChange={setPassword} error={errors.password} hint={`Pelo menos ${MIN_PASSWORD} caracteres, com letras e números.`} />
      <PasswordField id="signup-confirm" label="Repita a senha" autoComplete="new-password" value={confirm} onChange={setConfirm} error={errors.confirm} />
      <FormError message={failure} />
      <button className="btn-primary w-full" disabled={busy}>
        {busy ? 'Criando conta…' : 'Criar conta'}
      </button>
      <p className="text-center text-sm text-muted">Se você já usava o site neste aparelho, seus dados vão junto para a conta.</p>
    </form>
  )
}

function ForgotForm({ email, setEmail, onSent }) {
  const [error, setError] = useState('')
  const [failure, setFailure] = useState('')
  const [busy, setBusy] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!EMAIL_PATTERN.test(email.trim())) return setError('Digite um e-mail válido.')
    setError('')
    setBusy(true)
    const { error: failed } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: window.location.origin })
    setBusy(false)
    if (failed) setFailure(friendlyError(failed))
    else onSent()
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <Field id="forgot-email" label="E-mail da conta" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={error} />
      <FormError message={failure} />
      <button className="btn-primary w-full" disabled={busy}>
        {busy ? 'Enviando…' : 'Enviar link'}
      </button>
    </form>
  )
}

/** Nova senha: aberta pelo link de recuperação (e reaproveitada na aba Conta). */
export function NewPasswordForm({ onDone, submitLabel = 'Salvar nova senha' }) {
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState({})
  const [failure, setFailure] = useState('')
  const [busy, setBusy] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    const next = checkNewPassword(password, confirm)
    setErrors(next)
    setFailure('')
    if (Object.keys(next).length) return
    setBusy(true)
    const { error } = await supabase.auth.updateUser({ password })
    setBusy(false)
    if (error) return setFailure(friendlyError(error))
    setPassword('')
    setConfirm('')
    toast('Senha alterada')
    onDone?.()
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <PasswordField id="new-password" label="Nova senha" autoComplete="new-password" value={password} onChange={setPassword} error={errors.password} hint={`Pelo menos ${MIN_PASSWORD} caracteres, com letras e números.`} />
      <PasswordField id="new-password-confirm" label="Repita a nova senha" autoComplete="new-password" value={confirm} onChange={setConfirm} error={errors.confirm} />
      <FormError message={failure} />
      <button className="btn-primary w-full" disabled={busy}>
        {busy ? 'Salvando…' : submitLabel}
      </button>
    </form>
  )
}

/** Tela enquanto o Supabase confere se já existe uma sessão salva. */
export function LoadingScreen() {
  return (
    <div className="grid min-h-dvh place-items-center" role="status">
      <Brand withName={false} className="animate-pulse" />
      <span className="sr-only">Carregando…</span>
    </div>
  )
}

const TEXT = {
  login: { title: 'Entrar', subtitle: 'Que bom te ver de novo. Entre para ver seus dados.' },
  signup: { title: 'Criar conta', subtitle: 'Leva um minuto. Seus dados ficam guardados na sua conta e você acessa de qualquer aparelho.' },
  forgot: { title: 'Recuperar senha', subtitle: 'Digite o e-mail da sua conta. Vamos enviar um link para você criar uma senha nova.' },
  sent: { title: 'Confirme seu e-mail', subtitle: '' },
  'reset-sent': { title: 'Veja seu e-mail', subtitle: '' },
  recovery: { title: 'Crie uma senha nova', subtitle: 'Você abriu o link de recuperação. Escolha a nova senha da sua conta.' },
}

/**
 * Entrada do site: entrar, criar conta (com nome e foto), recuperar senha
 * e definir a senha nova quando a pessoa chega pelo link do e-mail.
 */
export default function AuthScreen({ recovery = false }) {
  const [mode, setMode] = useState(recovery ? 'recovery' : 'login')
  const [email, setEmail] = useState('')
  const titleRef = useRef(null)
  const firstRender = useRef(true)
  const [google, setGoogle] = useState(false)

  // O botão do Google só aparece se ele estiver ligado no painel do Supabase.
  useEffect(() => {
    let active = true
    fetchAuthProviders().then((providers) => active && setGoogle(Boolean(providers.google)))
    return () => {
      active = false
    }
  }, [])

  // Ao trocar de etapa, o foco vai para o título (leitores de tela anunciam a nova etapa).
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    titleRef.current?.focus()
  }, [mode])

  useEffect(() => {
    document.title = `${TEXT[mode].title} · Vida Financeira`
  }, [mode])

  const finishRecovery = () => useAuthStore.setState({ recovery: false })
  const { title, subtitle } = TEXT[mode]
  const showTabs = mode === 'login' || mode === 'signup'

  return (
    <div className="flex min-h-dvh flex-col px-4 pb-8 pt-[calc(1rem+env(safe-area-inset-top))] sm:pt-8">
      <header className="mx-auto flex w-full max-w-md items-center justify-between">
        <Brand />
        <ThemeToggle />
      </header>

      <main id="conteudo" className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-6">
        <section className="card enter space-y-5" aria-labelledby="auth-title">
          {showTabs && (
            <div className="segmented grid w-full grid-cols-2" role="group" aria-label="Entrar ou criar conta">
              <SlidingPill />
              <button type="button" aria-pressed={mode === 'login'} onClick={() => setMode('login')}>
                Entrar
              </button>
              <button type="button" aria-pressed={mode === 'signup'} onClick={() => setMode('signup')}>
                Criar conta
              </button>
            </div>
          )}

          <header>
            <h1 id="auth-title" ref={titleRef} tabIndex={-1} className="text-[28px] font-semibold leading-tight outline-none sm:text-[32px]">
              {title}
            </h1>
            {subtitle && <p className="mt-2 text-base text-muted">{subtitle}</p>}
          </header>

          {google && showTabs && <GoogleButton />}
          {mode === 'login' && <LoginForm email={email} setEmail={setEmail} onForgot={() => setMode('forgot')} />}
          {mode === 'signup' && <SignupForm email={email} setEmail={setEmail} onSent={() => setMode('sent')} />}
          {mode === 'forgot' && (
            <>
              <ForgotForm email={email} setEmail={setEmail} onSent={() => setMode('reset-sent')} />
              <button type="button" className="btn-ghost w-full" onClick={() => setMode('login')}>
                Voltar para o login
              </button>
            </>
          )}

          {(mode === 'sent' || mode === 'reset-sent') && (
            <div className="space-y-4">
              <div className="flex items-start gap-3 rounded-3xl bg-ink/[.06] p-4">
                <MailCheck size={24} className="mt-0.5 shrink-0" aria-hidden="true" />
                <p className="text-base">
                  {mode === 'sent' ? 'Enviamos um link de confirmação para ' : 'Se existir uma conta com este e-mail, enviamos um link para '}
                  <strong className="break-all font-semibold">{email.trim()}</strong>.{' '}
                  {mode === 'sent' ? 'Toque no link para ativar sua conta.' : 'Toque no link para criar a senha nova.'} Se não aparecer, veja a caixa de spam.
                </p>
              </div>
              {mode === 'sent' && <ResendButton email={email.trim()} />}
              <button type="button" className="btn-primary w-full" onClick={() => setMode('login')}>
                {mode === 'sent' ? 'Já confirmei, quero entrar' : 'Voltar para o login'}
              </button>
            </div>
          )}

          {mode === 'recovery' && (
            <>
              <NewPasswordForm onDone={finishRecovery} />
              <button type="button" className="btn-ghost w-full" onClick={finishRecovery}>
                Fazer isso depois
              </button>
            </>
          )}
        </section>

        <p className="mt-6 text-center text-sm text-muted">Só você vê seus dados. A senha é guardada com criptografia pelo Supabase.</p>
      </main>
    </div>
  )
}
