import { useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { AdopterGate, OrganizationGate } from '../components/Gates'
import { EmptyState } from '../components/EmptyState'
import { Loading } from '../components/Loading'
import { PanelShell, StatusPill } from '../components/PanelShell'
import { chatOpenStatuses, formatDateTime, interestStatusLabel, visitStatusLabel } from '../lib/labels'
import { errorMessage, useLoad } from '../lib/useLoad'
import { getMessages, getMyConversations, getVisits, markMessagesRead, proposeVisit, sendMessage, subscribeToMessages, updateVisitStatus } from '../services/messaging'
import type { ChatMessage, ConversationSummary, InterestStatus, Visit } from '../types'

type Kind = 'adopter' | 'organization'
const basePath = (kind: Kind) => (kind === 'adopter' ? '/painel/conversas' : '/ong/painel/conversas')

export function ConversationsPage({ kind, conversationId }: { kind: Kind; conversationId?: string }) {
  return kind === 'adopter'
    ? <AdopterGate>{({ profile }) => <Content kind={kind} profileId={profile.id} conversationId={conversationId}/>}</AdopterGate>
    : <OrganizationGate>{({ profile }) => <Content kind={kind} profileId={profile.id} conversationId={conversationId}/>}</OrganizationGate>
}

function Content({ kind, profileId, conversationId }: { kind: Kind; profileId: string; conversationId?: string }) {
  const { data, loading, error, reload } = useLoad(getMyConversations, [])
  const conversations = data ?? []
  const selected = conversationId ? conversations.find(c => c.conversation_id === conversationId) : undefined

  return <PanelShell kind={kind}>
    {loading && !data ? <Loading/> : error ? <div className="notice error">{error}</div>
      : conversationId
        ? (selected
          ? <ChatView key={selected.conversation_id} kind={kind} profileId={profileId} conversation={selected} onChanged={reload}/>
          : <EmptyState>Conversa não encontrada.<br/><a className="text-link" href={basePath(kind)}>Voltar para as conversas</a></EmptyState>)
        : <ConversationList kind={kind} conversations={conversations}/>}
  </PanelShell>
}

function ConversationList({ kind, conversations }: { kind: Kind; conversations: ConversationSummary[] }) {
  return <>
    <p className="eyebrow">CONVERSAS</p>
    <h1>Mensagens</h1>
    <p className="intro">{kind === 'adopter' ? 'A conversa com a ONG começa quando ela aceita o seu pedido de adoção.' : 'Para iniciar uma conversa, vá em Interessados e clique em "Iniciar conversa".'}</p>
    {!conversations.length
      ? <div className="empty panel-empty"><p>Você ainda não tem conversas.</p><a className="button" href={kind === 'adopter' ? '/painel' : '/ong/painel/interessados'}>{kind === 'adopter' ? 'Ver meus interesses' : 'Ver interessados'}</a></div>
      : <div className="pa-list">{conversations.map(c => <a className="pa-item pa-link" key={c.conversation_id} href={`${basePath(kind)}/${c.conversation_id}`}>
          <div className="pa-item-body">
            <div className="pa-item-head">
              <h3>{c.other_name} <small>sobre</small> {c.animal_name}</h3>
              <span>{c.unread_count > 0 && <span className="pa-badge">{c.unread_count}</span>} <StatusPill tone={c.interest_status}>{interestStatusLabel[c.interest_status]}</StatusPill></span>
            </div>
            <p className="pa-meta">{formatDateTime(c.last_message_at)}</p>
            <p className="pa-preview-text">{c.last_message ?? 'Nenhuma mensagem ainda. Diga olá!'}</p>
          </div>
        </a>)}</div>}
  </>
}

function ChatView({ kind, profileId, conversation, onChanged }: { kind: Kind; profileId: string; conversation: ConversationSummary; onChanged: () => void }) {
  const id = conversation.conversation_id
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const canWrite = chatOpenStatuses.includes(conversation.interest_status)

  const merge = useCallback((incoming: ChatMessage[]) => setMessages(previous => {
    const byId = new Map(previous.map(m => [m.id, m]))
    incoming.forEach(m => byId.set(m.id, { ...byId.get(m.id), ...m }))
    return [...byId.values()].sort((a, b) => a.created_at.localeCompare(b.created_at))
  }), [])

  // carrega, escuta em tempo real e, por segurança, consulta de novo a cada 8 s
  useEffect(() => {
    let alive = true
    getMessages(id).then(list => { if (alive) { merge(list); setLoading(false) } }).catch(err => { if (alive) { setError(errorMessage(err)); setLoading(false) } })
    const unsubscribe = subscribeToMessages(id, message => { if (alive) merge([message]) })
    const timer = window.setInterval(() => { getMessages(id).then(list => { if (alive) merge(list) }).catch(() => undefined) }, 8000)
    return () => { alive = false; unsubscribe(); window.clearInterval(timer) }
  }, [id, merge])

  // marca como lidas as mensagens do outro lado
  useEffect(() => {
    if (!messages.some(m => m.sender_id !== profileId && !m.read_at)) return
    markMessagesRead(id, profileId)
      .then(() => setMessages(previous => previous.map(m => (m.sender_id !== profileId && !m.read_at ? { ...m, read_at: new Date().toISOString() } : m))))
      .catch(() => undefined)
  }, [messages, id, profileId])

  useEffect(() => { if (box.current) box.current.scrollTop = box.current.scrollHeight }, [messages.length])

  async function submit(event?: FormEvent) {
    event?.preventDefault()
    const content = text.trim()
    if (!content || sending) return
    setSending(true); setError('')
    try { merge([await sendMessage(id, profileId, content)]); setText('') }
    catch (err) { setError(errorMessage(err)) }
    finally { setSending(false) }
  }
  function onKey(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); void submit() }
  }

  return <>
    <a className="text-link" href={basePath(kind)}>← Todas as conversas</a>
    <div className="pa-section-head" style={{ marginTop: 10 }}>
      <div><p className="eyebrow">CONVERSA</p><h1>{conversation.other_name}</h1><p className="pa-meta">Sobre <a href={`/animais/${conversation.animal_id}`}>{conversation.animal_name}</a></p></div>
      <StatusPill tone={conversation.interest_status}>{interestStatusLabel[conversation.interest_status]}</StatusPill>
    </div>

    <VisitsPanel interestId={conversation.interest_id} profileId={profileId} kind={kind} interestStatus={conversation.interest_status} onChanged={onChanged}/>

    <div className="pa-chat">
      <div className="pa-messages" ref={box} aria-live="polite">
        {loading ? <Loading/> : !messages.length ? <p className="pa-empty-chat">Nenhuma mensagem ainda. Comece a conversa!</p>
          : messages.map(m => <div key={m.id} className={`pa-msg ${m.sender_id === profileId ? 'mine' : ''}`}>
              <p>{m.content}</p>
              <small>{formatDateTime(m.created_at)}{m.sender_id === profileId && m.read_at ? ' · lida' : ''}</small>
            </div>)}
      </div>
      {canWrite
        ? <form className="pa-composer" onSubmit={submit}>
            <textarea value={text} onChange={e => setText(e.target.value)} onKeyDown={onKey} rows={2} maxLength={2000} placeholder="Escreva sua mensagem (Enter envia, Shift+Enter quebra linha)"/>
            <button className="button" disabled={sending || !text.trim()}>{sending ? 'Enviando...' : 'Enviar'}</button>
          </form>
        : <p className="notice">Este pedido foi encerrado, então a conversa não aceita novas mensagens.</p>}
      {error && <p className="notice error">{error}</p>}
    </div>
  </>
}

