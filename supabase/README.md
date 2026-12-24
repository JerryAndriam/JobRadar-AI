# Supabase

Supabase Cloud est le socle de données, d'authentification et de stockage documentaire
de JobRadar AI. Le schéma SQL, les politiques RLS et le bucket privé sont livrés au
**lot 2** ; ce dossier contient les migrations versionnées.

## CLI Supabase

Le CLI est installé comme dépendance de développement à la racine (`supabase` 3.x).
Commandes usuelles :

```bash
npx supabase --version
npx supabase login
npx supabase link --project-ref <project-ref>
npx supabase db push          # applique supabase/migrations/*.sql au projet lié
```

Ne jamais versionner le mot de passe de base de données, les clés `service_role` ni les
fichiers `supabase/.temp/`.

## À venir (lot 2)

- `supabase/migrations/0001_initial_schema.sql` : tables, contraintes, index.
- Politiques RLS par utilisateur et politiques Storage du bucket privé
  `jobradar-documents` (`{user_id}/cv/original/...`, `cv/adapted/...`,
  `motivation-letters/{application_id}/...`).
- Trigger de création du profil à l'inscription Supabase Auth.
- Seed de démonstration et tests d'isolation inter-utilisateurs.

## Projet Cloud à renseigner dans `.env`

- `SUPABASE_URL`, `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (serveur uniquement, jamais dans le navigateur)
- `NUXT_PUBLIC_SUPABASE_URL`, `NUXT_PUBLIC_SUPABASE_ANON_KEY`
