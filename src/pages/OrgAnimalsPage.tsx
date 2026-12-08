import { useState } from 'react'
import { OrganizationGate } from '../components/Gates'
import { Loading } from '../components/Loading'
import { PanelShell, StatusPill } from '../components/PanelShell'
import { animalStatusLabel, genderLabel, sizeLabel, speciesLabel } from '../lib/labels'
import { errorMessage, useLoad } from '../lib/useLoad'
import { getOrgAnimals, getOrgInterests, setAnimalStatus } from '../services/private'
import type { AnimalStatus } from '../types'

const fallback = 'https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=400&q=70'
const statuses: AnimalStatus[] = ['available', 'in_process', 'adopted', 'archived']

export function OrgAnimalsPage() {
  return <OrganizationGate>{({ organization }) => <Content orgId={organization.id}/>}</OrganizationGate>
}

function Content({ orgId }: { orgId: string }) {
  const { data, loading, error, reload } = useLoad(async () => {
    const [animals, interests] = await Promise.all([getOrgAnimals(orgId), getOrgInterests()])
    return { animals, interests }
  }, [orgId])
  const [busy, setBusy] = useState('')
  const [message, setMessage] = useState('')

  async function changeStatus(id: string, status: AnimalStatus) {
    setBusy(id); setMessage('')
    try { await setAnimalStatus(id, status); reload() } catch (err) { setMessage(errorMessage(err)) } finally { setBusy('') }
  }

  return <PanelShell kind="organization">
    <div className="pa-section-head"><div><p className="eyebrow">MEUS ANIMAIS</p><h1>Animais cadastrados</h1></div><a className="button" href="/ong/painel/animais/novo">Cadastrar animal</a></div>
    {message && <p className="notice error">{message}</p>}
    {loading ? <Loading/> : error ? <div className="notice error">{error}</div> : !data?.animals.length
      ? <div className="empty panel-empty"><p>Você ainda não cadastrou nenhum animal.</p><a className="button" href="/ong/painel/animais/novo">Cadastrar o primeiro animal</a></div>
      : <div className="pa-list">{data.animals.map(animal => {
          const photo = animal.animal_photos.find(p => p.is_primary)?.url ?? animal.animal_photos[0]?.url ?? fallback
          const waiting = data.interests.filter(i => i.animal_id === animal.id && i.status === 'pending').length
          return <article className="pa-item" key={animal.id}>
            <img src={photo} alt={`Foto de ${animal.name}`}/>
            <div className="pa-item-body">
              <div className="pa-item-head"><h3>{animal.name}</h3><StatusPill tone={animal.status}>{animalStatusLabel[animal.status]}</StatusPill></div>
              <p className="pa-meta">{speciesLabel[animal.species]} · {sizeLabel[animal.size]} · {animal.age} {animal.age === 1 ? 'ano' : 'anos'} · {genderLabel[animal.gender]} · {animal.city}/{animal.state}</p>
              {waiting > 0 && <p><a className="text-link" href="/ong/painel/interessados">{waiting} {waiting === 1 ? 'interessado aguardando' : 'interessados aguardando'} resposta</a></p>}
              <div className="pa-actions">
                <a className="button outline small" href={`/ong/painel/animais/${animal.id}/editar`}>Editar</a>
                <label className="pa-inline">Status
                  <select value={animal.status} disabled={busy === animal.id} onChange={e => changeStatus(animal.id, e.target.value as AnimalStatus)}>
                    {statuses.map(s => <option key={s} value={s}>{animalStatusLabel[s]}</option>)}
                  </select>
                </label>
              </div>
            </div>
          </article>
        })}</div>}
  </PanelShell>
}
