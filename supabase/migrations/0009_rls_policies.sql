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
create policy "profiles_select_own" on public.profiles for select using (auth.uid() = user_id or public.is_service_role());
create policy "profiles_insert_own" on public.profiles for insert with check (auth.uid() = user_id or public.is_service_role());
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = user_id or public.is_service_role()) with check (auth.uid() = user_id or public.is_service_role());
create policy "profiles_delete_own" on public.profiles for delete using (auth.uid() = user_id or public.is_service_role());

-- profile_skills
create policy "profile_skills_select_own" on public.profile_skills for select using (public.is_service_role() or exists (select 1 from public.profiles p where p.id = profile_id and p.user_id = auth.uid()));
create policy "profile_skills_insert_own" on public.profile_skills for insert with check (public.is_service_role() or exists (select 1 from public.profiles p where p.id = profile_id and p.user_id = auth.uid()));
create policy "profile_skills_update_own" on public.profile_skills for update using (public.is_service_role() or exists (select 1 from public.profiles p where p.id = profile_id and p.user_id = auth.uid())) with check (public.is_service_role() or exists (select 1 from public.profiles p where p.id = profile_id and p.user_id = auth.uid()));
create policy "profile_skills_delete_own" on public.profile_skills for delete using (public.is_service_role() or exists (select 1 from public.profiles p where p.id = profile_id and p.user_id = auth.uid()));

-- work_experiences
create policy "work_experiences_select_own" on public.work_experiences for select using (public.is_service_role() or exists (select 1 from public.profiles p where p.id = profile_id and p.user_id = auth.uid()));
create policy "work_experiences_insert_own" on public.work_experiences for insert with check (public.is_service_role() or exists (select 1 from public.profiles p where p.id = profile_id and p.user_id = auth.uid()));
create policy "work_experiences_update_own" on public.work_experiences for update using (public.is_service_role() or exists (select 1 from public.profiles p where p.id = profile_id and p.user_id = auth.uid())) with check (public.is_service_role() or exists (select 1 from public.profiles p where p.id = profile_id and p.user_id = auth.uid()));
create policy "work_experiences_delete_own" on public.work_experiences for delete using (public.is_service_role() or exists (select 1 from public.profiles p where p.id = profile_id and p.user_id = auth.uid()));

-- candidate_documents
create policy "candidate_documents_select_own" on public.candidate_documents for select using (auth.uid() = user_id or public.is_service_role());
create policy "candidate_documents_insert_own" on public.candidate_documents for insert with check (auth.uid() = user_id or public.is_service_role());
create policy "candidate_documents_update_own" on public.candidate_documents for update using (auth.uid() = user_id or public.is_service_role()) with check (auth.uid() = user_id or public.is_service_role());
create policy "candidate_documents_delete_own" on public.candidate_documents for delete using (auth.uid() = user_id or public.is_service_role());

-- sources
create policy "sources_select_own" on public.sources for select using (auth.uid() = user_id or public.is_service_role());
create policy "sources_insert_own" on public.sources for insert with check (auth.uid() = user_id or public.is_service_role());
create policy "sources_update_own" on public.sources for update using (auth.uid() = user_id or public.is_service_role()) with check (auth.uid() = user_id or public.is_service_role());
create policy "sources_delete_own" on public.sources for delete using (auth.uid() = user_id or public.is_service_role());

-- source_runs
create policy "source_runs_select_own" on public.source_runs for select using (public.is_service_role() or exists (select 1 from public.sources s where s.id = source_id and s.user_id = auth.uid()));
create policy "source_runs_insert_own" on public.source_runs for insert with check (public.is_service_role() or exists (select 1 from public.sources s where s.id = source_id and s.user_id = auth.uid()));
create policy "source_runs_update_own" on public.source_runs for update using (public.is_service_role() or exists (select 1 from public.sources s where s.id = source_id and s.user_id = auth.uid())) with check (public.is_service_role() or exists (select 1 from public.sources s where s.id = source_id and s.user_id = auth.uid()));
create policy "source_runs_delete_own" on public.source_runs for delete using (public.is_service_role() or exists (select 1 from public.sources s where s.id = source_id and s.user_id = auth.uid()));

-- raw_items
create policy "raw_items_select_own" on public.raw_items for select using (public.is_service_role() or exists (select 1 from public.sources s where s.id = source_id and s.user_id = auth.uid()));
create policy "raw_items_insert_own" on public.raw_items for insert with check (public.is_service_role() or exists (select 1 from public.sources s where s.id = source_id and s.user_id = auth.uid()));
create policy "raw_items_update_own" on public.raw_items for update using (public.is_service_role() or exists (select 1 from public.sources s where s.id = source_id and s.user_id = auth.uid())) with check (public.is_service_role() or exists (select 1 from public.sources s where s.id = source_id and s.user_id = auth.uid()));
create policy "raw_items_delete_own" on public.raw_items for delete using (public.is_service_role() or exists (select 1 from public.sources s where s.id = source_id and s.user_id = auth.uid()));

