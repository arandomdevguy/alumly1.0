-- ==========================================================================
-- ALUMLY — Table & RLS Policies pour l'Annuaire des Alumnis (alumni_directory)
-- À exécuter une seule fois dans Supabase -> SQL Editor
-- ==========================================================================

create table if not exists public.alumni_directory (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(trim(full_name)) >= 2),
  promo integer not null check (promo >= 2010 and promo <= 2040),
  school text not null check (char_length(trim(school)) >= 2),
  linkedin_url text not null check (
    linkedin_url ~* '^https?://([a-z0-9-]+\.)?linkedin\.com/.+'
  ),
  status text not null default 'pending' check (
    status in ('pending', 'approved', 'rejected')
  ),
  created_at timestamptz not null default now()
);

-- Index pour accélérer le tri et les recherches
create index if not exists idx_alumni_directory_status_promo
  on public.alumni_directory (status, promo desc, full_name asc);

create index if not exists idx_alumni_directory_school
  on public.alumni_directory (lower(school));

-- Activation de la sécurité ligne par ligne (RLS)
alter table public.alumni_directory enable row level security;

-- 1. Tout le monde peut consulter uniquement les profils approuvés
drop policy if exists "Public can view approved alumni" on public.alumni_directory;
create policy "Public can view approved alumni"
  on public.alumni_directory
  for select
  to anon, authenticated
  using (status = 'approved');

-- 2. Tout alumni peut envoyer une demande (strictement en statut 'pending')
drop policy if exists "Anyone can submit pending alumni request" on public.alumni_directory;
create policy "Anyone can submit pending alumni request"
  on public.alumni_directory
  for insert
  to anon, authenticated
  with check (status = 'pending');

-- 3. Seuls les admins (table profiles.role = 'admin') peuvent voir toutes les demandes
drop policy if exists "Admins can view all alumni requests" on public.alumni_directory;
create policy "Admins can view all alumni requests"
  on public.alumni_directory
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.profiles
      where profiles.id = auth.uid()
        and profiles.role = 'admin'
    )
  );

-- 4. Seuls les admins peuvent valider / refuser / modifier une demande
drop policy if exists "Admins can update alumni requests" on public.alumni_directory;
create policy "Admins can update alumni requests"
  on public.alumni_directory
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.profiles
      where profiles.id = auth.uid()
        and profiles.role = 'admin'
    )
  )
  with check (
    exists (
      select 1
      from public.profiles
      where profiles.id = auth.uid()
        and profiles.role = 'admin'
    )
  );

-- 5. Seuls les admins peuvent supprimer une fiche
drop policy if exists "Admins can delete alumni entries" on public.alumni_directory;
create policy "Admins can delete alumni entries"
  on public.alumni_directory
  for delete
  to authenticated
  using (
    exists (
      select 1
      from public.profiles
      where profiles.id = auth.uid()
        and profiles.role = 'admin'
    )
  );
