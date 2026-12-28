<script setup lang="ts">
definePageMeta({ layout: 'app' })

const statusRows = [
  { label: 'Fréquence', value: 'Non configurée' },
  { label: 'Prochaine exécution', value: '—' },
  { label: 'Dernier succès', value: '—' },
  { label: 'Dernière durée', value: '—' },
]

useHead({ title: 'Sources · JobRadar AI' })
</script>

<template>
  <div>
    <AppPageHeader
      eyebrow="Sources"
      title="Sources et collectes"
      description="Sources activées, type, URL, fréquence, dernier succès, prochaine exécution et diagnostic."
    />

    <AppPanel
      title="Sources actives"
      description="Chaque source est exécutée par les workflows de collecte et journalisée."
    >
      <AppEmptyState
        title="Aucune source activée"
        description="Les sources configurables, leur cadence et leur état de santé apparaîtront ici."
      />
      <div class="health-row" aria-label="État de santé des sources">
        <div>
          <p class="health-label">État global</p>
          <p class="health-value">Aucune collecte</p>
        </div>
        <span class="status-dot" aria-hidden="true"></span>
      </div>
    </AppPanel>

    <section class="source-grid" aria-label="Détails des collectes">
      <article class="source-card">
        <h2>Planification</h2>
        <dl>
          <div v-for="row in statusRows" :key="row.label">
            <dt>{{ row.label }}</dt>
            <dd>{{ row.value }}</dd>
          </div>
        </dl>
      </article>
      <article class="source-card">
        <h2>Diagnostic</h2>
        <p class="diagnostic-empty">
          Aucun incident enregistré. Les erreurs lisibles et le nombre d’éléments collectés
          s’afficheront ici après la première exécution.
        </p>
      </article>
    </section>
  </div>
</template>

<style scoped>
.health-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-top: 16px;
  padding: 15px 17px;
  border: 1px solid var(--jr-line);
  border-radius: 9px;
  background: var(--jr-mist);
}
.health-label {
  margin: 0;
  color: var(--jr-anthracite);
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
.health-value {
  margin: 4px 0 0;
  color: var(--jr-deep);
  font-size: 13px;
  font-weight: 700;
}
.status-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: var(--jr-anthracite);
  flex-shrink: 0;
}
.source-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  margin-top: 18px;
}
.source-card {
  padding: 20px;
  border: 1px solid var(--jr-line);
  border-radius: var(--jr-radius);
  background: var(--jr-white);
  box-shadow: 0 1px 2px rgba(17, 19, 21, 0.03), 0 16px 34px -32px rgba(17, 19, 21, 0.4);
}
.source-card h2 {
  margin: 0 0 12px;
  color: var(--jr-deep);
  font-size: 14px;
  font-weight: 700;
}
.source-card dl {
  margin: 0;
}
.source-card dl > div {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 0;
  border-top: 1px solid var(--jr-line);
  font-size: 12.5px;
}
.source-card dt {
  color: var(--jr-deep);
  font-weight: 500;
}
.source-card dd {
  margin: 0;
  flex-shrink: 0;
  color: var(--jr-text-secondary);
  text-align: right;
}
.diagnostic-empty {
  margin: 0;
  color: var(--jr-anthracite);
  font-size: 12.5px;
  line-height: 1.7;
}
@media (max-width: 800px) {
  .source-grid {
    grid-template-columns: 1fr;
  }
}
@media (max-width: 560px) {
  .source-card {
    padding: 18px;
  }
}
</style>
