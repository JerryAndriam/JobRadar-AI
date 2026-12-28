<script setup lang="ts">
defineProps<{
  eyebrow?: string
  title: string
  description?: string
}>()
</script>

<template>
  <header class="page-header">
    <div class="page-heading">
      <p v-if="eyebrow" class="eyebrow">{{ eyebrow }}</p>
      <h1>{{ title }}</h1>
      <p v-if="description" class="description">{{ description }}</p>
    </div>
    <div v-if="$slots.actions" class="page-actions">
      <slot name="actions" />
    </div>
  </header>
</template>

<style scoped>
.page-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 24px;
  margin-bottom: 30px;
}
.page-heading {
  max-width: 760px;
}
.eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  margin: 0 0 12px;
  color: var(--jr-deep);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}
.eyebrow::before {
  content: '';
  width: 20px;
  height: 2px;
  border-radius: 999px;
  background: var(--jr-deep);
}
h1 {
  margin: 0;
  color: var(--jr-deep);
  font-size: clamp(26px, 3.2vw, 36px);
  font-weight: 700;
  line-height: 1.12;
  letter-spacing: -0.035em;
}
.description {
  max-width: 720px;
  margin: 12px 0 0;
  color: var(--jr-anthracite);
  font-size: 14.5px;
  line-height: 1.65;
}
.page-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}
@media (max-width: 640px) {
  .page-header {
    flex-direction: column;
    gap: 16px;
    margin-bottom: 22px;
  }
  .eyebrow {
    margin-bottom: 10px;
  }
  .description {
    font-size: 14px;
  }
  .page-actions {
    width: 100%;
  }
}
</style>
