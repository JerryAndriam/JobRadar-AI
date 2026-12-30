<script setup lang="ts">
import { getApiErrorMessage } from '~/utils/api-error'
import type { JobsResponse, JobSummary } from '~/utils/jobs'

definePageMeta({ layout: 'app' })
useHead({ title: 'Inbox · JobRadar AI' })

const FILTERS = [
  { value: 'all', label: 'Toutes' },
  { value: 'review', label: 'À examiner' },
  { value: 'kept', label: 'Retenues' },
  { value: 'dismissed', label: 'Écartées' },
] as const

type InboxFilter = (typeof FILTERS)[number]['value']

const PAGE_SIZE = 20

const route = useRoute()
const router = useRouter()

function queryString(value: unknown): string {
  if (typeof value === 'string') return value
  if (Array.isArray(value)) return typeof value[0] === 'string' ? value[0] : ''
  return ''
}

function parseFilter(raw: string): InboxFilter {
  return FILTERS.some((filter) => filter.value === raw) ? (raw as InboxFilter) : 'all'
}

const activeFilter = computed<InboxFilter>(() => parseFilter(queryString(route.query.filter)))
const searchTerm = computed(() => queryString(route.query.q).trim())
const currentPage = computed(() => {
  const raw = queryString(route.query.page).trim()
  return /^[1-9]\d*$/.test(raw) ? Number(raw) : 1
})

const searchInput = ref(queryString(route.query.q).trim())
const jobs = ref<JobSummary[]>([])
const total = ref(0)
const loading = ref(true)
const loadError = ref('')

const pageCount = computed(() => Math.max(1, Math.ceil(total.value / PAGE_SIZE)))
const hasActiveFilters = computed(
  () => activeFilter.value !== 'all' || Boolean(searchTerm.value),
)
const activeFilterLabel = computed(
  () => FILTERS.find((filter) => filter.value === activeFilter.value)?.label || 'Toutes',
)

let searchTimer: ReturnType<typeof setTimeout> | null = null
let requestSeq = 0

function cancelSearchTimer() {
  if (searchTimer) {
    clearTimeout(searchTimer)
    searchTimer = null
  }
}

function buildNextQuery(patch: Record<string, string | undefined>): Record<string, string> {
  const next: Record<string, string> = {}
  for (const [key, value] of Object.entries(route.query)) {
    const single = typeof value === 'string' ? value : Array.isArray(value) ? value[0] : ''
    if (typeof single === 'string' && single) next[key] = single
  }
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined || value === '') delete next[key]
    else next[key] = value
  }
  return next
}

async function updateQuery(patch: Record<string, string | undefined>) {
  await router.replace({ query: buildNextQuery(patch) })
}

function selectFilter(value: InboxFilter) {
  cancelSearchTimer()
  const q = searchInput.value.trim()
  if (value === activeFilter.value && currentPage.value === 1 && q === searchTerm.value) return
  void updateQuery({
    filter: value === 'all' ? undefined : value,
    q: q || undefined,
    page: undefined,
  })
}

function onSearchInput() {
  cancelSearchTimer()
  searchTimer = setTimeout(() => {
    searchTimer = null
    applySearchNow()
  }, 300)
}

function applySearchNow() {
  cancelSearchTimer()
  const value = searchInput.value.trim()
  if (value === searchTerm.value && currentPage.value === 1) return
  void updateQuery({
    filter: activeFilter.value === 'all' ? undefined : activeFilter.value,
    q: value || undefined,
    page: undefined,
  })
}

async function resetFilters() {
  cancelSearchTimer()
  searchInput.value = ''
  await router.replace({ query: {} })
}

function goToPage(page: number) {
  if (page < 1 || page > pageCount.value || page === currentPage.value) return
  void updateQuery({ page: page > 1 ? String(page) : undefined })
}

