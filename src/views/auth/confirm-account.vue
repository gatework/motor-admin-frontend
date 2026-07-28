<script setup>
import { ElMessage } from 'element-plus'
import { onMounted, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'

import { confirmAccount, resendConfirmation } from '@/api/auth'
import PublicAccountShell from '@/components/auth/PublicAccountShell.vue'

const route = useRoute()
const loading = ref(false)
const completed = ref(false)
const failed = ref(false)
const resendCompleted = ref(false)
const form = reactive({ email: '' })

async function confirm() {
  const token = String(route.query.confirmation_token || route.query.token || '')
  if (!token) return

  loading.value = true
  failed.value = false
  try {
    await confirmAccount(token)
    completed.value = true
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}

async function resend() {
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) {
    return ElMessage.warning('请输入有效邮箱')
  }
  loading.value = true
  try {
    await resendConfirmation({ email: form.email })
    resendCompleted.value = true
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  form.email = String(route.query.email || '')
  confirm()
})
</script>

<template>
  <PublicAccountShell
    title="确认你的邮箱"
    description="账号确认由 Devise Confirmable 完成，确认令牌仅可使用一次。"
    eyebrow="VERIFY EMAIL"
  >
    <el-skeleton v-if="loading && !resendCompleted" animated :rows="4" />
    <el-result
      v-else-if="completed"
      icon="success"
      title="邮箱确认成功"
      sub-title="你的账号已经启用，现在可以安全登录。"
    >
      <template #extra>
        <router-link to="/login"><el-button type="primary">前往登录</el-button></router-link>
      </template>
    </el-result>
    <el-result
      v-else-if="resendCompleted"
      icon="success"
      title="请求已受理"
      sub-title="如果该邮箱对应待确认账号，新的确认邮件会很快送达。"
    />
    <div v-else class="confirmation-form">
      <el-alert
        v-if="failed"
        title="确认链接无效或已过期，请重新申请确认邮件。"
        type="warning"
        :closable="false"
        show-icon
      />
      <p class="confirmation-form__hint">没有收到邮件，或原链接已经过期？</p>
      <el-form label-position="top" @keyup.enter="resend">
        <el-form-item label="注册邮箱">
          <el-input v-model="form.email" autocomplete="email" placeholder="name@example.com" />
        </el-form-item>
        <el-button
          type="primary"
          size="large"
          class="confirmation-form__submit"
          :loading="loading"
          @click="resend"
        >
          重新发送确认邮件
        </el-button>
      </el-form>
    </div>
    <template #footer> 已完成确认？<router-link to="/login">返回登录</router-link> </template>
  </PublicAccountShell>
</template>

<style scoped>
.confirmation-form {
  display: grid;
  gap: 20px;
}

.confirmation-form__hint {
  margin: 0;
  color: var(--muted-text);
  line-height: 1.7;
}

.confirmation-form__submit {
  width: 100%;
  min-height: 46px;
}
</style>
