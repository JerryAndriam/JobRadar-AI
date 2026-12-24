# Documents de référence

Copie versionnée des documents de cadrage fournis (24 décembre 2026) :

| Fichier | Rôle |
|---------|------|
| `JobRadar_AI_Cahier_des_charges_final.pdf` | Cahier des charges fonctionnel, technique et identité visuelle (21 p.) |
| `JobRadar_AI_Specifications_fonctionnelles_detaillees.pdf` | Spécifications par module, modèle de données, contrats d'API, tests (28 p.) |
| `JobRadar_AI_Architecture_technique_Docker.pdf` | Architecture technique, services Docker, réseaux, sécurité, exploitation (6 p.) |

Le chat partagé « Projets n8n IA » a fixé la roadmap retenue : GitHub, Docker Compose
local, Supabase Cloud, Nuxt 4 sur Vercel, n8n Community local, Gateway TypeScript avec
`@opencode/sdk`, collecteurs isolés ; `main` est l'unique branche de travail.

## Décisions structurantes

- Supabase = source de vérité (PostgreSQL, Auth, Storage privé `jobradar-documents`, Realtime, RLS).
- Nuxt = interface + API serveur ; aucun secret privilégié dans le navigateur.
- n8n orchestre collectes, normalisation, traitements, notifications et reprises ; base n8n dédiée.
- Gateway TypeScript privée = hôte OpenCode in-process via `@opencode/sdk`, sorties JSON validées.
- Aucune candidature envoyée sans validation humaine explicite d'un snapshot immuable.
- Thème clair exclusif : fond blanc permanent `#FFFFFF`, palette noir/gris, pas de mode sombre.
- Lettre de candidature = texte (souvent email) ; CV PDF standard ; lettre de motivation PDF facultative.

## Étapes

- **Lot 1 (livré)** : squelette exécutable, contrats, Gateway santé/auth/validation, Nuxt minimal, Compose local, CLI Supabase, CI.
- **Lot 2** : schéma Supabase, migrations SQL, RLS, bucket privé, tests d'isolation.
- Ensuite : Auth + profil + documents dans Nuxt, premier agent `Job Analyst` via OpenCode SDK, collecte, matching, candidatures et validation, durcissement.
