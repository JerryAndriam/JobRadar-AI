-- ---------------------------------------------------------------------------
-- Inbox des offres : état de lecture et index de liste
-- ---------------------------------------------------------------------------

alter table public.jobs
  add column if not exists read_at timestamptz;

create index if not exists jobs_user_status_created_idx
  on public.jobs (user_id, status, created_at desc);
