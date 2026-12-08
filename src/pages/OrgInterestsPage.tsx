import { useState } from 'react'
import { OrganizationGate } from '../components/Gates'
import { Loading } from '../components/Loading'
import { PanelShell, StatusPill } from '../components/PanelShell'
import { chatOpenStatuses, formatDate, interestStatusLabel, isActiveInterest } from '../lib/labels'
import { errorMessage, useLoad } from '../lib/useLoad'
import { getOrgInterests, updateInterestStatus } from '../services/private'
import type { InterestStatus, OrgInterest } from '../types'

type Action = { label: string; to: InterestStatus; tone?: 'danger' | 'primary'; confirm?: string }
const actionsFor: Record<InterestStatus, Action[]> = {
  pending: [
    { label: 'Iniciar conversa', to: 'in_conversation', tone: 'primary' },
    { label: 'Recusar', to: 'rejected', tone: 'danger', confirm: 'Recusar este interessado?' }
  ],
  in_conversation: [
    { label: 'Aprovar adoção', to: 'approved', tone: 'primary', confirm: 'Aprovar a adoção? O animal será marcado como adotado e os outros interessados serão recusados.' },
    { label: 'Recusar', to: 'rejected', tone: 'danger', confirm: 'Recusar este interessado?' }
  ],
  visit_scheduled: [
    { label: 'Aprovar adoção', to: 'approved', tone: 'primary', confirm: 'Aprovar a adoção? O animal será marcado como adotado e os outros interessados serão recusados.' },
    { label: 'Recusar', to: 'rejected', tone: 'danger', confirm: 'Recusar este interessado?' }
  ],
  approved: [], rejected: [], cancelled: []
}

const filters = [
  { key: 'all', label: 'Todos' },
  { key: 'pending', label: 'Aguardando' },
  { key: 'progress', label: 'Em andamento' },
  { key: 'closed', label: 'Encerrados' }
]
function matches(filter: string, i: OrgInterest) {
  if (filter === 'pending') return i.status === 'pending'
  if (filter === 'progress') return i.status === 'in_conversation' || i.status === 'visit_scheduled'
  if (filter === 'closed') return !isActiveInterest(i.status)
  return true
}

export function OrgInterestsPage() {
  return <OrganizationGate>{() => <Content/>}</OrganizationGate>
}

function Content() {
  const { data, loading, error, reload } = useLoad(getOrgInterests, [])
  const [filter, setFilter] = useState('all')
  const [busy, setBusy] = useState('')
  const [message, setMessage] = useState('')
  const interests = (data ?? []).filter(i => matches(filter, i))

  async function run(item: OrgInterest, action: Action) {
    if (action.confirm && !window.confirm(action.confirm)) return
    setBusy(item.id); setMessage('')
    try { await updateInterestStatus(item.id, action.to); reload() } catch (err) { setMessage(errorMessage(err)) } finally { setBusy('') }
  }

  return <PanelShell kind="organization">
    <p className="eyebrow">INTERESSADOS</p>
    <h1>Pedidos de adoção</h1>
    <p className="intro">Analise cada pedido e acompanhe até a adoção. Ao iniciar a conversa, vocês trocam mensagens e combinam visitas pelo próprio sistema.</p>
    <div className="pa-tabs">{filters.map(f => <button key={f.key} type="button" className={filter === f.key ? 'on' : ''} onClick={() => setFilter(f.key)}>{f.label}</button>)}</div>
    {message && <p className="notice error">{message}</p>}
    {loading ? <Loading/> : error ? <div className="notice error">{error}</div> : !interests.length
      ? <div className="empty panel-empty"><p>{data?.length ? 'Nenhum pedido neste filtro.' : 'Ainda não há interessados nos seus animais.'}</p></div>
      : <div className="pa-list">{interests.map(item => <article className="pa-item" key={item.id}>
          <div className="pa-item-body">
            <div className="pa-item-head"><h3>{item.adopter_name} <small>quer adotar</small> {item.animal_name}</h3><StatusPill tone={item.status}>{interestStatusLabel[item.status]}</StatusPill></div>
            <p className="pa-meta"><a href={`mailto:${item.adopter_email}`}>{item.adopter_email}</a> · enviado em {formatDate(item.created_at)}</p>
            <dl className="pa-details">
              <div><dt>Moradia</dt><dd>{item.housing_type}</dd></div>
              <div><dt>Outros animais</dt><dd>{item.has_other_animals ? 'Sim' : 'Não'}</dd></div>
              <div><dt>Experiência</dt><dd>{item.experience_with_animals}</dd></div>
              {item.message && <div><dt>Mensagem</dt><dd>{item.message}</dd></div>}
            </dl>
            {item.conversation_id && chatOpenStatuses.includes(item.status) && <div className="pa-actions"><a className="button small" href={`/ong/painel/conversas/${item.conversation_id}`}>Abrir conversa e visitas</a></div>}
            {actionsFor[item.status].length > 0 && <div className="pa-actions">{actionsFor[item.status].map(action =>
              <button key={action.to} disabled={busy === item.id} onClick={() => run(item, action)}
                className={`button small ${action.tone === 'primary' ? '' : action.tone === 'danger' ? 'outline pa-danger' : 'outline'}`}>{action.label}</button>)}</div>}
          </div>
        </article>)}</div>}
  </PanelShell>
}
