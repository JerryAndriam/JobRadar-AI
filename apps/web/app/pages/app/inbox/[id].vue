<script setup lang="ts">
import { getApiErrorMessage } from '~/utils/api-error'
import {
  formatJobDate,
  formatListedItem,
  jobStatusLabel,
  jobStatusTone,
  type JobAnalysis,
  type JobDetail,
  type JobDetailResponse,
  type JobMatch,
  type JobPatchResponse,
} from '~/utils/jobs'

definePageMeta({ layout: 'app' })

const INBOX_STATUSES = ['analysée', 'pertinente', 'ignorée']

const route = useRoute()
const id = computed(() => {
  const raw = route.params.id
  if (typeof raw === 'string') return raw
  if (Array.isArray(raw)) return raw[0] || ''
  return ''
})

const job = ref<JobDetail | null>(null)
const analysis = ref<JobAnalysis | null>(null)
const match = ref<JobMatch | null>(null)
const loading = ref(true)
const loadError = ref('')
const notFound = ref(false)
const actionError = ref('')
const actionSuccess = ref('')
const busy = ref<string | null>(null)

useHead({
  title: computed(() => (job.value ? `${job.value.title} · JobRadar AI` : 'Offre · JobRadar AI')),
})

const canDecide = computed(() => Boolean(job.value && INBOX_STATUSES.includes(job.value.status)))

const subtitle = computed(() => {
  if (!job.value) return ''
  const parts = [job.value.company, job.value.location, job.value.contractType].filter(
    (part): part is string => Boolean(part),
  )
  return parts.length > 0 ? parts.join(' · ') : 'Détail de l’offre'
})

const infoRows = computed(() => {
  const current = job.value
  if (!current) return []
  return [
    { label: 'Entreprise', value: current.company || '—' },
    { label: 'Lieu', value: current.location || '—' },
    { label: 'Contrat', value: current.contractType || '—' },
    { label: 'Salaire', value: current.salaryText || '—' },
    { label: 'Source', value: current.source?.label || '—' },
    { label: 'Publication', value: formatJobDate(current.publishedAt || current.createdAt) },
  ]
})

function errorStatus(err: unknown): number {
  if (!err || typeof err !== 'object') return 0
  const candidate =
    (err as { statusCode?: unknown; status?: unknown }).statusCode ??
    (err as { statusCode?: unknown; status?: unknown }).status
  return typeof candidate === 'number' ? candidate : 0
}

function formatConfidence(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return '—'
  return `${Math.round(value * 100)} %`
}

function clearFeedback() {
  actionError.value = ''
  actionSuccess.value = ''
}

async function loadJob() {
  loading.value = true
  loadError.value = ''
  notFound.value = false
  clearFeedback()
  try {
    const data = await $fetch<JobDetailResponse>(`/api/jobs/${id.value}`)
    job.value = data.job
    analysis.value = data.analysis
    match.value = data.match

    if (canDecide.value && !data.job.readAt) {
      try {
        const marked = await $fetch<JobPatchResponse>(`/api/jobs/${id.value}`, {
          method: 'PATCH',
          body: { read: true },
        })
        job.value = marked.job
      } catch (err) {
        console.error('[inbox] Marquage lu impossible', err)
      }
    }
  } catch (err: unknown) {
    if (errorStatus(err) === 404) notFound.value = true
    loadError.value = getApiErrorMessage(err, 'Impossible de charger cette offre.')
  } finally {
    loading.value = false
  }
}

async function patchJob(
  body: Record<string, unknown>,
  key: string,
  successMessage: string,
): Promise<boolean> {
  if (busy.value || !job.value) return false
  busy.value = key
  clearFeedback()
  try {
    const data = await $fetch<JobPatchResponse>(`/api/jobs/${id.value}`, {
      method: 'PATCH',
      body,
    })
    job.value = data.job
    actionSuccess.value = successMessage
    return true
  } catch (err: unknown) {
    actionError.value = getApiErrorMessage(err, 'Impossible de modifier cette offre.')
    return false
  } finally {
    busy.value = null
  }
}

function setDecision(decision: 'keep' | 'dismiss' | 'review', successMessage: string) {
  void patchJob({ decision }, `decision:${decision}`, successMessage)
}

function toggleRead() {
  if (!job.value) return
  const nextRead = !job.value.readAt
  void patchJob(
    { read: nextRead },
    'read',
    nextRead ? 'Offre marquée comme lue.' : 'Offre marquée comme non lue.',
  )
}

watch(id, (nextId, previousId) => {
  if (nextId && nextId !== previousId) void loadJob()
})

onMounted(() => {
  void loadJob()
})
</script>

