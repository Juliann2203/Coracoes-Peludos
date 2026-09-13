import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' }
const digits = (value: string) => value.replace(/\D/g, '')
const invalid = (message: string, status = 400) => new Response(JSON.stringify({ error: message }), { status, headers: { ...headers, 'Content-Type': 'application/json' } })

Deno.serve(async request => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers })
  const client = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: request.headers.get('Authorization') ?? '' } } })
  const { data: { user } } = await client.auth.getUser()
  if (!user) return invalid('Sessão inválida.', 401)
  const body = await request.json()
  const { data: profile } = await client.from('profiles').select('id, account_type').eq('user_id', user.id).single()
  if (!profile) return invalid('Perfil não encontrado.', 404)
  if (profile.account_type === 'adopter') {
    const cpf = digits(String(body.cpf ?? ''))
    if (!/^\d{11}$/.test(cpf)) return invalid('CPF inválido.')
    const birthDate = new Date(body.birthDate)
    const adultDate = new Date(); adultDate.setFullYear(adultDate.getFullYear() - 18)
    if (Number.isNaN(birthDate.valueOf()) || birthDate > adultDate) return invalid('Você precisa ter pelo menos 18 anos.')
    const { error } = await client.from('adopters').upsert({ profile_id: profile.id, cpf, birth_date: body.birthDate }, { onConflict: 'profile_id' })
    if (error) return invalid(error.code === '23505' ? 'Este CPF já está cadastrado.' : 'Não foi possível concluir o cadastro.')
  } else if (profile.account_type === 'organization') {
    const cnpj = digits(String(body.cnpj ?? ''))
    if (!/^\d{14}$/.test(cnpj)) return invalid('CNPJ inválido.')
    const payload = { profile_id: profile.id, cnpj, foundation_date: body.foundationDate, cep: digits(String(body.cep ?? '')), city: String(body.city ?? '').trim(), state: String(body.state ?? '').trim().toUpperCase(), address: String(body.address ?? '').trim(), description: String(body.description ?? '') }
    if (!payload.city || !/^[A-Z]{2}$/.test(payload.state) || !payload.address || !payload.foundation_date) return invalid('Preencha os dados obrigatórios da instituição.')
    const { error } = await client.from('organizations').upsert(payload, { onConflict: 'profile_id' })
    if (error) return invalid(error.code === '23505' ? 'Este CNPJ já está cadastrado.' : 'Não foi possível concluir o cadastro.')
  } else return invalid('Tipo de conta sem suporte.', 403)
  return new Response(JSON.stringify({ ok: true }), { headers: { ...headers, 'Content-Type': 'application/json' } })
})
