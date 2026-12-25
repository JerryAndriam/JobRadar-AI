# Migrations Supabase

Migrations SQL versionnées, appliquées dans l'ordre par le CLI Supabase.

- `0001_initial_schema.sql` (lot 2) : schéma initial, contraintes, index, triggers,
  RLS, bucket privé `jobradar-documents` et policies Storage.

Commandes utiles :

```bash
npx supabase db push      # applique les migrations au projet lié (Cloud)
npx supabase db reset     # réapplique en local (Docker)
npx supabase test db      # tests pgTAP (supabase/tests/)
```
