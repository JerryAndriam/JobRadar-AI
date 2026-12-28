<script setup lang="ts">
definePageMeta({ layout: 'app' })

const activeFilter = ref('all')
const search = ref('')

const filters = [
  { value: 'all', label: 'Toutes' },
  { value: 'review', label: 'À examiner' },
  { value: 'kept', label: 'Retenues' },
  { value: 'dismissed', label: 'Écartées' },
]

useHead({ title: 'Inbox · JobRadar AI' })
</script>

<template>
  <div>
    <AppPageHeader
      eyebrow="Inbox"
      title="Offres pertinentes"
      description="Offres normalisées, dédupliquées et notées selon votre profil. Ouvrez une offre pour consulter son analyse et décider de la suite."
    />

    <AppPanel>
      <div class="toolbar">
        <div class="search-field">
          <svg viewBox="0 0 20 20" width="16" height="16" fill="none" aria-hidden="true">
            <circle cx="9" cy="9" r="5.5" stroke="currentColor" stroke-width="1.4" />
            <path d="M13.2 13.2L17 17" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
          </svg>
          <input
            v-model="search"
            type="search"
            placeholder="Rechercher un poste, une entreprise, une source..."
            aria-label="Rechercher une offre"
          />
        </div>
        <div class="filters" role="group" aria-label="Filtrer les offres">
          <button
            v-for="filter in filters"
            :key="filter.value"
            type="button"
            class="filter"
            :class="{ active: activeFilter === filter.value }"
            :aria-pressed="activeFilter === filter.value"
            @click="activeFilter = filter.value"
          >
            {{ filter.label }}
          </button>
        </div>
      </div>

      <AppEmptyState
        title="Aucune offre dans l’inbox"
        description="Les offres apparaîtront ici après la première collecte. Vous pourrez alors filtrer par statut, contrat, source et score, puis ouvrir chaque analyse."
      />
    </AppPanel>
  </div>
</template>

<style scoped>
.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
  margin-bottom: 20px;
}
.search-field {
  flex: 1 1 280px;
  max-width: 460px;
  display: flex;
  align-items: center;
  gap: 9px;
  min-height: 40px;
  padding: 0 13px;
  border: 1px solid #d2d5d9;
  border-radius: 9px;
  background: var(--jr-white);
  color: var(--jr-anthracite);
}
.search-field:focus-within {
  border-color: var(--jr-deep);
  box-shadow: 0 0 0 3px rgba(17, 19, 21, 0.08);
}
.search-field input {
  width: 100%;
  min-width: 0;
  padding: 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--jr-deep);
  font: inherit;
  font-size: 13px;
}
.search-field input::placeholder {
  color: var(--jr-text-secondary);
}
.filters {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
}
.filter {
  min-height: 36px;
  padding: 0 13px;
  border: 1px solid var(--jr-line);
  border-radius: 999px;
  background: var(--jr-white);
  color: var(--jr-anthracite);
  font: inherit;
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 150ms ease, border-color 150ms ease, color 150ms ease;
}
.filter:hover {
  background: var(--jr-mist);
  border-color: var(--jr-muted);
  color: var(--jr-deep);
}
.filter.active {
  border-color: var(--jr-deep);
  background: var(--jr-deep);
  color: var(--jr-white);
  font-weight: 600;
}
.filter:focus-visible {
  outline: 2px solid var(--jr-deep);
  outline-offset: 2px;
}
@media (max-width: 720px) {
  .toolbar {
    align-items: stretch;
  }
  .search-field {
    flex-basis: 100%;
    max-width: none;
  }
}
</style>
