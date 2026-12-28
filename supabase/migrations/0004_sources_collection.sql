-- ---------------------------------------------------------------------------
-- Sources et collecte
-- ---------------------------------------------------------------------------
create table public.sources (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  source_type text not null,
  label text not null,
  url text,
  enabled boolean not null default true,
  schedule text,
  config jsonb not null default '{}'::jsonb,
  last_run_at timestamptz,
  status text not null default 'planifiée',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sources_type_check check (
    source_type in ('facebook', 'linkedin', 'jobboard', 'rss', 'api', 'manual', 'other')
  ),
  constraint sources_status_check check (
    status in ('planifiée', 'en_cours', 'réussie', 'partielle', 'échouée', 'désactivée')
  )
);

create table public.source_runs (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null references public.sources (id) on delete cascade,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  status text not null default 'en_cours',
  items_seen integer not null default 0 check (items_seen >= 0),
  items_new integer not null default 0 check (items_new >= 0),
  items_failed integer not null default 0 check (items_failed >= 0),
  error_summary text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint source_runs_status_check check (
    status in ('planifiée', 'en_cours', 'réussie', 'partielle', 'échouée', 'désactivée')
  ),
  constraint source_runs_ended_after_started check (ended_at is null or ended_at >= started_at)
);

create table public.raw_items (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null references public.sources (id) on delete cascade,
  external_id text,
  canonical_url text,
  raw_text text,
  published_at timestamptz,
  collected_at timestamptz not null default now(),
  content_hash text,
  parse_status text not null default 'collecté',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint raw_items_parse_status_check check (
    parse_status in ('collecté', 'parsée', 'normalisée', 'ignorée', 'erreur')
  ),
  constraint raw_items_external_id_per_source unique (source_id, external_id)
);
