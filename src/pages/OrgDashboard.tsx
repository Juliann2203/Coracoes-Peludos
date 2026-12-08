import { CheckCircle2, Clock, Heart, PawPrint } from 'lucide-react'
import { OrganizationGate } from '../components/Gates'
import { Loading } from '../components/Loading'
import { PanelShell, StatusPill } from '../components/PanelShell'
import { formatDate, interestStatusLabel } from '../lib/labels'
import { useLoad } from '../lib/useLoad'
import { getOrgAnimals, getOrgInterests } from '../services/private'

export function OrgDashboard() {
  return <OrganizationGate>{({ profile, organization }) => <Content name={profile.name} orgId={organization.id}/>}</OrganizationGate>
}

function Content({ name, orgId }: { name: string; orgId: string }) {
  const { data, loading, error } = useLoad(async () => {
    const [animals, interests] = await Promise.all([getOrgAnimals(orgId), getOrgInterests()])
    return { animals, interests }
  }, [orgId])

  const animals = data?.animals ?? []
  const interests = data?.interests ?? []
  const pending = interests.filter(i => i.status === 'pending')
  const inProgress = interests.filter(i => i.status === 'in_conversation' || i.status === 'visit_scheduled')

  return <PanelShell kind="organization">
    <p className="eyebrow">VISÃO GERAL</p>
    <h1>Olá, {name}!</h1>
    <p className="intro">Veja o que precisa da sua atenção hoje.</p>
    {loading ? <Loading/> : error ? <div className="notice error">{error}</div> : <>
      <div className="dashboard-grid">
        <div className="summary-card"><PawPrint/><h3>Animais ativos</h3><strong>{animals.filter(a => a.status !== 'archived').length}</strong><p>Cadastrados e visíveis no site.</p></div>
        <div className="summary-card"><Clock/><h3>Aguardando análise</h3><strong>{pending.length}</strong><p>Interessados esperando resposta.</p></div>
        <div className="summary-card"><Heart/><h3>Em andamento</h3><strong>{inProgress.length}</strong><p>Conversas e visitas em curso.</p></div>
        <div className="summary-card"><CheckCircle2/><h3>Adotados</h3><strong>{animals.filter(a => a.status === 'adopted').length}</strong><p>Animais que encontraram um lar.</p></div>
      </div>
      {!animals.length
        ? <div className="empty panel-empty"><p>Cadastre seu primeiro animal para começar a receber interessados.</p><a className="button" href="/ong/painel/animais/novo">Cadastrar animal</a></div>
        : <>
          <div className="pa-section-head"><h2>Interessados recentes</h2><a className="text-link" href="/ong/painel/interessados">Ver todos</a></div>
          {!interests.length ? <p className="notice">Ainda não há interessados nos seus animais.</p>
            : <div className="pa-list">{interests.slice(0, 5).map(i => <article className="pa-item compact" key={i.id}>
                <div className="pa-item-body">
                  <div className="pa-item-head"><h3>{i.adopter_name} <small>quer adotar</small> {i.animal_name}</h3><StatusPill tone={i.status}>{interestStatusLabel[i.status]}</StatusPill></div>
                  <p className="pa-meta">enviado em {formatDate(i.created_at)}</p>
                </div>
              </article>)}</div>}
        </>}
    </>}
  </PanelShell>
}
