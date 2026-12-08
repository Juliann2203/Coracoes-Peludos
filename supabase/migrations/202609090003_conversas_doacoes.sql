-- Corações Peludos — Passos 3 e 4: conversas, visitas e doações
-- Rode no SQL Editor DEPOIS das migrations 0001 e 0002. Pode ser executada mais de uma vez.

------------------------------------------------------------------------------
-- A) Funções de apoio (SECURITY DEFINER: as policies não conseguem ler tabelas
--    de outros usuários, então a checagem acontece aqui dentro)
------------------------------------------------------------------------------
create or replace function public.is_conversation_participant(conv uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.conversations c where c.id = conv and public.is_interest_participant(c.interest_id))
$$;

create or replace function public.can_send_message(conv uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.conversations c join public.interests i on i.id = c.interest_id
    where c.id = conv and i.status in ('in_conversation', 'visit_scheduled', 'approved')
      and public.is_interest_participant(i.id))
$$;

create or replace function public.interest_accepts_visits(interest uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.interests i where i.id = interest and i.status in ('in_conversation', 'visit_scheduled'))
$$;

create or replace function public.donation_amount_allowed(org uuid, amt numeric)
returns boolean language sql stable security definer set search_path = public as $$
  select amt >= 10 and exists (
    select 1 from public.organizations o
    where o.id = org and nullif(trim(o.pix_key), '') is not null
      and (o.donation_limit is null or amt <= o.donation_limit))
$$;

grant execute on function public.is_conversation_participant(uuid), public.can_send_message(uuid),
  public.interest_accepts_visits(uuid), public.donation_amount_allowed(uuid, numeric) to authenticated;

------------------------------------------------------------------------------
-- B) CONVERSAS: criadas automaticamente quando a ONG inicia a conversa
------------------------------------------------------------------------------
create or replace function public.interest_side_effects()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status is not distinct from old.status then return new; end if;
  if new.status in ('in_conversation', 'visit_scheduled') then
    insert into public.conversations (interest_id) values (new.id) on conflict (interest_id) do nothing;
  elsif new.status in ('rejected', 'cancelled') then
    update public.visits set status = 'cancelled' where interest_id = new.id and status in ('proposed', 'confirmed');
  end if;
  return new;
end $$;

drop trigger if exists interests_side_effects on public.interests;
create trigger interests_side_effects after update of status on public.interests
  for each row execute function public.interest_side_effects();

-- interesses que já estavam em andamento antes desta migration
insert into public.conversations (interest_id)
select id from public.interests where status in ('in_conversation', 'visit_scheduled', 'approved')
on conflict (interest_id) do nothing;

-- Mensagens: só envia quem participa e enquanto o processo está ativo
drop policy if exists "participants send messages" on public.messages;
create policy "participants send messages" on public.messages for insert with check (
  sender_id = public.current_profile_id() and public.can_send_message(conversation_id));

-- Marcar como lida: apenas mensagens do OUTRO lado
drop policy if exists "participants update messages" on public.messages;
create policy "participants update messages" on public.messages for update
  using (public.is_conversation_participant(conversation_id) and sender_id <> public.current_profile_id())
  with check (public.is_conversation_participant(conversation_id) and sender_id <> public.current_profile_id());

create or replace function public.messages_guard()
returns trigger language plpgsql as $$
begin
  if new.content is distinct from old.content or new.sender_id is distinct from old.sender_id
     or new.conversation_id is distinct from old.conversation_id or new.created_at is distinct from old.created_at then
    raise exception 'Mensagens não podem ser editadas.' using errcode = '42501';
  end if;
  return new;
end $$;
drop trigger if exists messages_guard_trg on public.messages;
create trigger messages_guard_trg before update on public.messages for each row execute function public.messages_guard();

-- Realtime das mensagens (ignora se já estiver habilitado)
do $$ begin
  alter publication supabase_realtime add table public.messages;
exception when duplicate_object then null;
end $$;

