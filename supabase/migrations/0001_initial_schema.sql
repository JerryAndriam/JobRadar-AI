-- JobRadar AI — schéma initial (lot 2)
-- Source de vérité : PostgreSQL/Supabase. RLS activée sur toutes les tables exposées.
-- Aucune donnée secrète ici. Les clés service_role restent côté serveur.

begin;

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------------
-- Utilitaires
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.is_service_role()
returns boolean
language sql
stable
as $$
  select coalesce((auth.jwt() ->> 'role') = 'service_role', false);
$$;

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
    start_date is null
    or end_date is null
    or end_date >= start_date
  )
);

-- ---------------------------------------------------------------------------
-- Documents (métadonnées ; fichiers dans le bucket privé jobradar-documents)
-- ---------------------------------------------------------------------------
create table public.candidate_documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  type text not null,
  storage_path text not null,
  file_name text not null,
  mime_type text not null,
  size_bytes bigint check (size_bytes is null or size_bytes >= 0),
  version integer not null default 1 check (version >= 1),
  parent_document_id uuid references public.candidate_documents (id) on delete set null,
  is_primary boolean not null default false,
  status text not null default 'actif',
  checksum_sha256 text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint candidate_documents_type_check check (
    type in ('cv_original', 'cv_adapted', 'motivation_letter', 'attachment')
  ),
  constraint candidate_documents_status_check check (
    status in ('actif', 'remplacé', 'archivé', 'suppression_en_attente')
  ),
  constraint candidate_documents_mime_check check (mime_type = 'application/pdf'),
  constraint candidate_documents_storage_path_not_blank check (btrim(storage_path) <> ''),
  constraint candidate_documents_storage_path_unique unique (storage_path),
  constraint candidate_documents_parent_not_self check (
    parent_document_id is null or parent_document_id <> id
  )
);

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
  constraint source_runs_ended_after_started check (
    ended_at is null or ended_at >= started_at
  )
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
-- ---------------------------------------------------------------------------
-- Candidatures, snapshots d'approbation et événements
-- ---------------------------------------------------------------------------
create table public.applications (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs (id) on delete restrict,
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  status text not null default 'draft',
  cover_email_subject text,
  cover_email_body text,
  recipient text,
  channel text not null default 'email',
  selected_cv_id uuid references public.candidate_documents (id) on delete set null,
  selected_motivation_letter_id uuid references public.candidate_documents (id) on delete set null,
  approval_snapshot_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint applications_status_check check (
    status in (
      'draft', 'needs_review', 'approved', 'sending', 'sent',
      'send_failed', 'response_received', 'interview', 'rejected', 'closed'
    )
  ),
  constraint applications_channel_check check (
    channel in ('email', 'form', 'linkedin', 'other')
  )
);

create table public.application_documents (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications (id) on delete cascade,
  document_id uuid not null references public.candidate_documents (id) on delete restrict,
  document_role text not null,
  created_at timestamptz not null default now(),
  constraint application_documents_role_check check (
    document_role in ('cv', 'motivation_letter', 'attachment', 'other')
  ),
  constraint application_documents_unique_role unique (application_id, document_id, document_role)
);

create table public.approval_snapshots (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications (id) on delete cascade,
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  payload_json jsonb not null,
  payload_hash text not null,
  approved_at timestamptz not null default now(),
  approved_by uuid not null references auth.users (id) on delete restrict,
  invalidated_at timestamptz,
  created_at timestamptz not null default now(),
  constraint approval_snapshots_hash_not_blank check (btrim(payload_hash) <> ''),
  constraint approval_snapshots_invalidation_check check (
    invalidated_at is null or invalidated_at >= approved_at
  )
);

-- La FK est ajoutée après création de approval_snapshots.
alter table public.applications
  add constraint applications_approval_snapshot_fk
  foreign key (approval_snapshot_id)
  references public.approval_snapshots (id)
  on delete set null;