async function loadJobs() {
  const seq = ++requestSeq
  loading.value = true
  loadError.value = ''
  try {
    const data = await $fetch<JobsResponse>('/api/jobs', {
      query: {
        filter: activeFilter.value,
        q: searchTerm.value || undefined,
        page: currentPage.value,
        limit: PAGE_SIZE,
      },
    })
    if (seq !== requestSeq) return
    const nextTotal = data.total ?? 0
    const lastPage = Math.max(1, Math.ceil(nextTotal / PAGE_SIZE))
    if (currentPage.value > lastPage) {
      void updateQuery({ page: lastPage > 1 ? String(lastPage) : undefined })
      return
    }
    jobs.value = data.jobs || []
    total.value = nextTotal
  } catch (err: unknown) {
    if (seq !== requestSeq) return
    loadError.value = getApiErrorMessage(err, 'Impossible de charger l’inbox.')
  } finally {
    if (seq === requestSeq) loading.value = false
  }
}

watch(
  () => queryString(route.query.q).trim(),
  (value) => {
    if (value !== searchInput.value.trim()) searchInput.value = value
  },
)

watch([activeFilter, searchTerm, currentPage], () => {
  void loadJobs()
})

onMounted(() => {
  void loadJobs()
})

onBeforeUnmount(cancelSearchTimer)
</script>

