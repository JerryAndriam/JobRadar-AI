# n8n — orchestration locale

n8n Community est exécuté dans Docker Compose avec sa propre base PostgreSQL `n8n`
(séparée de Supabase, qui reste la source de vérité métier).

## Démarrage

```bash
npm run docker:dev          # démarre n8n-db, n8n, gateway et web
# Interface : http://localhost:5678
```

Au premier démarrage, créer le compte propriétaire n8n dans l'interface. Les données
persistent dans les volumes Docker `n8n-data` et `n8n-db-data`.

## Règles

- Ne jamais committer de credentials ni d'exports contenant des secrets.
- Ne pas publier la base `n8n-db` sur l'hôte (compose ne publie rien par défaut).
- `N8N_ENCRYPTION_KEY` doit être sauvegardée séparément : sans elle, les credentials
  chiffrés dans la base n8n sont illisibles.
- En production, `n8n` n'est exposé qu'à travers un accès restreint (VPN, proxy
  authentifié) ; le webhook entrant n'est pas nécessaire pour les opérations ordinaires
  qui passent par la file de tâches Supabase.

## Workflows prévus (catalogue des spécifications)

| ID | Workflow | Responsabilité |
|----|----------|----------------|
| WF-01 | Scheduler | Lire les sources actives, calculer les sources dues, créer `source_run`, déclencher les collecteurs |
| WF-02 | Facebook Collector | Appeler le connecteur autorisé, extraire, normaliser, stocker `raw_item`, dédupliquer |
| WF-03 | Job boards Collector | Lire pages/API, parser, normaliser, lancer l'analyse |
| WF-04 | LinkedIn Collector | Connecteur isolé autorisé, contrôle des limites, stockage de provenance |
| WF-05 | Normalisation | Nettoyer, normaliser URLs/dates, extraire les champs, créer/mettre à jour `jobs` |
| WF-06 | Analyse | Appeler la Gateway (`analyze-job`), valider le JSON, enregistrer `job_analyses` |
| WF-07 | Matching | Lire le profil autorisé, appliquer les critères bloquants, calculer le score, notifier |
| WF-08 | Préparation | Créer le brouillon, choisir le CV, appeler `build-application`, contrôle qualité |
| WF-09 | Approbation/envoi | Vérifier le snapshot approuvé, envoyer si canal autorisé, preuve, retry idempotent |
| WF-10 | Relances | Planifier les rappels, proposer les relances, mettre à jour le suivi |
| WF-11 | Notifications | Composer l'événement, appliquer les préférences, enregistrer |
| WF-12 | Maintenance | Surveiller erreurs/quotas, retry borné, signaler les sources dégradées |

Les exports JSON versionnés seront ajoutés dans `workflows/` au fur et à mesure
(phase collecte et agents). Aucun workflow complet n'est encore livré au lot 1.

## Contrat d'appel de la Gateway

Chaque appel HTTP vers `GATEWAY_BASE_URL` (`http://gateway:3001` dans Compose) doit porter
l'en-tête `x-gateway-secret` (ou `Authorization: Bearer <secret>`). Le secret est stocké
dans un credential n8n de type « Header Auth », jamais dans les nœuds JSON.