-- Lista de conversas do usuário logado (adotante ou ONG), com nome do outro lado
create or replace function public.get_my_conversations()
returns table (
  conversation_id uuid, interest_id uuid, animal_id uuid, animal_name text, interest_status text,
  other_name text, last_message text, last_message_at timestamptz, unread_count bigint
)
language sql stable security definer set search_path = public as $$
  select c.id, i.id, an.id, an.name, i.status::text,
         case when ap.id = public.current_profile_id() then op.name else ap.name end,
         lm.content,
         coalesce(lm.created_at, c.created_at),
         (select count(*) from public.messages m
           where m.conversation_id = c.id and m.read_at is null and m.sender_id <> public.current_profile_id())
  from public.conversations c
  join public.interests i on i.id = c.interest_id
  join public.animals an on an.id = i.animal_id
  join public.organizations o on o.id = an.organization_id
  join public.profiles op on op.id = o.profile_id
  join public.adopters a on a.id = i.adopter_id
  join public.profiles ap on ap.id = a.profile_id
  left join lateral (
    select m.content, m.created_at from public.messages m where m.conversation_id = c.id order by m.created_at desc limit 1
  ) lm on true
  where ap.id = public.current_profile_id() or op.id = public.current_profile_id()
  order by coalesce(lm.created_at, c.created_at) desc
$$;
grant execute on function public.get_my_conversations() to authenticated;

-- A lista de interessados da ONG agora informa a conversa de cada pedido
drop function if exists public.get_organization_interests();
create function public.get_organization_interests()
returns table (
  id uuid, animal_id uuid, animal_name text, animal_species text, animal_status text,
  adopter_name text, adopter_email text, status text, housing_type text,
  has_other_animals boolean, experience_with_animals text, message text, created_at timestamptz,
  conversation_id uuid
)
language sql stable security definer set search_path = public as $$
  select i.id, i.animal_id, an.name, an.species::text, an.status::text,
         p.name, p.email, i.status::text, i.housing_type,
         i.has_other_animals, i.experience_with_animals, i.message, i.created_at,
         cv.id
  from public.interests i
  join public.animals an on an.id = i.animal_id
  join public.organizations o on o.id = an.organization_id
  join public.adopters a on a.id = i.adopter_id
  join public.profiles p on p.id = a.profile_id
  left join public.conversations cv on cv.interest_id = i.id
  where o.profile_id = public.current_profile_id()
  order by i.created_at desc
$$;
grant execute on function public.get_organization_interests() to authenticated;

------------------------------------------------------------------------------
-- C) VISITAS: uma parte propõe, a OUTRA confirma
------------------------------------------------------------------------------
drop policy if exists "visit participants" on public.visits;
drop policy if exists "visit participants read" on public.visits;
drop policy if exists "visit participants propose" on public.visits;
drop policy if exists "visit participants update" on public.visits;

create policy "visit participants read" on public.visits for select using (public.is_interest_participant(interest_id));
create policy "visit participants propose" on public.visits for insert with check (
  public.is_interest_participant(interest_id) and public.interest_accepts_visits(interest_id)
  and proposed_by = public.current_profile_id() and status = 'proposed' and scheduled_at > now());
create policy "visit participants update" on public.visits for update
  using (public.is_interest_participant(interest_id)) with check (public.is_interest_participant(interest_id));

create or replace function public.visits_guard()
returns trigger language plpgsql as $$
begin
  if new.interest_id is distinct from old.interest_id or new.proposed_by is distinct from old.proposed_by
     or new.scheduled_at is distinct from old.scheduled_at then
    raise exception 'Não é possível alterar os dados da visita.' using errcode = '42501';
  end if;
  if old.status in ('cancelled', 'completed') and new.status is distinct from old.status then
    raise exception 'Esta visita já foi encerrada.' using errcode = '42501';
  end if;
  if new.status = 'confirmed' and old.status is distinct from 'confirmed'
     and public.current_profile_id() is not null and public.current_profile_id() = old.proposed_by then
    raise exception 'A visita precisa ser confirmada pela outra parte.' using errcode = '42501';
  end if;
  return new;
end $$;
drop trigger if exists visits_guard_trg on public.visits;
create trigger visits_guard_trg before update on public.visits for each row execute function public.visits_guard();
drop trigger if exists visits_touch on public.visits;
create trigger visits_touch before update on public.visits for each row execute function public.touch_updated_at();

