-- =====================================================================
-- Sri Jambukeswara Swamy Sivalayam: Supabase schema
-- Run this whole file once in Supabase → SQL Editor → New query → Run.
-- =====================================================================

-- ---------- Admins ----------------------------------------------------
-- A user can sign in to the dashboard only if their auth user id is listed here.
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz default now()
);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- ---------- Site settings (single row, id = 1) ------------------------
create table if not exists public.site_settings (
  id int primary key default 1 check (id = 1),
  temple_name text default 'Sri Jambukeswara Swamy Sivalayam',
  temple_name_te text default 'శ్రీ జంబుకేశ్వర స్వామి శివాలయం',
  tagline text default 'Om Namah Shivaya',
  village text default 'Mangalam Gramam',
  address text,
  phone text default '+91 9000919277',
  whatsapp text,
  email text,
  map_lat double precision,
  map_lng double precision,
  about_history text,
  about_features text,
  notice text,
  devotees_count text default '10000+',
  -- payments
  upi_id text,
  payee_name text,
  qr_image_url text,
  bank_details text,
  donation_note text,
  -- social
  youtube_channel_id text,
  youtube_channel_url text,
  instagram_url text,
  facebook_url text,
  updated_at timestamptz default now()
);
insert into public.site_settings (id) values (1) on conflict do nothing;

-- ---------- Darshan timings -------------------------------------------
create table if not exists public.timings (
  id uuid primary key default gen_random_uuid(),
  label text not null,             -- e.g. 'Morning Darshan'
  days int[] not null default '{0,1,2,3,4,5,6}', -- 0=Sun ... 6=Sat
  open_time time not null,
  close_time time not null,
  note text,
  sort int default 0
);

-- ---------- Poojas / sevas (also used as payment purposes) -----------
create table if not exists public.poojas (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  schedule text,                    -- e.g. 'Every Monday, 6:00 AM'
  days int[] default '{}',          -- weekdays it happens (for "Today's Poojas")
  amount numeric(10,2),             -- suggested amount, null = any amount
  active boolean default true,
  sort int default 0,
  kind text not null default 'seva' check (kind in ('seva', 'donation')) -- 'donation' = fund shown only in the donation form
);
alter table public.poojas add column if not exists kind text not null default 'seva' check (kind in ('seva', 'donation'));

-- ---------- Events / festivals ----------------------------------------
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  starts_at timestamptz not null,
  ends_at timestamptz,
  image_url text,
  featured boolean default false,   -- featured events drive the countdown
  published boolean default true,
  created_at timestamptz default now()
);

-- ---------- Gallery ---------------------------------------------------
create table if not exists public.gallery (
  id uuid primary key default gen_random_uuid(),
  image_url text not null,
  caption text,
  category text default 'Temple',   -- Temple / Daily Pooja / Festivals / Annadanam
  sort int default 0,
  created_at timestamptz default now()
);

-- ---------- Posts (admin pastes any link: YouTube, Shorts, Instagram, Facebook…)
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  url text not null,
  caption text,
  active boolean default true,
  created_at timestamptz default now()
);

-- ---------- Payments submitted by devotees ----------------------------
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  ref text unique not null,         -- receipt reference shown to devotee
  payer_name text not null,
  phone text not null,
  email text,
  gotram text,
  amount numeric(10,2) not null check (amount > 0),
  purpose text not null,            -- 'General Donation', pooja name, etc.
  method text not null default 'UPI', -- UPI / QR / Bank Transfer / Cash
  txn_ref text,                     -- UPI transaction ID / UTR
  paid_at timestamptz not null default now(),
  pooja_date date,                  -- date devotee wants the pooja performed
  screenshot_path text,             -- path in private 'payment-proofs' bucket
  note text,
  status text not null default 'pending' check (status in ('pending','verified','rejected')),
  admin_note text,
  created_at timestamptz default now()
);
create index if not exists payments_created_idx on public.payments (created_at desc);

-- ---------- YouTube cache (written by the edge function) --------------
create table if not exists public.youtube_cache (
  id int primary key default 1 check (id = 1),
  data jsonb,
  fetched_at timestamptz
);