create table public.application_events (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications (id) on delete cascade,
  event_type text not null,
  details jsonb not null default '{}'::jsonb,
  actor uuid references auth.users (id) on delete set null,
  actor_type text not null default 'user',
  created_at timestamptz not null default now(),
  constraint application_events_actor_type_check check (
    actor_type in ('user', 'system', 'agent', 'workflow')
  )
);

-- ---------------------------------------------------------------------------
-- Notifications, runs de workflow, audit
-- ---------------------------------------------------------------------------
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  type text not null,
  title text not null,
  body text,
  target_type text,
  target_id uuid,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.workflow_runs (
  id uuid primary key default gen_random_uuid(),
  workflow_name text not null,
  correlation_id uuid,
  related_entity_type text,
  related_entity_id uuid,
  status text not null,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  error_code text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint workflow_runs_status_check check (
    status in ('queued', 'running', 'completed', 'failed', 'cancelled', 'skipped')
  ),
  constraint workflow_runs_ended_after_started check (
    ended_at is null or ended_at >= started_at
  )
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (user_id) on delete set null,
  actor_type text not null,
  actor_id uuid,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint audit_logs_actor_type_check check (
    actor_type in ('user', 'system', 'agent', 'workflow', 'admin')
  )
);

-- ---------------------------------------------------------------------------
-- Index
-- ---------------------------------------------------------------------------
create index profiles_user_id_idx on public.profiles (user_id);
create index profile_skills_profile_id_idx on public.profile_skills (profile_id);
create index work_experiences_profile_id_idx on public.work_experiences (profile_id);

create index candidate_documents_user_id_idx on public.candidate_documents (user_id);
create index candidate_documents_status_idx on public.candidate_documents (status);
create index candidate_documents_parent_id_idx on public.candidate_documents (parent_document_id);

create index sources_user_id_idx on public.sources (user_id);
create index sources_status_idx on public.sources (status);
create index sources_type_idx on public.sources (source_type);

create index source_runs_source_id_idx on public.source_runs (source_id);
create index source_runs_status_idx on public.source_runs (status);
create index source_runs_started_at_idx on public.source_runs (started_at desc);

create index raw_items_source_id_idx on public.raw_items (source_id);
create index raw_items_collected_at_idx on public.raw_items (collected_at desc);
create index raw_items_canonical_url_idx on public.raw_items (canonical_url);
create index raw_items_content_hash_idx on public.raw_items (content_hash);

create index jobs_user_id_idx on public.jobs (user_id);
create index jobs_source_id_idx on public.jobs (source_id);
create index jobs_status_idx on public.jobs (status);
create index jobs_published_at_idx on public.jobs (published_at desc);
create index jobs_created_at_idx on public.jobs (created_at desc);
create index jobs_canonical_url_idx on public.jobs (canonical_url);
create unique index jobs_user_canonical_url_uidx
  on public.jobs (user_id, canonical_url)
  where canonical_url is not null;
create unique index jobs_user_content_hash_uidx
  on public.jobs (user_id, source_id, md5(coalesce(description, '') || '|' || coalesce(title, '')))
  where canonical_url is null;

create index job_analyses_job_id_idx on public.job_analyses (job_id);
create index job_analyses_analyzed_at_idx on public.job_analyses (analyzed_at desc);

create index job_matches_job_id_idx on public.job_matches (job_id);
create index job_matches_user_id_idx on public.job_matches (user_id);
create index job_matches_score_idx on public.job_matches (score desc);

create index applications_user_id_idx on public.applications (user_id);
create index applications_job_id_idx on public.applications (job_id);
create index applications_status_idx on public.applications (status);
create index applications_created_at_idx on public.applications (created_at desc);

create index application_documents_application_id_idx on public.application_documents (application_id);
create index application_documents_document_id_idx on public.application_documents (document_id);

create index approval_snapshots_application_id_idx on public.approval_snapshots (application_id);
create index approval_snapshots_user_id_idx on public.approval_snapshots (user_id);
create unique index approval_snapshots_one_active_uidx
  on public.approval_snapshots (application_id)
  where invalidated_at is null;

create index application_events_application_id_idx on public.application_events (application_id);
create index application_events_created_at_idx on public.application_events (created_at desc);

