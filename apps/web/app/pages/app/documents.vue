<script setup lang="ts">
definePageMeta({ layout: 'app' })

const collections = [
  {
    title: 'CV principal',
    description: 'Le PDF original conservé comme référence pour toutes les variantes.',
    meta: 'PDF',
  },
  {
    title: 'Versions adaptées',
    description: 'Variantes générées et versionnées pour chaque candidature.',
    meta: 'Versionnées',
  },
  {
    title: 'Lettres de motivation',
    description: 'Lettres facultatives rattachées aux candidatures concernées.',
    meta: 'PDF',
  },
]

useHead({ title: 'Documents · JobRadar AI' })
</script>

<template>
  <div>
    <AppPageHeader
      eyebrow="Documents"
      title="CV et lettres"
      description="CV PDF original, variantes adaptées par offre et lettres de motivation versionnées."
    />

    <AppPanel
      title="Bibliothèque documentaire"
      description="Documents rattachés à votre compte et conservés dans le stockage dédié."
    >
      <AppEmptyState
        title="Aucun document importé"
        description="La version principale de votre CV, ses variantes et vos lettres apparaîtront ici avec leur aperçu et leur historique."
      >
        <template #action>
          <span class="pending-chip">Import à venir</span>
        </template>
      </AppEmptyState>
    </AppPanel>

    <section class="doc-grid" aria-label="Types de documents">
      <article v-for="item in collections" :key="item.title" class="doc-card">
        <div class="doc-card-head">
          <h2>{{ item.title }}</h2>
          <span class="doc-meta">{{ item.meta }}</span>
        </div>
        <p>{{ item.description }}</p>
      </article>
    </section>
  </div>
</template>

<style scoped>
.pending-chip {
  display: inline-flex;
  align-items: center;
  min-height: 32px;
  padding: 0 12px;
  border: 1px solid var(--jr-deep);
  border-radius: 999px;
  background: var(--jr-mist);
  color: var(--jr-deep);
  font-size: 12px;
  font-weight: 600;
}
.doc-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
  gap: 16px;
  margin-top: 18px;
}
.doc-card {
  padding: 20px;
  border: 1px solid var(--jr-line);
  border-radius: var(--jr-radius);
  background: var(--jr-white);
  box-shadow: 0 1px 2px rgba(17, 19, 21, 0.03), 0 16px 34px -32px rgba(17, 19, 21, 0.4);
}
.doc-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
}
.doc-card h2 {
  margin: 0;
  color: var(--jr-deep);
  font-size: 14px;
  font-weight: 700;
}
.doc-meta {
  flex-shrink: 0;
  padding: 3px 8px;
  border: 1px solid var(--jr-line);
  border-radius: 999px;
  background: var(--jr-mist);
  color: var(--jr-anthracite);
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}
.doc-card p {
  margin: 0;
  color: var(--jr-anthracite);
  font-size: 12.5px;
  line-height: 1.65;
}
@media (max-width: 560px) {
  .doc-card {
    padding: 18px;
  }
}
</style>
