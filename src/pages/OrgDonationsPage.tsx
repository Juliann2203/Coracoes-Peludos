import { useState } from 'react'
import { OrganizationGate } from '../components/Gates'
import { Loading } from '../components/Loading'
import { PanelShell, StatusPill } from '../components/PanelShell'
import { brl, donationStatusLabel, formatDate } from '../lib/labels'
import { errorMessage, useLoad } from '../lib/useLoad'
import { getOrgDonations, getOrgSettings, setDonationStatus } from '../services/donations'

export function OrgDonationsPage() {
  return <OrganizationGate>{({ organization }) => <Content orgId={organization.id}/>}</OrganizationGate>
}

function Content({ orgId }: { orgId: string }) {
  const { data, loading, error, reload } = useLoad(async () => ({ donations: await getOrgDonations(), settings: await getOrgSettings(orgId) }), [orgId])
  const [busy, setBusy] = useState('')
  const [message, setMessage] = useState('')
  const donations = data?.donations ?? []
  const confirmed = donations.filter(d => d.status === 'confirmed')
  const pending = donations.filter(d => d.status === 'pending')

  async function run(id: string, status: 'confirmed' | 'cancelled') {
    const text = status === 'confirmed' ? 'Confirmar que o Pix desta doação chegou na conta da ONG?' : 'Cancelar esta doação?'
    if (!window.confirm(text)) return
    setBusy(id); setMessage('')
    try { await setDonationStatus(id, status); reload() } catch (err) { setMessage(errorMessage(err)) } finally { setBusy('') }
  }

  return <PanelShell kind="organization">
    <p className="eyebrow">DOAÇÕES</p>
    <h1>Doações recebidas</h1>
    <p className="intro">Confira no seu banco se o Pix chegou e confirme aqui. Só doações confirmadas entram nas estatísticas públicas.</p>
    {data && !data.settings.pix_key && <p className="notice">Você ainda não cadastrou sua chave Pix, então a ONG não aparece na página de doações. <a className="text-link" href="/ong/painel/configuracoes">Configurar agora</a></p>}
    {loading && !data ? <Loading/> : error ? <div className="notice error">{error}</div> : <>
      <div className="dashboard-grid pa-grid3">
        <div className="summary-card"><h3>Total confirmado</h3><strong>{brl(confirmed.reduce((s, d) => s + d.amount, 0))}</strong></div>
        <div className="summary-card"><h3>Aguardando confirmação</h3><strong>{pending.length}</strong></div>
        <div className="summary-card"><h3>Doações confirmadas</h3><strong>{confirmed.length}</strong></div>
      </div>
      {message && <p className="notice error">{message}</p>}
      {!donations.length ? <div className="empty panel-empty"><p>Nenhuma doação registrada ainda.</p></div>
        : <div className="pa-list">{donations.map(d => <article className="pa-item compact" key={d.id}>
            <div className="pa-item-body">
              <div className="pa-item-head"><h3>{brl(d.amount)} <small>de</small> {d.donor_name}</h3><StatusPill tone={d.status}>{donationStatusLabel[d.status]}</StatusPill></div>
              <p className="pa-meta">Registrada em {formatDate(d.created_at)}{d.confirmed_at ? ` · confirmada em ${formatDate(d.confirmed_at)}` : ''}</p>
              {d.status === 'pending' && <div className="pa-actions">
                <button className="button small" disabled={busy === d.id} onClick={() => run(d.id, 'confirmed')}>Confirmar recebimento</button>
                <button className="button outline small pa-danger" disabled={busy === d.id} onClick={() => run(d.id, 'cancelled')}>Cancelar</button>
              </div>}
            </div>
          </article>)}</div>}
    </>}
  </PanelShell>
}