-- Visita confirmada => pedido fica "visita agendada"; sem visitas confirmadas => volta a "em conversa"
create or replace function public.visits_sync_interest()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'confirmed' then
    update public.interests set status = 'visit_scheduled' where id = new.interest_id and status = 'in_conversation';
  elsif tg_op = 'UPDATE' and old.status = 'confirmed' and new.status = 'cancelled' then
    if not exists (select 1 from public.visits where interest_id = new.interest_id and status = 'confirmed' and id <> new.id) then
      update public.interests set status = 'in_conversation' where id = new.interest_id and status = 'visit_scheduled';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists visits_sync_interest_trg on public.visits;
create trigger visits_sync_interest_trg after insert or update of status on public.visits
  for each row execute function public.visits_sync_interest();

------------------------------------------------------------------------------
-- D) DOAÇÕES
------------------------------------------------------------------------------
-- ONGs que já cadastraram Pix (sem expor a chave)
create or replace function public.list_donation_organizations()
returns table (id uuid, name text, city text, state text, is_verified boolean, donation_limit numeric)
language sql stable security definer set search_path = public as $$
  select o.id, p.name, o.city, o.state, o.is_verified, o.donation_limit
  from public.organizations o join public.profiles p on p.id = o.profile_id
  where nullif(trim(o.pix_key), '') is not null
  order by p.name
$$;
grant execute on function public.list_donation_organizations() to anon, authenticated;

-- A policy antiga lia 'organizations' como adotante (sempre vazio) e nunca permitia doar
drop policy if exists "adopters create donations" on public.donations;
create policy "adopters create donations" on public.donations for insert with check (
  donor_id in (select id from public.adopters where profile_id = public.current_profile_id())
  and status = 'pending' and public.donation_amount_allowed(organization_id, amount));

-- Doador pode cancelar a própria doação pendente
drop policy if exists "donor cancels own pending donation" on public.donations;
create policy "donor cancels own pending donation" on public.donations for update
  using (donor_id in (select id from public.adopters where profile_id = public.current_profile_id()) and status = 'pending')
  with check (status = 'cancelled');

-- Valor/ONG/doador nunca mudam; doação finalizada não muda mais; confirmação carimba a data
create or replace function public.donations_guard()
returns trigger language plpgsql as $$
begin
  if new.amount is distinct from old.amount or new.organization_id is distinct from old.organization_id
     or new.donor_id is distinct from old.donor_id then
    raise exception 'Não é possível alterar os dados da doação.' using errcode = '42501';
  end if;
  if old.status <> 'pending' and new.status is distinct from old.status then
    raise exception 'Esta doação já foi finalizada.' using errcode = '42501';
  end if;
  if new.status = 'confirmed' and old.status <> 'confirmed' then new.confirmed_at := now(); end if;
  return new;
end $$;
drop trigger if exists donations_guard_trg on public.donations;
create trigger donations_guard_trg before update on public.donations for each row execute function public.donations_guard();

-- A chave Pix só é entregue ao DOADOR, de uma doação pendente
create or replace function public.get_donation_pix(donation uuid)
returns table (org_name text, pix_type text, pix_key text, amount numeric, status text)
language sql stable security definer set search_path = public as $$
  select p.name, o.pix_type, o.pix_key, d.amount, d.status::text
  from public.donations d
  join public.organizations o on o.id = d.organization_id
  join public.profiles p on p.id = o.profile_id
  where d.id = donation and d.status = 'pending'
    and d.donor_id in (select a.id from public.adopters a where a.profile_id = public.current_profile_id())
$$;
grant execute on function public.get_donation_pix(uuid) to authenticated;

-- Doações recebidas pela ONG, com nome do doador
create or replace function public.get_organization_donations()
returns table (id uuid, donor_name text, amount numeric, status text, created_at timestamptz, confirmed_at timestamptz)
language sql stable security definer set search_path = public as $$
  select d.id, coalesce(p.name, 'Doador anônimo'), d.amount, d.status::text, d.created_at, d.confirmed_at
  from public.donations d
  join public.organizations o on o.id = d.organization_id
  left join public.adopters a on a.id = d.donor_id
  left join public.profiles p on p.id = a.profile_id
  where o.profile_id = public.current_profile_id()
  order by d.created_at desc
$$;
grant execute on function public.get_organization_donations() to authenticated;
