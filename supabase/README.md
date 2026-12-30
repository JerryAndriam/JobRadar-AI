# Supabase

Supabase Cloud est le socle de données, d'authentification et de stockage documentaire
de JobRadar AI. C'est la **source de vérité** métier.

## Livré au lot 2

- `supabase/migrations/0001_initial_schema.sql` : schéma initial (profils, documents,
  sources/collecte, offres, analyses/matching, candidatures, snapshots d'approbation,
  événements, notifications, workflow_runs, audit_logs), contraintes `CHECK`/FK/UNIQUE,
  index, triggers `updated_at`, trigger de création du profil à l'inscription `auth.users`,
  contrôles d'intégrité inter-utilisateurs, RLS sur toutes les tables exposées, bucket
  privé `jobradar-documents` et policies Storage.
- `supabase/tests/0001_schema_rls_test.sql` : tests pgTAP (RLS/isolation, statuts invalides,
  association inter-utilisateurs refusée, immutabilité audit/snapshot, trigger profil).
- `supabase/seed.sql` : seed vide (placeholder).

## Inbox des offres

- `supabase/migrations/0015_jobs_inbox.sql` ajoute `jobs.read_at` (état de lecture) et
  l'index `(user_id, status, created_at desc)` utilisé par la liste de l'inbox.
- Les décisions de l'utilisateur mettent à jour `jobs.status` uniquement pour les statuts
  inbox (`analysée`, `pertinente`, `ignorée`) ; les statuts hors inbox sont refusés par
  l'API et restent soumis aux politiques RLS existantes.
- `supabase/tests/0006_jobs_inbox_test.sql` couvre la colonne de lecture, l'isolation
  inter-utilisateurs et les mises à jour autorisées/refusées.

## CLI Supabase

Le CLI est installé comme dépendance de développement à la racine (`supabase` 3.8.0).
Commandes usuelles :

```bash
npx supabase --version
npx supabase login
npx supabase link --project-ref <project-ref>
npx supabase db push          # applique supabase/migrations/*.sql au projet lié
npx supabase db start         # base locale Supabase (Docker)
npx supabase db reset         # réapplique migrations + seed en local
npx supabase test db          # exécute les tests pgTAP de supabase/tests/
npx supabase stop --no-backup # arrête la stack locale
```

Ne jamais versionner le mot de passe de base de données, les clés `service_role` ni les
fichiers `supabase/.temp/`.

## Bucket documents

Bucket privé `jobradar-documents` (10 MiB, PDF uniquement). Chemins attendus :

- `{user_id}/cv/original/{document_id}.pdf`
- `{user_id}/cv/adapted/{document_id}.pdf`
- `{user_id}/motivation-letters/{application_id}/{document_id}.pdf`
- `{user_id}/attachments/{application_id}/{document_id}.pdf`

Le premier segment du chemin doit correspondre à `auth.uid()` (contrôlé par RLS Storage
et par un trigger sur `candidate_documents`).

Les CV importés sont enregistrés avec `type = 'cv_original'`, `source = 'upload'` et un
`label` lisible. Un seul CV actif est `is_primary = true` par utilisateur et par type,
garanti par un index unique partiel ; `set_primary_document(uuid)` effectue le changement
de principal de façon atomique sous RLS.

## Notes de sécurité

- RLS activée sur toutes les tables exposées ; les politiques comparent `auth.uid()` au
  propriétaire (directement ou via relation).
- `workflow_runs` n'est accessible qu'au rôle `service_role`.
- `audit_logs` est lisible par son propriétaire, inscriptible par `service_role` uniquement,
  et immuable (pas d'UPDATE/DELETE).
- `approval_snapshots` est immuable après approbation (seule invalidation explicite).
- Les clés `service_role` restent côté serveur (Gateway, n8n, scripts) ; jamais dans le navigateur.
