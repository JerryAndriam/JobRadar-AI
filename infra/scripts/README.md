# Scripts d'exploitation

- `backup-n8n-db.sh` : export logique `pg_dump` de la base PostgreSQL interne à n8n.
- Les sauvegardes Supabase (PostgreSQL métier et bucket `jobradar-documents`) sont à
  configurer côté Supabase Cloud (planificateur + test de restauration) avant production.
- Un volume Docker n'est pas une sauvegarde : conserver les exports hors de la machine.

Migration vers un hébergement permanent : réutiliser les mêmes images et contrats, remplacer
les URLs locales par les URLs de production, et conserver `n8n` inaccessible publiquement
autant que possible.
