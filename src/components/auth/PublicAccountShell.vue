<script setup>
defineProps({
  title: { type: String, required: true },
  description: { type: String, default: '' },
  eyebrow: { type: String, default: 'SECURE ACCESS' }
})
</script>

<template>
  <main class="public-account">
    <div class="public-account__glow public-account__glow--top" />
    <div class="public-account__glow public-account__glow--bottom" />
    <section class="public-account__showcase">
      <div class="public-account__showcase-content">
        <div class="public-account__showcase-mark"><span>M</span></div>
        <p class="public-account__showcase-kicker">MOTOR ADMIN</p>
        <h2>让每一次访问，都清晰、可信、可追溯。</h2>
        <p>统一的身份、权限与审计边界，为团队提供稳定而专注的管理体验。</p>
        <ul>
          <li>
            <el-icon><CircleCheckFilled /></el-icon>Devise 身份生命周期
          </li>
          <li>
            <el-icon><CircleCheckFilled /></el-icon>后端权威访问控制
          </li>
          <li>
            <el-icon><CircleCheckFilled /></el-icon>全链路安全审计
          </li>
        </ul>
      </div>
      <div class="public-account__showcase-orbit" aria-hidden="true"><span /><span /><span /></div>
    </section>
    <section class="public-account__panel">
      <div class="public-account__brand">
        <span>M</span>
        <div><strong>motor-admin</strong><small>可信管理控制台</small></div>
      </div>
      <div class="public-account__content">
        <header>
          <span class="public-account__eyebrow">{{ eyebrow }}</span>
          <h1>{{ title }}</h1>
          <p>{{ description }}</p>
        </header>
        <slot />
        <footer>
          <slot name="footer"><router-link to="/login">返回登录</router-link></slot>
        </footer>
      </div>
    </section>
  </main>
</template>

<style scoped>
.public-account {
  position: relative;
  display: grid;
  grid-template-columns: minmax(360px, 0.9fr) minmax(520px, 1.1fr);
  min-height: 100vh;
  overflow: hidden;
  background: var(--card-bg);
}

.public-account__showcase {
  position: relative;
  display: grid;
  min-height: 100%;
  place-items: center;
  overflow: hidden;
  padding: clamp(40px, 7vw, 96px);
  background: linear-gradient(145deg, rgba(14, 116, 144, 0.96), rgba(29, 78, 216, 0.94)), #0f3b72;
  color: #fff;
}

.public-account__showcase::before {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(rgb(255 255 255 / 0.055) 1px, transparent 1px),
    linear-gradient(90deg, rgb(255 255 255 / 0.055) 1px, transparent 1px);
  background-size: 44px 44px;
  content: '';
  mask-image: linear-gradient(to bottom, #000, transparent 85%);
}

.public-account__showcase-content {
  position: relative;
  z-index: 1;
  max-width: 520px;
}

.public-account__showcase-mark {
  display: grid;
  width: 60px;
  height: 60px;
  place-items: center;
  border: 1px solid rgb(255 255 255 / 0.28);
  border-radius: 18px;
  margin-bottom: 32px;
  background: rgb(255 255 255 / 0.13);
  box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.2);
  font-size: 25px;
  font-weight: 800;
  backdrop-filter: blur(12px);
}

.public-account__showcase-kicker {
  margin: 0 0 12px;
  color: rgb(255 255 255 / 0.66);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.2em;
}

.public-account__showcase h2 {
  max-width: 470px;
  margin: 0;
  font-size: clamp(32px, 4vw, 52px);
  font-weight: 720;
  letter-spacing: -0.045em;
  line-height: 1.12;
}

.public-account__showcase p:not(.public-account__showcase-kicker) {
  max-width: 470px;
  margin: 24px 0 0;
  color: rgb(255 255 255 / 0.72);
  font-size: 16px;
  line-height: 1.75;
}

.public-account__showcase ul {
  display: grid;
  gap: 12px;
  padding: 0;
  margin: 34px 0 0;
  list-style: none;
}

.public-account__showcase li {
  display: flex;
  align-items: center;
  gap: 10px;
  color: rgb(255 255 255 / 0.88);
}

.public-account__showcase-orbit {
  position: absolute;
  right: -130px;
  bottom: -130px;
  width: 390px;
  height: 390px;
  border: 1px solid rgb(255 255 255 / 0.14);
  border-radius: 50%;
}

.public-account__showcase-orbit span {
  position: absolute;
  inset: 48px;
  border: 1px solid rgb(255 255 255 / 0.1);
  border-radius: inherit;
}

.public-account__showcase-orbit span:nth-child(2) {
  inset: 96px;
}

.public-account__showcase-orbit span:nth-child(3) {
  inset: 144px;
  background: rgb(255 255 255 / 0.08);
}

.public-account__panel {
  position: relative;
  z-index: 2;
  display: grid;
  min-width: 0;
  grid-template-rows: auto 1fr;
  padding: 28px clamp(24px, 6vw, 88px) 40px;
  overflow-y: auto;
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
  border-radius: 11px;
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

.public-account__content {
  display: grid;
  width: min(560px, 100%);
  align-content: center;
  gap: 26px;
  padding: 56px 0;
  margin: auto;
}

header h1,
header p {
  margin: 0;
}

header h1 {
  font-size: clamp(30px, 3vw, 42px);
  font-weight: 720;
  letter-spacing: -0.035em;
}

header {
  display: grid;
  gap: 10px;
}

header p {
  font-size: 15px;
  line-height: 1.7;
}

.public-account__eyebrow {
  width: fit-content;
  border-radius: 999px;
  padding: 6px 10px;
  background: var(--primary-soft-bg);
  color: var(--primary-color);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.1em;
}

footer {
  padding-top: 4px;
  color: var(--muted-text);
  text-align: center;
}

footer a {
  color: var(--primary-color);
  font-weight: 600;
}

.public-account__content :deep(.el-form-item) {
  margin-bottom: 20px;
}

.public-account__content :deep(.el-input__wrapper) {
  min-height: 44px;
}

.public-account__content :deep(.el-result) {
  padding: 24px 0;
}

.public-account__glow {
  position: fixed;
  z-index: 0;
  width: 280px;
  height: 280px;
  border-radius: 50%;
  filter: blur(80px);
  opacity: 0.16;
  pointer-events: none;
}

.public-account__glow--top {
  top: -120px;
  right: -80px;
  background: #3b82f6;
}

.public-account__glow--bottom {
  right: 15%;
  bottom: -150px;
  background: #14b8a6;
}

@media (max-width: 960px) {
  .public-account {
    grid-template-columns: 1fr;
    background: linear-gradient(160deg, rgb(37 99 235 / 0.09), transparent 42%), var(--app-bg);
  }

  .public-account__showcase {
    display: none;
  }

  .public-account__panel {
    min-height: 100vh;
  }
}

@media (max-width: 560px) {
  .public-account__panel {
    padding: 20px 20px 32px;
  }

  .public-account__content {
    align-content: start;
    padding: 52px 0 24px;
  }
}
</style>
