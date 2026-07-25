<script setup>
defineProps({
  title: { type: String, required: true },
  description: { type: String, default: '' }
})
</script>

<template>
  <section class="settings-section">
    <header class="settings-section__header">
      <h3>{{ title }}</h3>
      <p v-if="description">{{ description }}</p>
    </header>
    <div class="settings-section__body"><slot /></div>
  </section>
</template>

<style scoped>
.settings-section {
  display: grid;
  grid-template-columns: minmax(180px, 0.32fr) minmax(0, 1fr);
  gap: var(--space-6);
  padding: var(--space-6) 0;
  border-bottom: 1px solid var(--border-color);
}
.settings-section:first-child {
  padding-top: 0;
}
.settings-section:last-child {
  border-bottom: 0;
  padding-bottom: 0;
}
.settings-section__header h3 {
  margin: 0;
  font-size: 14px;
  font-weight: 650;
}
.settings-section__header p {
  margin: 6px 0 0;
  color: var(--muted-text);
  font-size: 12px;
  line-height: 1.55;
}
.settings-section__body {
  min-width: 0;
}
@media (max-width: 767px) {
  .settings-section {
    grid-template-columns: 1fr;
    gap: var(--space-3);
  }
}
</style>
