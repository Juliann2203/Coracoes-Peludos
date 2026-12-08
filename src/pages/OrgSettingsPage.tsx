import { useState, type FormEvent } from 'react'
import { OrganizationGate } from '../components/Gates'
import { Loading } from '../components/Loading'
import { PanelShell } from '../components/PanelShell'
import { pixTypes, validatePixKey } from '../lib/pix'
import { errorMessage, useLoad } from '../lib/useLoad'
import { getOrgSettings, saveOrgSettings } from '../services/donations'

export function OrgSettingsPage() {
  return <OrganizationGate>{({ organization }) => <Content orgId={organization.id}/>}</OrganizationGate>
}

function Content({ orgId }: { orgId: string }) {
  const { data, loading, error } = useLoad(() => getOrgSettings(orgId), [orgId])
  const [message, setMessage] = useState('')
  const [ok, setOk] = useState(false)
  const [saving, setSaving] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const pixType = String(form.get('pixType') ?? '')
    const pixKey = String(form.get('pixKey') ?? '').trim()
    const limitRaw = String(form.get('limit') ?? '').trim()
    const limit = limitRaw ? Number(limitRaw) : null
    setOk(false)
    if (pixKey) { const problem = validatePixKey(pixType, pixKey); if (problem) return setMessage(problem) }
    if (limit !== null && (!Number.isFinite(limit) || limit < 10)) return setMessage('O limite por doação deve ser de pelo menos R$ 10,00 (ou deixe em branco).')
    setSaving(true); setMessage('')
    try { await saveOrgSettings(orgId, { pix_type: pixType || null, pix_key: pixKey || null, donation_limit: limit, description: String(form.get('description') ?? '') }); setOk(true); setMessage('Configurações salvas!') }
    catch (err) { setMessage(errorMessage(err)) }
    finally { setSaving(false) }
  }

  return <PanelShell kind="organization">
    <p className="eyebrow">CONFIGURAÇÕES</p>
    <h1>Dados para doações</h1>
    <p className="intro">A chave Pix só é mostrada a quem registra uma doação para a sua ONG. Sem ela, a ONG não aparece na página de doações.</p>
    {loading ? <Loading/> : error ? <div className="notice error">{error}</div> :
      <form className="pa-form pa-card" onSubmit={submit}>
        <div className="pa-row">
          <label>Tipo da chave Pix<select name="pixType" defaultValue={data?.pix_type ?? ''}><option value="">Selecione</option>{pixTypes.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}</select></label>
          <label>Chave Pix<input name="pixKey" defaultValue={data?.pix_key ?? ''} placeholder="Deixe em branco para não receber doações"/></label>
        </div>
        <label>Limite por doação (opcional)<input name="limit" type="number" min={10} step="0.01" defaultValue={data?.donation_limit ?? ''} placeholder="R$"/><small>Valor máximo aceito em cada doação. Em branco = sem limite.</small></label>
        <label>Sobre a instituição<textarea name="description" rows={4} defaultValue={data?.description ?? ''}/></label>
        <div className="pa-actions"><button className="button" disabled={saving}>{saving ? 'Salvando...' : 'Salvar configurações'}</button></div>
        {message && <p className={`notice ${ok ? '' : 'error'}`}>{message}</p>}
      </form>}
  </PanelShell>
}