create index notifications_user_id_idx on public.notifications (user_id);
create index notifications_read_at_idx on public.notifications (read_at);
create index notifications_created_at_idx on public.notifications (created_at desc);

create index workflow_runs_status_idx on public.workflow_runs (status);
create index workflow_runs_correlation_id_idx on public.workflow_runs (correlation_id);
create index workflow_runs_started_at_idx on public.workflow_runs (started_at desc);

create index audit_logs_user_id_idx on public.audit_logs (user_id);
create index audit_logs_entity_idx on public.audit_logs (entity_type, entity_id);
create index audit_logs_created_at_idx on public.audit_logs (created_at desc);
-- ---------------------------------------------------------------------------
-- Triggers updated_at
-- ---------------------------------------------------------------------------
create trigger set_profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger set_profile_skills_updated_at before update on public.profile_skills
  for each row execute function public.set_updated_at();
create trigger set_work_experiences_updated_at before update on public.work_experiences
  for each row execute function public.set_updated_at();
create trigger set_candidate_documents_updated_at before update on public.candidate_documents
  for each row execute function public.set_updated_at();
create trigger set_sources_updated_at before update on public.sources
  for each row execute function public.set_updated_at();
create trigger set_source_runs_updated_at before update on public.source_runs
  for each row execute function public.set_updated_at();
create trigger set_raw_items_updated_at before update on public.raw_items
  for each row execute function public.set_updated_at();
create trigger set_jobs_updated_at before update on public.jobs
  for each row execute function public.set_updated_at();
create trigger set_job_analyses_updated_at before update on public.job_analyses
  for each row execute function public.set_updated_at();
create trigger set_job_matches_updated_at before update on public.job_matches
  for each row execute function public.set_updated_at();
create trigger set_applications_updated_at before update on public.applications
  for each row execute function public.set_updated_at();
