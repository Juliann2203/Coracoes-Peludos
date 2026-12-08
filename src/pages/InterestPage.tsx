import { useState, type FormEvent } from 'react'
import { MapPin } from 'lucide-react'
import { AdopterGate } from '../components/Gates'
import { EmptyState } from '../components/EmptyState'
import { Loading } from '../components/Loading'
import { housingOptions, genderLabel, sizeLabel, speciesLabel } from '../lib/labels'
import { errorMessage, useLoad } from '../lib/useLoad'
import { interestSchema } from '../lib/validators'
import { createInterest } from '../services/private'
import { getAnimal } from '../services/public'

export function InterestPage({ animalId }: { animalId: string }) {
  return <AdopterGate>{({ adopterId }) => <InterestForm animalId={animalId} adopterId={adopterId}/>}</AdopterGate>
}

function InterestForm({ animalId, adopterId }: { animalId: string; adopterId: string }) {
  const { data: animal, loading, error } = useLoad(() => getAnimal(animalId), [animalId])
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)
  const [done, setDone] = useState(false)

  if (loading) return <section className="section"><Loading label="Carregando animal..."/></section>
  if (error || !animal) return <section className="section"><EmptyState>Animal não encontrado.<br/><a className="text-link" href="/animais">Ver animais disponíveis</a></EmptyState></section>
  if (done) return <section className="section"><div className="pa-card pa-narrow pa-center">
    <p className="eyebrow">TUDO CERTO</p>
    <h1>Interesse enviado!</h1>
    <p className="intro">A ONG {animal.organization_name ?? 'responsável'} vai analisar o seu pedido pelo {animal.name}. Acompanhe cada etapa no seu painel.</p>
    <div className="pa-actions center"><a className="button" href="/painel">Ver meus interesses</a><a className="button light" href="/animais">Ver mais animais</a></div>
  </div></section>
  if (animal.status !== 'available') return <section className="section"><EmptyState>{animal.name} não está recebendo novos interesses no momento.<br/><a className="text-link" href="/animais">Ver outros animais</a></EmptyState></section>

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const parsed = interestSchema.safeParse(Object.fromEntries(new FormData(event.currentTarget)))
    if (!parsed.success) return setMessage(parsed.error.issues[0].message)
    setSaving(true); setMessage('')
    try {
      await createInterest(animalId, adopterId, {
        housingType: parsed.data.housingType, hasOtherAnimals: parsed.data.hasOtherAnimals === 'yes',
        experience: parsed.data.experience, message: parsed.data.message ?? ''
      })
      setDone(true)
    } catch (err) { setMessage(errorMessage(err)) }
    finally { setSaving(false) }
  }

  return <section className="section"><div className="pa-card pa-narrow">
    <p className="eyebrow">DEMONSTRAR INTERESSE</p>
    <h1>Quero adotar {animal.name}</h1>
    <p className="pa-summary">{speciesLabel[animal.species]} · {sizeLabel[animal.size]} · {animal.age} {animal.age === 1 ? 'ano' : 'anos'} · {genderLabel[animal.gender]} · <MapPin size={14}/> {animal.city}/{animal.state}</p>
    <form className="pa-form" onSubmit={submit}>
      <label>Onde você mora?
        <select name="housingType" required defaultValue=""><option value="" disabled>Selecione</option>{housingOptions.map(o => <option key={o}>{o}</option>)}</select>
      </label>
      <label>Você tem outros animais?
        <select name="hasOtherAnimals" required defaultValue=""><option value="" disabled>Selecione</option><option value="no">Não</option><option value="yes">Sim</option></select>
      </label>
      <label>Experiência com animais<textarea name="experience" rows={3} required placeholder="Já teve cães ou gatos? Conte um pouco."/></label>
      <label>Mensagem para a ONG (opcional)<textarea name="message" rows={3} maxLength={600} placeholder="Por que você quer adotar o(a) animal?"/></label>
      <button className="button full" disabled={saving}>{saving ? 'Enviando...' : 'Enviar interesse'}</button>
      {message && <p className="notice error">{message}</p>}
      <a className="text-link center" href={`/animais/${animalId}`}>Voltar para a página do animal</a>
    </form>
  </div></section>
}
