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
    status in ('draft','needs_review','approved','sending','sent','send_failed','response_received','interview','rejected','closed')
  ),
  constraint applications_channel_check check (channel in ('email','form','linkedin','other'))
);

create table public.application_documents (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications (id) on delete cascade,
  document_id uuid not null references public.candidate_documents (id) on delete restrict,
  document_role text not null,
  created_at timestamptz not null default now(),
  constraint application_documents_role_check check (document_role in ('cv','motivation_letter','attachment','other')),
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
  constraint approval_snapshots_invalidation_check check (invalidated_at is null or invalidated_at >= approved_at)
);

alter table public.applications
  add constraint applications_approval_snapshot_fk
  foreign key (approval_snapshot_id) references public.approval_snapshots (id) on delete set null;

create table public.application_events (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications (id) on delete cascade,
  event_type text not null,
  details jsonb not null default '{}'::jsonb,
  actor uuid references auth.users (id) on delete set null,
  actor_type text not null default 'user',
  created_at timestamptz not null default now(),
  constraint application_events_actor_type_check check (actor_type in ('user','system','agent','workflow'))
);
