<script setup>
defineProps({
  title: { type: String, required: true },
  description: { type: String, default: '' }
})
</script>

<template>
  <main class="public-account">
    <section class="public-account__card">
      <div class="public-account__brand">
        <span>M</span>
        <div><strong>motor-admin</strong><small>后台管理控制台</small></div>
      </div>
      <header>
        <h1>{{ title }}</h1>
        <p>{{ description }}</p>
      </header>
      <slot />
      <footer><router-link to="/login">返回登录</router-link></footer>
    </section>
  </main>
</template>

<style scoped>
.public-account {
  display: grid;
  min-height: 100vh;
  place-items: center;
  padding: 24px;
  background:
    linear-gradient(120deg, rgba(37, 99, 235, 0.08), rgba(15, 118, 110, 0.08)), var(--app-bg);
}
.public-account__card {
  display: grid;
  width: min(520px, 100%);
  gap: 20px;
  border: 1px solid var(--border-color);
  border-radius: 12px;
  padding: 28px;
  background: var(--card-bg);
  box-shadow: 0 20px 60px rgba(15, 23, 42, 0.12);
}
.public-account__brand {
  display: flex;
  align-items: center;
  gap: 12px;
}
.public-account__brand > span {
  display: grid;
  width: 42px;
  height: 42px;
  place-items: center;
  border-radius: 8px;
  background: var(--primary-color);
  color: #fff;
  font-weight: 800;
}
.public-account__brand div {
  display: grid;
  gap: 2px;
}
.public-account__brand small,
header p {
  color: var(--muted-text);
}
header h1,
header p {
  margin: 0;
}
header {
  display: grid;
  gap: 6px;
}
footer {
  text-align: center;
}
</style>
