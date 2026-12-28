<script setup lang="ts">
definePageMeta({ layout: 'app' })

const groups = [
  {
    title: 'Compétences & expériences',
    items: ['Compétences clés', 'Expériences professionnelles', 'Formation'],
  },
  {
    title: 'Recherche',
    items: ['Postes visés', 'Localisation & mobilité', 'Disponibilité', 'Type de contrat'],
  },
  {
    title: 'Langues & objectifs',
    items: ['Langues', 'Objectifs professionnels'],
  },
]

useHead({ title: 'Profil · JobRadar AI' })
</script>

<template>
  <div>
    <AppPageHeader
      eyebrow="Profil"
      title="Profil candidat"
      description="Compétences, expériences, formation, langues, préférences, localisation, disponibilité et objectifs."
    />

    <AppPanel
      title="Informations du candidat"
      description="Ces informations guident l’analyse des offres et le calcul de compatibilité."
    >
      <AppEmptyState
        title="Profil à compléter"
        description="Le formulaire d’édition sera activé dans le prochain lot. Les sections ci-dessous sont prêtes à recevoir vos informations."
      />
    </AppPanel>

    <section class="profile-grid" aria-label="Sections du profil">
      <article v-for="group in groups" :key="group.title" class="profile-card">
        <h2>{{ group.title }}</h2>
        <ul>
          <li v-for="item in group.items" :key="item">
            <span class="item-label">{{ item }}</span>
            <span class="item-value">Non renseigné</span>
          </li>
        </ul>
      </article>
    </section>
  </div>
</template>

<style scoped>
.profile-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 16px;
  margin-top: 18px;
}
.profile-card {
  padding: 20px;
  border: 1px solid var(--jr-line);
  border-radius: var(--jr-radius);
  background: var(--jr-white);
  box-shadow: 0 1px 2px rgba(17, 19, 21, 0.03), 0 16px 34px -32px rgba(17, 19, 21, 0.4);
}
.profile-card h2 {
  margin: 0 0 12px;
  color: var(--jr-deep);
  font-size: 14px;
  font-weight: 700;
}
.profile-card ul {
  margin: 0;
  padding: 0;
  list-style: none;
}
.profile-card li {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 0;
  border-top: 1px solid var(--jr-line);
  font-size: 12.5px;
}
.item-label {
  color: var(--jr-deep);
  font-weight: 500;
}
.item-value {
  flex-shrink: 0;
  color: var(--jr-text-secondary);
  text-align: right;
}
@media (max-width: 560px) {
  .profile-card {
    padding: 18px;
  }
}
</style>
