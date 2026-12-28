-- ---------------------------------------------------------------------------
-- Profil candidat
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  user_id uuid not null unique references auth.users (id) on delete cascade,
  full_name text,
  contact_email text,
  phone text,
  location text,
  summary text,
  years_experience numeric(4,1) check (years_experience is null or years_experience >= 0),
  languages jsonb not null default '[]'::jsonb,
  availability text,
  preferences jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_id_matches_user_id check (id = user_id)
);

create table public.profile_skills (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  skill_name text not null,
  normalized_name text not null,
  level text,
  years_experience numeric(4,1) check (years_experience is null or years_experience >= 0),
  category text,
  source text not null default 'manual',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profile_skills_normalized_name_not_blank check (btrim(normalized_name) <> ''),
  constraint profile_skills_unique_per_profile unique (profile_id, normalized_name)
);

create table public.work_experiences (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  employer text not null,
  role text not null,
  start_date date,
  end_date date,
  is_current boolean not null default false,
  description text,
  skills jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint work_experiences_dates_valid check (
    start_date is null or end_date is null or end_date >= start_date
  )
);