create trigger set_workflow_runs_updated_at before update on public.workflow_runs
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Création automatique du profil à l'inscription Supabase Auth
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, user_id, contact_email, full_name)
  values (
    new.id,
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Cohérence des relations inter-tables (anti association inter-utilisateurs)
-- ---------------------------------------------------------------------------
create or replace function public.enforce_candidate_document_owner()
returns trigger
language plpgsql
as $$
declare
  parent_owner uuid;
begin
  if new.storage_path is null or btrim(new.storage_path) = '' then
    raise exception 'storage_path requis';
  end if;

  if split_part(new.storage_path, '/', 1) <> new.user_id::text then
    raise exception 'storage_path doit commencer par user_id';
  end if;

  if new.parent_document_id is not null then
    select user_id into parent_owner
    from public.candidate_documents
    where id = new.parent_document_id;

    if parent_owner is null then
      raise exception 'document parent introuvable';
    end if;
    if parent_owner <> new.user_id then
      raise exception 'le document parent appartient à un autre utilisateur';
    end if;
  end if;

  return new;
end;
$$;

create trigger enforce_candidate_document_owner_trigger
  before insert or update on public.candidate_documents
  for each row execute function public.enforce_candidate_document_owner();

create or replace function public.enforce_application_consistency()
returns trigger
language plpgsql
as $$
declare
  job_owner uuid;
  cv_owner uuid;
  letter_owner uuid;
  snapshot_app uuid;
  snapshot_owner uuid;
  snapshot_invalidated timestamptz;
begin
  select user_id into job_owner from public.jobs where id = new.job_id;
  if job_owner is null then
    raise exception 'offre introuvable';
  end if;
  if job_owner <> new.user_id then
    raise exception 'l''offre appartient à un autre utilisateur';
  end if;

  if new.selected_cv_id is not null then
    select user_id into cv_owner from public.candidate_documents where id = new.selected_cv_id;
    if cv_owner is null then
      raise exception 'CV introuvable';
    end if;
    if cv_owner <> new.user_id then
      raise exception 'le CV appartient à un autre utilisateur';
    end if;
  end if;

  if new.selected_motivation_letter_id is not null then
    select user_id into letter_owner from public.candidate_documents where id = new.selected_motivation_letter_id;
    if letter_owner is null then
      raise exception 'lettre introuvable';
    end if;
    if letter_owner <> new.user_id then
      raise exception 'la lettre appartient à un autre utilisateur';
    end if;
  end if;

  if new.approval_snapshot_id is not null then
    select application_id, user_id, invalidated_at
      into snapshot_app, snapshot_owner, snapshot_invalidated
    from public.approval_snapshots
    where id = new.approval_snapshot_id;

    if snapshot_app is null then
      raise exception 'snapshot d''approbation introuvable';
    end if;
    if snapshot_app <> new.id or snapshot_owner <> new.user_id then
      raise exception 'snapshot d''approbation incohérent';
    end if;
    if snapshot_invalidated is not null then
      raise exception 'snapshot d''approbation invalidé';
    end if;
  end if;

  return new;
end;
$$;

create trigger enforce_application_consistency_trigger
  before insert or update on public.applications
  for each row execute function public.enforce_application_consistency();

create or replace function public.enforce_application_document_owner()
returns trigger
language plpgsql
as $$
declare
  app_owner uuid;
  doc_owner uuid;
begin
  select user_id into app_owner from public.applications where id = new.application_id;
  if app_owner is null then
    raise exception 'candidature introuvable';
  end if;

  select user_id into doc_owner from public.candidate_documents where id = new.document_id;
  if doc_owner is null then
    raise exception 'document introuvable';
  end if;

  if app_owner <> doc_owner then
    raise exception 'le document appartient à un autre utilisateur que la candidature';
  end if;

  return new;
end;
$$;

create trigger enforce_application_document_owner_trigger
  before insert or update on public.application_documents
  for each row execute function public.enforce_application_document_owner();

create or replace function public.enforce_approval_snapshot_consistency()
returns trigger
language plpgsql
as $$
declare
  app_owner uuid;
begin
  select user_id into app_owner from public.applications where id = new.application_id;
  if app_owner is null then
    raise exception 'candidature introuvable';
  end if;
  if app_owner <> new.user_id then
    raise exception 'snapshot d''approbation lié à un autre utilisateur';
  end if;
  if new.approved_by <> new.user_id then
    raise exception 'approved_by doit correspondre au propriétaire';
  end if;
  return new;
end;
$$;

create trigger enforce_approval_snapshot_consistency_trigger
  before insert or update on public.approval_snapshots
  for each row execute function public.enforce_approval_snapshot_consistency();

-- Snapshot approuvé immuable (seule invalidation explicite possible).
create or replace function public.prevent_approved_snapshot_mutation()
returns trigger
language plpgsql
as $$
begin
  if old.invalidated_at is not null then
    raise exception 'snapshot d''approbation déjà invalidé, immuable';
  end if;

  if new.application_id <> old.application_id
    or new.user_id <> old.user_id
    or new.payload_json <> old.payload_json
    or new.payload_hash <> old.payload_hash
    or new.approved_at <> old.approved_at
    or new.approved_by <> old.approved_by
    or new.created_at <> old.created_at
  then
    raise exception 'snapshot d''approbation immuable';
  end if;

  if new.invalidated_at is null then
    raise exception 'snapshot d''approbation immuable';
  end if;

  return new;
end;
$$;

create trigger prevent_approved_snapshot_mutation_trigger
  before update on public.approval_snapshots
  for each row execute function public.prevent_approved_snapshot_mutation();

-- Empêche la suppression/modification des audit logs par mutation directe applicative.
create or replace function public.prevent_audit_log_mutation()
returns trigger
language plpgsql
as $$
begin
  raise exception 'les audit_logs sont immuables';
end;
$$;

create trigger prevent_audit_log_mutation_trigger
  before update or delete on public.audit_logs
  for each row execute function public.prevent_audit_log_mutation();
-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.profile_skills enable row level security;
alter table public.work_experiences enable row level security;
alter table public.candidate_documents enable row level security;
alter table public.sources enable row level security;
alter table public.source_runs enable row level security;
alter table public.raw_items enable row level security;
alter table public.jobs enable row level security;
alter table public.job_analyses enable row level security;
alter table public.job_matches enable row level security;
alter table public.applications enable row level security;
alter table public.application_documents enable row level security;
alter table public.approval_snapshots enable row level security;
alter table public.application_events enable row level security;
alter table public.notifications enable row level security;
alter table public.workflow_runs enable row level security;
alter table public.audit_logs enable row level security;

-- profils
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = user_id or public.is_service_role());
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = user_id or public.is_service_role());
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = user_id or public.is_service_role())
  with check (auth.uid() = user_id or public.is_service_role());
