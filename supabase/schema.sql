-- MNN Forwarding Cargo: database setup
-- MNN shares MTG's Supabase project: run this in that same project, not a new one.
-- Dashboard -> SQL Editor -> New query -> paste -> Run.
-- Safe to re-run, and safe next to MTG's own schema: everything below either
-- already exists there (admins, cargo requests, cargo photos; this file brings
-- cargo requests up to date) or is MNN's own (air rates, keepalive, MNN's admin login).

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
-- Cargo requests: the website's Air Cargo and Sea Cargo quote forms. Customers
-- never touch the table directly: the website calls submit_cargo_request(),
-- which checks the data and saves it. Only admins can read, update or delete
-- requests (in /admin/requests).
-- Older rows may be "order" requests (buy it abroad and bring it to me) from the
-- earlier forms; MNN no longer offers that, but they stay readable.
-- ---------------------------------------------------------------------------
create table if not exists public.cargo_requests (
  id bigint generated always as identity (start with 1001) primary key,
  mode text not null default 'air' check (mode in ('air', 'sea')),
  kind text not null check (kind in ('order', 'freight')),   -- 'freight' = ship my goods (all new requests), 'order' = old buy-for-me requests
  container text check (container in ('lcl', '20ft', '40ft', '40hc', 'unsure')),  -- old sea requests only
  service text check (service in ('standard', 'express')),   -- air: weekly flight or express
  dropoff text,                                               -- air: 'Collection requested', or the drop-off point in older requests
  load_type text check (load_type in ('container', 'pallet')),  -- sea: full containers or pallets
  status text not null default 'new' check (status in ('new', 'in_progress', 'done', 'cancelled')),
  name text not null,
  phone text not null,
  email text not null,
  locale text not null default 'en',                          -- language the customer used: 'en' or 'sw'
  from_place text,
  to_place text,
  items jsonb not null default '[]',                          -- air: description, pieces, length, width, height (cm), weight (kg per piece);
                                                              -- sea pallets: the same plus pallet ('uk', 'euro', 'custom');
                                                              -- sea containers: description, container ('20ft', '40ft', '40hc'), count, weight (kg per container or null)
  photos text[] not null default '{}',                        -- old order requests only, in the cargo-photos bucket
  notes text not null default '',
  admin_notes text not null default '',                       -- MNN's own notes, never shown to the customer
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Brings a table made by an older schema up to date. Does nothing otherwise.
alter table public.cargo_requests
  add column if not exists mode text not null default 'air' check (mode in ('air', 'sea'));
alter table public.cargo_requests
  add column if not exists container text check (container in ('lcl', '20ft', '40ft', '40hc', 'unsure'));
alter table public.cargo_requests
  add column if not exists service text check (service in ('standard', 'express'));
alter table public.cargo_requests
  add column if not exists dropoff text;
alter table public.cargo_requests
  add column if not exists load_type text check (load_type in ('container', 'pallet'));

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
-- Older versions are dropped first, so there is only ever one submit_cargo_request:
-- the MTG website's older forms (12 arguments) keep working against this one,
-- because the newer arguments have defaults.
drop function if exists public.submit_cargo_request(text, text, text, text, text, text, text, jsonb, text, text[]);
drop function if exists public.submit_cargo_request(text, text, text, text, text, text, text, jsonb, text, text[], text, text);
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
  p_container text default null,
  p_service text default null,
  p_dropoff text default null,
  p_load_type text default null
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
  -- Sea freight: MNN's form sends the load type (containers or pallets); older forms sent a container.
  if p_mode = 'sea' and p_kind = 'freight'
     and (p_load_type is null or p_load_type not in ('container', 'pallet'))
     and (p_container is null or p_container not in ('lcl', '20ft', '40ft', '40hc', 'unsure')) then
    raise exception 'invalid container';
  end if;
  if p_service is not null and p_service not in ('standard', 'express') then raise exception 'invalid service'; end if;
  if char_length(coalesce(p_dropoff, '')) > 120 then raise exception 'invalid dropoff'; end if;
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

  insert into public.cargo_requests
    (mode, kind, container, service, dropoff, load_type, name, phone, email, locale, from_place, to_place, items, photos, notes)
  values (
    p_mode,
    p_kind,
    case when p_mode = 'sea' and p_kind = 'freight' and p_load_type is null then p_container end,
    case when p_mode = 'air' and p_kind = 'freight' then p_service end,
    case when p_mode = 'air' and p_kind = 'freight' then nullif(trim(p_dropoff), '') end,
    case when p_mode = 'sea' and p_kind = 'freight' then p_load_type end,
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

revoke execute on function public.submit_cargo_request(text, text, text, text, text, text, text, jsonb, text, text[], text, text, text, text, text) from public;
grant execute on function public.submit_cargo_request(text, text, text, text, text, text, text, jsonb, text, text[], text, text, text, text, text) to anon, authenticated;

grant select, update, delete on public.cargo_requests to authenticated;

-- Photos customers attached to old order requests (e.g. a screenshot of the product).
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
-- Air cargo rates and the next flight, shown on the website's Air Cargo page
-- and used for the price estimate in its quote form. One row; the owner edits
-- it at /admin/rates. The starting values are those on MNN's flyer.
-- ---------------------------------------------------------------------------
create table if not exists public.mnn_air_settings (
  id int primary key default 1 check (id = 1),
  rate_dar numeric(8, 2) not null default 7.50 check (rate_dar > 0),          -- £ per kg
  rate_zanzibar numeric(8, 2) not null default 7.00 check (rate_zanzibar > 0),
  rate_express numeric(8, 2) not null default 9.00 check (rate_express > 0),
  min_uk numeric(8, 2) not null default 3 check (min_uk > 0),                -- minimum kg charged
  min_usa numeric(8, 2) not null default 5 check (min_usa > 0),              -- no longer used: cargo is from the UK only
  min_express numeric(8, 2) not null default 55 check (min_express > 0),
  departure_date date,                                                       -- next flight; empty = not planned yet
  arrival_date date,
  closing_at timestamp,                                                      -- cargo cut-off, UK time
  -- no longer used: the website has no drop-off points
  dropoff_points text[] not null default '{"Birmingham","Manchester (Old Trafford)","Oxford"}',
  updated_at timestamptz not null default now()
);

insert into public.mnn_air_settings (id, departure_date, arrival_date, closing_at)
values (1, '2026-12-12', '2026-12-15', '2026-12-10 13:00')
on conflict (id) do nothing;

drop trigger if exists mnn_air_settings_touch on public.mnn_air_settings;
create trigger mnn_air_settings_touch before update on public.mnn_air_settings
  for each row execute function public.touch_updated_at();

alter table public.mnn_air_settings enable row level security;

drop policy if exists "air settings are public" on public.mnn_air_settings;
create policy "air settings are public" on public.mnn_air_settings
  for select to anon, authenticated using (true);

drop policy if exists "admins update air settings" on public.mnn_air_settings;
create policy "admins update air settings" on public.mnn_air_settings
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

grant select on public.mnn_air_settings to anon, authenticated;
grant update on public.mnn_air_settings to authenticated;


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