function VisitsPanel({ interestId, profileId, kind, interestStatus, onChanged }: { interestId: string; profileId: string; kind: Kind; interestStatus: InterestStatus; onChanged: () => void }) {
  const { data, loading, error, reload } = useLoad(() => getVisits(interestId), [interestId])
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState('')
  const canPropose = interestStatus === 'in_conversation' || interestStatus === 'visit_scheduled'
  const visits = data ?? []
  const minValue = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16)

  async function propose(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const values = new FormData(form)
    const when = new Date(String(values.get('when')))
    if (Number.isNaN(when.getTime()) || when <= new Date()) return setMessage('Escolha uma data e hora no futuro.')
    setBusy('new'); setMessage('')
    try { await proposeVisit(interestId, profileId, when.toISOString(), String(values.get('note') ?? '')); form.reset(); reload(); onChanged() }
    catch (err) { setMessage(errorMessage(err)) } finally { setBusy('') }
  }

  async function change(visit: Visit, status: 'confirmed' | 'cancelled' | 'completed') {
    setBusy(visit.id); setMessage('')
    try { await updateVisitStatus(visit.id, status); reload(); onChanged() }
    catch (err) { setMessage(errorMessage(err)) } finally { setBusy('') }
  }

  return <section className="pa-card pa-visits">
    <h2>Visitas</h2>
    {loading && !data ? <Loading/> : error ? <p className="notice error">{error}</p> : !visits.length ? <p className="pa-meta">Nenhuma visita combinada ainda.</p>
      : <ul className="pa-visit-list">{visits.map(v => {
          const mine = v.proposed_by === profileId
          return <li key={v.id}>
            <div><strong>{formatDateTime(v.scheduled_at)}</strong><StatusPill tone={v.status}>{visitStatusLabel[v.status]}</StatusPill></div>
            {v.note && <p className="pa-meta">{v.note}</p>}
            <p className="pa-meta">{mine ? 'Proposta por você' : 'Proposta pela outra parte'}</p>
            <div className="pa-actions">
              {v.status === 'proposed' && !mine && <button className="button small" disabled={busy === v.id} onClick={() => change(v, 'confirmed')}>Confirmar</button>}
              {v.status === 'proposed' && <button className="button outline small pa-danger" disabled={busy === v.id} onClick={() => change(v, 'cancelled')}>{mine ? 'Cancelar proposta' : 'Recusar'}</button>}
              {v.status === 'confirmed' && kind === 'organization' && <button className="button outline small" disabled={busy === v.id} onClick={() => change(v, 'completed')}>Marcar como realizada</button>}
              {v.status === 'confirmed' && <button className="button outline small pa-danger" disabled={busy === v.id} onClick={() => change(v, 'cancelled')}>Cancelar visita</button>}
            </div>
          </li>
        })}</ul>}
    {canPropose && <form className="pa-form pa-visit-form" onSubmit={propose}>
      <h3>Propor uma visita</h3>
      <div className="pa-row">
        <label>Data e hora<input name="when" type="datetime-local" min={minValue} required/></label>
        <label>Observação (opcional)<input name="note" maxLength={200} placeholder="Ex.: na sede da ONG"/></label>
      </div>
      <button className="button small" disabled={busy === 'new'}>{busy === 'new' ? 'Enviando...' : 'Propor visita'}</button>
      <small>A outra parte precisa confirmar. Quando uma visita é confirmada, o pedido passa para "Visita agendada".</small>
    </form>}
    {message && <p className="notice error">{message}</p>}
  </section>
}
