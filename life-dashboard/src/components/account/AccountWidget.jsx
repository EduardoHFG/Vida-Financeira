import { Cloud, CloudAlert, CloudCheck, HardDrive, KeyRound, LogOut, UserRound } from 'lucide-react'
import { useState } from 'react'
import { signOutAndClear } from '../../lib/cloudSync'
import { supabase } from '../../lib/supabase'
import { useAuthStore } from '../../store/useAuthStore'
import { useProfileStore } from '../../store/useProfileStore'
import { toast } from '../../store/useToastStore'
import { LIMITS } from '../../utils/validation'
import { NewPasswordForm } from '../auth/AuthScreen'
import AvatarPicker from '../ui/AvatarPicker'

const STATUS = {
  idle: { icon: Cloud, text: 'Conectando…' },
  saving: { icon: Cloud, text: 'Salvando…' },
  saved: { icon: CloudCheck, text: 'Tudo salvo na sua conta' },
  error: { icon: CloudAlert, text: 'Não foi possível salvar agora. Vamos tentar de novo quando você voltar para esta aba.' },
}

/** Foto e nome: aparecem na saudação e no avatar do topo. */
function ProfileCard({ email }) {
  const name = useProfileStore((s) => s.name)
  const photo = useProfileStore((s) => s.photo)
  const setName = useProfileStore((s) => s.setName)
  const setPhoto = useProfileStore((s) => s.setPhoto)
  const [draft, setDraft] = useState(name)

  const changePhoto = (next) => {
    setPhoto(next)
    toast(next ? 'Foto salva' : 'Foto removida')
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    setName(draft.trim())
    toast('Nome salvo')
  }

  return (
    <section className="card space-y-5" aria-labelledby="profile-title">
      <h2 id="profile-title" className="card-title">
        <span className="icon-badge">
          <UserRound size={20} aria-hidden="true" />
        </span>
        Perfil
      </h2>

      <AvatarPicker photo={photo} name={name || email} onChange={changePhoto} />

      <form onSubmit={handleSubmit} className="space-y-2">
        <label className="label" htmlFor="profile-name">
          Como quer ser chamado(a)?
        </label>
        <div className="flex gap-2">
          <input id="profile-name" className="input" placeholder="Seu nome" maxLength={LIMITS.name} value={draft} onChange={(e) => setDraft(e.target.value)} autoComplete="given-name" />
          <button type="submit" className="btn-outline shrink-0" disabled={draft.trim() === name}>
            Salvar
          </button>
        </div>
      </form>

      {email && (
        <div className="stat">
          <p className="stat-label">E-mail da conta</p>
          <p className="mt-1 break-all text-base font-semibold">{email}</p>
        </div>
      )}
    </section>
  )
}

/** Sincronização, troca de senha e saída. */
function SecurityCard() {
  const syncStatus = useAuthStore((s) => s.syncStatus)
  const [changing, setChanging] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const status = STATUS[syncStatus]
  const StatusIcon = status.icon

  return (
    <section className="card space-y-5" aria-labelledby="account-title">
      <h2 id="account-title" className="card-title">
        <span className="icon-badge">
          <KeyRound size={20} aria-hidden="true" />
        </span>
        Conta e segurança
      </h2>

      <p className={`flex items-start gap-2 text-base ${syncStatus === 'error' ? 'text-loss' : 'text-ink/75'}`} role="status">
        <StatusIcon size={20} className="mt-0.5 shrink-0" aria-hidden="true" />
        {status.text}
      </p>

      {changing ? (
        <div className="stat space-y-4">
          <h3 className="text-base font-semibold">Trocar senha</h3>
          <NewPasswordForm submitLabel="Trocar senha" onDone={() => setChanging(false)} />
          <button type="button" className="btn-ghost w-full" onClick={() => setChanging(false)}>
            Cancelar
          </button>
        </div>
      ) : (
        <button type="button" className="btn-outline w-full" onClick={() => setChanging(true)}>
          <KeyRound size={18} aria-hidden="true" />
          Trocar senha
        </button>
      )}

      <div className="space-y-2 border-t border-ink/10 pt-5">
        <button
          type="button"
          className="btn-danger w-full"
          disabled={leaving}
          onClick={() => {
            setLeaving(true)
            signOutAndClear()
          }}
        >
          <LogOut size={18} aria-hidden="true" />
          {leaving ? 'Saindo…' : 'Sair da conta'}
        </button>
        <p className="text-sm text-muted">Ao sair, os dados são apagados deste aparelho e continuam guardados na sua conta.</p>
      </div>
    </section>
  )
}

/** Sem a conta online ativada no site: tudo fica só neste navegador. */
function LocalCard() {
  return (
    <section className="card space-y-4" aria-labelledby="local-title">
      <h2 id="local-title" className="card-title">
        <span className="icon-badge">
          <HardDrive size={20} aria-hidden="true" />
        </span>
        Dados neste aparelho
      </h2>
      <p className="text-base text-ink/75">
        A conta online ainda não foi ativada neste site, então seus dados ficam salvos só neste navegador. Quando ela for ativada, você cria sua conta e eles vão junto.
      </p>
    </section>
  )
}

/** Aba Conta: perfil (foto e nome) e, com conta online, segurança e sincronização. */
export default function AccountWidget() {
  const user = useAuthStore((s) => s.user)

  return (
    <div className="grid items-start gap-5 sm:gap-6 lg:grid-cols-2">
      <ProfileCard email={user?.email ?? ''} />
      {supabase && user ? <SecurityCard /> : <LocalCard />}
    </div>
  )
}
