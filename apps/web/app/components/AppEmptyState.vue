<script setup lang="ts">
defineProps<{
  title: string
  description?: string
  compact?: boolean
}>()
</script>

<template>
  <div class="empty-state" :class="{ compact }">
    <div class="empty-icon" aria-hidden="true">
      <slot name="icon">
        <svg viewBox="0 0 32 32" width="28" height="28" fill="none">
          <circle cx="16" cy="16" r="11" stroke="currentColor" stroke-width="1.3" />
          <circle cx="16" cy="16" r="6" stroke="currentColor" stroke-width="1.3" />
          <circle cx="16" cy="16" r="1.5" fill="currentColor" />
          <path d="M16 3v3M16 26v3M3 16h3M26 16h3" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" />
        </svg>
      </slot>
    </div>
    <p class="empty-title">{{ title }}</p>
    <p v-if="description" class="empty-description">{{ description }}</p>
    <div v-if="$slots.action" class="empty-action">
      <slot name="action" />
    </div>
  </div>
</template>

<style scoped>
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 46px 24px;
  border: 1px dashed #cfd3d8;
  border-radius: var(--jr-radius);
  background: linear-gradient(180deg, var(--jr-white) 0%, #fbfbfc 100%);
  text-align: center;
}
.empty-state.compact {
  padding: 30px 20px;
}
.empty-icon {
  width: 52px;
  height: 52px;
  display: grid;
  place-items: center;
  margin-bottom: 16px;
  border: 1px solid var(--jr-deep);
  border-radius: 50%;
  color: var(--jr-white);
  background: var(--jr-deep);
  box-shadow: 0 10px 20px -14px rgba(17, 19, 21, 0.65);
}
.empty-title {
  margin: 0;
  color: var(--jr-deep);
  font-size: 15px;
  font-weight: 700;
  letter-spacing: -0.01em;
}
.empty-description {
  max-width: 480px;
  margin: 7px 0 0;
  color: var(--jr-anthracite);
  font-size: 13px;
  line-height: 1.7;
}
.empty-action {
  margin-top: 18px;
}
@media (max-width: 640px) {
  .empty-state {
    padding: 34px 18px;
  }
  .empty-state.compact {
    padding: 24px 16px;
  }
  .empty-icon {
    width: 46px;
    height: 46px;
    margin-bottom: 14px;
  }
}
</style>