-- =====================================================================
-- Row Level Security
-- =====================================================================
alter table public.admins          enable row level security;
alter table public.site_settings   enable row level security;
alter table public.timings         enable row level security;
alter table public.poojas          enable row level security;
alter table public.events          enable row level security;
alter table public.gallery         enable row level security;
alter table public.posts           enable row level security;
alter table public.payments        enable row level security;
alter table public.youtube_cache   enable row level security;

-- Admins table: admins can see who is an admin.
drop policy if exists "admins read" on public.admins;
create policy "admins read" on public.admins for select using (public.is_admin());

-- Public content: everyone reads, only admins write.
do $$
declare t text;
begin
  foreach t in array array['site_settings','timings','poojas','gallery','posts','youtube_cache'] loop
    execute format('drop policy if exists "public read" on public.%I', t);
    execute format('create policy "public read" on public.%I for select using (true)', t);
    execute format('drop policy if exists "admin write" on public.%I', t);
    execute format('create policy "admin write" on public.%I for all using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

-- Events: public sees published ones, admins see all.
drop policy if exists "public read" on public.events;
create policy "public read" on public.events for select using (published or public.is_admin());
drop policy if exists "admin write" on public.events;
create policy "admin write" on public.events for all using (public.is_admin()) with check (public.is_admin());

-- Payments: anyone can SUBMIT (always as pending); only admins can read/update/delete.
drop policy if exists "anyone submit" on public.payments;
create policy "anyone submit" on public.payments for insert
  with check (status = 'pending' and admin_note is null);
drop policy if exists "admin read" on public.payments;
create policy "admin read" on public.payments for select using (public.is_admin());
drop policy if exists "admin update" on public.payments;
create policy "admin update" on public.payments for update using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin delete" on public.payments;
create policy "admin delete" on public.payments for delete using (public.is_admin());

-- =====================================================================
-- Storage buckets
--   media           : public photos (gallery, events, QR code). Admin upload only.
--   payment-proofs  : private payment screenshots. Anyone uploads, only admins view.
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 3145728, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('payment-proofs', 'payment-proofs', false, 2097152, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

drop policy if exists "media public read" on storage.objects;
create policy "media public read" on storage.objects for select using (bucket_id = 'media');
drop policy if exists "media admin write" on storage.objects;
create policy "media admin write" on storage.objects for insert with check (bucket_id = 'media' and public.is_admin());
drop policy if exists "media admin update" on storage.objects;
create policy "media admin update" on storage.objects for update using (bucket_id = 'media' and public.is_admin());
drop policy if exists "media admin delete" on storage.objects;
create policy "media admin delete" on storage.objects for delete using (bucket_id = 'media' and public.is_admin());

drop policy if exists "proofs anyone upload" on storage.objects;
create policy "proofs anyone upload" on storage.objects for insert with check (bucket_id = 'payment-proofs');
drop policy if exists "proofs admin read" on storage.objects;
create policy "proofs admin read" on storage.objects for select using (bucket_id = 'payment-proofs' and public.is_admin());
drop policy if exists "proofs admin delete" on storage.objects;
create policy "proofs admin delete" on storage.objects for delete using (bucket_id = 'payment-proofs' and public.is_admin());

-- =====================================================================
-- Starter content (edit later from the dashboard)
-- =====================================================================
insert into public.timings (label, open_time, close_time, sort)
select * from (values
  ('Morning Darshan', '06:00'::time, '12:00'::time, 1),
  ('Evening Darshan', '17:00'::time, '20:30'::time, 2)
) v where not exists (select 1 from public.timings);

-- Only a General Donation fund to start with; poojas, sevas and other funds are added by the admin.
insert into public.poojas (name, kind, sort)
select 'General Donation', 'donation', 0
where not exists (select 1 from public.poojas);

-- =====================================================================
-- AFTER creating your admin login (Authentication → Users → Add user),
-- run this once, replacing the email:
--   insert into public.admins (user_id)
--   select id from auth.users where email = 'admin@example.com';
-- =====================================================================
