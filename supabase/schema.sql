-- MNN Forwarding Cargo: database setup
-- MNN shares MTG's Supabase project: run this in that same project, not a new one.
-- Dashboard -> SQL Editor -> New query -> paste -> Run.
-- Safe to re-run, and safe next to MTG's own schema: everything below either
-- already exists there with the same definition (admins, cargo requests,
-- cargo photos) or is new for MNN (keepalive, MNN's admin login).

-- ---------------------------------------------------------------------------
-- Admins: only users listed here can see and manage the cargo requests.
-- Shared with MTG: an admin here is also an admin of the MTG shop, and the other way round.
-- ---------------------------------------------------------------------------
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.admins enable row level security;

drop policy if exists "admins read own row" on public.admins;
create policy "admins read own row" on public.admins
  for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;

-- Keeps updated_at current on every change.
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Cargo requests: the website's Air Cargo Order / Freight and Sea Cargo
-- Order / Freight forms. Customers never touch the table directly: the website calls
-- submit_cargo_request(), which checks the data and saves it. Only admins can
-- read, update or delete requests (in /admin/requests).
-- ---------------------------------------------------------------------------
create table if not exists public.cargo_requests (
  id bigint generated always as identity (start with 1001) primary key,
  mode text not null default 'air' check (mode in ('air', 'sea')),
  kind text not null check (kind in ('order', 'freight')),   -- 'order' = buy and bring for me, 'freight' = ship my goods
  container text check (container in ('lcl', '20ft', '40ft', '40hc', 'unsure')),  -- sea freight only
  status text not null default 'new' check (status in ('new', 'in_progress', 'done', 'cancelled')),
  name text not null,
  phone text not null,
  email text not null,
  locale text not null default 'en',                          -- language the customer used: 'en' or 'sw'
  from_place text,                                            -- freight only
  to_place text,                                              -- freight only
  items jsonb not null default '[]',                          -- order: name, qty, link, photos; freight: description, pieces, length, width, height (cm), weight (kg per piece)
  photos text[] not null default '{}',                        -- every photo path in items, in the cargo-photos bucket
  notes text not null default '',
  admin_notes text not null default '',                       -- MNN's own notes, never shown to the customer
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Brings a table made by an older MTG schema (air cargo only) up to date. Does nothing otherwise.
alter table public.cargo_requests
  add column if not exists mode text not null default 'air' check (mode in ('air', 'sea'));
alter table public.cargo_requests
  add column if not exists container text check (container in ('lcl', '20ft', '40ft', '40hc', 'unsure'));

create index if not exists cargo_requests_created_idx on public.cargo_requests (created_at desc);
create index if not exists cargo_requests_status_idx on public.cargo_requests (status);

drop trigger if exists cargo_requests_touch on public.cargo_requests;
create trigger cargo_requests_touch before update on public.cargo_requests
  for each row execute function public.touch_updated_at();

alter table public.cargo_requests enable row level security;

drop policy if exists "admins read cargo requests" on public.cargo_requests;
create policy "admins read cargo requests" on public.cargo_requests
  for select to authenticated using (public.is_admin());

drop policy if exists "admins update cargo requests" on public.cargo_requests;
create policy "admins update cargo requests" on public.cargo_requests
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admins delete cargo requests" on public.cargo_requests;
create policy "admins delete cargo requests" on public.cargo_requests
  for delete to authenticated using (public.is_admin());

-- The one way in for customers. The website checks the form first; this checks
-- again (anyone can call it with the public key) and returns the request number.
-- (Replaces the older air-only version an older MTG schema may have created.)
drop function if exists public.submit_cargo_request(text, text, text, text, text, text, text, jsonb, text, text[]);
create or replace function public.submit_cargo_request(
  p_kind text,
  p_name text,
  p_phone text,
  p_email text,
  p_locale text,
  p_from text,
  p_to text,
  p_items jsonb,
  p_notes text,
  p_photos text[],
  p_mode text default 'air',
  p_container text default null
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_id bigint;
begin
  if p_mode is null or p_mode not in ('air', 'sea') then raise exception 'invalid mode'; end if;
  if p_kind is null or p_kind not in ('order', 'freight') then raise exception 'invalid kind'; end if;
  if p_mode = 'sea' and p_kind = 'freight'
     and (p_container is null or p_container not in ('lcl', '20ft', '40ft', '40hc', 'unsure')) then
    raise exception 'invalid container';
  end if;
  if char_length(coalesce(trim(p_name), '')) not between 2 and 120 then raise exception 'invalid name'; end if;
  if char_length(coalesce(trim(p_phone), '')) not between 7 and 30 then raise exception 'invalid phone'; end if;
  if char_length(coalesce(p_email, '')) > 200 or coalesce(p_email, '') !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'invalid email';
  end if;
  if jsonb_typeof(p_items) is distinct from 'array'
     or jsonb_array_length(p_items) not between 1 and 30
     or pg_column_size(p_items) > 30000 then
    raise exception 'invalid items';
  end if;
  if p_kind = 'freight' and (
       char_length(coalesce(trim(p_from), '')) not between 2 and 120
    or char_length(coalesce(trim(p_to), '')) not between 2 and 120) then
    raise exception 'invalid route';
  end if;
  if char_length(coalesce(p_notes, '')) > 2000 then raise exception 'invalid notes'; end if;
  if cardinality(coalesce(p_photos, '{}')) > 30
     or exists (select 1 from unnest(coalesce(p_photos, '{}')) as path
                where path !~ '^incoming/[0-9a-f-]{36}\.jpg$') then
    raise exception 'invalid photos';
  end if;

  -- A simple brake on floods: at most 5 requests per phone or email in 10 minutes.
  if (select count(*) from public.cargo_requests
      where created_at > now() - interval '10 minutes'
        and (phone = trim(p_phone) or lower(email) = lower(trim(p_email)))) >= 5 then
    raise exception 'too many requests';
  end if;

  insert into public.cargo_requests (mode, kind, container, name, phone, email, locale, from_place, to_place, items, photos, notes)
  values (
    p_mode,
    p_kind,
    case when p_mode = 'sea' and p_kind = 'freight' then p_container end,
    trim(p_name),
    trim(p_phone),
    lower(trim(p_email)),
    case when p_locale = 'sw' then 'sw' else 'en' end,
    case when p_kind = 'freight' then trim(p_from) end,
    case when p_kind = 'freight' then trim(p_to) end,
    p_items,
    coalesce(p_photos, '{}'),
    coalesce(trim(p_notes), '')
  )
  returning id into new_id;

  return new_id;
end;
$$;

revoke execute on function public.submit_cargo_request(text, text, text, text, text, text, text, jsonb, text, text[], text, text) from public;
grant execute on function public.submit_cargo_request(text, text, text, text, text, text, text, jsonb, text, text[], text, text) to anon, authenticated;

grant select, update, delete on public.cargo_requests to authenticated;

-- Photos customers attach to an order (e.g. a screenshot of the product).
-- Private bucket: anyone can upload into incoming/, only admins can view or delete.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('cargo-photos', 'cargo-photos', false, 5242880, array['image/jpeg'])
on conflict (id) do nothing;

drop policy if exists "anyone uploads cargo photos" on storage.objects;
create policy "anyone uploads cargo photos" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'cargo-photos' and (storage.foldername(name))[1] = 'incoming');

drop policy if exists "admins read cargo photos" on storage.objects;
create policy "admins read cargo photos" on storage.objects
  for select to authenticated using (bucket_id = 'cargo-photos' and public.is_admin());

drop policy if exists "admins delete cargo photos" on storage.objects;
create policy "admins delete cargo photos" on storage.objects
  for delete to authenticated using (bucket_id = 'cargo-photos' and public.is_admin());


-- ---------------------------------------------------------------------------
-- Keepalive: the website calls this once a day (/api/keepalive), so the free
-- Supabase plan doesn't pause the project after a quiet week. It reads nothing.
-- ---------------------------------------------------------------------------
create or replace function public.keepalive()
returns boolean
language sql
stable
set search_path = ''
as $$
  select true;
$$;

grant execute on function public.keepalive() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- The owner's admin access. Create the login first (Authentication -> Users ->
-- Add user, email info@mnnforwardingcargo.com, tick "Auto confirm"), then run this
-- file again: this line finds the login and makes it an admin. Before the login
-- exists it does nothing, and running it twice is harmless.
-- For a staff account, run the same line with their email.
-- ---------------------------------------------------------------------------
insert into public.admins (user_id)
select id from auth.users where email = 'info@mnnforwardingcargo.com'
on conflict (user_id) do nothing;
