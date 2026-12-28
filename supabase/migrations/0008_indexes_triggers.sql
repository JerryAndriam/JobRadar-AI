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
create unique index jobs_user_canonical_url_uidx on public.jobs (user_id, canonical_url) where canonical_url is not null;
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
create unique index approval_snapshots_one_active_uidx on public.approval_snapshots (application_id) where invalidated_at is null;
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
create trigger set_profiles_updated_at before update on public.profiles for each row execute function public.set_updated_at();
create trigger set_profile_skills_updated_at before update on public.profile_skills for each row execute function public.set_updated_at();
create trigger set_work_experiences_updated_at before update on public.work_experiences for each row execute function public.set_updated_at();
create trigger set_candidate_documents_updated_at before update on public.candidate_documents for each row execute function public.set_updated_at();
create trigger set_sources_updated_at before update on public.sources for each row execute function public.set_updated_at();
create trigger set_source_runs_updated_at before update on public.source_runs for each row execute function public.set_updated_at();
create trigger set_raw_items_updated_at before update on public.raw_items for each row execute function public.set_updated_at();
create trigger set_jobs_updated_at before update on public.jobs for each row execute function public.set_updated_at();
create trigger set_job_analyses_updated_at before update on public.job_analyses for each row execute function public.set_updated_at();
create trigger set_job_matches_updated_at before update on public.job_matches for each row execute function public.set_updated_at();
create trigger set_applications_updated_at before update on public.applications for each row execute function public.set_updated_at();
create trigger set_workflow_runs_updated_at before update on public.workflow_runs for each row execute function public.set_updated_at();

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
returns trigger language plpgsql as $$
declare parent_owner uuid;
begin
  if new.storage_path is null or btrim(new.storage_path) = '' then
    raise exception 'storage_path requis';
  end if;
  if split_part(new.storage_path, '/', 1) <> new.user_id::text then
    raise exception 'storage_path doit commencer par user_id';
  end if;
  if new.parent_document_id is not null then
    select user_id into parent_owner from public.candidate_documents where id = new.parent_document_id;
    if parent_owner is null then raise exception 'document parent introuvable'; end if;
    if parent_owner <> new.user_id then raise exception 'le document parent appartient à un autre utilisateur'; end if;
  end if;
  return new;
end;
$$;

create trigger enforce_candidate_document_owner_trigger
  before insert or update on public.candidate_documents
  for each row execute function public.enforce_candidate_document_owner();

create or replace function public.enforce_application_consistency()
returns trigger language plpgsql as $$
declare
  job_owner uuid; cv_owner uuid; letter_owner uuid;
  snapshot_app uuid; snapshot_owner uuid; snapshot_invalidated timestamptz;
begin
  select user_id into job_owner from public.jobs where id = new.job_id;
  if job_owner is null then raise exception 'offre introuvable'; end if;
  if job_owner <> new.user_id then raise exception 'l''offre appartient à un autre utilisateur'; end if;

  if new.selected_cv_id is not null then
    select user_id into cv_owner from public.candidate_documents where id = new.selected_cv_id;
    if cv_owner is null then raise exception 'CV introuvable'; end if;
    if cv_owner <> new.user_id then raise exception 'le CV appartient à un autre utilisateur'; end if;
  end if;

  if new.selected_motivation_letter_id is not null then
    select user_id into letter_owner from public.candidate_documents where id = new.selected_motivation_letter_id;
    if letter_owner is null then raise exception 'lettre introuvable'; end if;
    if letter_owner <> new.user_id then raise exception 'la lettre appartient à un autre utilisateur'; end if;
  end if;

  if new.approval_snapshot_id is not null then
    select application_id, user_id, invalidated_at into snapshot_app, snapshot_owner, snapshot_invalidated
    from public.approval_snapshots where id = new.approval_snapshot_id;
    if snapshot_app is null then raise exception 'snapshot d''approbation introuvable'; end if;
    if snapshot_app <> new.id or snapshot_owner <> new.user_id then raise exception 'snapshot d''approbation incohérent'; end if;
    if snapshot_invalidated is not null then raise exception 'snapshot d''approbation invalidé'; end if;
  end if;
  return new;
end;
$$;

create trigger enforce_application_consistency_trigger
  before insert or update on public.applications
  for each row execute function public.enforce_application_consistency();

create or replace function public.enforce_application_document_owner()
returns trigger language plpgsql as $$
declare app_owner uuid; doc_owner uuid;
begin
  select user_id into app_owner from public.applications where id = new.application_id;
  if app_owner is null then raise exception 'candidature introuvable'; end if;
  select user_id into doc_owner from public.candidate_documents where id = new.document_id;
  if doc_owner is null then raise exception 'document introuvable'; end if;
  if app_owner <> doc_owner then raise exception 'le document appartient à un autre utilisateur que la candidature'; end if;
  return new;
end;
$$;

create trigger enforce_application_document_owner_trigger
  before insert or update on public.application_documents
  for each row execute function public.enforce_application_document_owner();

create or replace function public.enforce_approval_snapshot_consistency()
returns trigger language plpgsql as $$
declare app_owner uuid;
begin
  select user_id into app_owner from public.applications where id = new.application_id;
  if app_owner is null then raise exception 'candidature introuvable'; end if;
  if app_owner <> new.user_id then raise exception 'snapshot d''approbation lié à un autre utilisateur'; end if;
  if new.approved_by <> new.user_id then raise exception 'approved_by doit correspondre au propriétaire'; end if;
  return new;
end;
$$;

create trigger enforce_approval_snapshot_consistency_trigger
  before insert or update on public.approval_snapshots
  for each row execute function public.enforce_approval_snapshot_consistency();

-- Snapshot approuvé immuable (seule invalidation explicite possible).
create or replace function public.prevent_approved_snapshot_mutation()
returns trigger language plpgsql as $$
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

-- Empêche la suppression/modification des audit logs.
create or replace function public.prevent_audit_log_mutation()
returns trigger language plpgsql as $$
begin
  raise exception 'les audit_logs sont immuables';
end;
$$;

create trigger prevent_audit_log_mutation_trigger
  before update or delete on public.audit_logs
  for each row execute function public.prevent_audit_log_mutation();