<template>
  <div>
    <NuxtLink to="/app/inbox" class="back-link">
      <AppIcon name="arrow-left" :size="16" />
      Retour à l’inbox
    </NuxtLink>

    <div v-if="loading" class="loading-state" aria-busy="true">
      <p class="loading-title">Chargement de l’offre...</p>
      <p class="loading-text">Récupération de l’annonce, de son analyse et de votre matching.</p>
    </div>

    <section v-else-if="loadError" class="error-panel" role="alert" aria-live="assertive">
      <div class="feedback-head">
        <span class="error-panel-icon" aria-hidden="true">
          <AppIcon name="file-text" :size="20" />
        </span>
        <div class="feedback-copy">
          <p class="error-panel-title">
            {{ notFound ? 'Offre introuvable' : 'Impossible de charger l’offre' }}
          </p>
          <p class="error-panel-message">{{ loadError }}</p>
        </div>
      </div>
      <div class="error-actions">
        <button v-if="!notFound" class="btn-secondary" type="button" @click="loadJob">
          <AppIcon name="refresh" :size="16" />
          Réessayer
        </button>
        <NuxtLink to="/app/inbox" class="btn-secondary">Retour à l’inbox</NuxtLink>
      </div>
    </section>

    <template v-else-if="job">
      <AppPageHeader eyebrow="Inbox" :title="job.title" :description="subtitle">
        <template #actions>
          <div class="header-meta">
            <span class="status-badge" :class="`tone-${jobStatusTone(job.status)}`">
              {{ jobStatusLabel(job.status) }}
            </span>
            <span v-if="match" class="header-score">
              <strong>{{ Math.round(match.score) }}</strong>
              <span>/ 100</span>
            </span>
          </div>
        </template>
      </AppPageHeader>

      <div class="detail-grid">
        <div class="detail-main">
          <AppPanel
            v-if="canDecide"
            title="Décision"
            description="Votre choix est enregistré immédiatement dans votre espace."
            icon="check"
          >
            <div class="feedback-slot" aria-live="polite">
              <section v-if="actionError" class="error-panel" role="alert" aria-live="assertive">
                <div class="feedback-head">
                  <span class="error-panel-icon" aria-hidden="true">
                    <AppIcon name="x" :size="18" />
                  </span>
                  <div class="feedback-copy">
                    <p class="error-panel-title">Modification impossible</p>
                    <p class="error-panel-message">{{ actionError }}</p>
                  </div>
                </div>
              </section>
              <section v-else-if="actionSuccess" class="success-panel" role="status">
                <div class="feedback-head">
                  <span class="success-panel-icon" aria-hidden="true">
                    <AppIcon name="check" :size="18" />
                  </span>
                  <div class="feedback-copy">
                    <p class="success-panel-title">{{ actionSuccess }}</p>
                  </div>
                </div>
              </section>
            </div>

            <div class="decision-actions">
              <button
                class="btn-primary"
                type="button"
                :disabled="Boolean(busy) || job.status === 'pertinente'"
                @click="setDecision('keep', 'Offre retenue.')"
              >
                <AppIcon name="check" :size="16" />
                Retenir
              </button>
              <button
                class="btn-secondary"
                type="button"
                :disabled="Boolean(busy) || job.status === 'ignorée'"
                @click="setDecision('dismiss', 'Offre écartée.')"
              >
                <AppIcon name="x" :size="16" />
                Écarter
              </button>
              <button
                class="btn-secondary"
                type="button"
                :disabled="Boolean(busy) || job.status === 'analysée'"
                @click="setDecision('review', 'Offre remise à examiner.')"
              >
                <AppIcon name="refresh" :size="16" />
                Remettre à examiner
              </button>
              <button
                class="btn-secondary read-toggle"
                type="button"
                :disabled="Boolean(busy)"
                @click="toggleRead"
              >
                <AppIcon name="eye" :size="16" />
                {{ job.readAt ? 'Marquer comme non lue' : 'Marquer comme lue' }}
              </button>
            </div>
          </AppPanel>

          <AppPanel
            v-else
            title="Décision"
            description="Cette offre n’est plus dans l’inbox."
            icon="clock"
          >
            <p class="muted">
              Statut actuel : {{ jobStatusLabel(job.status) }}. Elle reste consultable, mais ne peut
              plus être modifiée depuis l’inbox.
            </p>
          </AppPanel>

          <AppPanel
            title="Offre"
            description="Informations normalisées depuis la source."
            icon="briefcase"
          >
            <dl class="info-grid">
              <div v-for="row in infoRows" :key="row.label">
                <dt>{{ row.label }}</dt>
                <dd>{{ row.value }}</dd>
              </div>
            </dl>

            <section class="offer-description">
              <h3 class="section-title">Description</h3>
              <p v-if="job.description" class="job-description">{{ job.description }}</p>
              <p v-else class="muted">Aucune description n’a été fournie pour cette offre.</p>
            </section>

            <a
              v-if="job.canonicalUrl"
              :href="job.canonicalUrl"
              class="external-link"
              target="_blank"
              rel="noopener noreferrer"
            >
              <AppIcon name="external-link" :size="15" />
              Voir l’offre d’origine
            </a>
          </AppPanel>

          <AppPanel
            title="Analyse"
            description="Lecture structurée de l’annonce."
            icon="sparkles"
          >
            <template v-if="analysis">
              <p class="analysis-summary">
                {{ analysis.summary || 'Aucun résumé n’a été fourni pour cette analyse.' }}
              </p>

              <dl class="analysis-meta">
                <div>
                  <dt>Niveau</dt>
                  <dd>{{ analysis.seniority || '—' }}</dd>
                </div>
                <div>
                  <dt>Confiance</dt>
                  <dd>{{ formatConfidence(analysis.confidence) }}</dd>
                </div>
                <div>
                  <dt>Analysée le</dt>
                  <dd>{{ formatJobDate(analysis.analyzedAt) }}</dd>
                </div>
              </dl>

              <section v-if="analysis.extractedRequirements.length > 0" class="analysis-section">
                <h3 class="section-title">Exigences extraites</h3>
                <ul class="bullet-list">
                  <li
                    v-for="(item, index) in analysis.extractedRequirements"
                    :key="`requirement-${index}`"
                  >
                    {{ formatListedItem(item) }}
                  </li>
                </ul>
              </section>

              <section v-if="analysis.riskFlags.length > 0" class="analysis-section">
                <h3 class="section-title">Points de vigilance</h3>
                <ul class="bullet-list bullet-list-risk">
                  <li v-for="(item, index) in analysis.riskFlags" :key="`risk-${index}`">
                    {{ formatListedItem(item) }}
                  </li>
                </ul>
              </section>

              <p class="technical-meta">
                Modèle : {{ analysis.modelId || '—' }} · Prompt : {{ analysis.promptVersion || '—' }}
              </p>
            </template>
            <p v-else class="muted">Aucune analyse n’est disponible pour cette offre.</p>
          </AppPanel>
        </div>

        <aside class="detail-side">
          <AppPanel
            title="Matching"
            description="Correspondance entre l’offre et votre profil."
            icon="target"
          >
            <MatchBreakdown :match="match" />
          </AppPanel>
        </aside>
      </div>
    </template>
  </div>
