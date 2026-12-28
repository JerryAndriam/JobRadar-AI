-- ---------------------------------------------------------------------------
-- Profil candidat : suppression de la disponibilité, formations et projets
-- ---------------------------------------------------------------------------

alter table public.profiles drop column if exists availability;

-- Formations
create table public.profile_educations (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  institution text not null,
  degree text not null,
  field_of_study text,
  start_date date,
  end_date date,
  is_current boolean not null default false,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profile_educations_dates_valid check (
    start_date is null or end_date is null or end_date >= start_date
  )
);

create index profile_educations_profile_id_idx on public.profile_educations (profile_id);
create trigger set_profile_educations_updated_at
  before update on public.profile_educations
  for each row execute function public.set_updated_at();

alter table public.profile_educations enable row level security;

create policy "profile_educations_select_own" on public.profile_educations
  for select using (
    public.is_service_role()
    or exists (
      select 1 from public.profiles p
      where p.id = profile_id and p.user_id = auth.uid()
    )
  );
create policy "profile_educations_insert_own" on public.profile_educations
  for insert with check (
    public.is_service_role()
    or exists (
      select 1 from public.profiles p
      where p.id = profile_id and p.user_id = auth.uid()
    )
  );
create policy "profile_educations_update_own" on public.profile_educations
  for update using (
    public.is_service_role()
    or exists (
      select 1 from public.profiles p
      where p.id = profile_id and p.user_id = auth.uid()
    )
  ) with check (
    public.is_service_role()
    or exists (
      select 1 from public.profiles p
      where p.id = profile_id and p.user_id = auth.uid()
    )
  );
create policy "profile_educations_delete_own" on public.profile_educations
  for delete using (
    public.is_service_role()
    or exists (
      select 1 from public.profiles p
      where p.id = profile_id and p.user_id = auth.uid()
    )
  );

-- Projets
create table public.profile_projects (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  role text,
  url text,
  start_date date,
  end_date date,
  is_current boolean not null default false,
  description text,
  technologies jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profile_projects_dates_valid check (
    start_date is null or end_date is null or end_date >= start_date
  ),
  constraint profile_projects_technologies_array check (jsonb_typeof(technologies) = 'array')
);

create index profile_projects_profile_id_idx on public.profile_projects (profile_id);
create trigger set_profile_projects_updated_at
  before update on public.profile_projects
  for each row execute function public.set_updated_at();

alter table public.profile_projects enable row level security;

create policy "profile_projects_select_own" on public.profile_projects
  for select using (
    public.is_service_role()
    or exists (
      select 1 from public.profiles p
      where p.id = profile_id and p.user_id = auth.uid()
    )
  );
create policy "profile_projects_insert_own" on public.profile_projects
  for insert with check (
    public.is_service_role()
    or exists (
      select 1 from public.profiles p
      where p.id = profile_id and p.user_id = auth.uid()
    )
  );
create policy "profile_projects_update_own" on public.profile_projects
  for update using (
    public.is_service_role()
    or exists (
      select 1 from public.profiles p
      where p.id = profile_id and p.user_id = auth.uid()
    )
  ) with check (
    public.is_service_role()
    or exists (
      select 1 from public.profiles p
      where p.id = profile_id and p.user_id = auth.uid()
    )
  );
create policy "profile_projects_delete_own" on public.profile_projects
  for delete using (
    public.is_service_role()
    or exists (
      select 1 from public.profiles p
      where p.id = profile_id and p.user_id = auth.uid()
    )
  );

-- Droits Data API explicites pour les nouvelles tables
grant select, insert, update, delete on public.profile_educations, public.profile_projects to authenticated;
grant all privileges on public.profile_educations, public.profile_projects to service_role;
revoke select, insert, update, delete on public.profile_educations, public.profile_projects from anon;
