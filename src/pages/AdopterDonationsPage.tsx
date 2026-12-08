import { useState } from 'react'
import { AdopterGate } from '../components/Gates'
import { Loading } from '../components/Loading'
import { PanelShell, StatusPill } from '../components/PanelShell'
import { PixBox } from '../components/PixBox'
import { brl, donationStatusLabel, formatDate } from '../lib/labels'
import { errorMessage, useLoad } from '../lib/useLoad'
import { cancelDonation, getDonationPix, getMyDonations } from '../services/donations'
import type { PixInfo } from '../types'

export function AdopterDonationsPage() {
  return <AdopterGate>{({ adopterId }) => <Content adopterId={adopterId}/>}</AdopterGate>
}

function Content({ adopterId }: { adopterId: string }) {
  const { data, loading, error, reload } = useLoad(() => getMyDonations(adopterId), [adopterId])
  const [pix, setPix] = useState<Record<string, PixInfo | null>>({})
  const [busy, setBusy] = useState('')
  const [message, setMessage] = useState('')
  const donations = data ?? []
  const total = donations.filter(d => d.status === 'confirmed').reduce((sum, d) => sum + d.amount, 0)

  async function showPix(id: string) {
    setBusy(id); setMessage('')
    try { setPix(previous => ({ ...previous, [id]: null })); const info = await getDonationPix(id); setPix(previous => ({ ...previous, [id]: info })); if (!info) setMessage('Não há mais dados de Pix para esta doação.') }
    catch (err) { setMessage(errorMessage(err)) } finally { setBusy('') }
  }
  async function cancel(id: string) {
    if (!window.confirm('Cancelar esta doação? Se você já fez o Pix, fale com a ONG antes.')) return
    setBusy(id); setMessage('')
    try { await cancelDonation(id); reload() } catch (err) { setMessage(errorMessage(err)) } finally { setBusy('') }
  }

  return <PanelShell kind="adopter">
    <div className="pa-section-head"><div><p className="eyebrow">MINHAS DOAÇÕES</p><h1>Histórico de doações</h1></div><a className="button" href="/doacoes">Fazer uma doação</a></div>
    {!loading && !error && donations.length > 0 && <p className="intro">Total já confirmado pelas ONGs: <strong>{brl(total)}</strong></p>}
    {message && <p className="notice error">{message}</p>}
    {loading ? <Loading/> : error ? <div className="notice error">{error}</div> : !donations.length
      ? <div className="empty panel-empty"><p>Você ainda não fez nenhuma doação.</p><a className="button" href="/doacoes">Escolher uma ONG</a></div>
      : <div className="pa-list">{donations.map(d => <article className="pa-item compact" key={d.id}>
          <div className="pa-item-body">
            <div className="pa-item-head"><h3>{brl(d.amount)} <small>para</small> {d.organization_name}</h3><StatusPill tone={d.status}>{donationStatusLabel[d.status]}</StatusPill></div>
            <p className="pa-meta">Registrada em {formatDate(d.created_at)}{d.confirmed_at ? ` · confirmada em ${formatDate(d.confirmed_at)}` : ''}</p>
            {pix[d.id] && <PixBox pix={pix[d.id]!}/>}
            {d.status === 'pending' && <div className="pa-actions">
              <button className="button outline small" disabled={busy === d.id} onClick={() => showPix(d.id)}>Ver chave Pix</button>
              <button className="button outline small pa-danger" disabled={busy === d.id} onClick={() => cancel(d.id)}>Cancelar</button>
            </div>}
          </div>
        </article>)}</div>}
  </PanelShell>
}
