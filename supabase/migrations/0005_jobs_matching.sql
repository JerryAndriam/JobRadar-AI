-- ---------------------------------------------------------------------------
-- Offres normalisées et analyses
-- ---------------------------------------------------------------------------
create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  source_id uuid references public.sources (id) on delete set null,
  raw_item_id uuid references public.raw_items (id) on delete set null,
  canonical_url text,
  title text not null,
  company text,
  location text,
  contract_type text,
  description text,
  salary_text text,
  published_at timestamptz,
  expires_at timestamptz,
  status text not null default 'nouvelle',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint jobs_status_check check (
    status in ('nouvelle', 'analysée', 'pertinente', 'ignorée', 'expirée', 'archivée')
  ),
  constraint jobs_expires_after_published check (
    expires_at is null or published_at is null or expires_at >= published_at
  )
);

create table public.job_analyses (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs (id) on delete cascade,
  model_id text,
  prompt_version text,
  extracted_requirements jsonb not null default '[]'::jsonb,
  seniority text,
  risk_flags jsonb not null default '[]'::jsonb,
  confidence numeric(5,4) check (confidence is null or (confidence >= 0 and confidence <= 1)),
  summary text,
  analyzed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.job_matches (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs (id) on delete cascade,
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  score numeric(5,2) not null check (score >= 0 and score <= 100),
  score_breakdown jsonb not null default '{}'::jsonb,
  missing_requirements jsonb not null default '[]'::jsonb,
  matched_skills jsonb not null default '[]'::jsonb,
  calculated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint job_matches_unique_per_user unique (job_id, user_id)
);
