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
  constraint workflow_runs_status_check check (status in ('queued','running','completed','failed','cancelled','skipped')),
  constraint workflow_runs_ended_after_started check (ended_at is null or ended_at >= started_at)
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
  constraint audit_logs_actor_type_check check (actor_type in ('user','system','agent','workflow','admin'))
);
