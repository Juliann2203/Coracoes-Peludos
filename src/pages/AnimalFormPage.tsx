import { useState, type ChangeEvent, type FormEvent } from 'react'
import { z } from 'zod'
import { OrganizationGate } from '../components/Gates'
import { Loading } from '../components/Loading'
import { SafeImage } from '../components/SafeImage'
import { PanelShell } from '../components/PanelShell'
import type { AppProfile } from '../lib/auth'
import { errorMessage, useLoad } from '../lib/useLoad'
import { getOrgAnimal, MAX_PHOTO_BYTES, saveAnimal, uploadAnimalPhoto, type Organization } from '../services/private'

const pick = (message: string) => ({ errorMap: () => ({ message }) })
const animalSchema = z.object({
  name: z.string().trim().min(1, 'Informe o nome do animal.').max(80, 'O nome pode ter no máximo 80 caracteres.'),
  species: z.enum(['dog', 'cat'], pick('Selecione a espécie.')),
  breed: z.string().trim().max(80, 'A raça pode ter no máximo 80 caracteres.'),
  size: z.enum(['small', 'medium', 'large'], pick('Selecione o porte.')),
  gender: z.enum(['male', 'female'], pick('Selecione o sexo.')),
  age: z.string().min(1, 'Informe a idade.').transform(Number).pipe(z.number().int('A idade deve ser um número inteiro.').min(0, 'Idade inválida.').max(40, 'A idade máxima é 40 anos.')),
  description: z.string().trim().min(10, 'A descrição precisa ter pelo menos 10 caracteres.'),
  history: z.string(),
  city: z.string().trim().min(2, 'Informe a cidade.'),
  state: z.string().trim().length(2, 'Informe a UF com 2 letras.')
})

export function AnimalFormPage({ animalId }: { animalId?: string }) {
  return <OrganizationGate>{({ profile, organization }) => <Content profile={profile} organization={organization} animalId={animalId}/>}</OrganizationGate>
}

function Content({ profile, organization, animalId }: { profile: AppProfile; organization: Organization; animalId?: string }) {
  const { data: animal, loading, error } = useLoad(async () => (animalId ? getOrgAnimal(animalId, organization.id) : null), [animalId, organization.id])
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)
  const [preview, setPreview] = useState('')

  const currentPhoto = animal?.animal_photos.find(p => p.is_primary)?.url ?? animal?.animal_photos[0]?.url

  function onPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    setPreview(file ? URL.createObjectURL(file) : '')
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const parsed = animalSchema.safeParse(Object.fromEntries(form))
    if (!parsed.success) return setMessage(parsed.error.issues[0].message)

    const file = form.get('photo')
    const photo = file instanceof File && file.size > 0 ? file : null
    if (photo && !photo.type.startsWith('image/')) return setMessage('A foto precisa ser uma imagem (JPG, PNG ou WebP).')
    if (photo && photo.size > MAX_PHOTO_BYTES) return setMessage('A foto pode ter no máximo 5 MB.')

    setSaving(true); setMessage('')
    let savedId: string
    try { savedId = await saveAnimal(organization.id, animalId ?? null, parsed.data) }
    catch (err) { setSaving(false); return setMessage(errorMessage(err)) }

    if (photo) {
      try { await uploadAnimalPhoto(profile.id, savedId, photo) }
      catch (err) {
        setSaving(false)
        return setMessage(`O animal foi salvo, mas a foto não foi enviada: ${errorMessage(err)}. Abra "Editar" para tentar de novo. (Confira se o bucket "animal-photos" existe no Supabase.)`)
      }
    }
    window.location.href = '/ong/painel/animais'
  }

  const editing = Boolean(animalId)
  return <PanelShell kind="organization">
    <p className="eyebrow">{editing ? 'EDITAR ANIMAL' : 'NOVO ANIMAL'}</p>
    <h1>{editing ? `Editar ${animal?.name ?? 'animal'}` : 'Cadastrar animal'}</h1>
    {loading ? <Loading/> : error ? <div className="notice error">{error}</div> :
      <form className="pa-form pa-card" onSubmit={submit}>
        <label>Nome<input name="name" required maxLength={80} defaultValue={animal?.name ?? ''}/></label>
        <div className="pa-row">
          <label>Espécie<select name="species" required defaultValue={animal?.species ?? ''}><option value="" disabled>Selecione</option><option value="dog">Cachorro</option><option value="cat">Gato</option></select></label>
          <label>Raça<input name="breed" placeholder="Sem raça definida" defaultValue={animal?.breed ?? ''}/></label>
        </div>
        <div className="pa-row">
          <label>Porte<select name="size" required defaultValue={animal?.size ?? ''}><option value="" disabled>Selecione</option><option value="small">Pequeno</option><option value="medium">Médio</option><option value="large">Grande</option></select></label>
          <label>Sexo<select name="gender" required defaultValue={animal?.gender ?? ''}><option value="" disabled>Selecione</option><option value="female">Fêmea</option><option value="male">Macho</option></select></label>
          <label>Idade (anos)<input name="age" required type="number" min={0} max={40} step={1} defaultValue={animal?.age ?? ''}/></label>
        </div>
        <label>Descrição<textarea name="description" required rows={4} minLength={10} placeholder="Personalidade, cuidados de saúde, convivência com crianças e outros animais..." defaultValue={animal?.description ?? ''}/></label>
        <label>História (opcional)<textarea name="history" rows={3} placeholder="Como o animal chegou até vocês?" defaultValue={animal?.history ?? ''}/></label>
        <div className="pa-row">
          <label>Cidade<input name="city" required defaultValue={animal?.city ?? organization.city}/></label>
          <label>UF<input name="state" required maxLength={2} defaultValue={animal?.state ?? organization.state}/></label>
        </div>
        <label>Foto principal{editing ? ' (envie uma nova para substituir)' : ''}
          <input name="photo" type="file" accept="image/*" onChange={onPhoto}/>
          <small>JPG, PNG ou WebP, até 5 MB.</small>
        </label>
        {(preview || currentPhoto) && <SafeImage className="pa-preview" src={preview || currentPhoto} alt="Pré-visualização da foto"/>}
        <div className="pa-actions">
          <button className="button" disabled={saving}>{saving ? 'Salvando...' : editing ? 'Salvar alterações' : 'Cadastrar animal'}</button>
          <a className="button light" href="/ong/painel/animais">Cancelar</a>
        </div>
        {message && <p className="notice error">{message}</p>}
      </form>}
  </PanelShell>
}
