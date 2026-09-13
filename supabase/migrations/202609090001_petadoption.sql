-- PetAdoption: execute this migration through the Supabase CLI or SQL Editor.
create extension if not exists pgcrypto;

create type public.account_type as enum ('adopter','organization','admin');
create type public.animal_species as enum ('dog','cat');
create type public.animal_size as enum ('small','medium','large');
create type public.animal_gender as enum ('male','female');
create type public.animal_status as enum ('available','in_process','adopted','archived');
create type public.interest_status as enum ('pending','in_conversation','visit_scheduled','approved','rejected','cancelled');
create type public.visit_status as enum ('proposed','confirmed','cancelled','completed');
create type public.donation_status as enum ('pending','confirmed','cancelled');
create type public.app_role as enum ('admin','moderator');

create table public.profiles (
  id uuid primary key default gen_random_uuid(), user_id uuid unique references auth.users(id) on delete cascade,
  account_type public.account_type not null, name text not null check (char_length(name) between 3 and 120),
  email text not null, avatar_url text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.adopters (
  id uuid primary key default gen_random_uuid(), profile_id uuid not null unique references public.profiles(id) on delete cascade,
  cpf text not null unique check (cpf ~ '^[0-9]{11}$'), birth_date date not null check (birth_date <= current_date - interval '18 years'), created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.organizations (
  id uuid primary key default gen_random_uuid(), profile_id uuid not null unique references public.profiles(id) on delete cascade,
  cnpj text not null unique check (cnpj ~ '^[0-9]{14}$'), foundation_date date not null, cep text not null, city text not null, state char(2) not null,
  address text not null, description text default '', logo_url text, is_verified boolean not null default false,
  pix_type text, pix_key text, donation_limit numeric(12,2) check (donation_limit is null or donation_limit >= 10), created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.animals (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete restrict,
  name text not null check(char_length(name) between 1 and 80), species public.animal_species not null, breed text, size public.animal_size not null,
  age smallint not null check(age >= 0 and age <= 40), gender public.animal_gender not null, description text not null check(char_length(description) >= 10),
  history text, city text not null, state char(2) not null, status public.animal_status not null default 'available',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), adopted_at timestamptz
);
create table public.animal_photos (
  id uuid primary key default gen_random_uuid(), animal_id uuid not null references public.animals(id) on delete cascade, storage_path text not null,
  url text not null, is_primary boolean not null default false, created_at timestamptz not null default now()
);
create unique index one_primary_animal_photo on public.animal_photos(animal_id) where is_primary;
create table public.interests (
  id uuid primary key default gen_random_uuid(), animal_id uuid not null references public.animals(id) on delete restrict,
  adopter_id uuid not null references public.adopters(id) on delete restrict, status public.interest_status not null default 'pending', housing_type text not null,
  has_other_animals boolean not null, experience_with_animals text not null, message text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create unique index one_active_interest_per_adopter on public.interests(animal_id, adopter_id) where status not in ('rejected','cancelled');
create table public.conversations (id uuid primary key default gen_random_uuid(), interest_id uuid not null unique references public.interests(id) on delete cascade, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table public.messages (id uuid primary key default gen_random_uuid(), conversation_id uuid not null references public.conversations(id) on delete cascade, sender_id uuid not null references public.profiles(id) on delete restrict, content text not null check(char_length(content) between 1 and 2000), created_at timestamptz not null default now(), read_at timestamptz);
create table public.visits (id uuid primary key default gen_random_uuid(), interest_id uuid not null references public.interests(id) on delete cascade, proposed_by uuid not null references public.profiles(id), scheduled_at timestamptz not null, note text, status public.visit_status not null default 'proposed', created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table public.forum_categories (id uuid primary key default gen_random_uuid(), slug text not null unique, name text not null, description text, created_at timestamptz not null default now());
create table public.forum_topics (id uuid primary key default gen_random_uuid(), category_id uuid not null references public.forum_categories(id) on delete restrict, author_id uuid not null references public.profiles(id) on delete restrict, title text not null check(char_length(title) between 5 and 160), content text not null check(char_length(content) between 10 and 10000), is_locked boolean not null default false, is_hidden boolean not null default false, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table public.forum_replies (id uuid primary key default gen_random_uuid(), topic_id uuid not null references public.forum_topics(id) on delete cascade, author_id uuid not null references public.profiles(id) on delete restrict, content text not null check(char_length(content) between 2 and 5000), is_hidden boolean not null default false, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table public.content_reports (id uuid primary key default gen_random_uuid(), reporter_id uuid not null references public.profiles(id), topic_id uuid references public.forum_topics(id) on delete cascade, reply_id uuid references public.forum_replies(id) on delete cascade, reason text not null, created_at timestamptz not null default now(), check ((topic_id is not null)::int + (reply_id is not null)::int = 1));
create table public.posts (id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade, title text not null check(char_length(title) between 3 and 160), content text not null, image_url text, published boolean not null default false, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table public.donations (id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete restrict, donor_id uuid references public.adopters(id) on delete set null, amount numeric(12,2) not null check(amount >= 10), status public.donation_status not null default 'pending', created_at timestamptz not null default now(), confirmed_at timestamptz);
create table public.user_roles (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade, role public.app_role not null, unique(user_id, role));

create index animals_discovery_idx on public.animals(status, species, state, city);
create index messages_conversation_idx on public.messages(conversation_id, created_at);
create index interests_adopter_idx on public.interests(adopter_id, status);

create or replace function public.current_profile_id() returns uuid language sql stable security definer set search_path = public as $$ select id from public.profiles where user_id = auth.uid() $$;
create or replace function public.has_role(required_role public.app_role) returns boolean language sql stable security definer set search_path = public as $$ select exists(select 1 from public.user_roles where user_id = auth.uid() and role = required_role) $$;
create or replace function public.is_organization_owner(org_id uuid) returns boolean language sql stable security definer set search_path = public as $$ select exists(select 1 from public.organizations o join public.profiles p on p.id = o.profile_id where o.id = org_id and p.user_id = auth.uid()) $$;
create or replace function public.is_interest_participant(interest uuid) returns boolean language sql stable security definer set search_path = public as $$ select exists(select 1 from public.interests i join public.adopters a on a.id=i.adopter_id join public.profiles ap on ap.id=a.profile_id where i.id=interest and ap.user_id=auth.uid()) or exists(select 1 from public.interests i join public.animals an on an.id=i.animal_id join public.organizations o on o.id=an.organization_id join public.profiles op on op.id=o.profile_id where i.id=interest and op.user_id=auth.uid()) $$;
create or replace function public.touch_updated_at() returns trigger language plpgsql as $$ begin new.updated_at = now(); return new; end $$;
create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();
create trigger animals_touch before update on public.animals for each row execute function public.touch_updated_at();
create trigger interests_touch before update on public.interests for each row execute function public.touch_updated_at();
create trigger topics_touch before update on public.forum_topics for each row execute function public.touch_updated_at();
create trigger replies_touch before update on public.forum_replies for each row execute function public.touch_updated_at();
create trigger posts_touch before update on public.posts for each row execute function public.touch_updated_at();

-- Public projections deliberately omit Pix keys, CPF/CNPJ, user IDs and private fields.
create view public.organizations_public as
  select o.id, p.name, p.avatar_url as logo_url, o.city, o.state, o.description, o.foundation_date, o.is_verified
  from public.organizations o join public.profiles p on p.id=o.profile_id;
create view public.animals_public as
  select a.id, a.organization_id, a.name, a.species, a.breed, a.size, a.age, a.gender, a.description, a.history, a.city, a.state, a.status, a.created_at,
    o.name as organization_name, o.logo_url as organization_logo_url, o.is_verified as organization_verified,
    (select ap.url from public.animal_photos ap where ap.animal_id=a.id order by ap.is_primary desc, ap.created_at asc limit 1) as photo_url
  from public.animals a join public.organizations_public o on o.id=a.organization_id
  where a.status in ('available','in_process','adopted');
grant select on public.animals_public, public.organizations_public to anon, authenticated;
create or replace function public.get_public_statistics() returns table(organizations bigint, available_animals bigint, adopted_animals bigint, total_donated numeric) language sql stable security definer set search_path=public as $$ select (select count(*) from organizations), (select count(*) from animals where status='available'), (select count(*) from animals where status='adopted'), coalesce((select sum(amount) from donations where status='confirmed'),0) $$;
grant execute on function public.get_public_statistics() to anon, authenticated;

-- Profile bootstrap runs after Auth signup. Detail records are created by the protected server action.
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$ begin insert into public.profiles(user_id,account_type,name,email) values(new.id, coalesce((new.raw_user_meta_data->>'account_type')::public.account_type,'adopter'), coalesce(new.raw_user_meta_data->>'name',split_part(new.email,'@',1)),new.email); return new; end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

alter table public.profiles enable row level security; alter table public.adopters enable row level security; alter table public.organizations enable row level security; alter table public.animals enable row level security; alter table public.animal_photos enable row level security; alter table public.interests enable row level security; alter table public.conversations enable row level security; alter table public.messages enable row level security; alter table public.visits enable row level security; alter table public.forum_categories enable row level security; alter table public.forum_topics enable row level security; alter table public.forum_replies enable row level security; alter table public.content_reports enable row level security; alter table public.posts enable row level security; alter table public.donations enable row level security; alter table public.user_roles enable row level security;

create policy "read own profile" on public.profiles for select using (user_id=auth.uid() or public.has_role('admin'));
create policy "update own profile" on public.profiles for update using (user_id=auth.uid()) with check (user_id=auth.uid() and account_type=(select account_type from public.profiles where user_id=auth.uid()));
create policy "own adopter details" on public.adopters for all using (profile_id=public.current_profile_id()) with check(profile_id=public.current_profile_id());
create policy "read own organization" on public.organizations for select using(profile_id=public.current_profile_id() or public.has_role('admin'));
create policy "organization details" on public.organizations for update using(profile_id=public.current_profile_id()) with check(profile_id=public.current_profile_id() and is_verified=(select is_verified from public.organizations where id=organizations.id));
create policy "admin verifies organizations" on public.organizations for update using(public.has_role('admin')) with check(public.has_role('admin'));
create policy "private animal management read" on public.animals for select using(public.is_organization_owner(organization_id) or public.has_role('admin'));
create policy "manage own animals" on public.animals for all using(public.is_organization_owner(organization_id)) with check(public.is_organization_owner(organization_id));
create policy "public photos" on public.animal_photos for select using(true);
create policy "manage photos of own animals" on public.animal_photos for all using(exists(select 1 from public.animals a where a.id=animal_id and public.is_organization_owner(a.organization_id))) with check(exists(select 1 from public.animals a where a.id=animal_id and public.is_organization_owner(a.organization_id)));
create policy "interest participants read" on public.interests for select using(public.is_interest_participant(id));
create policy "adopter creates interest" on public.interests for insert with check(adopter_id in (select id from public.adopters where profile_id=public.current_profile_id()) and exists(select 1 from public.animals where id=animal_id and status='available'));
create policy "adopter cancels own interest" on public.interests for update using(adopter_id in (select id from public.adopters where profile_id=public.current_profile_id())) with check(status='cancelled');
create policy "org manages related interests" on public.interests for update using(exists(select 1 from public.animals a where a.id=animal_id and public.is_organization_owner(a.organization_id)));
create policy "participants read conversations" on public.conversations for select using(public.is_interest_participant(interest_id));
create policy "participants create conversation" on public.conversations for insert with check(public.is_interest_participant(interest_id));
create policy "participants read messages" on public.messages for select using(exists(select 1 from public.conversations c where c.id=conversation_id and public.is_interest_participant(c.interest_id)));
create policy "participants send messages" on public.messages for insert with check(sender_id=public.current_profile_id() and exists(select 1 from public.conversations c where c.id=conversation_id and public.is_interest_participant(c.interest_id)));
create policy "participants update messages" on public.messages for update using(exists(select 1 from public.conversations c where c.id=conversation_id and public.is_interest_participant(c.interest_id)));
create policy "visit participants" on public.visits for all using(public.is_interest_participant(interest_id)) with check(public.is_interest_participant(interest_id));
create policy "forum categories public" on public.forum_categories for select using(true);
create policy "admins manage categories" on public.forum_categories for all using(public.has_role('admin')) with check(public.has_role('admin'));
create policy "forum topics public" on public.forum_topics for select using(not is_hidden); create policy "members create topics" on public.forum_topics for insert with check(author_id=public.current_profile_id());
create policy "admins moderate topics" on public.forum_topics for update using(public.has_role('admin') or public.has_role('moderator')) with check(public.has_role('admin') or public.has_role('moderator'));
create policy "forum replies public" on public.forum_replies for select using(not is_hidden); create policy "members create replies" on public.forum_replies for insert with check(author_id=public.current_profile_id() and exists(select 1 from public.forum_topics t where t.id=topic_id and not t.is_locked));
create policy "admins moderate replies" on public.forum_replies for update using(public.has_role('admin') or public.has_role('moderator')) with check(public.has_role('admin') or public.has_role('moderator'));
create policy "members report content" on public.content_reports for insert with check(reporter_id=public.current_profile_id());
create policy "published posts public" on public.posts for select using(published or public.is_organization_owner(organization_id)); create policy "org manages posts" on public.posts for all using(public.is_organization_owner(organization_id)) with check(public.is_organization_owner(organization_id));
create policy "donors see own donations" on public.donations for select using(donor_id in(select id from public.adopters where profile_id=public.current_profile_id()) or public.is_organization_owner(organization_id));
create policy "adopters create donations" on public.donations for insert with check(donor_id in(select id from public.adopters where profile_id=public.current_profile_id()) and amount>=10 and (select donation_limit is null or amount <= donation_limit from public.organizations where id=organization_id));
create policy "org confirms donations" on public.donations for update using(public.is_organization_owner(organization_id));
create policy "admins read roles" on public.user_roles for select using(user_id=auth.uid() or public.has_role('admin'));

-- Storage: create bucket in dashboard first, then enable policies below.
create policy "public animal image read" on storage.objects for select using(bucket_id='animal-photos');
create policy "org uploads animal photo" on storage.objects for insert to authenticated with check(bucket_id='animal-photos' and (storage.foldername(name))[1] = public.current_profile_id()::text);
create policy "org removes own photo" on storage.objects for delete to authenticated using(bucket_id='animal-photos' and (storage.foldername(name))[1] = public.current_profile_id()::text);

alter publication supabase_realtime add table public.messages;
