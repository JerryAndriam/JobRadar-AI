-- ---------------------------------------------------------------------------
-- Profil candidat : liens optionnels portfolio/site web et GitHub
-- ---------------------------------------------------------------------------

alter table public.profiles
  add column if not exists portfolio_url text,
  add column if not exists github_url text;
