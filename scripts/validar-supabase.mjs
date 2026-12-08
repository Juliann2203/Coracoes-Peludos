// Validação da conexão e das regras de acesso (RLS) do Corações Peludos.
// Uso (na raiz do projeto):  node scripts/validar-supabase.mjs
// Não precisa instalar nada além do que o projeto já tem (@supabase/supabase-js).
import { readFileSync, existsSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'

// ---------- 1. Ler o .env ----------
const env = {}
if (existsSync('.env')) {
  for (const line of readFileSync('.env', 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/i)
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, '')
  }
}
const url = process.env.VITE_SUPABASE_URL || env.VITE_SUPABASE_URL
const key = process.env.VITE_SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY

let falhas = 0, avisos = 0
const ok = (m) => console.log(`  ✅ ${m}`)
const warn = (m) => { avisos++; console.log(`  ⚠️  ${m}`) }
const fail = (m) => { falhas++; console.log(`  ❌ ${m}`) }
const titulo = (m) => console.log(`\n${m}`)

function jwtRole(token) {
  try { return JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()).role } catch { return null }
}

// ---------- 2. Conferir variáveis e tipo de chave ----------
titulo('1) Variáveis de ambiente')
if (!url) fail('VITE_SUPABASE_URL ausente no .env')
else if (!/^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(url)) warn(`URL com formato incomum: ${url}`)
else ok(`URL: ${url}`)
if (!key) fail('VITE_SUPABASE_ANON_KEY ausente no .env')
if (!url || !key) process.exit(1)

const ehSecret = key.startsWith('sb_secret_') || jwtRole(key) === 'service_role'
if (ehSecret) {
  fail('A chave em VITE_SUPABASE_ANON_KEY é uma chave SECRETA (sb_secret_… ou service_role).')
  console.log('     Ela ignora o RLS e, por começar com VITE_, vai embutida no JavaScript público do site.')
  console.log('     Troque pela chave publicável (sb_publishable_…) ou pela anon JWT (eyJ…) e REVOGUE a atual')
  console.log('     em Project Settings → API Keys. Testes abortados para não dar resultado enganoso.')
  process.exit(1)
}
ok(`Tipo de chave aceitável (${key.startsWith('sb_publishable_') ? 'publishable' : 'anon JWT'})`)

const supabase = createClient(url, key, { auth: { persistSession: false } })

// ---------- 3. Alcançar o projeto ----------
titulo('2) Conexão com o projeto')
try {
  const r = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } })
  if (!r.ok) fail(`Auth respondeu HTTP ${r.status} (chave inválida ou projeto pausado?)`)
  else {
    ok('Projeto responde (Auth)')
    const s = await r.json()
    if (s.disable_signup) warn('Cadastro de novos usuários está DESATIVADO no Supabase')
    if (s.mailer_autoconfirm) ok('Confirmação por e-mail desligada (cadastro entra direto)')
    else warn('Confirmação por e-mail ligada: usuários de teste precisam clicar no link antes de logar')
  }
} catch (e) {
  fail(`Sem resposta do servidor: ${e.message}. Projeto gratuito pausado? Reative em supabase.com/dashboard`)
  process.exit(1)
}

// ---------- 4. Leituras públicas que o site faz ----------
titulo('3) Leituras públicas (o que a vitrine usa)')
{
  const { count, error } = await supabase.from('animals_public').select('id', { count: 'exact', head: true })
  if (error) fail(`animals_public: ${error.message} (${error.code}) — a migration foi executada?`)
  else if (!count) warn('animals_public acessível, mas VAZIA — rode supabase/seed.sql')
  else ok(`animals_public: ${count} animais visíveis`)
}
{
  const { data, error } = await supabase.from('animals_public').select('*').eq('species', 'dog').eq('state', 'GO').limit(3)
  if (error) fail(`Filtro cães/GO: ${error.message}`)
  else ok(`Filtro espécie+UF funciona (${data.length} resultado(s) de amostra)`)
  if (data?.[0]) {
    const { error: e2 } = await supabase.from('animals_public').select('*').eq('id', data[0].id).single()
    e2 ? fail(`Página de detalhe (getAnimal): ${e2.message}`) : ok('Página de detalhe (getAnimal) funciona')
  }
}
{
  const { data, error } = await supabase.rpc('get_public_statistics')
  if (error) fail(`get_public_statistics: ${error.message}`)
  else { const s = Array.isArray(data) ? data[0] : data; ok(`Estatísticas: ${JSON.stringify(s)}`) }
}
{
  const { count, error } = await supabase.from('forum_categories').select('id', { count: 'exact', head: true })
  error ? fail(`forum_categories: ${error.message}`) : (count ? ok(`Fórum: ${count} categorias`) : warn('forum_categories vazia'))
  const t = await supabase.from('forum_topics').select('id', { count: 'exact', head: true })
  t.error ? fail(`forum_topics: ${t.error.message}`) : ok(`Fórum: ${t.count} tópicos visíveis`)
}

// ---------- 5. RLS: visitante NÃO pode ver dados privados ----------
titulo('4) Segurança (RLS) — visitante anônimo não deve ler dados privados')
for (const tabela of ['profiles', 'adopters', 'organizations', 'animals', 'interests', 'conversations', 'messages', 'visits', 'donations', 'user_roles']) {
  const { data, error } = await supabase.from(tabela).select('*').limit(1)
  if (error) ok(`${tabela}: acesso negado (${error.code})`)
  else if (data.length === 0) ok(`${tabela}: bloqueada ou vazia para anônimo`)
  else fail(`${tabela}: anônimo CONSEGUE ler linhas! Revise as policies.`)
}
{
  const { data } = await supabase.from('organizations_public').select('*').limit(1)
  if (data?.[0]) {
    const sensiveis = ['cnpj', 'pix_key', 'pix_type', 'cep', 'address', 'profile_id'].filter((c) => c in data[0])
    sensiveis.length ? fail(`organizations_public expõe: ${sensiveis.join(', ')}`) : ok('organizations_public não expõe CNPJ/Pix/endereço')
  }
}

// ---------- 5b. Conversas e doações (migration 0003) ----------
titulo('5) Conversas e doações (migration 202609090003)')
{
  const { data, error } = await supabase.rpc('list_donation_organizations')
  if (error) fail(`list_donation_organizations ausente: ${error.message} — rode a migration 202609090003_conversas_doacoes.sql`)
  else if (!data.length) warn('Nenhuma ONG com Pix cadastrado (a página /doacoes ficará vazia). Veja teste_contas.sql, seção C')
  else ok(`${data.length} ONG(s) recebem doações`)
  if (!error && data.some((o) => 'pix_key' in o)) fail('list_donation_organizations está expondo a chave Pix!')
  for (const [fn, args] of [['get_my_conversations', undefined], ['get_organization_donations', undefined], ['get_donation_pix', { donation: '00000000-0000-0000-0000-000000000000' }]]) {
    const r = await supabase.rpc(fn, args)
    if (r.error) ok(`${fn}: negada para anônimo (${r.error.code ?? 'erro'})`)
    else if (!r.data?.length) ok(`${fn}: sem dados para anônimo`)
    else fail(`${fn}: anônimo recebeu dados!`)
  }
}

// ---------- 6. Resumo ----------
titulo('Resumo')
console.log(falhas ? `  ❌ ${falhas} falha(s), ${avisos} aviso(s)` : `  ✅ Tudo certo — ${avisos} aviso(s)`)
process.exit(falhas ? 1 : 0)
