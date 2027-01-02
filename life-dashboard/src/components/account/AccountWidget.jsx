import { Cloud, CloudAlert, CloudCheck, CloudOff, Database, Download, HardDrive, KeyRound, LogOut, Trash2, Upload, UserRound } from 'lucide-react'
import AppearanceCard from './AppearanceCard'
import { useRef, useState } from 'react'
import { downloadBackup, readBackup, restoreBackup } from '../../lib/backup'
import { clearDeviceData, deleteAccountAndClear, signOutAndClear } from '../../lib/cloudSync'
import { supabase } from '../../lib/supabase'
import { useAuthStore } from '../../store/useAuthStore'
import { useProfileStore } from '../../store/useProfileStore'
import { toast } from '../../store/useToastStore'
import { LIMITS } from '../../utils/validation'
import { NewPasswordForm } from '../auth/AuthScreen'
import AvatarPicker from '../ui/AvatarPicker'
import ConfirmDialog from '../ui/ConfirmDialog'
import Modal from '../ui/Modal'

const STATUS = {
  idle: { icon: Cloud, text: 'Conectando…' },
  saving: { icon: Cloud, text: 'Salvando…' },
  saved: { icon: CloudCheck, text: 'Tudo salvo na sua conta' },
  offline: { icon: CloudOff, text: 'Sem internet. O que você mudar fica guardado neste aparelho e vai para a sua conta quando a conexão voltar.' },
  error: { icon: CloudAlert, text: 'Não foi possível salvar agora. Suas mudanças estão guardadas neste aparelho e vamos tentar de novo sozinhos.' },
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
  // Seleciona a lista como está (referência estável) e só depois aplica o padrão.
  const providers = useAuthStore((s) => s.user?.app_metadata?.providers) ?? ['email']
  const hasPassword = providers.includes('email')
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
      {providers.includes('google') && <p className="text-base text-ink/75">Você entra com a sua conta Google.{!hasPassword && ' Se quiser, crie também uma senha para entrar com e-mail.'}</p>}

      {changing ? (
        <div className="stat space-y-4">
          <h3 className="text-base font-semibold">{hasPassword ? 'Trocar senha' : 'Criar senha'}</h3>
          <NewPasswordForm submitLabel={hasPassword ? 'Trocar senha' : 'Criar senha'} onDone={() => setChanging(false)} />
          <button type="button" className="btn-ghost w-full" onClick={() => setChanging(false)}>
            Cancelar
          </button>
        </div>
      ) : (
        <button type="button" className="btn-outline w-full" onClick={() => setChanging(true)}>
          <KeyRound size={18} aria-hidden="true" />
          {hasPassword ? 'Trocar senha' : 'Criar senha'}
        </button>
      )}

      <div className="space-y-2 border-t border-ink/10 pt-5">
        <button
          type="button"
          className="btn-outline w-full"
          disabled={leaving}
          onClick={() => {
            setLeaving(true)
            signOutAndClear().catch((error) => {
              setLeaving(false)
              toast(error.message, { duration: 6000 })
            })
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

/** Confirmação forte para apagar: a pessoa precisa digitar EXCLUIR. */
function DeleteDialog({ withAccount, onClose }) {
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const ready = typed.trim().toUpperCase() === 'EXCLUIR'

  const confirm = async () => {
    if (!withAccount) return clearDeviceData()
    setBusy(true)
    setError('')
    try {
      await deleteAccountAndClear()
    } catch (failure) {
      setError(failure.message)
      setBusy(false)
    }
  }

  return (
    <Modal title={withAccount ? 'Excluir minha conta' : 'Apagar dados deste aparelho'} onClose={onClose}>
      <div className="space-y-4">
        <p className="text-base">
          {withAccount
            ? 'Sua conta e todos os seus dados (lançamentos, contas, cartões, metas, agenda e foto) serão apagados para sempre, em todos os aparelhos. Não dá para desfazer.'
            : 'Todos os dados salvos neste navegador serão apagados. Não dá para desfazer.'}
        </p>
        <p className="rounded-2xl bg-ink/[.06] p-3 text-sm text-ink/75">Dica: antes, use “Baixar meus dados” para guardar uma cópia.</p>
        <div>
          <label className="label" htmlFor="delete-confirm">
            Digite EXCLUIR para confirmar
          </label>
          <input id="delete-confirm" className="input" autoComplete="off" value={typed} onChange={(e) => setTyped(e.target.value)} />
        </div>
        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}
        <button type="button" className="btn-danger w-full" disabled={!ready || busy} onClick={confirm}>
          <Trash2 size={18} aria-hidden="true" />
          {busy ? 'Excluindo…' : withAccount ? 'Excluir minha conta para sempre' : 'Apagar dados deste aparelho'}
        </button>
      </div>
    </Modal>
  )
}

/** Seus dados: baixar uma cópia, restaurar de um arquivo e excluir. */
function DataCard({ withAccount }) {
  const inputRef = useRef(null)
  const [pending, setPending] = useState(null) // backup lido, esperando confirmação
  const [error, setError] = useState('')
  const [deleting, setDeleting] = useState(false)

  const handleFile = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setError('')
    try {
      setPending(await readBackup(file))
    } catch (failure) {
      setError(failure.message)
    }
  }

  return (
    <section className="card space-y-5 lg:col-span-2" aria-labelledby="data-title">
      <h2 id="data-title" className="card-title">
        <span className="icon-badge">
          <Database size={20} aria-hidden="true" />
        </span>
        Seus dados
      </h2>
      <div className="grid gap-3 sm:grid-cols-3">
        <button type="button" className="btn-outline" onClick={downloadBackup}>
          <Download size={18} aria-hidden="true" />
          Baixar meus dados
        </button>
        <button type="button" className="btn-outline" onClick={() => inputRef.current.click()}>
          <Upload size={18} aria-hidden="true" />
          Restaurar de um arquivo
        </button>
        <button type="button" className="btn-danger" onClick={() => setDeleting(true)}>
          <Trash2 size={18} aria-hidden="true" />
          {withAccount ? 'Excluir minha conta' : 'Apagar dados'}
        </button>
      </div>
      <input ref={inputRef} type="file" accept=".json,application/json" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={handleFile} />
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
      <p className="text-sm text-muted">
        A cópia é um arquivo .json com tudo o que você cadastrou. Ela fica só com você: guarde num lugar seguro, porque mostra seus valores.
      </p>

      {pending && (
        <ConfirmDialog
          title="Restaurar dados?"
          message={`Os dados atuais serão substituídos pelos do arquivo de ${new Date(pending.exportedAt).toLocaleDateString('pt-BR')}.`}
          actions={[
            {
              label: 'Restaurar',
              tone: 'primary',
              onClick: () => {
                restoreBackup(pending)
                toast('Dados restaurados')
              },
            },
          ]}
          onClose={() => setPending(null)}
        />
      )}
      {deleting && <DeleteDialog withAccount={withAccount} onClose={() => setDeleting(false)} />}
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
      <AppearanceCard />
      <DataCard withAccount={Boolean(supabase && user)} />
    </div>
  )
}