<template>
  <div>
    <AppPageHeader
      eyebrow="Inbox"
      title="Offres pertinentes"
      description="Offres normalisées, dédupliquées et notées selon votre profil. Ouvrez une offre pour consulter son analyse et décider de la suite."
    >
      <template #actions>
        <button class="btn-secondary" type="button" :disabled="loading" @click="loadJobs">
          <AppIcon name="refresh" :size="16" />
          Actualiser
        </button>
      </template>
    </AppPageHeader>

    <AppPanel>
      <div class="toolbar">
        <div class="search-field">
          <svg viewBox="0 0 20 20" width="16" height="16" fill="none" aria-hidden="true">
            <circle cx="9" cy="9" r="5.5" stroke="currentColor" stroke-width="1.4" />
            <path d="M13.2 13.2L17 17" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
          </svg>
          <input
            v-model="searchInput"
            type="search"
            maxlength="100"
            placeholder="Rechercher un poste, une entreprise, un lieu..."
            aria-label="Rechercher une offre"
            @input="onSearchInput"
            @keydown.enter.prevent="applySearchNow"
          />
        </div>
        <div class="filters" role="group" aria-label="Filtrer les offres">
          <button
            v-for="filter in FILTERS"
            :key="filter.value"
            type="button"
            class="filter"
            :class="{ active: activeFilter === filter.value }"
            :aria-pressed="activeFilter === filter.value"
            @click="selectFilter(filter.value)"
          >
            {{ filter.label }}
          </button>
        </div>
      </div>

      <div class="result-bar">
        <p class="result-count" aria-live="polite">
          <template v-if="loading && jobs.length === 0">Chargement des offres...</template>
          <template v-else>
            {{ total }} offre{{ total > 1 ? 's' : '' }}
            <span v-if="activeFilter !== 'all' || searchTerm" class="result-filter">
              · {{ activeFilterLabel }}{{ searchTerm ? ` · « ${searchTerm} »` : '' }}
            </span>
          </template>
        </p>
        <p v-if="loading && jobs.length > 0" class="refreshing" role="status">Actualisation...</p>
      </div>

      <section v-if="loadError" class="error-panel" role="alert" aria-live="assertive">
        <div class="feedback-head">
          <span class="error-panel-icon" aria-hidden="true">
            <AppIcon name="target" :size="20" />
          </span>
          <div class="feedback-copy">
            <p class="error-panel-title">Impossible de charger l’inbox</p>
            <p class="error-panel-message">{{ loadError }}</p>
          </div>
        </div>
        <button class="btn-secondary" type="button" @click="loadJobs">
          <AppIcon name="refresh" :size="16" />
          Réessayer
        </button>
      </section>

      <div v-else-if="loading && jobs.length === 0" class="loading-state" aria-busy="true">
        <p class="loading-title">Chargement de l’inbox...</p>
        <p class="loading-text">Récupération de vos offres analysées et de leurs scores.</p>
      </div>

      <template v-else>
        <AppEmptyState
          v-if="jobs.length === 0"
          :title="hasActiveFilters ? 'Aucune offre ne correspond' : 'Aucune offre dans l’inbox'"
          :description="
            hasActiveFilters
              ? 'Modifiez votre recherche ou réinitialisez les filtres pour retrouver toutes les offres.'
              : 'Les offres apparaîtront ici après la première collecte et leur analyse. Vous pourrez alors filtrer par statut et rechercher un poste, une entreprise ou un lieu.'
          "
        >
          <template v-if="hasActiveFilters" #action>
            <button class="btn-secondary" type="button" @click="resetFilters">
              Réinitialiser les filtres
            </button>
          </template>
        </AppEmptyState>

        <div v-else class="job-list" :aria-busy="loading">
          <JobCard v-for="job in jobs" :key="job.id" :job="job" />
        </div>

        <nav v-if="pageCount > 1" class="pagination" aria-label="Pagination des offres">
          <button
            class="btn-secondary btn-small"
            type="button"
            :disabled="currentPage <= 1 || loading"
            @click="goToPage(currentPage - 1)"
          >
            Précédent
          </button>
          <span class="page-indicator">Page {{ currentPage }} sur {{ pageCount }}</span>
          <button
            class="btn-secondary btn-small"
            type="button"
            :disabled="currentPage >= pageCount || loading"
            @click="goToPage(currentPage + 1)"
          >
            Suivant
          </button>
        </nav>
      </template>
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
.result-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 24px;
  margin: 18px 0 14px;
  padding-top: 14px;
  border-top: 1px solid var(--jr-line);
}
.result-count {
  margin: 0;
  color: var(--jr-anthracite);
  font-size: 12.5px;
  font-weight: 600;
}
.result-filter {
  color: var(--jr-text-secondary);
  font-weight: 500;
}
.refreshing {
  margin: 0;
  color: var(--jr-text-secondary);
  font-size: 12px;
}
.job-list {
  display: flex;
  flex-direction: column;
  gap: 11px;
  transition: opacity 150ms ease;
}
.job-list[aria-busy='true'] {
  opacity: 0.65;
}
.pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
  margin-top: 20px;
  padding-top: 18px;
  border-top: 1px solid var(--jr-line);
}
.page-indicator {
  color: var(--jr-anthracite);
  font-size: 12.5px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.btn-secondary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  min-height: 38px;
  padding: 0 15px;
  border: 1px solid #d2d5d9;
  border-radius: 9px;
  background: var(--jr-white);
  color: var(--jr-deep);
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  text-decoration: none;
  cursor: pointer;
  transition: background-color 150ms ease, border-color 150ms ease;
}
.btn-secondary:hover:not(:disabled) {
  border-color: var(--jr-muted);
  background: var(--jr-mist);
}
.btn-secondary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.btn-secondary:focus-visible {
  outline: 2px solid var(--jr-deep);
  outline-offset: 2px;
}
.btn-small {
  min-height: 34px;
  padding: 0 12px;
  font-size: 12.5px;
}
.error-panel {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  padding: 14px 16px;
  border: 1px solid #d9b8b8;
  border-radius: 10px;
  background: #fbf5f5;
}
.feedback-head {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}
.error-panel-icon {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 38px;
  height: 38px;
  border: 1px solid #d9b8b8;
  border-radius: 9px;
  background: var(--jr-white);
  color: var(--jr-danger);
}
.feedback-copy {
  min-width: 0;
}
.error-panel-title {
  margin: 0;
  color: var(--jr-deep);
  font-size: 13px;
  font-weight: 700;
}
.error-panel-message {
  margin: 3px 0 0;
  color: var(--jr-anthracite);
  font-size: 12.5px;
  line-height: 1.55;
  overflow-wrap: anywhere;
}
.loading-state {
  padding: 46px 24px;
  border: 1px solid var(--jr-line);
  border-radius: var(--jr-radius);
  background: var(--jr-white);
  text-align: center;
}
.loading-title {
  margin: 0;
  color: var(--jr-deep);
  font-size: 15px;
  font-weight: 700;
}
.loading-text {
  margin: 6px 0 0;
  color: var(--jr-anthracite);
  font-size: 13px;
}
@media (max-width: 720px) {
  .toolbar {
    align-items: stretch;
  }
  .search-field {
    flex-basis: 100%;
    max-width: none;
  }
  .pagination {
    flex-wrap: wrap;
  }
}
</style>
