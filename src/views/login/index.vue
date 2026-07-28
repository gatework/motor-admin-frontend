<script setup>
import { ElMessage } from 'element-plus'
import { onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import PublicCaptchaField from '@/components/auth/PublicCaptchaField.vue'
import { resolveSessionTarget } from '@/router'
import { beginSession } from '@/services/session'
import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const formRef = ref()
const captchaRef = ref()
const loading = ref(false)
const captcha = ref({})
const form = reactive({ username: 'admin', password: '' })

const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }]
}

async function submit() {
  await formRef.value.validate()
  if (!captcha.value.token || !captcha.value.code) {
    await captchaRef.value?.refresh()
    return ElMessage.warning('请完成图形验证码')
  }

  loading.value = true
  try {
    const result = await auth.login({
      ...form,
      captchaToken: captcha.value.token,
      captchaCode: captcha.value.code
    })
    ElMessage.success('登录成功')
    await beginSession(result)
    await router.replace(resolveSessionTarget(route.query.redirect))
  } catch (error) {
    await captchaRef.value?.refresh()
    throw error
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  if (route.query.username) form.username = String(route.query.username)
  if (route.query.reason === 'session_expired') {
    ElMessage.warning('会话已到期，请重新登录')
  } else if (route.query.reason === 'session_ended') {
    ElMessage.warning('当前会话已结束，请重新登录')
  }
})
</script>

<template>
  <main class="login-page">
    <section class="login-panel">
      <div class="login-panel__brand">
        <span>M</span>
        <div>
          <h1>motor-admin</h1>
          <p>后台管理控制台</p>
        </div>
      </div>

      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-position="top"
        @keyup.enter="submit"
      >
        <el-form-item label="用户名" prop="username">
          <el-input v-model="form.username" autocomplete="username" size="large" />
        </el-form-item>
        <el-form-item label="密码" prop="password">
          <el-input
            v-model="form.password"
            type="password"
            show-password
            autocomplete="current-password"
            size="large"
          />
        </el-form-item>
        <el-form-item label="验证码">
          <PublicCaptchaField
            ref="captchaRef"
            v-model="captcha"
            purpose="login"
            :subject="form.username"
            :disabled="loading"
          />
        </el-form-item>
        <el-button
          class="login-panel__submit"
          type="primary"
          size="large"
          :loading="loading"
          @click="submit"
        >
          登录
        </el-button>
        <div class="login-panel__links">
          <router-link to="/forgot-password">忘记密码</router-link>
          <router-link to="/register">注册账号</router-link>
        </div>
      </el-form>
    </section>
  </main>
</template>

<style scoped>
.login-page {
  display: grid;
  min-height: 100vh;
  place-items: center;
  padding: 24px;
  background:
    linear-gradient(120deg, rgba(37, 99, 235, 0.08), rgba(15, 118, 110, 0.08)), var(--app-bg);
}

.login-panel {
  width: min(420px, 100%);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  padding: 28px;
  background: var(--card-bg);
  box-shadow: 0 20px 60px rgba(15, 23, 42, 0.12);
}

.login-panel__brand {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 24px;
}

.login-panel__brand > span {
  display: grid;
  width: 42px;
  height: 42px;
  place-items: center;
  border-radius: 8px;
  background: var(--primary-color);
  color: #fff;
  font-weight: 800;
}

.login-panel h1 {
  margin: 0;
  font-size: 22px;
}

.login-panel p {
  margin: 4px 0 0;
  color: var(--muted-text);
}

.login-panel__submit {
  width: 100%;
}

.login-panel__links {
  display: flex;
  justify-content: space-between;
  margin-top: 14px;
}
</style>
