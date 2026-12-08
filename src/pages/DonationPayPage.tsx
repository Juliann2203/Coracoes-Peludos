import { useState } from 'react'
import { AdopterGate } from '../components/Gates'
import { EmptyState } from '../components/EmptyState'
import { Loading } from '../components/Loading'
import { PixBox } from '../components/PixBox'
import { brl } from '../lib/labels'
import { errorMessage, useLoad } from '../lib/useLoad'
import { createDonation, getDonationPix, listDonationOrganizations } from '../services/donations'
import type { PixInfo } from '../types'

export function DonationPayPage() {
  return <AdopterGate>{({ adopterId }) => <Content adopterId={adopterId}/>}</AdopterGate>
}

function Content({ adopterId }: { adopterId: string }) {
  const params = new URLSearchParams(window.location.search)
  const orgId = params.get('org') ?? ''
  const amount = Number(params.get('amount'))
  const { data: orgs, loading, error } = useLoad(listDonationOrganizations, [])
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [pix, setPix] = useState<PixInfo | null>(null)
  const [registered, setRegistered] = useState(false)

  if (loading) return <section className="section"><Loading/></section>
  const org = orgs?.find(o => o.id === orgId)
  const invalid = !org || !Number.isFinite(amount) || amount < 10 || (org.donation_limit !== null && amount > org.donation_limit)
  if (error || invalid) return <section className="section"><EmptyState>{error || 'Não foi possível montar esta doação. Escolha a ONG e o valor novamente.'}<br/><a className="text-link" href="/doacoes">Voltar para doações</a></EmptyState></section>

  async function confirm() {
    setSaving(true); setMessage('')
    try {
      const donationId = await createDonation(orgId, adopterId, amount)
      setRegistered(true)
      setPix(await getDonationPix(donationId))
    } catch (err) { setMessage(errorMessage(err)) }
    finally { setSaving(false) }
  }

  return <section className="section"><div className="pa-card pa-narrow">
    {!registered ? <>
      <p className="eyebrow">CONFIRME SUA DOAÇÃO</p>
      <h1>Doar {brl(amount)}</h1>
      <p className="intro">Para <strong>{org!.name}</strong> ({org!.city}/{org!.state}). Ao confirmar, mostramos a chave Pix da ONG. O pagamento é feito no seu banco, fora da plataforma.</p>
      <div className="pa-actions">
        <button className="button" onClick={confirm} disabled={saving}>{saving ? 'Registrando...' : 'Confirmar e ver chave Pix'}</button>
        <a className="button light" href="/doacoes">Voltar</a>
      </div>
      {message && <p className="notice error">{message}</p>}
    </> : <>
      <p className="eyebrow">DOAÇÃO REGISTRADA</p>
      <h1>Falta só fazer o Pix</h1>
      {pix ? <PixBox pix={pix}/> : <p className="notice">Doação registrada. Veja a chave Pix em "Minhas doações".</p>}
      <p className="pa-meta">A doação só conta como concluída depois que a ONG confirmar o recebimento. Acompanhe em "Minhas doações".</p>
      <div className="pa-actions"><a className="button" href="/painel/doacoes">Minhas doações</a><a className="button light" href="/animais">Ver animais</a></div>
    </>}
  </div></section>
}
