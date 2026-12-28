<script setup lang="ts">
definePageMeta({ layout: 'app' })

const stages = [
  {
    title: 'Brouillon',
    text: 'Message, destinataire et documents sélectionnés pour l’offre.',
  },
  {
    title: 'Contrôle qualité',
    text: 'Vérification des exigences, de la cohérence et des pièces jointes.',
  },
  {
    title: 'Validation explicite',
    text: 'Approbation d’un instantané figé du contenu final.',
  },
  {
    title: 'Envoi & suivi',
    text: 'Envoi autorisé ou kit manuel, puis suivi du statut et des preuves.',
  },
]

useHead({ title: 'Candidatures · JobRadar AI' })
</script>

<template>
  <div>
    <AppPageHeader
      eyebrow="Candidatures"
      title="Préparer et valider"
      description="Chaque candidature passe par un brouillon, un contrôle qualité et votre validation explicite avant tout envoi."
    />

    <AppPanel
      title="File de candidatures"
      description="Brouillons, candidatures à valider et envois effectués."
    >
      <AppEmptyState
        title="Aucune candidature en préparation"
        description="Depuis une offre de l’inbox, préparez un brouillon puis soumettez-le à votre validation avant tout envoi."
      >
        <template #action>
          <NuxtLink to="/app/inbox" class="primary-link">Parcourir l’inbox</NuxtLink>
        </template>
      </AppEmptyState>
    </AppPanel>

    <section class="stage-grid" aria-label="Étapes de préparation d’une candidature">
      <article v-for="(stage, index) in stages" :key="stage.title" class="stage-card">
        <span class="stage-index">{{ String(index + 1).padStart(2, '0') }}</span>
        <h2>{{ stage.title }}</h2>
        <p>{{ stage.text }}</p>
      </article>
    </section>
  </div>
</template>

<style scoped>
.primary-link {
  display: inline-flex;
  align-items: center;
  min-height: 40px;
  padding: 0 17px;
  border: 1px solid var(--jr-deep);
  border-radius: 9px;
  background: var(--jr-deep);
  color: var(--jr-white);
  font-size: 13px;
  font-weight: 600;
  text-decoration: none;
  box-shadow: 0 8px 18px -12px rgba(17, 19, 21, 0.7);
  transition: background-color 150ms ease, border-color 150ms ease;
}
.primary-link:hover {
  background: var(--jr-graphite);
  border-color: var(--jr-graphite);
}
.primary-link:focus-visible {
  outline: 2px solid var(--jr-deep);
  outline-offset: 2px;
}
.stage-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
  margin-top: 18px;
}
.stage-card {
  padding: 20px;
  border: 1px solid var(--jr-line);
  border-radius: var(--jr-radius);
  background: var(--jr-white);
  box-shadow: 0 1px 2px rgba(17, 19, 21, 0.03), 0 16px 34px -32px rgba(17, 19, 21, 0.4);
}
.stage-index {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  margin-bottom: 14px;
  border-radius: 8px;
  background: var(--jr-deep);
  color: var(--jr-white);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.03em;
  font-variant-numeric: tabular-nums;
}
.stage-card h2 {
  margin: 0 0 7px;
  color: var(--jr-deep);
  font-size: 14px;
  font-weight: 700;
}
.stage-card p {
  margin: 0;
  color: var(--jr-anthracite);
  font-size: 12.5px;
  line-height: 1.65;
}
@media (max-width: 1000px) {
  .stage-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 560px) {
  .stage-grid {
    grid-template-columns: 1fr;
  }
  .stage-card {
    padding: 18px;
  }
}
</style>
