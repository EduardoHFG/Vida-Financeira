import { Camera } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { fileToAvatar } from '../../lib/image'
import Avatar from './Avatar'

/**
 * Escolher, trocar ou remover a foto de perfil.
 * No celular, o seletor do sistema oferece tirar foto ou escolher da galeria.
 *
 * Props:
 * - photo, name:      valores atuais (o nome vira a inicial quando não há foto)
 * - onChange(photo):  recebe a foto pronta (data URL) ou '' para remover
 */
export default function AvatarPicker({ photo, name, onChange }) {
  const inputRef = useRef(null)
  const inputId = useId()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const handleFile = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = '' // permite escolher o mesmo arquivo de novo
    if (!file) return
    setBusy(true)
    setError('')
    try {
      onChange(await fileToAvatar(file))
    } catch (failure) {
      setError(failure.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex items-center gap-4">
      <label htmlFor={inputId} className="relative shrink-0 cursor-pointer rounded-full transition duration-200 ease-soft active:scale-95">
        <Avatar photo={photo} name={name} className="h-20 w-20 text-3xl" />
        <span className="absolute -bottom-0.5 -right-0.5 grid h-8 w-8 place-items-center rounded-full bg-ink text-canvas shadow-md" aria-hidden="true">
          <Camera size={16} />
        </span>
        <span className="sr-only">{photo ? 'Trocar foto' : 'Adicionar foto'}</span>
      </label>
      <input ref={inputRef} id={inputId} type="file" accept="image/*" className="sr-only" tabIndex={-1} onChange={handleFile} />

      <div className="min-w-0 space-y-1.5">
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-outline min-h-10 px-4 text-sm" onClick={() => inputRef.current.click()} disabled={busy}>
            {busy ? 'Preparando…' : photo ? 'Trocar foto' : 'Adicionar foto'}
          </button>
          {photo && (
            <button type="button" className="btn-ghost min-h-10" onClick={() => onChange('')}>
              Remover
            </button>
          )}
        </div>
        {error ? (
          <p className="field-error mt-0" role="alert">
            {error}
          </p>
        ) : (
          <p className="text-sm text-muted">Opcional. JPG ou PNG.</p>
        )}
      </div>
    </div>
  )
}
