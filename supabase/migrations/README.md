# Migrations Supabase

Migrations SQL versionnées, appliquées dans l'ordre par le CLI Supabase.

- `0001_extensions_and_helpers.sql` — extensions et fonctions utilitaires
- `0002_profiles.sql` — profil candidat, compétences, expériences
- `0003_documents.sql` — documents candidat (métadonnées)
- `0004_sources_collection.sql` — sources, runs de collecte, items bruts
- `0005_jobs_matching.sql` — offres, analyses IA, matching
- `0006_applications.sql` — candidatures, documents liés, snapshots, événements
- `0007_notifications_workflow_audit.sql` — notifications, runs workflow, audit
- `0008_indexes_triggers.sql` — index, triggers updated_at, cohérence et immutabilité
- `0009_rls_policies.sql` — politiques RLS
- `0010_storage.sql` — bucket privé `jobradar-documents` et policies Storage
- `0011_data_api_grants.sql` — droits DML/Data API des rôles `authenticated` et `service_role`
- `0012_profile_sections.sql` — suppression de `profiles.availability`, tables formations et projets
- `0013_profile_links.sql` — liens optionnels `portfolio_url` et `github_url` sur `profiles`
- `0014_document_variants.sql` — libellé/source des documents, unicité du document principal et fonction `set_primary_document`
- `0015_jobs_inbox.sql` — état de lecture `jobs.read_at` et index de liste de l'inbox

Commandes utiles :

```bash
npx supabase db push      # applique les migrations au projet lié (Cloud)
npx supabase db reset     # réapplique en local (Docker)
npx supabase test db      # tests pgTAP (supabase/tests/)
```
