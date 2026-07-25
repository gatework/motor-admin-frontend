<script setup>
import { ElMessage, ElMessageBox } from 'element-plus'
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

import {
  listAccountSessions,
  revokeAccountSession,
  revokeOtherAccountSessions
} from '@/api/account'
import { useSessionTransition } from '@/composables/useSessionTransition'
import { formatDateTime } from '@/utils/format'

const loading = ref(false)
const error = ref('')
const sessions = ref([])
const router = useRouter()
const { endSession } = useSessionTransition(router)

async function load() {
  loading.value = true
  error.value = ''
  try {
    sessions.value = await listAccountSessions()
  } catch (reason) {
    error.value = reason?.message || '登录设备加载失败'
  } finally {
    loading.value = false
  }
}

async function revoke(session) {
  await ElMessageBox.confirm(`确定撤销来自 ${session.ip || '未知地址'} 的会话？`, '撤销登录设备', {
    type: 'warning'
  })
  const result = await revokeAccountSession(session.id)
  ElMessage.success('会话已撤销')
  if (result.current) {
    return endSession()
  }
  await load()
}

async function revokeOthers() {
  await ElMessageBox.confirm('确定撤销除当前设备外的全部登录会话？', '保护账号', {
    type: 'warning'
  })
  await revokeOtherAccountSessions()
  ElMessage.success('其他会话已撤销')
  await load()
}

onMounted(load)
</script>

<template>
  <section class="account-sessions">
    <header>
      <div>
        <h3>登录设备</h3>
        <p>查看并撤销仍可刷新访问令牌的会话</p>
      </div>
      <el-button
        type="danger"
        plain
        :disabled="sessions.filter((item) => item.active && !item.current).length === 0"
        @click="revokeOthers"
        >撤销其他设备</el-button
      >
    </header>
    <el-alert v-if="error" type="error" :closable="false" show-icon :title="error">
      <template #default><el-button link type="primary" @click="load">重试</el-button></template>
    </el-alert>
    <el-skeleton v-if="loading && !sessions.length" animated :rows="5" />
    <el-empty v-else-if="!sessions.length" description="暂无登录会话" />
    <div v-else class="session-list">
      <article v-for="session in sessions" :key="session.id" class="session-item">
        <div class="session-item__icon">
          <el-icon><Monitor /></el-icon>
        </div>
        <div class="session-item__body">
          <strong
            >{{ session.ip || '未知 IP' }}
            <el-tag v-if="session.current" type="success" size="small">当前设备</el-tag></strong
          >
          <span>{{ session.userAgent || '未知客户端' }}</span>
          <small
            >最近使用 {{ formatDateTime(session.lastUsedAt || session.issuedAt) }} · 到期
            {{ formatDateTime(session.expiresAt) }}</small
          >
        </div>
        <el-tag v-if="!session.active" type="info">已失效</el-tag>
        <el-button v-else link type="danger" @click="revoke(session)">{{
          session.current ? '退出此设备' : '撤销'
        }}</el-button>
      </article>
    </div>
  </section>
</template>

<style scoped>
.account-sessions,
.session-list {
  display: grid;
  gap: 14px;
}
.account-sessions header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}
.account-sessions h3,
.account-sessions p {
  margin: 0;
}
.account-sessions p,
.session-item span,
.session-item small {
  color: var(--muted-text);
}
.session-item {
  display: flex;
  align-items: center;
  gap: 12px;
  border: 1px solid var(--border-color);
  border-radius: 10px;
  padding: 14px;
}
.session-item__icon {
  display: grid;
  width: 40px;
  height: 40px;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 10px;
  background: var(--primary-soft-bg);
  color: var(--primary-color);
}
.session-item__body {
  display: grid;
  min-width: 0;
  flex: 1;
  gap: 4px;
}
.session-item__body span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
@media (max-width: 600px) {
  .account-sessions header {
    flex-direction: column;
  }
  .session-item {
    align-items: flex-start;
  }
}
</style>
