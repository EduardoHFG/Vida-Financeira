import Modal from './Modal'

/**
 * Confirmação clara para ações que não têm volta (substitui o confirm() do navegador).
 * actions: [{ label, onClick, tone: 'danger' | 'primary' | 'default' }]
 */
export default function ConfirmDialog({ title, message, actions, onClose }) {
  const style = { danger: 'btn-danger', primary: 'btn-primary', default: 'btn-outline' }

  return (
    <Modal title={title} onClose={onClose}>
      <p className="whitespace-pre-line text-base text-ink/75">{message}</p>
      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button className="btn-ghost" onClick={onClose}>Cancelar</button>
        {actions.map((action) => (
          <button
            key={action.label}
            className={style[action.tone ?? 'default']}
            onClick={() => {
              action.onClick()
              onClose()
            }}
          >
            {action.label}
          </button>
        ))}
      </div>
    </Modal>
  )
}
