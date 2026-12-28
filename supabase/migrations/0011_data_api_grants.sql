-- ---------------------------------------------------------------------------
-- Droits Data API (PostgREST) pour les rôles Supabase
-- Les projets Supabase récents n'accordent plus SELECT/INSERT/UPDATE/DELETE
-- aux rôles anon/authenticated par défaut. L'application Nuxt interroge
-- Supabase avec la session de l'utilisateur (rôle authenticated) et la RLS
-- continue de filtrer les lignes par user_id.
-- ---------------------------------------------------------------------------

grant usage on schema public to authenticated, service_role;

-- Tables existantes
grant select, insert, update, delete on all tables in schema public to authenticated;
grant all privileges on all tables in schema public to service_role;

-- Séquences (colonnes identity/serial futures)
grant usage, select on all sequences in schema public to authenticated, service_role;

-- Fonctions utilitaires et de trigger
grant execute on all functions in schema public to authenticated, service_role;

-- Aucun accès DML anonyme : toute l'application exige une session.
revoke select, insert, update, delete on all tables in schema public from anon;
revoke usage, select on all sequences in schema public from anon;

-- Futurs objets créés par les migrations (rôle postgres)
alter default privileges for role postgres in schema public
  grant select, insert, update, delete on tables to authenticated;
alter default privileges for role postgres in schema public
  grant all privileges on tables to service_role;
alter default privileges for role postgres in schema public
  grant usage, select on sequences to authenticated, service_role;
alter default privileges for role postgres in schema public
  grant execute on functions to authenticated, service_role;
