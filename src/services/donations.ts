// Doações: o Pix é feito fora da plataforma; aqui registramos a intenção e a ONG confirma o recebimento.
import { supabase } from '../lib/supabase'
import type { DonationOrg, DonationStatus, MyDonation, OrgDonation, PixInfo } from '../types'

function db() {
  if (!supabase) throw new Error('Supabase não configurado. Confira o arquivo .env.')
  return supabase
}

/* ---------- Público / doador ---------- */
export async function listDonationOrganizations(): Promise<DonationOrg[]> {
  const { data, error } = await db().rpc('list_donation_organizations')
  if (error) throw error
  return ((data ?? []) as (Omit<DonationOrg, 'donation_limit'> & { donation_limit: number | string | null })[])
    .map(o => ({ ...o, donation_limit: o.donation_limit === null ? null : Number(o.donation_limit) }))
}

export async function createDonation(organizationId: string, adopterId: string, amount: number): Promise<string> {
  const { data, error } = await db().from('donations').insert({ organization_id: organizationId, donor_id: adopterId, amount }).select('id').single()
  if (error) throw error.code === '42501' ? new Error('Não foi possível registrar a doação. Confira o valor e se a ONG ainda recebe doações.') : error
  return data.id
}

export async function getDonationPix(donationId: string): Promise<PixInfo | null> {
  const { data, error } = await db().rpc('get_donation_pix', { donation: donationId })
  if (error) throw error
  const row = (data as (Omit<PixInfo, 'amount'> & { amount: number | string })[] | null)?.[0]
  return row ? { ...row, amount: Number(row.amount) } : null
}

export async function getMyDonations(adopterId: string): Promise<MyDonation[]> {
  const { data, error } = await db().from('donations').select('id,organization_id,amount,status,created_at,confirmed_at').eq('donor_id', adopterId).order('created_at', { ascending: false })
  if (error) throw error
  const ids = [...new Set(data.map(d => d.organization_id as string))]
  let names: { id: string; name: string }[] = []
  if (ids.length) {
    const result = await db().from('organizations_public').select('id,name').in('id', ids)
    if (result.error) throw result.error
    names = result.data as { id: string; name: string }[]
  }
  return data.map(d => ({ ...d, amount: Number(d.amount), organization_name: names.find(n => n.id === d.organization_id)?.name ?? 'ONG' })) as MyDonation[]
}

export async function cancelDonation(id: string): Promise<void> {
  const { data, error } = await db().from('donations').update({ status: 'cancelled' }).eq('id', id).select('id')
  if (error) throw error
  if (!data?.length) throw new Error('Não foi possível cancelar. A doação pode já ter sido confirmada pela ONG.')
}

/* ---------- ONG ---------- */
export async function getOrgDonations(): Promise<OrgDonation[]> {
  const { data, error } = await db().rpc('get_organization_donations')
  if (error) throw error
  return ((data ?? []) as (Omit<OrgDonation, 'amount'> & { amount: number | string })[]).map(d => ({ ...d, amount: Number(d.amount) }))
}

export async function setDonationStatus(id: string, status: Exclude<DonationStatus, 'pending'>): Promise<void> {
  const { data, error } = await db().from('donations').update({ status }).eq('id', id).select('id')
  if (error) throw error.code === '42501' ? new Error(error.message) : error
  if (!data?.length) throw new Error('Não foi possível atualizar a doação. Recarregue a página e tente de novo.')
}

export type OrgSettings = { pix_type: string | null; pix_key: string | null; donation_limit: number | null; description: string | null }
export async function getOrgSettings(orgId: string): Promise<OrgSettings> {
  const { data, error } = await db().from('organizations').select('pix_type,pix_key,donation_limit,description').eq('id', orgId).single()
  if (error) throw error
  return { ...data, donation_limit: data.donation_limit === null ? null : Number(data.donation_limit) } as OrgSettings
}

export async function saveOrgSettings(orgId: string, v: OrgSettings): Promise<void> {
  const { data, error } = await db().from('organizations').update({
    pix_type: v.pix_key ? v.pix_type : null, pix_key: v.pix_key?.trim() || null,
    donation_limit: v.donation_limit, description: v.description?.trim() || null
  }).eq('id', orgId).select('id')
  if (error) throw error
  if (!data?.length) throw new Error('Não foi possível salvar as configurações.')
}
