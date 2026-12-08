import { useState, type FormEvent } from 'react'
import { Loading } from '../components/Loading'
import { brl } from '../lib/labels'
import { useLoad } from '../lib/useLoad'
import { donationSchema } from '../lib/validators'
import { listDonationOrganizations } from '../services/donations'

export function DonationPage() {
  const { data: orgs, loading, error } = useLoad(listDonationOrganizations, [])
  const [message, setMessage] = useState('')
  const preselected = new URLSearchParams(window.location.search).get('org') ?? ''

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const orgId = String(form.get('org') ?? '')
    const org = orgs?.find(o => o.id === orgId)
    if (!org) return setMessage('Escolha uma ONG para receber a doação.')
    const check = donationSchema.safeParse({ amount: form.get('amount') })
    if (!check.success) return setMessage(check.error.issues[0].message)
    if (org.donation_limit !== null && check.data.amount > org.donation_limit) return setMessage(`Esta ONG aceita doações de até ${brl(org.donation_limit)} por vez.`)
    // A tela seguinte exige login e só registra a doação depois da confirmação do usuário.
    window.location.href = `/doacoes/pagar?org=${encodeURIComponent(orgId)}&amount=${check.data.amount}`
  }

  return <section className="section donation">
    <div>
      <p className="eyebrow">SOLIDARIEDADE QUE CHEGA ONDE IMPORTA</p>
      <h1>Ajude uma ONG a cuidar de mais vidas.</h1>
      <p className="intro">Sua doação é registrada com transparência e só conta nas estatísticas depois da confirmação pela ONG.</p>
      <ul><li>Valor mínimo de R$ 10,00</li><li>Pagamento seguro fora da plataforma, via Pix</li><li>Confirmação feita pela própria ONG</li></ul>
    </div>
    <form className="donation-box" onSubmit={submit}>
      <h2>Quero doar</h2>
      {loading ? <Loading/> : error ? <p className="notice error">{error}</p> : !orgs?.length
        ? <p className="notice">Nenhuma ONG cadastrou a chave Pix para receber doações ainda. Volte em breve!</p>
        : <>
          <label>Para qual ONG?
            <select name="org" required defaultValue={orgs.some(o => o.id === preselected) ? preselected : ''}>
              <option value="" disabled>Selecione uma ONG</option>
              {orgs.map(o => <option key={o.id} value={o.id}>{o.name} — {o.city}/{o.state}</option>)}
            </select>
          </label>
          <label>Valor da doação<input name="amount" type="number" min="10" step="0.01" placeholder="R$ 0,00" required/></label>
          <button className="button full">Continuar</button>
        </>}
      {message && <p className="notice">{message}</p>}
    </form>
  </section>
}