create policy "profiles_delete_own" on public.profiles
  for delete using (auth.uid() = user_id or public.is_service_role());

-- profile_skills
create policy "profile_skills_select_own" on public.profile_skills
  for select using (
    public.is_service_role() or exists (
      select 1 from public.profiles p
      where p.id = profile_id and p.user_id = auth.uid()
    )
  );
create policy "profile_skills_insert_own" on public.profile_skills
  for insert with check (
    public.is_service_role() or exists (
      select 1 from public.profiles p
      where p.id = profile_id and p.user_id = auth.uid()
    )
  );
create policy "profile_skills_update_own" on public.profile_skills
  for update using (
    public.is_service_role() or exists (
      select 1 from public.profiles p
      where p.id = profile_id and p.user_id = auth.uid()
    )
  ) with check (
    public.is_service_role() or exists (
      select 1 from public.profiles p
      where p.id = profile_id and p.user_id = auth.uid()
    )
  );
create policy "profile_skills_delete_own" on public.profile_skills
  for delete using (
    public.is_service_role() or exists (
      select 1 from public.profiles p
      where p.id = profile_id and p.user_id = auth.uid()
    )
  );

-- work_experiences
create policy "work_experiences_select_own" on public.work_experiences
  for select using (
    public.is_service_role() or exists (
      select 1 from public.profiles p
      where p.id = profile_id and p.user_id = auth.uid()
    )
  );
create policy "work_experiences_insert_own" on public.work_experiences
  for insert with check (
    public.is_service_role() or exists (
      select 1 from public.profiles p
      where p.id = profile_id and p.user_id = auth.uid()
    )
  );
create policy "work_experiences_update_own" on public.work_experiences
  for update using (
    public.is_service_role() or exists (
      select 1 from public.profiles p
      where p.id = profile_id and p.user_id = auth.uid()
    )
  ) with check (
    public.is_service_role() or exists (
      select 1 from public.profiles p
      where p.id = profile_id and p.user_id = auth.uid()
    )
  );
create policy "work_experiences_delete_own" on public.work_experiences
  for delete using (
    public.is_service_role() or exists (
      select 1 from public.profiles p
      where p.id = profile_id and p.user_id = auth.uid()
    )
  );

-- candidate_documents
create policy "candidate_documents_select_own" on public.candidate_documents
  for select using (auth.uid() = user_id or public.is_service_role());
create policy "candidate_documents_insert_own" on public.candidate_documents
  for insert with check (auth.uid() = user_id or public.is_service_role());
create policy "candidate_documents_update_own" on public.candidate_documents
  for update using (auth.uid() = user_id or public.is_service_role())
  with check (auth.uid() = user_id or public.is_service_role());
create policy "candidate_documents_delete_own" on public.candidate_documents
  for delete using (auth.uid() = user_id or public.is_service_role());

-- sources
create policy "sources_select_own" on public.sources
  for select using (auth.uid() = user_id or public.is_service_role());
create policy "sources_insert_own" on public.sources
  for insert with check (auth.uid() = user_id or public.is_service_role());
create policy "sources_update_own" on public.sources
  for update using (auth.uid() = user_id or public.is_service_role())
  with check (auth.uid() = user_id or public.is_service_role());
create policy "sources_delete_own" on public.sources
  for delete using (auth.uid() = user_id or public.is_service_role());

-- source_runs (via source propriétaire)
create policy "source_runs_select_own" on public.source_runs
  for select using (
    public.is_service_role() or exists (
      select 1 from public.sources s
      where s.id = source_id and s.user_id = auth.uid()
    )
  );
