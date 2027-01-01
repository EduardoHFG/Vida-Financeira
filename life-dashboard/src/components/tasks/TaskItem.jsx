import { m } from 'motion/react'
import { Flame, History, MessageSquarePlus, MessageSquareText, Pencil, Repeat, Trash2 } from 'lucide-react'
import { PRIORITIES } from '../../constants'
import { formatDateBR } from '../../utils/dates'
import { describeSchedule, getRecurrence, getStartISO, lastNoteBefore, noteOn } from '../../utils/habits'
import Checkbox from '../ui/Checkbox'
import { itemMotion } from '../ui/motion'

/**
 * Uma linha da lista de tarefas (entra e sai com animação).
 *
 * Props:
 * - task:     objeto da tarefa
 * - day:      dia que está aberto na tela
 * - done:     está concluída nesse dia?
 * - locked:   hábito de um dia futuro (ainda não pode ser marcado)
 * - streak:   dias seguidos cumprindo o hábito (0 para tarefas de uma vez)
 * - onToggle(id), onEdit(task), onDelete(task), onComment(task)
 */
export default function TaskItem({ task, day, done, locked, streak, onToggle, onEdit, onDelete, onComment }) {
  const priority = PRIORITIES.find((p) => p.value === task.priority)
  const isHabit = getRecurrence(task) !== 'once'
  const carried = !isHabit && !done && getStartISO(task) < day
  const note = noteOn(task, day)
  // Sem comentário no dia, um hábito mostra o da última vez (ex.: quanto pegou no último treino).
  const last = !note && isHabit ? lastNoteBefore(task, day) : null

  return (
    <m.li {...itemMotion} className="list-row group flex items-start gap-1.5 py-1 pl-0.5 pr-2">
      <Checkbox checked={done} disabled={locked} onChange={() => onToggle(task.id)} label={`Concluir "${task.title}"`} title={locked ? 'Este dia ainda não chegou' : undefined} />

      <div className="min-w-0 flex-1 py-2.5">
        {/* Sem espaço para tudo na mesma linha (celular), a etiqueta e os botões descem e o texto usa a largura toda. */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <div className="min-w-0 grow-[999] basis-56">
            {/* O risco "corre" sobre o texto quando a tarefa é concluída (classe .strike). */}
            <span className="strike text-base font-medium" data-done={done}>
              {task.title}
            </span>
            {task.details && <p className="mt-0.5 text-sm font-medium text-ink/75">{task.details}</p>}
            {isHabit && (
              <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm text-muted">
                <span className="inline-flex min-w-0 items-center gap-1">
                  <Repeat size={14} className="shrink-0" aria-hidden="true" />
                  {describeSchedule(task)}
                </span>
                {streak > 1 && (
                  <span className="inline-flex items-center gap-1 whitespace-nowrap font-medium text-warn">
                    <Flame size={14} className="shrink-0" aria-hidden="true" />
                    {streak} dias seguidos
                  </span>
                )}
              </p>
            )}
            {carried && <p className="mt-0.5 text-sm font-medium text-warn">Pendente desde {formatDateBR(getStartISO(task))}</p>}
          </div>

          <div className="flex min-w-0 grow items-center gap-2">
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-muted">
              <span className={`badge ${priority?.badge ?? ''}`}>{priority?.label}</span>
              <span>{task.category}</span>
            </div>

            <div className="-mr-1.5 flex shrink-0 items-center">
              <button
                onClick={() => onComment(task)}
                className={`icon-btn h-10 w-10 ${note ? 'text-ink' : 'text-muted'}`}
                aria-label={note ? `Editar comentário de "${task.title}"` : `Comentar "${task.title}"`}
                title={note ? 'Editar comentário' : 'Comentar'}
              >
                {note ? <MessageSquareText size={16} aria-hidden="true" /> : <MessageSquarePlus size={16} aria-hidden="true" />}
              </button>
              <button onClick={() => onEdit(task)} className="edit-btn h-10 w-10" aria-label={`Editar "${task.title}"`} title="Editar">
                <Pencil size={16} aria-hidden="true" />
              </button>
              <button
                onClick={() => onDelete(task)}
                className="delete-btn h-10 w-10"
                aria-label={`Excluir "${task.title}"`}
                title={isHabit ? 'Excluir o hábito (apaga todo o histórico)' : 'Excluir'}
              >
                <Trash2 size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {note && (
          <button
            type="button"
            onClick={() => onComment(task)}
            className="enter mt-1.5 flex w-full items-start gap-2 rounded-2xl bg-ink/[.06] px-3 py-2 text-left text-sm text-ink/90 transition hover:bg-ink/10"
            aria-label={`Comentário de ${formatDateBR(day)}: ${note}. Toque para editar.`}
          >
            <MessageSquareText size={15} className="mt-0.5 shrink-0 text-muted" aria-hidden="true" />
            <span className="min-w-0 whitespace-pre-line">{note}</span>
          </button>
        )}
        {last && (
          <p className="mt-1 flex items-start gap-1.5 text-sm text-muted">
            <History size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span className="min-w-0">
              Última vez ({formatDateBR(last.date).slice(0, 5)}): {last.text}
            </span>
          </p>
        )}
      </div>
    </m.li>
  )
}
