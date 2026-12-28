-- JobRadar AI — schéma initial (lot 2)
-- Source de vérité : PostgreSQL/Supabase. RLS activée sur toutes les tables exposées.
-- Aucune donnée secrète ici. Les clés service_role restent côté serveur.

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