create policy "source_runs_insert_own" on public.source_runs
  for insert with check (
    public.is_service_role() or exists (
      select 1 from public.sources s
      where s.id = source_id and s.user_id = auth.uid()
    )
  );
create policy "source_runs_update_own" on public.source_runs
  for update using (
    public.is_service_role() or exists (
      select 1 from public.sources s
      where s.id = source_id and s.user_id = auth.uid()
    )
  ) with check (
    public.is_service_role() or exists (
      select 1 from public.sources s
      where s.id = source_id and s.user_id = auth.uid()
    )
  );
create policy "source_runs_delete_own" on public.source_runs
  for delete using (
    public.is_service_role() or exists (
      select 1 from public.sources s
      where s.id = source_id and s.user_id = auth.uid()
    )
  );

-- raw_items (via source propriétaire)
create policy "raw_items_select_own" on public.raw_items
  for select using (
    public.is_service_role() or exists (
      select 1 from public.sources s
      where s.id = source_id and s.user_id = auth.uid()
    )
  );
create policy "raw_items_insert_own" on public.raw_items
  for insert with check (
    public.is_service_role() or exists (
      select 1 from public.sources s
      where s.id = source_id and s.user_id = auth.uid()
    )
  );
create policy "raw_items_update_own" on public.raw_items
  for update using (
    public.is_service_role() or exists (
      select 1 from public.sources s
      where s.id = source_id and s.user_id = auth.uid()
    )
  ) with check (
    public.is_service_role() or exists (
      select 1 from public.sources s
      where s.id = source_id and s.user_id = auth.uid()
    )
  );
create policy "raw_items_delete_own" on public.raw_items
  for delete using (
    public.is_service_role() or exists (
      select 1 from public.sources s
      where s.id = source_id and s.user_id = auth.uid()
    )
  );

-- jobs
create policy "jobs_select_own" on public.jobs
  for select using (auth.uid() = user_id or public.is_service_role());
create policy "jobs_insert_own" on public.jobs
  for insert with check (auth.uid() = user_id or public.is_service_role());
create policy "jobs_update_own" on public.jobs
  for update using (auth.uid() = user_id or public.is_service_role())
  with check (auth.uid() = user_id or public.is_service_role());
create policy "jobs_delete_own" on public.jobs
  for delete using (auth.uid() = user_id or public.is_service_role());
-- job_analyses (via job propriétaire)
create policy "job_analyses_select_own" on public.job_analyses
  for select using (
    public.is_service_role() or exists (
      select 1 from public.jobs j where j.id = job_id and j.user_id = auth.uid()
    )
  );
create policy "job_analyses_insert_own" on public.job_analyses
  for insert with check (
    public.is_service_role() or exists (
      select 1 from public.jobs j where j.id = job_id and j.user_id = auth.uid()
    )
  );
create policy "job_analyses_update_own" on public.job_analyses
  for update using (
    public.is_service_role() or exists (
      select 1 from public.jobs j where j.id = job_id and j.user_id = auth.uid()
    )
  ) with check (
    public.is_service_role() or exists (
      select 1 from public.jobs j where j.id = job_id and j.user_id = auth.uid()
    )
  );
create policy "job_analyses_delete_own" on public.job_analyses
  for delete using (
    public.is_service_role() or exists (
      select 1 from public.jobs j where j.id = job_id and j.user_id = auth.uid()
    )
  );

-- job_matches
create policy "job_matches_select_own" on public.job_matches
  for select using (auth.uid() = user_id or public.is_service_role());
create policy "job_matches_insert_own" on public.job_matches
  for insert with check (auth.uid() = user_id or public.is_service_role());
create policy "job_matches_update_own" on public.job_matches
  for update using (auth.uid() = user_id or public.is_service_role())
  with check (auth.uid() = user_id or public.is_service_role());
create policy "job_matches_delete_own" on public.job_matches
  for delete using (auth.uid() = user_id or public.is_service_role());

-- applications
create policy "applications_select_own" on public.applications
  for select using (auth.uid() = user_id or public.is_service_role());
