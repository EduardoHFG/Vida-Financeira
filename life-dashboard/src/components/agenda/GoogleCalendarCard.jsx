import { CalendarArrowDown, CalendarArrowUp, CalendarSync, Copy, RefreshCw, Unlink } from 'lucide-react'
import { useState } from 'react'
import { refreshGoogleEvents, useGoogleEvents } from '../../hooks/useGoogleEvents'
import { supabase } from '../../lib/supabase'
import { useAgendaStore } from '../../store/useAgendaStore'
import { useAuthStore } from '../../store/useAuthStore'
import { toast } from '../../store/useToastStore'
import { isGoogleIcsUrl } from '../../utils/ics'

const timeOf = (ms) => new Date(ms).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })

/** Passo a passo dentro de um "ver como fazer" que abre e fecha. */
function Steps({ title, steps }) {
  return (
    <details className="text-sm text-ink/75">
      <summary className="cursor-pointer font-medium text-ink">{title}</summary>
      <ol className="mt-2 list-decimal space-y-1 pl-5">
        {steps.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>
    </details>
  )
}

/** Trazer o Google Agenda para cá. */
function ImportGoogle() {
  const url = useAgendaStore((s) => s.googleIcs)
  const setGoogleIcs = useAgendaStore((s) => s.setGoogleIcs)
  const { events, status, error, at } = useGoogleEvents()
  const [draft, setDraft] = useState('')
  const [formError, setFormError] = useState('')

  const connect = (event) => {
    event.preventDefault()
    const value = draft.trim()
    if (!isGoogleIcsUrl(value)) {
      setFormError('Esse não é o endereço iCal do Google Agenda. Ele começa com https://calendar.google.com/calendar/ical/ e termina com basic.ics.')
      return
    }
    setFormError('')
    setDraft('')
    setGoogleIcs(value)
    toast('Google Agenda ligado')
  }

  return (
    <div className="stat space-y-3">
      <p className="flex items-center gap-2 text-base font-semibold">
        <CalendarArrowDown size={18} aria-hidden="true" />
        Ver o Google Agenda aqui
      </p>
      {url ? (
        <>
          <p className="text-sm text-ink/75" role="status">
            {status === 'loading' && 'Buscando seus eventos no Google…'}
            {status === 'ok' && `${events.length} ${events.length === 1 ? 'evento' : 'eventos'} do Google na agenda · atualizado às ${timeOf(at)}`}
            {status === 'error' && <span className="font-medium text-loss">{error}</span>}
          </p>
          <div className="flex flex-wrap gap-2">
            <button className="btn-outline" onClick={() => refreshGoogleEvents(url)} disabled={status === 'loading'}>
              <RefreshCw size={16} aria-hidden="true" />
              Atualizar agora
            </button>
            <button
              className="btn-ghost"
              onClick={() => {
                setGoogleIcs('')
                toast('Google Agenda desligado')
              }}
            >
              <Unlink size={16} aria-hidden="true" />
              Desligar
            </button>
          </div>
          <p className="text-sm text-muted">Os eventos do Google aparecem com a marca "Google" e só podem ser alterados lá. Atualiza sozinho a cada 10 minutos.</p>
        </>
      ) : (
        <>
          <form onSubmit={connect} noValidate className="flex flex-col gap-2 sm:flex-row">
            <input
              className="input flex-1"
              placeholder="Cole o endereço secreto em formato iCal"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              aria-label="Endereço secreto do Google Agenda em formato iCal"
              aria-invalid={Boolean(formError) || undefined}
              autoComplete="off"
              spellCheck={false}
            />
            <button type="submit" className="btn-primary">
              Ligar
            </button>
          </form>
          {formError && <p className="field-error">{formError}</p>}
          <Steps
            title="Onde acho esse endereço?"
            steps={[
              'No computador, abra calendar.google.com.',
              'Clique na engrenagem (canto de cima) e em Configurações.',
              'Na esquerda, em "Configurações das minhas agendas", clique na sua agenda.',
              'Role até "Endereço secreto no formato iCal" e copie.',
              'Cole aqui e toque em Ligar.',
            ]}
          />
          <p className="text-sm text-muted">Esse endereço é secreto: quem tiver ele vê sua agenda. Ele fica só na sua conta.</p>
        </>
      )}
    </div>
  )
}

/** Mandar a agenda do site para o Google. */
function ExportToGoogle({ userId }) {
  const feedToken = useAgendaStore((s) => s.feedToken)
  const { newFeedToken, clearFeedToken } = useAgendaStore.getState()
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
  const link = feedToken ? `${location.origin}/api/calendar?u=${userId}&t=${feedToken}&tz=${encodeURIComponent(tz)}` : ''

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link)
      toast('Link copiado')
    } catch {
      toast('Não deu para copiar. Selecione o link e copie.')
    }
  }

  return (
    <div className="stat space-y-3">
      <p className="flex items-center gap-2 text-base font-semibold">
        <CalendarArrowUp size={18} aria-hidden="true" />
        Ver esta agenda no Google
      </p>
      {feedToken ? (
        <>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input className="input flex-1 font-mono text-xs" readOnly value={link} onFocus={(e) => e.target.select()} aria-label="Link da sua agenda para o Google Agenda" />
            <button className="btn-primary" onClick={copy}>
              <Copy size={16} aria-hidden="true" />
              Copiar
            </button>
          </div>
          <Steps
            title="Como colocar no Google Agenda"
            steps={[
              'Copie o link acima.',
              'No computador, abra calendar.google.com.',
              'Na esquerda, ao lado de "Outras agendas", clique no + e em "Do URL".',
              'Cole o link e clique em "Adicionar agenda".',
              'Pronto: a agenda "Vida Financeira" aparece no Google e no celular.',
            ]}
          />
          <p className="text-sm text-muted">O Google atualiza esse tipo de agenda sozinho, a cada algumas horas (pode levar até um dia). O link é secreto: não compartilhe.</p>
          <div className="flex flex-wrap gap-2">
            <button
              className="btn-ghost"
              onClick={() => {
                if (confirm('Gerar um novo link? O link antigo para de funcionar e você precisa adicionar o novo no Google.')) {
                  newFeedToken()
                  toast('Novo link gerado')
                }
              }}
            >
              <RefreshCw size={16} aria-hidden="true" />
              Gerar novo link
            </button>
            <button
              className="btn-ghost"
              onClick={() => {
                if (confirm('Desligar o link? O Google para de receber sua agenda.')) {
                  clearFeedToken()
                  toast('Link desligado')
                }
              }}
            >
              <Unlink size={16} aria-hidden="true" />
              Desligar link
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="text-sm text-ink/75">Cria um link secreto da sua agenda para adicionar no Google Agenda. Seus compromissos aparecem lá, no celular e no relógio.</p>
          <button className="btn-primary self-start" onClick={newFeedToken}>
            Criar link
          </button>
        </>
      )}
    </div>
  )
}

/** Ligação com o Google Agenda, nos dois sentidos, por links (sem precisar dar acesso à conta Google). */
export default function GoogleCalendarCard() {
  const user = useAuthStore((s) => s.user)
  return (
    <section className="card space-y-4 lg:col-span-2" aria-labelledby="google-title">
      <h2 id="google-title" className="card-title">
        <span className="icon-badge">
          <CalendarSync size={20} aria-hidden="true" />
        </span>
        Google Agenda
      </h2>
      {supabase && user ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <ImportGoogle />
          <ExportToGoogle userId={user.id} />
        </div>
      ) : (
        <p className="empty">Entre na sua conta para ligar a agenda com o Google Agenda.</p>
      )}
    </section>
  )
}
