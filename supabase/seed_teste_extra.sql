-- Corações Peludos — dados de teste ADICIONAIS (rode DEPOIS do supabase/seed.sql)
-- Cobre os fluxos: adotantes, interesses em todos os status, conversas, mensagens,
-- visitas, doações e respostas no fórum. Idempotente: pode rodar mais de uma vez.
-- Rode no SQL Editor do Supabase (role postgres, ignora RLS).
-- Obs.: são registros sem login (user_id nulo). Para testar login, crie usuários em
-- Authentication → Users; o trigger handle_new_user cria o profile automaticamente.

-- 1) Adotantes -------------------------------------------------------------
insert into public.profiles (id, account_type, name, email) values
 ('11000000-0000-0000-0000-000000000001','adopter','Mariana Souza Lima','mariana@teste.demo'),
 ('11000000-0000-0000-0000-000000000002','adopter','Carlos Eduardo Rocha','carlos@teste.demo'),
 ('11000000-0000-0000-0000-000000000003','adopter','Fernanda Alves Costa','fernanda@teste.demo')
on conflict (id) do nothing;

insert into public.adopters (id, profile_id, cpf, birth_date) values
 ('21000000-0000-0000-0000-000000000001','11000000-0000-0000-0000-000000000001','52998224725','1990-05-12'),
 ('21000000-0000-0000-0000-000000000002','11000000-0000-0000-0000-000000000002','11144477735','1995-08-30'),
 ('21000000-0000-0000-0000-000000000003','11000000-0000-0000-0000-000000000003','39053344705','1988-11-03')
on conflict (id) do nothing;

-- 2) Interesses de adoção (um por status) -----------------------------------
insert into public.interests (id, animal_id, adopter_id, status, housing_type, has_other_animals, experience_with_animals, message) values
 ('40000000-0000-0000-0000-000000000001','30000000-0000-0000-0000-000000000001','21000000-0000-0000-0000-000000000001','pending','Casa com quintal',false,'Tive cães por 10 anos.','Me apaixonei pela Luna!'),
 ('40000000-0000-0000-0000-000000000002','30000000-0000-0000-0000-000000000004','21000000-0000-0000-0000-000000000002','in_conversation','Casa com quintal',true,'Já adotei dois cães.','Posso conhecer o Bento neste fim de semana?'),
 ('40000000-0000-0000-0000-000000000003','30000000-0000-0000-0000-000000000003','21000000-0000-0000-0000-000000000003','visit_scheduled','Apartamento',false,'Primeira adoção, mas muito estudo sobre o tema.','A Amora se adapta bem a apartamento?'),
 ('40000000-0000-0000-0000-000000000004','30000000-0000-0000-0000-000000000008','21000000-0000-0000-0000-000000000001','approved','Casa com quintal',false,'Experiência com cães de grande porte.','Adoção do Zeca aprovada, obrigada!'),
 ('40000000-0000-0000-0000-000000000005','30000000-0000-0000-0000-000000000002','21000000-0000-0000-0000-000000000002','rejected','Apartamento pequeno',true,'Nenhuma.','Gostaria de adotar o Theo.'),
 ('40000000-0000-0000-0000-000000000006','30000000-0000-0000-0000-000000000005','21000000-0000-0000-0000-000000000003','cancelled','Apartamento',false,'Já tive gatos.','Desisti por mudança de cidade.')
on conflict (id) do nothing;

-- 3) Conversas e mensagens ---------------------------------------------------
insert into public.conversations (id, interest_id) values
 ('50000000-0000-0000-0000-000000000001','40000000-0000-0000-0000-000000000002'),
 ('50000000-0000-0000-0000-000000000002','40000000-0000-0000-0000-000000000003'),
 ('50000000-0000-0000-0000-000000000003','40000000-0000-0000-0000-000000000004')
on conflict (id) do nothing;

