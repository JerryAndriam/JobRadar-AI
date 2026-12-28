<script setup lang="ts">
definePageMeta({ layout: 'app' })

const { user } = useAuth()

const displayName = computed(() => {
  const metadata = (user.value?.user_metadata || {}) as Record<string, unknown>
  const candidate =
    typeof metadata.given_name === 'string'
      ? metadata.given_name
      : typeof metadata.full_name === 'string'
        ? metadata.full_name
        : typeof metadata.name === 'string'
          ? metadata.name
          : ''
  if (candidate.trim()) return candidate.trim().split(/\s+/)[0] || ''
  const email = user.value?.email || ''
  return email ? email.split('@')[0] || '' : ''
})

const stats = [
  {
    label: 'Offres à examiner',
    value: '0',
    hint: 'Aucune offre collectée pour l’instant.',
    featured: true,
  },
  {
    label: 'Candidatures à valider',
    value: '0',
    hint: 'Aucune validation en attente.',
  },
  {
    label: 'Collectes actives',
    value: '0',
    hint: 'Aucune source planifiée.',
  },
  {
    label: 'Dernière activité',
    value: '—',
    hint: 'Aucun événement enregistré.',
  },
]

useHead({ title: 'Vue d’ensemble · JobRadar AI' })
</script>

<template>
  <div class="dashboard">
    <AppPageHeader
      eyebrow="Vue d’ensemble"
      :title="displayName ? `Bonjour ${displayName}.` : 'Votre espace personnel.'"
      description="Suivez les offres détectées, les candidatures en préparation et l’activité de vos collectes."
    />

    <section class="stat-grid" aria-label="Synthèse de l’activité">
      <article
        v-for="stat in stats"
        :key="stat.label"
        class="stat-card"
        :class="{ featured: stat.featured }"
      >
        <p class="stat-label">{{ stat.label }}</p>
        <p class="stat-value">{{ stat.value }}</p>
        <p class="stat-hint">{{ stat.hint }}</p>
      </article>
    </section>

    <div class="dashboard-grid">
      <AppPanel
        class="panel-wide"
        title="Offres récentes"
        description="Les dernières opportunités analysées selon votre profil."
        link-to="/app/inbox"
        link-label="Ouvrir l’inbox"
      >
        <AppEmptyState
          title="Aucune offre pour l’instant"
          description="Les offres collectées, normalisées et analysées apparaîtront ici dès la première exécution des sources."
        />
      </AppPanel>

      <AppPanel title="À traiter" description="Candidatures en attente de validation.">
        <AppEmptyState
          compact
          title="Rien à valider"
          description="Chaque candidature préparée restera en attente jusqu’à votre validation explicite."
        />
      </AppPanel>

      <AppPanel
        class="panel-wide"
        title="Dernières collectes"
        description="État et résultat des dernières exécutions de sources."
        link-to="/app/sources"
        link-label="Voir les sources"
      >
        <AppEmptyState
          title="Aucune collecte exécutée"
          description="L’état, la durée, le nombre d’éléments et les erreurs éventuelles des collectes s’afficheront ici."
        />
      </AppPanel>

      <section class="reminder" aria-label="Règle de validation">
        <p class="reminder-kicker">Règle essentielle</p>
        <h2>Vous gardez la décision.</h2>
        <p>
          Aucune candidature n’est envoyée sans votre validation explicite d’un contenu figé.
        </p>
      </section>
    </div>
  </div>
</template>

<style scoped>
.stat-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
  margin-bottom: 18px;
}
.stat-card {
  min-width: 0;
  padding: 20px 22px;
  border: 1px solid var(--jr-line);
  border-radius: var(--jr-radius);
  background: var(--jr-white);
  box-shadow: 0 1px 2px rgba(17, 19, 21, 0.03), 0 16px 34px -32px rgba(17, 19, 21, 0.4);
}
.stat-card.featured {
  border-color: var(--jr-deep);
  background: var(--jr-deep);
  box-shadow: 0 16px 30px -20px rgba(17, 19, 21, 0.7);
}
.stat-label {
  margin: 0;
  color: var(--jr-anthracite);
  font-size: 12px;
  font-weight: 600;
  line-height: 1.5;
}
.stat-value {
  margin: 12px 0 0;
  color: var(--jr-deep);
  font-size: 34px;
  font-weight: 700;
  line-height: 1.05;
  letter-spacing: -0.04em;
  font-variant-numeric: tabular-nums;
}
.stat-hint {
  margin: 9px 0 0;
  color: var(--jr-text-secondary);
  font-size: 12px;
  line-height: 1.55;
}
.stat-card.featured .stat-label {
  color: rgba(255, 255, 255, 0.76);
}
.stat-card.featured .stat-value {
  color: var(--jr-white);
}
.stat-card.featured .stat-hint {
  color: rgba(255, 255, 255, 0.68);
}
.dashboard-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.65fr) minmax(0, 1fr);
  gap: 18px;
  align-items: stretch;
}
.panel-wide {
  min-width: 0;
}
.reminder {
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 26px 24px;
  border: 1px solid var(--jr-deep);
  border-radius: var(--jr-radius);
  background: var(--jr-deep);
  box-shadow: 0 16px 30px -20px rgba(17, 19, 21, 0.7);
}
.reminder-kicker {
  margin: 0 0 11px;
  color: rgba(255, 255, 255, 0.62);
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}
.reminder h2 {
  margin: 0 0 11px;
  color: var(--jr-white);
  font-size: 22px;
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: -0.03em;
}
.reminder p:last-child {
  margin: 0;
  color: rgba(255, 255, 255, 0.76);
  font-size: 13px;
  line-height: 1.65;
}
@media (max-width: 1100px) {
  .stat-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .dashboard-grid {
    grid-template-columns: 1fr;
  }
}
@media (max-width: 460px) {
  .stat-grid {
    grid-template-columns: 1fr;
  }
  .stat-card {
    padding: 17px 18px;
  }
  .stat-value {
    font-size: 30px;
  }
}
</style>
