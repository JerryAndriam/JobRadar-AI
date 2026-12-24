# Credentials n8n — procédures sans secrets

Ce dossier documente les credentials à créer dans l'interface n8n. Les valeurs réelles
ne sont jamais écrites ici ni dans Git.

| Credential | Type n8n | Où le créer | Valeur |
|------------|----------|-------------|--------|
| Gateway — secret de service | Header Auth | n8n → Credentials | En-tête `x-gateway-secret` = valeur de `GATEWAY_SHARED_SECRET` du `.env` |
| Supabase — service role | HTTP Header Auth / Postgres | n8n → Credentials | Clé `service_role` du projet Supabase Cloud (usage serveur uniquement, accès limité) |
| Supabase — connexion PostgreSQL | Postgres | n8n → Credentials | Chaîne TLS du projet Supabase si les nœuds Postgres sont utilisés |
| Facebook / Meta Graph API | OAuth2 / HTTP | n8n → Credentials | Jeton de Page ou application autorisée (phase collecte) |
| SocialAPIs (prototype) | HTTP Header Auth | n8n → Credentials | Clé API du service tiers (phase prototype uniquement) |
| Boîte email d'envoi (optionnel) | SMTP | n8n → Credentials | Compte dédié, jamais un mot de passe personnel en clair |

## Procédure

1. Créer le credential dans n8n, le tester avec un appel de santé si possible.
2. Noter uniquement son **nom** et son **identifiant n8n** dans la documentation du workflow.
3. Vérifier avant chaque export que les secrets n'apparaissent pas dans `workflows/*.json`.
4. En cas de rotation : mettre à jour `.env` / secrets d'hébergement, puis le credential n8n.
