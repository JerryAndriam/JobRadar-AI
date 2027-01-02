# JobRadar AI

Assistant de recherche d'emploi qui détecte les opportunités, les évalue par rapport au
profil du candidat et prépare des candidatures **soumises à validation humaine explicite**.

Périmètre de référence : Madagascar (Antananarivo) et télétravail international ; métiers
informatique / développement / digital ; niveau intermédiaire ; CDI, CDD et freelance.

> **Statut : socle technique, schéma Supabase, authentification Google, profil candidat,
> bibliothèque de CV et inbox des offres livrés.** L'espace personnel (`/app`) présente
> encore la collecte, les agents IA et les candidatures comme structure à brancher. Voir
> la feuille de route dans `docs/reference/README.md` et les documents PDF de référence.

## Architecture retenue

| Composant | Technologie | Responsabilité |
|-----------|-------------|----------------|
| `apps/web` | Nuxt 4, Vue 3, TypeScript | Interface claire (fond blanc permanent) + API serveur, validation, sessions |
| Supabase Cloud | PostgreSQL, Auth, Storage privé, Realtime, RLS | Source de vérité métier et documents (`jobradar-documents`) |
| `services/gateway` | Node.js, Fastify, TypeScript, `@opencode/sdk` | API privée authentifiée pour les tâches IA, sessions OpenCode, sorties JSON validées |
| `n8n` + `n8n-db` | n8n Community, PostgreSQL 17 dédié | Orchestration, collectes, normalisation, notifications, reprises |
| `services/collectors` | Connecteurs isolés (TS/Python) | Collecte depuis les sources autorisées |
| `infra/compose` + `infra/proxy` | Docker Compose, Caddy | Assemblage local, réseaux isolés, HTTPS de production |
| `packages/contracts` | Zod, TypeScript | Schémas et types partagés (enveloppe de tâche, erreurs, statuts) |

Flux : navigateur → Nuxt → Supabase ; Nuxt → n8n pour les actions autorisées ; n8n →
collecteurs et Gateway (HTTP interne authentifié) ; résultats → Supabase ; notifications
via Supabase Realtime.

## Arborescence

```
apps/web/                    Nuxt 4 (app/, server/api, nuxt.config.ts)
services/gateway/            Fastify + contrats + SDK OpenCode
services/collectors/         facebook/, linkedin/, jobboards/, shared/ (documentés, lot ultérieur)
packages/contracts/          schémas Zod partagés
n8n/                         workflows/, credentials-docs/, README
supabase/                    migrations/, README, config CLI
infra/compose/               compose.yml, compose.dev.yml, compose.prod.yml
infra/docker/                gateway.Dockerfile, web.Dockerfile
infra/proxy/                 Caddyfile
infra/scripts/               sauvegarde n8n, exploitation
docs/reference/              les 3 PDF de cadrage + résumé des décisions
.github/workflows/ci.yml     CI (contrats, typecheck, tests, builds, config Compose)
```

## Prérequis

- Node.js 24 (`nvm use` avec `.nvmrc`), npm 11
- Docker 29+ et Docker Compose v2
- CLI Supabase : installé en dépendance de développement (`npx supabase --version`) et
  éventuellement globalement (`npm install -g supabase`)

## Démarrage local

```bash
npm install
# Le fichier .env local est ignoré par Git. Partir de .env.example si besoin :
# cp .env.example .env
# Renseigner les clés Supabase Cloud dans .env, puis remplacer les secrets n8n/Gateway.

# Option A — services applicatifs sur l'hôte (rechargement rapide)
npm run dev:gateway      # Gateway sur http://127.0.0.1:3001
npm run dev:web          # Nuxt sur http://127.0.0.1:3000

# Option B — tout dans Docker Compose (mode développement)
npm run docker:dev:build  # premier démarrage ou après modification des dépendances/Dockerfile
npm run docker:dev        # démarre sans reconstruire les images
# n8n : http://localhost:5678 | Gateway : http://127.0.0.1:3001/health | Web : http://127.0.0.1:3000
npm run docker:down
```

En mode développement Docker, les sources sont montées dans `web` : les modifications de
`apps/web/app`, `apps/web/server`, `apps/web/public` et `nuxt.config.ts` sont rechargées
immédiatement sans rebuild. Reconstruire avec `docker:dev:build` uniquement après un
changement de `package.json`, `package-lock.json` ou de Dockerfile.

