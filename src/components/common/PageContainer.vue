<script setup>
defineProps({
  title: {
    type: String,
    default: ''
  },
  description: {
    type: String,
    default: ''
  },
  loading: {
    type: Boolean,
    default: false
  },
  card: {
    type: Boolean,
    default: true
  }
})
</script>

<template>
  <main class="page-container">
    <header v-if="title || description || $slots.extra" class="page-container__header">
      <div>
        <h1 v-if="title">{{ title }}</h1>
        <p v-if="description">{{ description }}</p>
      </div>
      <div v-if="$slots.extra" class="page-container__extra">
        <slot name="extra" />
      </div>
    </header>

    <section
      v-loading="loading"
      :class="['page-container__body', { 'page-container__body--card': card }]"
    >
      <slot />
    </section>
  </main>
</template>

<style scoped>
.page-container {
  width: 100%;
  min-width: 0;
  max-width: var(--content-max-width);
  margin: 0 auto;
}

.page-container__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: var(--space-5);
}

.page-container__header h1 {
  margin: 0;
  color: var(--text-color);
  font-size: 22px;
  font-weight: 700;
  letter-spacing: -0.025em;
  line-height: 1.3;
}

.page-container__header p {
  margin: 5px 0 0;
  color: var(--muted-text);
  line-height: 1.6;
}

.page-container__extra {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
}

.page-container__body {
  min-width: 0;
  min-height: 120px;
}

.page-container__body--card {
  padding: var(--space-4);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  background: var(--card-bg);
  box-shadow: var(--surface-shadow);
}

@media (max-width: 767px) {
  .page-container__header {
    flex-direction: column;
  }

  .page-container__extra {
    width: 100%;
    justify-content: flex-start;
  }

  .page-container__body--card {
    padding: 12px;
  }
}
</style>
