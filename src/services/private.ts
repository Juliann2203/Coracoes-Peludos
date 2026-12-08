// Operações que exigem usuário logado (adotante ou ONG). As permissões reais
// são garantidas pelo RLS do Supabase; aqui só montamos as consultas.
import { supabase } from '../lib/supabase'
import type { Animal, AnimalStatus, InterestStatus, MyInterest, OrgAnimal, OrgInterest } from '../types'

function db() {
  if (!supabase) throw new Error('Supabase não configurado. Confira o arquivo .env.')
  return supabase
}
const digits = (value: string) => value.replace(/\D/g, '')

/* ---------- Cadastro complementar ---------- */
export async function getAdopter(profileId: string): Promise<{ id: string } | null> {
  const { data, error } = await db().from('adopters').select('id').eq('profile_id', profileId).maybeSingle()
  if (error) throw error
  return data
}

export async function createAdopter(profileId: string, cpf: string, birthDate: string): Promise<string> {
  const { data, error } = await db().from('adopters').insert({ profile_id: profileId, cpf: digits(cpf), birth_date: birthDate }).select('id').single()
  if (error) throw error.code === '23505' ? new Error('Este CPF já está cadastrado.') : error
  return data.id
}

export type Organization = { id: string; city: string; state: string; is_verified: boolean }
export async function getOrganization(profileId: string): Promise<Organization | null> {
  const { data, error } = await db().from('organizations').select('id,city,state,is_verified').eq('profile_id', profileId).maybeSingle()
  if (error) throw error
  return data
}

export type OrganizationValues = { cnpj: string; foundationDate: string; cep: string; city: string; state: string; address: string; description: string }
export async function createOrganization(profileId: string, v: OrganizationValues): Promise<Organization> {
  const { data, error } = await db().from('organizations').insert({
    profile_id: profileId, cnpj: digits(v.cnpj), foundation_date: v.foundationDate, cep: digits(v.cep),
    city: v.city.trim(), state: v.state.trim().toUpperCase(), address: v.address.trim(), description: v.description.trim()
  }).select('id,city,state,is_verified').single()
  if (error) throw error.code === '23505' ? new Error('Este CNPJ já está cadastrado.') : error
  return data
}

/* ---------- Adotante ---------- */
export type InterestValues = { housingType: string; hasOtherAnimals: boolean; experience: string; message: string }
export async function createInterest(animalId: string, adopterId: string, v: InterestValues): Promise<void> {
  const { error } = await db().from('interests').insert({
    animal_id: animalId, adopter_id: adopterId, housing_type: v.housingType, has_other_animals: v.hasOtherAnimals,
    experience_with_animals: v.experience.trim(), message: v.message.trim() || null
  })
  if (!error) return
  if (error.code === '23505') throw new Error('Você já tem um interesse ativo neste animal.')
  if (error.code === '42501') throw new Error('Este animal não está mais disponível para novos interesses.')
  throw error
}

export async function getMyInterests(adopterId: string): Promise<MyInterest[]> {
  const { data, error } = await db().from('interests').select('*').eq('adopter_id', adopterId).order('created_at', { ascending: false })
  if (error) throw error
  const ids = [...new Set(data.map(i => i.animal_id as string))]
  let animals: Animal[] = []
  if (ids.length) {
    const result = await db().from('animals_public').select('*').in('id', ids)
    if (result.error) throw result.error
    animals = result.data as Animal[]
  }
  let conversations: { id: string; interest_id: string }[] = []
  if (data.length) {
    const result = await db().from('conversations').select('id,interest_id').in('interest_id', data.map(i => i.id as string))
    if (result.error) throw result.error
    conversations = result.data
  }
  return data.map(i => ({
    ...i,
    animal: animals.find(a => a.id === i.animal_id) ?? null,
    conversation_id: conversations.find(c => c.interest_id === i.id)?.id ?? null
  })) as MyInterest[]
}

export async function cancelInterest(interestId: string): Promise<void> {
  const { error } = await db().from('interests').update({ status: 'cancelled' }).eq('id', interestId)
  if (error) throw error
}

/* ---------- ONG: animais ---------- */
export async function getOrgAnimals(orgId: string): Promise<OrgAnimal[]> {
  const { data, error } = await db().from('animals').select('*, animal_photos(url,is_primary)').eq('organization_id', orgId).order('created_at', { ascending: false })
  if (error) throw error
  return data as OrgAnimal[]
}

export async function getOrgAnimal(id: string, orgId: string): Promise<OrgAnimal> {
  const { data, error } = await db().from('animals').select('*, animal_photos(url,is_primary)').eq('id', id).eq('organization_id', orgId).single()
  if (error) throw new Error('Animal não encontrado ou não pertence à sua ONG.')
  return data as OrgAnimal
}

export type AnimalValues = { name: string; species: 'dog' | 'cat'; breed: string; size: 'small' | 'medium' | 'large'; age: number; gender: 'male' | 'female'; description: string; history: string; city: string; state: string }
export async function saveAnimal(orgId: string, id: string | null, v: AnimalValues): Promise<string> {
  const row = {
    name: v.name.trim(), species: v.species, breed: v.breed.trim() || null, size: v.size, age: v.age, gender: v.gender,
    description: v.description.trim(), history: v.history.trim() || null, city: v.city.trim(), state: v.state.trim().toUpperCase()
  }
  if (id) {
    const { error } = await db().from('animals').update(row).eq('id', id)
    if (error) throw error
    return id
  }
  const { data, error } = await db().from('animals').insert({ ...row, organization_id: orgId }).select('id').single()
  if (error) throw error
  return data.id
}

export async function setAnimalStatus(id: string, status: AnimalStatus): Promise<void> {
  const { error } = await db().from('animals').update({ status, adopted_at: status === 'adopted' ? new Date().toISOString() : null }).eq('id', id)
  if (error) throw error
}

export const MAX_PHOTO_BYTES = 5 * 1024 * 1024
export async function uploadAnimalPhoto(profileId: string, animalId: string, file: File): Promise<void> {
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg'
  const path = `${profileId}/${animalId}-${Date.now()}.${ext}`
  const storage = db().storage.from('animal-photos')

  const uploaded = await storage.upload(path, file, { contentType: file.type })
  if (uploaded.error) throw uploaded.error
  const { data: pub } = storage.getPublicUrl(path)

  const previous = await db().from('animal_photos').select('id,storage_path').eq('animal_id', animalId)
  if (previous.error) throw previous.error

  const created = await db().from('animal_photos').insert({ animal_id: animalId, storage_path: path, url: pub.publicUrl, is_primary: false }).select('id').single()
  if (created.error) throw created.error

  if (previous.data.length) {
    await db().from('animal_photos').delete().in('id', previous.data.map(p => p.id))
    const own = previous.data.map(p => p.storage_path as string).filter(p => !p.startsWith('seed/'))
    if (own.length) await storage.remove(own)
  }
  const primary = await db().from('animal_photos').update({ is_primary: true }).eq('id', created.data.id)
  if (primary.error) throw primary.error
}

/* ---------- ONG: interessados ---------- */
export async function getOrgInterests(): Promise<OrgInterest[]> {
  const { data, error } = await db().rpc('get_organization_interests')
  if (error) throw error
  return (data ?? []) as OrgInterest[]
}

export async function updateInterestStatus(id: string, status: InterestStatus): Promise<void> {
  const { data, error } = await db().from('interests').update({ status }).eq('id', id).select('id')
  if (error) throw error
  if (!data?.length) throw new Error('Não foi possível atualizar este pedido. Recarregue a página e tente de novo.')
}
