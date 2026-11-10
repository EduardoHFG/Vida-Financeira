import { toast } from '../store/useToastStore'

/**
 * Exclui itens de uma ou mais stores e mostra um aviso com "Desfazer".
 * Ao desfazer, cada item volta para a posição em que estava.
 *
 * steps: [{ store, field, match }]  ex.: { store: useTaskStore, field: 'tasks', match: (t) => t.id === id }
 * onUndo: função extra para desfazer efeitos colaterais (opcional).
 */
export function removeWithUndo(message, steps, { onUndo } = {}) {
  const snapshots = steps.map(({ store, field, match }) => {
    const list = store.getState()[field]
    const removed = []
    list.forEach((item, index) => {
      if (match(item)) removed.push({ item, index })
    })
    store.setState({ [field]: list.filter((item) => !match(item)) })
    return { store, field, removed }
  })

  toast(message, {
    action: {
      label: 'Desfazer',
      onClick: () => {
        for (const { store, field, removed } of snapshots) {
          const list = [...store.getState()[field]]
          for (const { item, index } of removed) {
            if (!list.some((existing) => existing.id === item.id)) list.splice(Math.min(index, list.length), 0, item)
          }
          store.setState({ [field]: list })
        }
        onUndo?.()
      },
    },
  })
}
