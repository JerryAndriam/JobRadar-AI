# JobRadar AI

Assistant de recherche d'emploi qui détecte les opportunités, les évalue par rapport au
profil du candidat et prépare des candidatures **soumises à validation humaine explicite**.

Périmètre de référence : Madagascar (Antananarivo) et télétravail international ; métiers
informatique / développement / digital ; niveau intermédiaire ; CDI, CDD et freelance.

> **Statut : lot 1 — socle technique exécutable.** Aucune fonctionnalité métier (auth,
> profil, collecte, agents IA, candidatures) n'est encore implémentée. Voir la feuille de
> route dans `docs/reference/README.md` et les documents PDF de référence.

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
npm run docker:dev       # n8n-db, n8n, gateway, web
# n8n : http://localhost:5678 | Gateway : http://127.0.0.1:3001/health | Web : http://127.0.0.1:3000
npm run docker:down
```

En production, `compose.prod.yml` ajoute Caddy (ports 80/443) et ne publie aucun autre port.

## Scripts

| Script | Effet |
|--------|-------|
| `npm run build` | Compile contrats, Gateway et Nuxt |
| `npm run typecheck` | `tsc --noEmit` sur contrats et Gateway |
| `npm test` | Tests Vitest contrats + Gateway |
| `npm run dev:web` / `npm run dev:gateway` | Développement hôte |
| `npm run docker:config` | Valide la config Compose base + dev avec `.env` |
| `npm run docker:dev` / `npm run docker:down` | Démarre / arrête la pile de développement |
| `npm run docker:prod:config` / `npm run docker:prod` | Valide / démarre la pile production |
| `npm run supabase -- --version` | Exécute le CLI Supabase local |

## Contrats Gateway (lot 1)

- `GET /health` — public, état du service.
- `GET /ready` — public, configuration + import du SDK OpenCode.
- `POST /v1/tasks/analyze-job` — authentifié (`x-gateway-secret` ou
  `Authorization: Bearer`), valide l'enveloppe de tâche (`task_id`, `task_type`,
  `user_id`, `correlation_id`, `payload`) et le payload `analyze_job` (`job_id`,
  `job_text`). **Renvoie actuellement `501 NOT_IMPLEMENTED`** : l'exécution réelle de
  l'agent `Job Analyst` via OpenCode SDK arrive au lot suivant.

## Configuration et secrets

- Ne jamais committer `.env`, les clés `service_role`, les tokens sociaux ou les secrets
  n8n/Gateway.
- `SUPABASE_SERVICE_ROLE_KEY` reste côté serveur, jamais dans le navigateur.
- Les annonces collectées sont des données non fiables (prompt injection) : outils
  limités, sorties structurées validées, aucune action externe depuis une annonce.
- Aucune candidature n'est envoyée sans approbation explicite d'un snapshot immuable.
- Identité visuelle : fond blanc permanent, palette noire/grise, aucun mode sombre.

## Prochaines étapes

1. **Lot 2** : schéma Supabase, migrations SQL, contraintes, index, RLS et policies
   Storage du bucket privé `jobradar-documents`.
2. Auth + profil + documents dans Nuxt.
3. Gateway : premier agent `Job Analyst` via `@opencode/sdk` sur annonces anonymisées.
4. Collecteurs et workflows n8n (normalisation, déduplication).
5. Agents complets, matching, préparation des candidatures, approbation, envoi et suivi.
6. Durcissement : tests sécurité/résilience, sauvegardes, observabilité, déploiement.

Voir `docs/reference/` pour le détail complet.
