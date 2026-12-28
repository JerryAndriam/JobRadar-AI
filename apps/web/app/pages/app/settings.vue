<script setup lang="ts">
definePageMeta({ layout: 'app' })

const sections = [
  {
    title: 'Pertinence & matching',
    description: 'Critères utilisés pour classer et filtrer les offres.',
    rows: [
      { name: 'Seuil minimal de score', hint: 'Score en dessous duquel une offre est ignorée.', value: 'À définir' },
      { name: 'Types de contrat', hint: 'CDI, CDD, freelance et autres formats acceptés.', value: 'À définir' },
      { name: 'Zone géographique', hint: 'Madagascar, télétravail international ou les deux.', value: 'À définir' },
    ],
  },
  {
    title: 'Notifications & candidatures',
    description: 'Alertes et stratégie de préparation des candidatures.',
    rows: [
      { name: 'Notifications d’offres', hint: 'Nouvelles offres retenues et éléments à traiter.', value: 'À définir' },
      { name: 'Stratégie de génération', hint: 'CV adapté, lettre de motivation et message.', value: 'À définir' },
      { name: 'Règle d’approbation', hint: 'Validation explicite avant tout envoi.', value: 'Toujours requise', emphasis: true },
    ],
  },
  {
    title: 'Confidentialité',
    description: 'Conservation et usage de vos données dans l’espace personnel.',
    rows: [
      { name: 'Partage des données', hint: 'Données transmises aux workflows et agents.', value: 'Minimal par défaut' },
      { name: 'Conservation des documents', hint: 'Durée de conservation des CV et lettres.', value: 'À définir' },
    ],
  },
]

useHead({ title: 'Paramètres · JobRadar AI' })
</script>

<template>
  <div>
    <AppPageHeader
      eyebrow="Paramètres"
      title="Réglages"
      description="Seuils de pertinence, notifications, modèles IA, stratégie de génération et préférences."
    />

    <div class="settings-stack">
      <AppPanel
        v-for="section in sections"
        :key="section.title"
        :title="section.title"
        :description="section.description"
      >
        <div class="settings-list">
          <div v-for="row in section.rows" :key="row.name" class="setting-row">
            <div>
              <p class="setting-name">{{ row.name }}</p>
              <p class="setting-hint">{{ row.hint }}</p>
            </div>
            <span class="setting-value" :class="{ emphasis: row.emphasis }">{{ row.value }}</span>
          </div>
        </div>
      </AppPanel>
      <p class="settings-note">Les contrôles d’édition seront activés avec le branchement du profil.</p>
    </div>
  </div>
</template>

<style scoped>
.settings-stack {
  display: flex;
  flex-direction: column;
  gap: 18px;
  max-width: 920px;
}
.settings-list {
  display: flex;
  flex-direction: column;
}
.setting-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding: 14px 0;
  border-top: 1px solid var(--jr-line);
}
.setting-row:first-child {
  border-top: 0;
  padding-top: 0;
}
.setting-row:last-child {
  padding-bottom: 0;
}
.setting-name {
  margin: 0;
  color: var(--jr-deep);
  font-size: 13px;
  font-weight: 600;
}
.setting-hint {
  margin: 3px 0 0;
  color: var(--jr-text-secondary);
  font-size: 12px;
  line-height: 1.55;
}
.setting-value {
  flex-shrink: 0;
  padding: 5px 10px;
  border: 1px solid var(--jr-line);
  border-radius: 999px;
  background: var(--jr-mist);
  color: var(--jr-anthracite);
  font-size: 11.5px;
  font-weight: 500;
  white-space: nowrap;
}
.setting-value.emphasis {
  border-color: var(--jr-deep);
  background: var(--jr-deep);
  color: var(--jr-white);
  font-weight: 600;
}
.settings-note {
  margin: 0;
  padding-left: 2px;
  color: var(--jr-text-secondary);
  font-size: 12px;
}
@media (max-width: 640px) {
  .setting-row {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }
}
</style>
