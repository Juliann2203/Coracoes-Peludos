import { useState } from 'react'
import { CalendarDays, CheckCircle2, Heart } from 'lucide-react'
import { AdopterGate } from '../components/Gates'
import { Loading } from '../components/Loading'
import { PanelShell, StatusPill } from '../components/PanelShell'
import { chatOpenStatuses, formatDate, interestStatusHelp, interestStatusLabel, isActiveInterest } from '../lib/labels'
import { errorMessage, useLoad } from '../lib/useLoad'
import { cancelInterest, getMyInterests } from '../services/private'
import type { MyInterest } from '../types'

const fallback = 'https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=400&q=70'

export function AdopterDashboard() {
  return <AdopterGate>{({ profile, adopterId }) => <Content name={profile.name} adopterId={adopterId}/>}</AdopterGate>
}

function Content({ name, adopterId }: { name: string; adopterId: string }) {
  const { data, loading, error, reload } = useLoad(() => getMyInterests(adopterId), [adopterId])
  const [busy, setBusy] = useState('')
  const [message, setMessage] = useState('')
  const interests = data ?? []

  async function cancel(item: MyInterest) {
    if (!window.confirm(`Cancelar seu interesse em ${item.animal?.name ?? 'este animal'}?`)) return
    setBusy(item.id); setMessage('')
    try { await cancelInterest(item.id); reload() } catch (err) { setMessage(errorMessage(err)) } finally { setBusy('') }
  }

  const active = interests.filter(i => isActiveInterest(i.status)).length
  const visits = interests.filter(i => i.status === 'visit_scheduled').length
  const approved = interests.filter(i => i.status === 'approved').length

  return <PanelShell kind="adopter">
    <p className="eyebrow">MEUS INTERESSES</p>
    <h1>Olá, {name}!</h1>
    <p className="intro">Acompanhe aqui cada etapa dos seus pedidos de adoção.</p>
    <div className="dashboard-grid pa-grid3">
      <div className="summary-card"><Heart/><h3>Interesses ativos</h3><strong>{active}</strong></div>
      <div className="summary-card"><CalendarDays/><h3>Visitas agendadas</h3><strong>{visits}</strong></div>
      <div className="summary-card"><CheckCircle2/><h3>Adoções aprovadas</h3><strong>{approved}</strong></div>
    </div>
    {message && <p className="notice error">{message}</p>}
    {loading ? <Loading/> : error ? <div className="notice error">{error}</div> : !interests.length
      ? <div className="empty panel-empty"><p>Quando você demonstrar interesse em um animal, ele aparecerá aqui.</p><a className="button" href="/animais">Encontrar animais</a></div>
      : <div className="pa-list">{interests.map(item => <article className="pa-item" key={item.id}>
          <img src={item.animal?.photo_url ?? fallback} alt=""/>
          <div className="pa-item-body">
            <div className="pa-item-head">
              <h3>{item.animal ? <a href={`/animais/${item.animal.id}`}>{item.animal.name}</a> : 'Animal indisponível'}</h3>
              <StatusPill tone={item.status}>{interestStatusLabel[item.status]}</StatusPill>
            </div>
            <p className="pa-meta">{item.animal?.organization_name ?? 'ONG'} · enviado em {formatDate(item.created_at)}</p>
            <p>{interestStatusHelp[item.status]}</p>
            {item.conversation_id && chatOpenStatuses.includes(item.status) && <div className="pa-actions"><a className="button small" href={`/painel/conversas/${item.conversation_id}`}>Conversar com a ONG</a>{isActiveInterest(item.status) && <button className="button outline small" disabled={busy === item.id} onClick={() => cancel(item)}>{busy === item.id ? 'Cancelando...' : 'Cancelar interesse'}</button>}</div>}
            {isActiveInterest(item.status) && !(item.conversation_id && chatOpenStatuses.includes(item.status)) && <div className="pa-actions"><button className="button outline small" disabled={busy === item.id} onClick={() => cancel(item)}>{busy === item.id ? 'Cancelando...' : 'Cancelar interesse'}</button></div>}
          </div>
        </article>)}</div>}
  </PanelShell>
}
