import { UserRound } from 'lucide-react'
import { useAuthStore } from '../../store/useAuthStore'
import { useProfileStore } from '../../store/useProfileStore'

/**
 * Foto de perfil redonda. Sem foto, mostra a inicial do nome (ou do e-mail).
 * O tamanho vem de `className` (ex.: "h-10 w-10 text-base"). É decorativa:
 * quem a usa dentro de um link ou botão dá o nome acessível.
 */
export default function Avatar({ photo, name = '', email = '', className = 'h-10 w-10 text-base' }) {
  const initial = (name.trim() || email).charAt(0).toUpperCase()
  return (
    <span
      className={`grid shrink-0 place-items-center overflow-hidden rounded-full bg-ink/10 font-semibold text-ink ${className}`}
      style={{ boxShadow: 'inset 0 0 16px var(--glow)' }}
      aria-hidden="true"
    >
      {photo ? <img src={photo} alt="" className="h-full w-full object-cover" draggable="false" /> : initial || <UserRound className="h-1/2 w-1/2" strokeWidth={1.75} />}
    </span>
  )
}

/** Avatar da pessoa logada (foto e nome do perfil). */
export function ProfileAvatar({ className }) {
  const name = useProfileStore((s) => s.name)
  const photo = useProfileStore((s) => s.photo)
  const email = useAuthStore((s) => s.user?.email ?? '')
  return <Avatar photo={photo} name={name} email={email} className={className} />
}