-- jobs
create policy "jobs_select_own" on public.jobs for select using (auth.uid() = user_id or public.is_service_role());
create policy "jobs_insert_own" on public.jobs for insert with check (auth.uid() = user_id or public.is_service_role());
create policy "jobs_update_own" on public.jobs for update using (auth.uid() = user_id or public.is_service_role()) with check (auth.uid() = user_id or public.is_service_role());
create policy "jobs_delete_own" on public.jobs for delete using (auth.uid() = user_id or public.is_service_role());

-- job_analyses
create policy "job_analyses_select_own" on public.job_analyses for select using (public.is_service_role() or exists (select 1 from public.jobs j where j.id = job_id and j.user_id = auth.uid()));
create policy "job_analyses_insert_own" on public.job_analyses for insert with check (public.is_service_role() or exists (select 1 from public.jobs j where j.id = job_id and j.user_id = auth.uid()));
create policy "job_analyses_update_own" on public.job_analyses for update using (public.is_service_role() or exists (select 1 from public.jobs j where j.id = job_id and j.user_id = auth.uid())) with check (public.is_service_role() or exists (select 1 from public.jobs j where j.id = job_id and j.user_id = auth.uid()));
create policy "job_analyses_delete_own" on public.job_analyses for delete using (public.is_service_role() or exists (select 1 from public.jobs j where j.id = job_id and j.user_id = auth.uid()));

-- job_matches
create policy "job_matches_select_own" on public.job_matches for select using (auth.uid() = user_id or public.is_service_role());
create policy "job_matches_insert_own" on public.job_matches for insert with check (auth.uid() = user_id or public.is_service_role());
create policy "job_matches_update_own" on public.job_matches for update using (auth.uid() = user_id or public.is_service_role()) with check (auth.uid() = user_id or public.is_service_role());
create policy "job_matches_delete_own" on public.job_matches for delete using (auth.uid() = user_id or public.is_service_role());

-- applications
create policy "applications_select_own" on public.applications for select using (auth.uid() = user_id or public.is_service_role());
create policy "applications_insert_own" on public.applications for insert with check (auth.uid() = user_id or public.is_service_role());
create policy "applications_update_own" on public.applications for update using (auth.uid() = user_id or public.is_service_role()) with check (auth.uid() = user_id or public.is_service_role());
create policy "applications_delete_own" on public.applications for delete using (auth.uid() = user_id or public.is_service_role());

-- application_documents
create policy "application_documents_select_own" on public.application_documents for select using (public.is_service_role() or exists (select 1 from public.applications a where a.id = application_id and a.user_id = auth.uid()));
create policy "application_documents_insert_own" on public.application_documents for insert with check (public.is_service_role() or exists (select 1 from public.applications a where a.id = application_id and a.user_id = auth.uid()));
create policy "application_documents_update_own" on public.application_documents for update using (public.is_service_role() or exists (select 1 from public.applications a where a.id = application_id and a.user_id = auth.uid())) with check (public.is_service_role() or exists (select 1 from public.applications a where a.id = application_id and a.user_id = auth.uid()));
create policy "application_documents_delete_own" on public.application_documents for delete using (public.is_service_role() or exists (select 1 from public.applications a where a.id = application_id and a.user_id = auth.uid()));

-- approval_snapshots
create policy "approval_snapshots_select_own" on public.approval_snapshots for select using (auth.uid() = user_id or public.is_service_role());
create policy "approval_snapshots_insert_own" on public.approval_snapshots for insert with check (auth.uid() = user_id or public.is_service_role());
create policy "approval_snapshots_update_own" on public.approval_snapshots for update using (auth.uid() = user_id or public.is_service_role()) with check (auth.uid() = user_id or public.is_service_role());
-- pas de delete client : snapshot immuable/historique

-- application_events
create policy "application_events_select_own" on public.application_events for select using (public.is_service_role() or exists (select 1 from public.applications a where a.id = application_id and a.user_id = auth.uid()));
create policy "application_events_insert_own" on public.application_events for insert with check (public.is_service_role() or exists (select 1 from public.applications a where a.id = application_id and a.user_id = auth.uid()));

-- notifications
create policy "notifications_select_own" on public.notifications for select using (auth.uid() = user_id or public.is_service_role());
create policy "notifications_insert_own" on public.notifications for insert with check (auth.uid() = user_id or public.is_service_role());
create policy "notifications_update_own" on public.notifications for update using (auth.uid() = user_id or public.is_service_role()) with check (auth.uid() = user_id or public.is_service_role());
create policy "notifications_delete_own" on public.notifications for delete using (auth.uid() = user_id or public.is_service_role());

-- workflow_runs : service role uniquement
create policy "workflow_runs_service_only" on public.workflow_runs for all using (public.is_service_role()) with check (public.is_service_role());

-- audit_logs : lecture propriétaire, insert service role uniquement, immuable
create policy "audit_logs_select_own" on public.audit_logs for select using (auth.uid() = user_id or public.is_service_role());
create policy "audit_logs_insert_service_only" on public.audit_logs for insert with check (public.is_service_role());
