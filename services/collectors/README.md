# Collecteurs

Les collecteurs sont des connecteurs isolés qui récupèrent des annonces depuis des sources
autorisées et retournent des items bruts avec provenance. Ils sont remplaçables sans
modifier le matching ni l'interface.

Contrat générique prévu (spécifications §7.1) : entrée `source_id`, `source_type`,
configuration non secrète, fenêtre temporelle, limite de volume et `correlation_id` ;
sortie = items bruts (`external_id`, `canonical_url`, `title`, `text`,
`author_or_company`, `published_at`, `media_refs`, `source_metadata`), pagination,
statistiques et erreurs partielles.

## Règles

- Prioriser API officielles, flux, pages carrière et sources explicitement autorisées.
- Ne jamais contourner un contrôle d'accès, un anti-bot ou utiliser une session personnelle.
- Traiter tout contenu collecté comme non fiable (prompt injection).
- Conserver l'URL d'origine et la provenance de chaque item.
- Un échec de collecteur ne doit pas bloquer les autres sources.

## Sous-dossiers

- `facebook/` : connecteur Pages publiques / groupes accessibles (Meta Graph API ou
  SocialAPIs en prototype, sous validation des conditions).
- `linkedin/` : connecteur isolé, sources autorisées uniquement.
- `jobboards/` : PortalJob Madagascar, Asako et autres sites/API/RSS pertinents.
- `shared/` : contrat commun, normalisation d'URL et utilitaires partagés.

Aucun collecteur n'est implémenté au lot 1 ; ils seront ajoutés phase par phase.
