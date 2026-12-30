<script setup lang="ts">
import {
  formatJobDate,
  formatJobScore,
  jobStatusLabel,
  jobStatusTone,
  type JobSummary,
} from '~/utils/jobs'

const props = defineProps<{
  job: JobSummary
}>()

const metaItems = computed(() => {
  const items = [
    props.job.company,
    props.job.location,
    props.job.contractType,
    props.job.source?.label,
    formatJobDate(props.job.publishedAt || props.job.createdAt),
  ]
  return items.filter((item): item is string => Boolean(item && item !== '—'))
})
</script>

<template>
  <article class="job-card" :class="{ unread: !job.readAt }">
    <div class="score" :aria-label="job.score === null ? 'Score non calculé' : `Score de pertinence ${formatJobScore(job.score)} sur 100`">
      <span class="score-value">{{ formatJobScore(job.score) }}</span>
      <span class="score-total">/ 100</span>
    </div>

    <div class="job-body">
      <div class="job-head">
        <h2 class="job-title">
          <span v-if="!job.readAt" class="unread-dot" aria-hidden="true"></span>
          <span v-if="!job.readAt" class="sr-only">Non lue · </span>
          <NuxtLink :to="`/app/inbox/${job.id}`" class="job-link">{{ job.title }}</NuxtLink>
        </h2>
        <span class="status-badge" :class="`tone-${jobStatusTone(job.status)}`">
          {{ jobStatusLabel(job.status) }}
        </span>
      </div>

      <p v-if="metaItems.length > 0" class="job-meta">
        <span v-for="(item, index) in metaItems" :key="`${item}-${index}`" class="meta-item">
          {{ item }}
        </span>
      </p>

      <p v-if="job.salaryText" class="job-salary">{{ job.salaryText }}</p>
    </div>
  </article>
</template>

<style scoped>
.job-card {
  position: relative;
  display: grid;
  grid-template-columns: 78px minmax(0, 1fr);
  gap: 18px;
  align-items: center;
  padding: 18px 20px;
  border: 1px solid var(--jr-line);
  border-radius: 10px;
  background: var(--jr-white);
  transition: border-color 150ms ease, box-shadow 150ms ease, transform 150ms ease;
}
.job-card:hover {
  border-color: var(--jr-muted);
  box-shadow: 0 14px 30px -26px rgba(17, 19, 21, 0.45);
}
.job-card:focus-within {
  border-color: var(--jr-deep);
  box-shadow: 0 0 0 3px rgba(17, 19, 21, 0.08);
}
.job-card.unread {
  border-left: 3px solid var(--jr-deep);
  padding-left: 18px;
}
.score {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 62px;
  padding: 8px 6px;
  border: 1px solid var(--jr-line);
  border-radius: 9px;
  background: var(--jr-mist);
  font-variant-numeric: tabular-nums;
}
.unread .score {
  border-color: var(--jr-deep);
  background: var(--jr-deep);
  color: var(--jr-white);
}
.score-value {
  font-size: 23px;
  font-weight: 700;
  line-height: 1;
  letter-spacing: -0.04em;
}
.score-total {
  margin-top: 3px;
  color: var(--jr-text-secondary);
  font-size: 10.5px;
  font-weight: 600;
}
.unread .score-total {
  color: rgba(255, 255, 255, 0.7);
}
.job-body {
  min-width: 0;
}
.job-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}
.job-title {
  margin: 0;
  min-width: 0;
  color: var(--jr-deep);
  font-size: 15px;
  font-weight: 700;
  line-height: 1.4;
  letter-spacing: -0.01em;
}
.job-link {
  text-decoration: none;
}
.job-link::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: 10px;
}
.job-link:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}
.job-link:focus-visible {
  outline: 0;
}
.unread-dot {
  display: inline-block;
  width: 7px;
  height: 7px;
  margin-right: 7px;
  border-radius: 50%;
  background: var(--jr-deep);
  vertical-align: middle;
}
.status-badge {
  flex-shrink: 0;
  padding: 4px 9px;
  border: 1px solid var(--jr-line);
  border-radius: 999px;
  background: var(--jr-white);
  color: var(--jr-anthracite);
  font-size: 11px;
  font-weight: 600;
  line-height: 1.4;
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
.job-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 0;
  margin: 7px 0 0;
  color: var(--jr-anthracite);
  font-size: 12.5px;
  line-height: 1.55;
}
.meta-item:not(:last-child)::after {
  content: '·';
  margin: 0 7px;
  color: var(--jr-muted);
}
.job-salary {
  margin: 5px 0 0;
  color: var(--jr-text-secondary);
  font-size: 12px;
}
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
@media (max-width: 560px) {
  .job-card {
    grid-template-columns: 64px minmax(0, 1fr);
    gap: 13px;
    padding: 15px;
  }
  .job-card.unread {
    padding-left: 13px;
  }
  .score-value {
    font-size: 20px;
  }
  .job-head {
    flex-direction: column;
    gap: 7px;
  }
}
</style>
