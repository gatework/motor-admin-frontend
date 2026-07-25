<script setup>
import { ElMessage } from 'element-plus'
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'

import {
  createBootstrapUser,
  getBootstrapStatus,
  saveBootstrapConfig,
  unlockBootstrap,
  validateBootstrapDatabase,
  validateBootstrapRedis
} from '@/api/bootstrap'

const router = useRouter()
const step = ref(0)
const loading = ref(false)
const status = ref(null)
const databaseValidated = ref(false)
const redisValidated = ref(false)
const form = reactive({
  code: '',
  databaseUrl:
    'postgresql://motor_admin:motor_admin_password@localhost:5432/motor_admin_development',
  redisUrl: 'redis://localhost:6379/1',
  username: 'admin',
  name: '管理员',
  email: '',
  password: '',
  passwordConfirmation: ''
})

const steps = ['安全验证', '基础设施', '应用配置', '首位管理员', '完成']
const canSaveInfrastructure = computed(() => databaseValidated.value && redisValidated.value)

async function refreshStatus() {
  status.value = await getBootstrapStatus()
  if (status.value.state === 'ready') await router.replace('/login')
  else if (status.value.state === 'user_required') step.value = 3
  else if (status.value.state === 'restart_required') step.value = 2
}

async function unlock() {
  loading.value = true
  try {
    await unlockBootstrap(form.code)
    step.value = 1
    ElMessage.success('动态码验证成功')
  } finally {
    loading.value = false
  }
}

async function validateDatabase() {
  loading.value = true
  try {
    await validateBootstrapDatabase(form.databaseUrl)
    databaseValidated.value = true
    ElMessage.success('数据库连接正常')
  } catch (error) {
    databaseValidated.value = false
    throw error
  } finally {
    loading.value = false
  }
}

async function validateRedis() {
  loading.value = true
  try {
    await validateBootstrapRedis(form.redisUrl)
    redisValidated.value = true
    ElMessage.success('Redis 连接正常')
  } catch (error) {
    redisValidated.value = false
    throw error
  } finally {
    loading.value = false
  }
}

async function saveInfrastructure() {
  loading.value = true
  try {
    await saveBootstrapConfig({ databaseUrl: form.databaseUrl, redisUrl: form.redisUrl })
    step.value = 2
  } finally {
    loading.value = false
  }
}

async function createUser() {
  if (form.password !== form.passwordConfirmation) {
    ElMessage.warning('两次密码输入不一致')
    return
  }
  loading.value = true
  try {
    await createBootstrapUser({
      username: form.username,
      name: form.name,
      email: form.email || undefined,
      password: form.password
    })
    step.value = 4
  } finally {
    loading.value = false
  }
}

onMounted(refreshStatus)
</script>

<template>
  <main class="setup-page">
    <section class="setup-shell">
      <header class="setup-header">
        <span class="setup-logo">M</span>
        <div>
          <h1>初始化 motor-admin</h1>
          <p>完成连接验证后再开放管理后台</p>
        </div>
      </header>
      <el-steps :active="step" finish-status="success" align-center>
        <el-step v-for="item in steps" :key="item" :title="item" />
      </el-steps>
      <el-card shadow="never" class="setup-card">
        <template v-if="step === 0">
          <h2>验证部署身份</h2>
          <p class="muted-text">请输入后端启动日志中的 8 位动态码，有效期 10 分钟。</p>
          <el-input
            v-model="form.code"
            maxlength="8"
            placeholder="控制台动态码"
            @keyup.enter="unlock"
          />
          <el-button type="primary" :loading="loading" @click="unlock">继续</el-button>
        </template>
        <template v-else-if="step === 1">
          <h2>连接基础设施</h2>
          <el-form label-position="top">
            <el-form-item label="PostgreSQL URL">
              <el-input
                v-model="form.databaseUrl"
                type="password"
                show-password
                @input="databaseValidated = false"
              />
              <el-button
                :type="databaseValidated ? 'success' : 'default'"
                :loading="loading"
                @click="validateDatabase"
                >{{ databaseValidated ? '数据库已验证' : '验证数据库连接' }}</el-button
              >
            </el-form-item>
            <el-form-item label="Sidekiq Redis URL">
              <el-input
                v-model="form.redisUrl"
                type="password"
                show-password
                @input="redisValidated = false"
              />
              <el-button
                :type="redisValidated ? 'success' : 'default'"
                :loading="loading"
                @click="validateRedis"
                >{{ redisValidated ? 'Redis 已验证' : '验证 Redis 连接' }}</el-button
              >
            </el-form-item>
          </el-form>
          <el-button
            type="primary"
            :disabled="!canSaveInfrastructure"
            :loading="loading"
            @click="saveInfrastructure"
            >加密保存配置</el-button
          >
        </template>
        <template v-else-if="step === 2">
          <el-result icon="warning" title="配置已保存，需要迁移并重启">
            <template #sub-title
              ><code
                >cd backend &amp;&amp; bin/rails db:prepare &amp;&amp; bin/rails db:seed</code
              ></template
            >
            <template #extra
              ><el-button type="primary" @click="refreshStatus"
                >我已重启，重新检查</el-button
              ></template
            >
          </el-result>
        </template>
        <template v-else-if="step === 3">
          <h2>创建首位超级管理员</h2>
          <el-form label-position="top">
            <el-form-item label="用户名"><el-input v-model="form.username" /></el-form-item>
            <el-form-item label="姓名"><el-input v-model="form.name" /></el-form-item>
            <el-form-item label="邮箱"><el-input v-model="form.email" /></el-form-item>
            <el-form-item label="密码"
              ><el-input v-model="form.password" type="password" show-password
            /></el-form-item>
            <el-form-item label="确认密码"
              ><el-input v-model="form.passwordConfirmation" type="password" show-password
            /></el-form-item>
          </el-form>
          <el-button type="primary" :loading="loading" @click="createUser">创建管理员</el-button>
        </template>
        <template v-else>
          <el-result icon="success" title="初始化完成" sub-title="请使用刚创建的管理员账号登录">
            <template #extra
              ><el-button type="primary" @click="router.replace('/login')"
                >进入登录页</el-button
              ></template
            >
          </el-result>
        </template>
      </el-card>
    </section>
  </main>
</template>

<style scoped>
.setup-page {
  min-height: 100vh;
  padding: 40px 16px;
  background: var(--app-bg);
}
.setup-shell {
  display: grid;
  width: min(760px, 100%);
  margin: 0 auto;
  gap: 24px;
}
.setup-header {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
  text-align: left;
}
.setup-header h1,
.setup-header p {
  margin: 0;
}
.setup-header p {
  margin-top: 4px;
  color: var(--muted-text);
}
.setup-logo {
  display: grid;
  width: 48px;
  height: 48px;
  place-items: center;
  border-radius: 12px;
  background: var(--primary-color);
  color: white;
  font-size: 24px;
  font-weight: 800;
}
.setup-card :deep(.el-card__body) {
  display: grid;
  gap: 18px;
  padding: 28px;
}
.setup-card h2 {
  margin: 0;
}
.setup-card code {
  display: block;
  padding: 12px;
  border-radius: 8px;
  background: var(--app-bg);
}
.setup-card .el-form-item .el-button {
  margin-top: 8px;
}
@media (max-width: 600px) {
  .setup-page {
    padding-top: 20px;
  }
  .setup-card :deep(.el-card__body) {
    padding: 18px;
  }
}
</style>
