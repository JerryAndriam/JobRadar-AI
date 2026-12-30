<script setup lang="ts">
import {
  formatBreakdownValue,
  formatJobDate,
  formatListedItem,
  type JobMatch,
} from '~/utils/jobs'

const props = defineProps<{
  match: JobMatch | null
}>()

function breakdownLabel(key: string): string {
  return key
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
}

const breakdownEntries = computed(() =>
  props.match ? Object.entries(props.match.scoreBreakdown || {}) : [],
)
</script>

<template>
  <div v-if="!match" class="match-empty">
    <p>Le matching n’est pas encore calculé pour cette offre.</p>
  </div>

  <div v-else class="match">
    <div class="match-score">
      <p class="score-number">{{ Math.round(match.score) }}</p>
      <div>
        <p class="score-caption">Score de pertinence</p>
        <p class="score-detail">sur 100 · {{ formatJobDate(match.calculatedAt) }}</p>
      </div>
    </div>

    <section v-if="match.matchedSkills.length > 0" class="match-section">
      <h3>Compétences trouvées</h3>
      <ul class="chip-list">
        <li v-for="(item, index) in match.matchedSkills" :key="`matched-${index}`" class="chip chip-positive">
          <AppIcon name="check" :size="13" />
          <span>{{ formatListedItem(item) }}</span>
        </li>
      </ul>
    </section>

    <section v-if="match.missingRequirements.length > 0" class="match-section">
      <h3>Exigences manquantes</h3>
      <ul class="chip-list">
        <li v-for="(item, index) in match.missingRequirements" :key="`missing-${index}`" class="chip chip-missing">
          <AppIcon name="x" :size="13" />
          <span>{{ formatListedItem(item) }}</span>
        </li>
      </ul>
    </section>

    <section v-if="breakdownEntries.length > 0" class="match-section">
      <h3>Détail du score</h3>
      <dl class="breakdown-list">
        <div v-for="[key, value] in breakdownEntries" :key="key">
          <dt>{{ breakdownLabel(key) }}</dt>
          <dd>{{ formatBreakdownValue(value) }}</dd>
        </div>
      </dl>
    </section>

    <p
      v-if="
        match.matchedSkills.length === 0 &&
        match.missingRequirements.length === 0 &&
        breakdownEntries.length === 0
      "
      class="match-note"
    >
      Aucun détail complémentaire n’a été fourni pour ce score.
    </p>
  </div>
</template>

<style scoped>
.match-empty p {
  margin: 0;
  color: var(--jr-anthracite);
  font-size: 13px;
  line-height: 1.65;
}
.match-score {
  display: flex;
  align-items: center;
  gap: 14px;
  padding-bottom: 17px;
  border-bottom: 1px solid var(--jr-line);
}
.score-number {
  margin: 0;
  color: var(--jr-white);
  font-size: 30px;
  font-weight: 700;
  line-height: 1;
  letter-spacing: -0.04em;
  font-variant-numeric: tabular-nums;
  background: var(--jr-deep);
  padding: 12px 14px;
  border-radius: 9px;
}
.score-caption {
  margin: 0;
  color: var(--jr-deep);
  font-size: 13px;
  font-weight: 700;
}
.score-detail {
  margin: 3px 0 0;
  color: var(--jr-text-secondary);
  font-size: 11.5px;
}
.match-section {
  margin-top: 18px;
}
.match-section h3 {
  margin: 0 0 9px;
  color: var(--jr-deep);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
.chip-list {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.chip {
  display: inline-flex;
  align-items: flex-start;
  gap: 5px;
  max-width: 100%;
  padding: 5px 9px;
  border: 1px solid var(--jr-line);
  border-radius: 7px;
  background: var(--jr-mist);
  color: var(--jr-anthracite);
  font-size: 12px;
  line-height: 1.45;
  overflow-wrap: anywhere;
}
.chip :deep(svg) {
  flex-shrink: 0;
  margin-top: 2px;
}
.chip-positive {
  border-color: var(--jr-deep);
  color: var(--jr-deep);
}
.chip-missing {
  border-style: dashed;
  color: var(--jr-text-secondary);
}
.breakdown-list {
  margin: 0;
}
.breakdown-list > div {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 14px;
  padding: 8px 0;
  border-top: 1px solid var(--jr-line);
  font-size: 12.5px;
}
.breakdown-list > div:first-child {
  border-top: 0;
  padding-top: 0;
}
.breakdown-list dt {
  color: var(--jr-anthracite);
}
.breakdown-list dd {
  margin: 0;
  color: var(--jr-deep);
  font-weight: 600;
  text-align: right;
  overflow-wrap: anywhere;
}
.match-note {
  margin: 18px 0 0;
  color: var(--jr-text-secondary);
  font-size: 12px;
  line-height: 1.6;
}
</style>
