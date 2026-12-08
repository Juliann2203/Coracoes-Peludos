// Controle de acesso: exige login, o tipo de conta certo e o cadastro complementar
// (registro em "adopters" ou "organizations"), que o próprio usuário pode concluir aqui.
import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { EmptyState } from './EmptyState'
import { Loading } from './Loading'
import { dashboardPath, useAuth, type AppProfile } from '../lib/auth'
import { useLoad, errorMessage } from '../lib/useLoad'
import { adopterSignupSchema, organizationSignupSchema } from '../lib/validators'
import { createAdopter, createOrganization, getAdopter, getOrganization, type Organization } from '../services/private'

function Page({ children }: { children: ReactNode }) { return <section className="section">{children}</section> }

export function RequireRole({ role, children }: { role: 'adopter' | 'organization'; children: (profile: AppProfile) => ReactNode }) {
  const { session, profile, loading } = useAuth()
  const mustLogin = !loading && !session
  useEffect(() => {
    if (mustLogin) window.location.href = `/login?redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`
  }, [mustLogin])

  if (loading || mustLogin) return <Page><Loading/></Page>
  if (!profile) return <Page><div className="notice error">Não encontramos o perfil desta conta. Saia e entre novamente; se persistir, a conta pode ter sido criada antes da migration do banco.</div></Page>
  if (profile.account_type !== role) {
    return <Page><EmptyState>{role === 'adopter' ? 'Esta área é exclusiva para contas de adotante.' : 'Esta área é exclusiva para contas de ONG ou abrigo.'}<br/><a className="text-link" href={dashboardPath(profile.account_type)}>Ir para o meu painel</a></EmptyState></Page>
  }
  return <>{children(profile)}</>
}

/* ---------- Adotante ---------- */
export function AdopterGate({ children }: { children: (ctx: { profile: AppProfile; adopterId: string }) => ReactNode }) {
  return <RequireRole role="adopter">{profile => <AdopterRecord profile={profile}>{children}</AdopterRecord>}</RequireRole>
}

function AdopterRecord({ profile, children }: { profile: AppProfile; children: (ctx: { profile: AppProfile; adopterId: string }) => ReactNode }) {
  const { data, loading, error } = useLoad(() => getAdopter(profile.id), [profile.id])
  const [created, setCreated] = useState<string | null>(null)
  if (loading) return <Page><Loading/></Page>
  if (error) return <Page><div className="notice error">{error}</div></Page>
  const adopterId = created ?? data?.id
  if (!adopterId) return <Page><CompleteAdopterForm profile={profile} onDone={setCreated}/></Page>
  return <>{children({ profile, adopterId })}</>
}

function CompleteAdopterForm({ profile, onDone }: { profile: AppProfile; onDone: (id: string) => void }) {
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const parsed = adopterSignupSchema.pick({ cpf: true, birthDate: true }).safeParse(Object.fromEntries(new FormData(event.currentTarget)))
    if (!parsed.success) return setMessage(parsed.error.issues[0].message)
    setSaving(true); setMessage('')
    try { onDone(await createAdopter(profile.id, parsed.data.cpf, parsed.data.birthDate)) }
    catch (error) { setMessage(errorMessage(error)) }
    finally { setSaving(false) }
  }
  return <div className="pa-card pa-narrow">
    <p className="eyebrow">QUASE LÁ</p>
    <h1>Complete seu cadastro</h1>
    <p className="intro">Olá, {profile.name}! Para demonstrar interesse em um animal, a ONG precisa de alguns dados seus.</p>
    <form className="pa-form" onSubmit={submit}>
      <label>CPF<input name="cpf" required inputMode="numeric" placeholder="000.000.000-00"/></label>
      <label>Data de nascimento<input name="birthDate" required type="date"/><small>É preciso ter 18 anos ou mais.</small></label>
      <button className="button full" disabled={saving}>{saving ? 'Salvando...' : 'Salvar e continuar'}</button>
      {message && <p className="notice error">{message}</p>}
    </form>
  </div>
}

/* ---------- ONG ---------- */
export function OrganizationGate({ children }: { children: (ctx: { profile: AppProfile; organization: Organization }) => ReactNode }) {
  return <RequireRole role="organization">{profile => <OrganizationRecord profile={profile}>{children}</OrganizationRecord>}</RequireRole>
}

function OrganizationRecord({ profile, children }: { profile: AppProfile; children: (ctx: { profile: AppProfile; organization: Organization }) => ReactNode }) {
  const { data, loading, error } = useLoad(() => getOrganization(profile.id), [profile.id])
  const [created, setCreated] = useState<Organization | null>(null)
  if (loading) return <Page><Loading/></Page>
  if (error) return <Page><div className="notice error">{error}</div></Page>
  const organization = created ?? data
  if (!organization) return <Page><CompleteOrganizationForm profile={profile} onDone={setCreated}/></Page>
  return <>{children({ profile, organization })}</>
}

function CompleteOrganizationForm({ profile, onDone }: { profile: AppProfile; onDone: (org: Organization) => void }) {
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const raw = Object.fromEntries(new FormData(event.currentTarget))
    const parsed = organizationSignupSchema.pick({ cnpj: true, cep: true, city: true, state: true, address: true, foundationDate: true }).safeParse(raw)
    if (!parsed.success) return setMessage(parsed.error.issues[0].message)
    setSaving(true); setMessage('')
    try { onDone(await createOrganization(profile.id, { ...parsed.data, description: String(raw.description ?? '') })) }
    catch (error) { setMessage(errorMessage(error)) }
    finally { setSaving(false) }
  }
  return <div className="pa-card pa-narrow">
    <p className="eyebrow">QUASE LÁ</p>
    <h1>Dados da instituição</h1>
    <p className="intro">Olá, {profile.name}! Complete o cadastro da ONG para começar a cadastrar animais.</p>
    <form className="pa-form" onSubmit={submit}>
      <label>CNPJ<input name="cnpj" required inputMode="numeric" placeholder="00.000.000/0000-00"/></label>
      <label>Data de fundação<input name="foundationDate" required type="date"/></label>
      <div className="pa-row"><label>CEP<input name="cep" required inputMode="numeric"/></label><label>UF<input name="state" required maxLength={2} placeholder="GO"/></label></div>
      <label>Cidade<input name="city" required/></label>
      <label>Endereço<input name="address" required/></label>
      <label>Sobre a instituição<textarea name="description" rows={3} placeholder="Conte um pouco do trabalho da ONG (opcional)"/></label>
      <button className="button full" disabled={saving}>{saving ? 'Salvando...' : 'Salvar e continuar'}</button>
      {message && <p className="notice error">{message}</p>}
    </form>
  </div>
}
