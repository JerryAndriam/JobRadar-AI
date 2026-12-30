-- ---------------------------------------------------------------------------
-- Variantes de documents candidat : libellé lisible, source et CV principal
-- ---------------------------------------------------------------------------

alter table public.candidate_documents
  add column if not exists label text,
  add column if not exists source text not null default 'upload';

update public.candidate_documents
set label = case
  when btrim(coalesce(file_name, '')) = '' then 'document.pdf'
  else left(file_name, 120)
end
where label is null or btrim(label) = '';

alter table public.candidate_documents
  alter column label set not null;

alter table public.candidate_documents
  add constraint candidate_documents_label_not_blank check (btrim(label) <> ''),
  add constraint candidate_documents_label_length check (char_length(label) <= 120),
  add constraint candidate_documents_source_check check (source in ('upload', 'generated'));

create unique index if not exists candidate_documents_one_primary_per_type_idx
  on public.candidate_documents (user_id, type)
  where is_primary and status = 'actif';

create or replace function public.set_primary_document(p_document_id uuid)
returns uuid
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_type text;
begin
  if p_document_id is null then
    raise exception 'document introuvable' using errcode = 'P0002';
  end if;

  select d.type
  into v_type
  from public.candidate_documents d
  where d.id = p_document_id
    and d.user_id = auth.uid()
    and d.status = 'actif';

  if v_type is null then
    raise exception 'document introuvable' using errcode = 'P0002';
  end if;

  update public.candidate_documents
  set is_primary = false
  where user_id = auth.uid()
    and type = v_type
    and status = 'actif'
    and is_primary
    and id <> p_document_id;

  update public.candidate_documents
  set is_primary = true
  where id = p_document_id
    and user_id = auth.uid();

  return p_document_id;
end;
$$;

revoke all on function public.set_primary_document(uuid) from public;
revoke execute on function public.set_primary_document(uuid) from anon;
grant execute on function public.set_primary_document(uuid) to authenticated, service_role;
