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