create policy "applications_insert_own" on public.applications
  for insert with check (auth.uid() = user_id or public.is_service_role());
create policy "applications_update_own" on public.applications
  for update using (auth.uid() = user_id or public.is_service_role())
  with check (auth.uid() = user_id or public.is_service_role());
create policy "applications_delete_own" on public.applications
  for delete using (auth.uid() = user_id or public.is_service_role());

-- application_documents (via candidature propriétaire)
create policy "application_documents_select_own" on public.application_documents
  for select using (
    public.is_service_role() or exists (
      select 1 from public.applications a
      where a.id = application_id and a.user_id = auth.uid()
    )
  );
create policy "application_documents_insert_own" on public.application_documents
  for insert with check (
    public.is_service_role() or exists (
      select 1 from public.applications a
      where a.id = application_id and a.user_id = auth.uid()
    )
  );
create policy "application_documents_update_own" on public.application_documents
  for update using (
    public.is_service_role() or exists (
      select 1 from public.applications a
      where a.id = application_id and a.user_id = auth.uid()
    )
  ) with check (
    public.is_service_role() or exists (
      select 1 from public.applications a
      where a.id = application_id and a.user_id = auth.uid()
    )
  );
create policy "application_documents_delete_own" on public.application_documents
  for delete using (
    public.is_service_role() or exists (
      select 1 from public.applications a
      where a.id = application_id and a.user_id = auth.uid()
    )
  );

-- approval_snapshots
create policy "approval_snapshots_select_own" on public.approval_snapshots
  for select using (auth.uid() = user_id or public.is_service_role());
create policy "approval_snapshots_insert_own" on public.approval_snapshots
  for insert with check (auth.uid() = user_id or public.is_service_role());
create policy "approval_snapshots_update_own" on public.approval_snapshots
  for update using (auth.uid() = user_id or public.is_service_role())
  with check (auth.uid() = user_id or public.is_service_role());
-- pas de delete client : snapshot immuable/historique

-- application_events (via candidature propriétaire) : lecture/ajout, pas de mutation
create policy "application_events_select_own" on public.application_events
  for select using (
    public.is_service_role() or exists (
      select 1 from public.applications a
      where a.id = application_id and a.user_id = auth.uid()
    )
  );
create policy "application_events_insert_own" on public.application_events
  for insert with check (
    public.is_service_role() or exists (
      select 1 from public.applications a
      where a.id = application_id and a.user_id = auth.uid()
    )
  );

-- notifications
create policy "notifications_select_own" on public.notifications
  for select using (auth.uid() = user_id or public.is_service_role());
create policy "notifications_insert_own" on public.notifications
  for insert with check (auth.uid() = user_id or public.is_service_role());
create policy "notifications_update_own" on public.notifications
  for update using (auth.uid() = user_id or public.is_service_role())
  with check (auth.uid() = user_id or public.is_service_role());
create policy "notifications_delete_own" on public.notifications
  for delete using (auth.uid() = user_id or public.is_service_role());

-- workflow_runs : table technique, service role uniquement (pas d'exposition client)
create policy "workflow_runs_service_only" on public.workflow_runs
  for all using (public.is_service_role())
  with check (public.is_service_role());

-- audit_logs : visible par le propriétaire, écriture service role uniquement, immuable
create policy "audit_logs_select_own" on public.audit_logs
  for select using (auth.uid() = user_id or public.is_service_role());
create policy "audit_logs_insert_service_only" on public.audit_logs
  for insert with check (public.is_service_role());
-- aucune policy update/delete : immuable

-- ---------------------------------------------------------------------------
-- Storage bucket privé jobradar-documents
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'jobradar-documents',
  'jobradar-documents',
  false,
  10485760, -- 10 MiB
  array['application/pdf']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- Policies Storage : le premier segment du chemin doit être l'uid de l'utilisateur.
create policy "jobradar_documents_select_own" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'jobradar-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "jobradar_documents_insert_own" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'jobradar-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "jobradar_documents_update_own" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'jobradar-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'jobradar-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "jobradar_documents_delete_own" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'jobradar-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

commit;
