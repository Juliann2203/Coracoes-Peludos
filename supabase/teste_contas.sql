-- Corações Peludos — preparar contas de TESTE (rode no SQL Editor)
-- Antes: crie os usuários em Authentication → Users (marque "Auto Confirm User").

-- A) Transformar uma conta em ONG (contas criadas pelo painel nascem como adotante).
--    No primeiro acesso a /ong/painel o site pede CNPJ, endereço etc.
update public.profiles set account_type = 'organization' where email = 'SEU_EMAIL_ONG@exemplo.com';

-- B) (Opcional) Depois que a ONG concluir o cadastro no site, entregue a ela 4 animais
--    do seed, que já têm interessados de teste (Luna, Theo, Amora e Bento).
--    Exige ter rodado supabase/seed_teste_extra.sql.
update public.animals
set organization_id = (
  select o.id from public.organizations o join public.profiles p on p.id = o.profile_id
  where p.email = 'SEU_EMAIL_ONG@exemplo.com'
)
where id in (
  '30000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000002',
  '30000000-0000-0000-0000-000000000003', '30000000-0000-0000-0000-000000000004'
);
-- Contas de adotante não precisam de nada: o site pede CPF e data de nascimento
-- na primeira vez que a pessoa demonstra interesse.

-- C) (Opcional) Pix de DEMONSTRAÇÃO nas ONGs do seed, para a página /doacoes listar ONGs.
--    Chaves fictícias: nenhuma doação real acontece, o Pix é feito fora da plataforma.
update public.organizations set pix_type = 'email', pix_key = 'contato@pataslivres.demo'
 where id = '20000000-0000-0000-0000-000000000001' and pix_key is null;
update public.organizations set pix_type = 'email', pix_key = 'contato@aurora.demo'
 where id = '20000000-0000-0000-0000-000000000002' and pix_key is null;
-- Para a SUA ONG de teste, configure o Pix pelo site em /ong/painel/configuracoes.
