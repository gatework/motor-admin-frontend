<script setup>
import IconRenderer from '@/components/common/IconRenderer.vue'

defineProps({
  icon: { type: String, default: '' },
  title: { type: String, required: true },
  description: { type: String, default: '' },
  status: { type: String, default: '' }
})
</script>

<template>
  <div class="settings-row">
    <span v-if="icon" class="settings-row__icon"><IconRenderer :name="icon" /></span>
    <div class="settings-row__content">
      <div class="settings-row__title">
        <strong>{{ title }}</strong>
        <span v-if="status">{{ status }}</span>
      </div>
      <p v-if="description">{{ description }}</p>
      <slot />
    </div>
    <div class="settings-row__action"><slot name="action" /></div>
  </div>
</template>

<style scoped>
.settings-row {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: var(--space-3);
  align-items: center;
  min-height: 62px;
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--border-color);
  border-bottom: 0;
  background: var(--card-bg);
}
.settings-row:first-child {
  border-radius: var(--radius-md) var(--radius-md) 0 0;
}
.settings-row:last-child {
  border-bottom: 1px solid var(--border-color);
  border-radius: 0 0 var(--radius-md) var(--radius-md);
}
.settings-row:only-child {
  border-radius: var(--radius-md);
}
.settings-row__icon {
  display: grid;
  width: 32px;
  height: 32px;
  place-items: center;
  border-radius: 8px;
  background: var(--primary-soft-bg);
  color: var(--primary-color);
}
.settings-row__title {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.settings-row__title span {
  color: var(--muted-text);
  font-size: 12px;
}
.settings-row p {
  margin: 3px 0 0;
  color: var(--muted-text);
  font-size: 12px;
  line-height: 1.5;
}
@media (max-width: 560px) {
  .settings-row {
    grid-template-columns: auto minmax(0, 1fr);
  }
  .settings-row__action {
    grid-column: 2;
  }
}
</style>