En production, `compose.prod.yml` ajoute Caddy (ports 80/443) et ne publie aucun autre port.

## Scripts

| Script | Effet |
|--------|-------|
| `npm run build` | Compile contrats, Gateway et Nuxt |
| `npm run typecheck` | `tsc --noEmit` sur contrats et Gateway |
| `npm test` | Tests Vitest contrats + Gateway |
| `npm run dev:web` / `npm run dev:gateway` | Développement hôte |
| `npm run docker:config` | Valide la config Compose base + dev avec `.env` |
| `npm run docker:dev:build` | Reconstruit puis démarre la pile de développement |
| `npm run docker:dev` / `npm run docker:down` | Démarre sans rebuild / arrête la pile de développement |
| `npm run docker:prod:config` / `npm run docker:prod` | Valide / démarre la pile production |
| `npm run supabase -- --version` | Exécute le CLI Supabase local |

## Contrats Gateway

- `GET /health` — public, état du service.
- `GET /ready` — public, configuration + import du SDK OpenCode.
- `POST /v1/tasks/analyze-job` — authentifié (`x-gateway-secret` ou
  `Authorization: Bearer`), valide l'enveloppe de tâche (`task_id`, `task_type`,
  `user_id`, `correlation_id`, `payload`) et le payload `analyze_job` (`job_id`,
  `job_text`). Exécute l'agent `Job Analyst` via `@opencode/sdk` et renvoie une
  réponse normalisée (`status`, `model_used`, `duration_ms`, `result`, `warnings`,
  `trace_id`). Le résultat est un JSON strict validé (`summary`,
  `extracted_requirements`, `seniority`, `risk_flags`, `confidence`). Les erreurs
  sont normalisées (`MODEL_UNAVAILABLE`, `MODEL_OUTPUT_INVALID`, `TASK_TIMEOUT`, etc.).

## Configuration et secrets

- Ne jamais committer `.env`, les clés `service_role`, les tokens sociaux ou les secrets
  n8n/Gateway.
- `SUPABASE_SERVICE_ROLE_KEY` reste côté serveur, jamais dans le navigateur.
- Les annonces collectées sont des données non fiables (prompt injection) : outils
  limités, sorties structurées validées, aucune action externe depuis une annonce.
- Aucune candidature n'est envoyée sans approbation explicite d'un snapshot immuable.
- Identité visuelle : fond blanc permanent, palette noire/grise, typographie Inter, aucun mode sombre.
- Auth : Google via Supabase (`signInWithOAuth`) et callback serveur `GET /auth/confirm`.
  Renseigner `NUXT_PUBLIC_SUPABASE_URL`, `NUXT_PUBLIC_SUPABASE_ANON_KEY`,
  `NUXT_PUBLIC_SITE_URL` et éventuellement `NUXT_PUBLIC_ALLOWED_EMAIL`. Ajouter
  `<NUXT_PUBLIC_SITE_URL>/auth/confirm` dans les Redirect URLs Supabase Auth.

## Inbox des offres

- `/app/inbox` : liste paginée des offres analysées et filtrées par statut (toutes,
  à examiner, retenues, écartées), avec recherche serveur sur le titre, l'entreprise et
  le lieu. Les offres sont triées par score décroissant puis par date de création.
- `/app/inbox/[id]` : détail de l'offre, dernière analyse et détail du matching. Les
  décisions (retenir, écarter, remettre à examiner) et l'état lu/non lu sont enregistrés
  via `PATCH /api/jobs/[id]` ; l'ouverture du détail marque l'offre comme lue.
- API serveur : `GET /api/jobs`, `GET /api/jobs/[id]`, `PATCH /api/jobs/[id]`. Toutes
  les requêtes utilisent la session utilisateur et les politiques RLS ; aucune ne rend
  le contenu de l'annonce en HTML et les URL externes sont limitées à `http(s)`.
- L'inbox restera vide tant que la collecte et le matching ne seront pas branchés.

## Prochaines étapes

1. Workflows n8n (WF-06 analyse, collecte, normalisation, déduplication, alimentation de l'inbox).
2. Agents complets (matching, préparation des candidatures, contrôle qualité), approbation, envoi et suivi.
3. Durcissement : tests sécurité/résilience, sauvegardes, observabilité, déploiement.

Voir `docs/reference/` pour le détail complet.
