<script setup lang="ts">
defineProps<{
  title?: string
  description?: string
  linkTo?: string
  linkLabel?: string
  icon?: string
}>()
</script>

<template>
  <section class="panel">
    <header v-if="title || $slots.header" class="panel-header">
      <slot name="header">
        <div class="panel-heading">
          <span v-if="icon" class="panel-icon">
            <AppIcon :name="icon" :size="18" />
          </span>
          <div>
            <h2>{{ title }}</h2>
            <p v-if="description">{{ description }}</p>
          </div>
        </div>
        <div v-if="$slots.actions || linkTo" class="panel-actions">
          <slot name="actions" />
          <NuxtLink v-if="linkTo" :to="linkTo" class="panel-link">
            {{ linkLabel || 'Ouvrir' }}
            <span aria-hidden="true">→</span>
          </NuxtLink>
        </div>
      </slot>
    </header>
    <div class="panel-body">
      <slot />
    </div>
  </section>
</template>

<style scoped>
.panel {
  min-width: 0;
  padding: 24px;
  border: 1px solid var(--jr-line);
  border-radius: var(--jr-radius);
  background: var(--jr-white);
  box-shadow: 0 1px 2px rgba(17, 19, 21, 0.03), 0 18px 38px -34px rgba(17, 19, 21, 0.35);
}
.panel-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 20px;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--jr-line);
}
.panel-heading {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  min-width: 0;
}
.panel-icon {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  border: 1px solid var(--jr-line);
  border-radius: 10px;
  background: var(--jr-mist);
  color: var(--jr-deep);
}
.panel-header h2 {
  margin: 0;
  color: var(--jr-deep);
  font-size: 16px;
  font-weight: 700;
  letter-spacing: -0.02em;
}
.panel-header p {
  margin: 5px 0 0;
  color: var(--jr-anthracite);
  font-size: 13px;
  line-height: 1.6;
}
.panel-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}
.panel-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
  padding-bottom: 2px;
  border-bottom: 1px solid var(--jr-line);
  color: var(--jr-deep);
  font-size: 13px;
  font-weight: 600;
  text-decoration: none;
  transition: border-color 150ms ease, color 150ms ease;
}
.panel-link:hover {
  border-color: var(--jr-deep);
  color: var(--jr-graphite);
}
.panel-link:focus-visible {
  outline: 2px solid var(--jr-deep);
  outline-offset: 3px;
  border-radius: 4px;
}
@media (max-width: 640px) {
  .panel {
    padding: 18px;
  }
  .panel-header {
    flex-direction: column;
    gap: 12px;
    margin-bottom: 16px;
    padding-bottom: 14px;
  }
  .panel-actions {
    width: 100%;
  }
}
</style>
