-- Corações Peludos — Passos 1 e 2: fluxo de adoção (interesse do adotante + painel da ONG)
-- Rode no SQL Editor DEPOIS da migration 202609090001. Pode ser executada mais de uma vez.

-- 1) Bucket público para as fotos dos animais ---------------------------------
insert into storage.buckets (id, name, public)
values ('animal-photos', 'animal-photos', true)
on conflict (id) do update set public = true;

-- 2) Adotante só enxergava 'animals' se fosse ONG dona; a policy de insert de
--    interesse consultava essa tabela e SEMPRE falhava. Usamos uma função segura.
create or replace function public.animal_is_available(a uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.animals where id = a and status = 'available')
$$;
grant execute on function public.animal_is_available(uuid) to authenticated;

drop policy if exists "adopter creates interest" on public.interests;
create policy "adopter creates interest" on public.interests for insert with check (
  adopter_id in (select id from public.adopters where profile_id = public.current_profile_id())
  and public.animal_is_available(animal_id)
  and status = 'pending'
);

-- 3) ONG pode criar o próprio cadastro (antes só existia select/update) ---------
drop policy if exists "org creates own organization" on public.organizations;
create policy "org creates own organization" on public.organizations for insert to authenticated with check (
  profile_id = public.current_profile_id()
  and is_verified = false
  and exists (select 1 from public.profiles p where p.id = profile_id and p.account_type = 'organization')
);

-- 4) ONG só altera interesses dos SEUS animais (a policy antiga não tinha WITH CHECK)
drop policy if exists "org manages related interests" on public.interests;
create policy "org manages related interests" on public.interests for update
  using (exists (select 1 from public.animals a where a.id = animal_id and public.is_organization_owner(a.organization_id)))
  with check (exists (select 1 from public.animals a where a.id = animal_id and public.is_organization_owner(a.organization_id)));

-- 5) Lista de interessados para a ONG (nome/e-mail do adotante, sem expor CPF) --
create or replace function public.get_organization_interests()
returns table (
  id uuid, animal_id uuid, animal_name text, animal_species text, animal_status text,
  adopter_name text, adopter_email text, status text, housing_type text,
  has_other_animals boolean, experience_with_animals text, message text, created_at timestamptz
)
language sql stable security definer set search_path = public as $$
  select i.id, i.animal_id, an.name, an.species::text, an.status::text,
         p.name, p.email, i.status::text, i.housing_type,
         i.has_other_animals, i.experience_with_animals, i.message, i.created_at
  from public.interests i
  join public.animals an on an.id = i.animal_id
  join public.organizations o on o.id = an.organization_id
  join public.adopters a on a.id = i.adopter_id
  join public.profiles p on p.id = a.profile_id
  where o.profile_id = public.current_profile_id()
  order by i.created_at desc
$$;
grant execute on function public.get_organization_interests() to authenticated;

-- 6) Status do animal acompanha o andamento dos interesses ----------------------
create or replace function public.sync_animal_with_interest()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status is not distinct from old.status then return new; end if;

  if new.status = 'approved' then
    update public.animals set status = 'adopted', adopted_at = now() where id = new.animal_id;
    update public.interests set status = 'rejected'
      where animal_id = new.animal_id and id <> new.id
        and status in ('pending', 'in_conversation', 'visit_scheduled');

  elsif new.status in ('in_conversation', 'visit_scheduled') then
    update public.animals set status = 'in_process' where id = new.animal_id and status = 'available';

  elsif new.status in ('rejected', 'cancelled') then
    update public.animals set status = 'available'
      where id = new.animal_id and status = 'in_process'
        and not exists (
          select 1 from public.interests
          where animal_id = new.animal_id and id <> new.id
            and status in ('in_conversation', 'visit_scheduled')
        );
  end if;
  return new;
end $$;

drop trigger if exists interests_sync_animal on public.interests;
create trigger interests_sync_animal after update of status on public.interests
  for each row execute function public.sync_animal_with_interest();