</template>

<style scoped>
.back-link {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  margin-bottom: 18px;
  color: var(--jr-anthracite);
  font-size: 12.5px;
  font-weight: 600;
  text-decoration: none;
}
.back-link:hover {
  color: var(--jr-deep);
}
.back-link:focus-visible {
  outline: 2px solid var(--jr-deep);
  outline-offset: 3px;
  border-radius: 4px;
}
.header-meta {
  display: flex;
  align-items: center;
  gap: 9px;
  flex-wrap: wrap;
}
.status-badge {
  padding: 5px 10px;
  border: 1px solid var(--jr-line);
  border-radius: 999px;
  background: var(--jr-white);
  color: var(--jr-anthracite);
  font-size: 11.5px;
  font-weight: 600;
  white-space: nowrap;
}
.status-badge.tone-review {
  border-color: var(--jr-deep);
  color: var(--jr-deep);
}
.status-badge.tone-kept {
  border-color: var(--jr-deep);
  background: var(--jr-deep);
  color: var(--jr-white);
}
.status-badge.tone-dismissed {
  border-color: var(--jr-line);
  background: var(--jr-mist);
  color: var(--jr-text-secondary);
}
.header-score {
  display: inline-flex;
  align-items: baseline;
  gap: 3px;
  padding: 5px 10px;
  border: 1px solid var(--jr-deep);
  border-radius: 999px;
  background: var(--jr-mist);
  color: var(--jr-deep);
  font-size: 11.5px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.header-score strong {
  font-size: 14px;
  font-weight: 700;
}
.header-score span {
  color: var(--jr-text-secondary);
}
.detail-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.55fr) minmax(280px, 1fr);
  gap: 18px;
  align-items: start;
}
.detail-main,
.detail-side {
  display: flex;
  flex-direction: column;
  gap: 18px;
  min-width: 0;
}
.feedback-slot:not(:empty) {
  margin-bottom: 16px;
}
.decision-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 9px;
}
.decision-actions .read-toggle {
  margin-left: auto;
}
.info-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 22px;
  margin: 0;
}
.info-grid > div {
  padding: 11px 0;
  border-top: 1px solid var(--jr-line);
}
.info-grid > div:nth-child(-n + 2) {
  border-top: 0;
  padding-top: 0;
}
.info-grid dt,
.analysis-meta dt {
  margin: 0;
  color: var(--jr-text-secondary);
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.07em;
  text-transform: uppercase;
}
.info-grid dd,
.analysis-meta dd {
  margin: 4px 0 0;
  color: var(--jr-deep);
  font-size: 13px;
  line-height: 1.55;
  overflow-wrap: anywhere;
}
.offer-description {
  margin-top: 20px;
  padding-top: 18px;
  border-top: 1px solid var(--jr-line);
}
.section-title {
  margin: 0 0 9px;
  color: var(--jr-deep);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
.job-description {
  margin: 0;
  color: var(--jr-anthracite);
  font-size: 13px;
  line-height: 1.75;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.muted {
  margin: 0;
  color: var(--jr-anthracite);
  font-size: 13px;
  line-height: 1.7;
}
.external-link {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  margin-top: 18px;
  color: var(--jr-deep);
  font-size: 12.5px;
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 3px;
}
.external-link:hover {
  text-decoration-thickness: 2px;
}
.external-link:focus-visible {
  outline: 2px solid var(--jr-deep);
  outline-offset: 3px;
  border-radius: 4px;
}
.analysis-summary {
  margin: 0;
  padding: 15px 16px;
  border: 1px solid var(--jr-line);
  border-radius: 9px;
  background: var(--jr-mist);
  color: var(--jr-deep);
  font-size: 13.5px;
  line-height: 1.7;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.analysis-meta {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
  margin: 18px 0 0;
}
.analysis-meta > div {
  min-width: 0;
  padding: 12px 14px;
  border: 1px solid var(--jr-line);
  border-radius: 9px;
}
.analysis-section {
  margin-top: 20px;
}
.bullet-list {
  display: flex;
  flex-direction: column;
  gap: 7px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.bullet-list li {
  position: relative;
  padding-left: 16px;
  color: var(--jr-anthracite);
  font-size: 13px;
  line-height: 1.6;
  overflow-wrap: anywhere;
}
.bullet-list li::before {
  content: '';
  position: absolute;
  left: 2px;
  top: 0.62em;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--jr-deep);
}
.bullet-list-risk li::before {
  border-radius: 1px;
  background: var(--jr-warning);
}
.technical-meta {
  margin: 20px 0 0;
  padding-top: 13px;
  border-top: 1px solid var(--jr-line);
  color: var(--jr-text-secondary);
  font-size: 11.5px;
  line-height: 1.5;
  overflow-wrap: anywhere;
}
.error-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 9px;
}
.btn-primary,
.btn-secondary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  min-height: 38px;
  padding: 0 15px;
  border: 1px solid var(--jr-deep);
  border-radius: 9px;
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  text-decoration: none;
  cursor: pointer;
  transition: background-color 150ms ease, border-color 150ms ease, color 150ms ease;
}
.btn-primary {
  background: var(--jr-deep);
  color: var(--jr-white);
}
.btn-primary:hover:not(:disabled) {
  background: #000;
}
.btn-secondary {
  border-color: #d2d5d9;
  background: var(--jr-white);
  color: var(--jr-deep);
}
.btn-secondary:hover:not(:disabled) {
  border-color: var(--jr-muted);
  background: var(--jr-mist);
}
.btn-primary:disabled,
.btn-secondary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.btn-primary:focus-visible,
.btn-secondary:focus-visible {
  outline: 2px solid var(--jr-deep);
  outline-offset: 2px;
}
.error-panel,
.success-panel {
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
.success-panel {
  border-color: #b9cfc2;
  background: #f4f9f6;
}
.feedback-head {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}
.error-panel-icon,
.success-panel-icon {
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
.success-panel-icon {
  border-color: #b9cfc2;
  color: var(--jr-success);
}
.feedback-copy {
  min-width: 0;
}
.error-panel-title,
.success-panel-title {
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
@media (max-width: 980px) {
  .detail-grid {
    grid-template-columns: 1fr;
  }
  .detail-side {
    order: -1;
  }
}
@media (max-width: 680px) {
  .info-grid,
  .analysis-meta {
    grid-template-columns: 1fr;
  }
  .info-grid > div:nth-child(2) {
    border-top: 1px solid var(--jr-line);
    padding-top: 11px;
  }
  .decision-actions .read-toggle {
    margin-left: 0;
  }
  .decision-actions .btn-primary,
  .decision-actions .btn-secondary {
    width: 100%;
  }
}
</style>
