-- ============================================================================
-- D&D Campaign Web Application - Supabase Schema, Triggers, RLS & Storage
-- Run this complete script in the Supabase SQL Editor.
-- ============================================================================

-- Enable UUID generation extension if not already enabled
create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. PROFILES TABLE & AUTOMATIC REGISTRATION TRIGGER
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  role text not null default 'player' check (role in ('dm', 'player')),
  created_at timestamptz not null default now()
);

-- Helper function to check whether the current authenticated user is a DM
-- SECURITY DEFINER prevents RLS recursion when referenced inside policies.
create or replace function public.is_dm()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'dm'
  );
$$;

-- Automatically create a profile row whenever a new user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  default_username text;
begin
  default_username := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'username'), ''),
    split_part(coalesce(new.email, 'adventurer'), '@', 1)
  );

  insert into public.profiles (id, username, role)
  values (new.id, default_username, 'player')
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- ============================================================================
-- 2. CHARACTERS TABLE
-- ============================================================================
create table if not exists public.characters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  race text not null,
  character_class text not null,
  level integer not null default 1 check (level >= 1 and level <= 20),
  status text not null default 'alive' check (status in ('alive', 'wounded', 'missing')),
  avatar_url text,
  short_bio text not null default '',
  backstory text not null default '',
  armor_class integer not null default 10 check (armor_class >= 0 and armor_class <= 40),
  max_hp integer not null default 10 check (max_hp >= 1),
  current_hp integer not null default 10 check (current_hp >= 0),
  speed integer not null default 30 check (speed >= 0),
  stats jsonb not null default '{
    "strength": 10,
    "dexterity": 10,
    "constitution": 10,
    "intelligence": 10,
    "wisdom": 10,
    "charisma": 10
  }'::jsonb,
  inventory text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_characters_user_id on public.characters(user_id);
create index if not exists idx_characters_created_at on public.characters(created_at desc);

-- ============================================================================
-- 3. MAP PINS TABLE
-- ============================================================================
create table if not exists public.map_pins (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  x_percent double precision not null check (x_percent >= 0 and x_percent <= 100),
  y_percent double precision not null check (y_percent >= 0 and y_percent <= 100),
  category text not null default 'city' check (category in ('city', 'dungeon', 'quest', 'danger')),
  created_at timestamptz not null default now()
);

create index if not exists idx_map_pins_category on public.map_pins(category);

-- ============================================================================
-- 4. ROW-LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

-- Enable RLS on all tables
alter table public.profiles enable row level security;
alter table public.characters enable row level security;
alter table public.map_pins enable row level security;

-- Table & function privileges for PostgREST roles (anon & authenticated)
-- Required so PostgreSQL allows queries to reach RLS policy evaluation.
grant usage on schema public to anon, authenticated;

grant select on public.profiles to anon, authenticated;
grant insert, update on public.profiles to authenticated;

grant select on public.characters to anon, authenticated;
grant insert, update, delete on public.characters to authenticated;

grant select on public.map_pins to anon, authenticated;
grant insert, update, delete on public.map_pins to authenticated;

grant execute on function public.is_dm() to anon, authenticated;

-- ---- PROFILES POLICIES ----
drop policy if exists "Profiles are viewable by everyone" on public.profiles;
create policy "Profiles are viewable by everyone"
  on public.profiles
  for select
  using (true);

drop policy if exists "Users can update their own username" on public.profiles;
create policy "Users can update their own username"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select p.role from public.profiles p where p.id = auth.uid())
  );

-- ---- CHARACTERS POLICIES ----
-- Reading characters is permitted for everyone (including unauthenticated guests)
drop policy if exists "Characters are viewable by everyone" on public.characters;
create policy "Characters are viewable by everyone"
  on public.characters
  for select
  using (true);

-- Creating characters is permitted ONLY for owner (auth.uid() = user_id) OR DM
drop policy if exists "Owners or DM can create characters" on public.characters;
create policy "Owners or DM can create characters"
  on public.characters
  for insert
  to authenticated
  with check (
    auth.uid() = user_id
    or public.is_dm()
  );

-- Updating characters is permitted ONLY for owner (auth.uid() = user_id) OR DM
drop policy if exists "Owners or DM can update characters" on public.characters;
create policy "Owners or DM can update characters"
  on public.characters
  for update
  to authenticated
  using (
    auth.uid() = user_id
    or public.is_dm()
  )
  with check (
    auth.uid() = user_id
    or public.is_dm()
  );

-- Deleting characters is permitted ONLY for owner (auth.uid() = user_id) OR DM
drop policy if exists "Owners or DM can delete characters" on public.characters;
create policy "Owners or DM can delete characters"
  on public.characters
  for delete
  to authenticated
  using (
    auth.uid() = user_id
    or public.is_dm()
  );

-- ---- MAP PINS POLICIES ----
-- Reading map pins is permitted for everyone (including unauthenticated guests)
drop policy if exists "Map pins are viewable by everyone" on public.map_pins;
create policy "Map pins are viewable by everyone"
  on public.map_pins
  for select
  using (true);

-- Creating map pins is permitted ONLY for DM
drop policy if exists "Only DM can insert map pins" on public.map_pins;
create policy "Only DM can insert map pins"
  on public.map_pins
  for insert
  to authenticated
  with check (public.is_dm());

-- Editing map pins is permitted ONLY for DM
drop policy if exists "Only DM can update map pins" on public.map_pins;
create policy "Only DM can update map pins"
  on public.map_pins
  for update
  to authenticated
  using (public.is_dm())
  with check (public.is_dm());

-- Deleting map pins is permitted ONLY for DM
drop policy if exists "Only DM can delete map pins" on public.map_pins;
create policy "Only DM can delete map pins"
  on public.map_pins
  for delete
  to authenticated
  using (public.is_dm());

-- ============================================================================
-- 5. SUPABASE STORAGE: AVATARS BUCKET & POLICIES
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do update set public = true;

drop policy if exists "Avatar images are publicly accessible" on storage.objects;
create policy "Avatar images are publicly accessible"
  on storage.objects
  for select
  using (bucket_id = 'avatars');

drop policy if exists "Authenticated users can upload avatars" on storage.objects;
create policy "Authenticated users can upload avatars"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'avatars');

drop policy if exists "Owners or DM can update avatars" on storage.objects;
create policy "Owners or DM can update avatars"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (auth.uid() = owner or public.is_dm())
  );

drop policy if exists "Owners or DM can delete avatars" on storage.objects;
create policy "Owners or DM can delete avatars"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and (auth.uid() = owner or public.is_dm())
  );

-- ============================================================================
-- HELPFUL TIP: PROMOTE A USER TO GAME MASTER (DM)
-- After registering an account in the app, run the following query replacing
-- 'YourUsername' with your nickname:
--
--   update public.profiles
--   set role = 'dm'
--   where username = 'YourUsername';
-- ============================================================================