-- Bento/Amora pertencem à ONG Aurora (profile ...0002); Zeca à ONG Abrigo Vira-Lata (profile ...0004)
insert into public.messages (id, conversation_id, sender_id, content, created_at, read_at) values
 ('60000000-0000-0000-0000-000000000001','50000000-0000-0000-0000-000000000001','11000000-0000-0000-0000-000000000002','Olá! Tenho interesse no Bento. Ele se dá bem com outros cães?', now() - interval '3 days', now() - interval '3 days'),
 ('60000000-0000-0000-0000-000000000002','50000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000002','Oi, Carlos! O Bento é tranquilo e sociável. Podemos marcar uma visita.', now() - interval '2 days', now() - interval '2 days'),
 ('60000000-0000-0000-0000-000000000003','50000000-0000-0000-0000-000000000001','11000000-0000-0000-0000-000000000002','Perfeito, aguardo o horário!', now() - interval '1 day', null),
 ('60000000-0000-0000-0000-000000000004','50000000-0000-0000-0000-000000000002','11000000-0000-0000-0000-000000000003','Boa tarde! A Amora já está vacinada e castrada?', now() - interval '4 days', now() - interval '4 days'),
 ('60000000-0000-0000-0000-000000000005','50000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000002','Sim, tudo em dia! Proponho uma visita na quinta.', now() - interval '3 days', null),
 ('60000000-0000-0000-0000-000000000006','50000000-0000-0000-0000-000000000003','10000000-0000-0000-0000-000000000004','Parabéns, Mariana! Sua adoção do Zeca foi aprovada.', now() - interval '10 days', now() - interval '10 days'),
 ('60000000-0000-0000-0000-000000000007','50000000-0000-0000-0000-000000000003','11000000-0000-0000-0000-000000000001','Muito obrigada! Ele já está em casa e feliz.', now() - interval '9 days', now() - interval '9 days')
on conflict (id) do nothing;

-- 4) Visitas -----------------------------------------------------------------
insert into public.visits (id, interest_id, proposed_by, scheduled_at, note, status) values
 ('70000000-0000-0000-0000-000000000001','40000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000002', now() + interval '3 days', 'Sábado às 10h na sede.', 'proposed'),
 ('70000000-0000-0000-0000-000000000002','40000000-0000-0000-0000-000000000003','10000000-0000-0000-0000-000000000002', now() + interval '2 days', 'Quinta às 15h.', 'confirmed'),
 ('70000000-0000-0000-0000-000000000003','40000000-0000-0000-0000-000000000004','10000000-0000-0000-0000-000000000004', now() - interval '12 days', 'Visita de adaptação realizada.', 'completed'),
 ('70000000-0000-0000-0000-000000000004','40000000-0000-0000-0000-000000000005','10000000-0000-0000-0000-000000000001', now() - interval '6 days', 'Cancelada pelo adotante.', 'cancelled')
on conflict (id) do nothing;

-- 5) Doações (valor mínimo R$ 10; um por status) ------------------------------
insert into public.donations (id, organization_id, donor_id, amount, status, created_at, confirmed_at) values
 ('80000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000001','21000000-0000-0000-0000-000000000001', 50.00,'confirmed', now() - interval '15 days', now() - interval '14 days'),
 ('80000000-0000-0000-0000-000000000002','20000000-0000-0000-0000-000000000002','21000000-0000-0000-0000-000000000002',120.00,'confirmed', now() - interval '8 days',  now() - interval '7 days'),
 ('80000000-0000-0000-0000-000000000003','20000000-0000-0000-0000-000000000004','21000000-0000-0000-0000-000000000003', 25.00,'pending',   now() - interval '1 day',   null),
 ('80000000-0000-0000-0000-000000000004','20000000-0000-0000-0000-000000000001','21000000-0000-0000-0000-000000000003', 10.00,'cancelled', now() - interval '5 days',  null)
on conflict (id) do nothing;

-- 6) Respostas no fórum (sem duplicar se rodar de novo) -----------------------
insert into public.forum_replies (topic_id, author_id, content)
select t.id, '11000000-0000-0000-0000-000000000001'::uuid, 'Ótima dica! No meu caso, deixar um cantinho só dele ajudou muito.'
from public.forum_topics t
where t.title = 'Como preparar a casa para um novo amigo?'
  and not exists (select 1 from public.forum_replies r where r.topic_id = t.id and r.author_id = '11000000-0000-0000-0000-000000000001');

insert into public.forum_replies (topic_id, author_id, content)
select t.id, '11000000-0000-0000-0000-000000000002'::uuid, 'Passeios curtos duas vezes ao dia funcionam bem para o meu cachorro.'
from public.forum_topics t
where t.title = 'Rotina de passeios'
  and not exists (select 1 from public.forum_replies r where r.topic_id = t.id and r.author_id = '11000000-0000-0000-0000-000000000002');

insert into public.forum_replies (topic_id, author_id, content)
select t.id, '11000000-0000-0000-0000-000000000003'::uuid, 'Concordo! A castração previne vários problemas de saúde.'
from public.forum_topics t
where t.title = 'A importância da castração'
  and not exists (select 1 from public.forum_replies r where r.topic_id = t.id and r.author_id = '11000000-0000-0000-0000-000000000003');

-- 7) Conferência rápida --------------------------------------------------------
select 'adopters' as tabela, count(*) from public.adopters
union all select 'interests',     count(*) from public.interests
union all select 'conversations', count(*) from public.conversations
union all select 'messages',      count(*) from public.messages
union all select 'visits',        count(*) from public.visits
union all select 'donations',     count(*) from public.donations
union all select 'forum_replies', count(*) from public.forum_replies;
