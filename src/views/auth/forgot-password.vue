<script setup>
import { onMounted, reactive, ref } from 'vue'

import { getSecurityPolicy, requestPasswordReset } from '@/api/auth'
import PublicAccountShell from '@/components/auth/PublicAccountShell.vue'

const formRef = ref()
const loading = ref(false)
const policyLoading = ref(true)
const enabled = ref(false)
const submitted = ref(false)
const form = reactive({ email: '' })

async function submit() {
  await formRef.value.validate()
  loading.value = true
  try {
    await requestPasswordReset({ email: form.email })
    submitted.value = true
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  try {
    const policy = await getSecurityPolicy()
    enabled.value = policy?.passwordRecovery?.enabled === true
  } finally {
    policyLoading.value = false
  }
})
</script>

<template>
  <PublicAccountShell
    title="找回你的账号"
    description="输入注册邮箱，我们会通过 Devise 发送有时效、仅可使用一次的密码重置链接。"
    eyebrow="ACCOUNT RECOVERY"
  >
    <el-skeleton v-if="policyLoading" animated :rows="4" />
    <el-result
      v-else-if="!enabled"
      icon="warning"
      title="密码找回暂不可用"
      sub-title="请联系管理员重置密码"
    />
    <el-result
      v-else-if="submitted"
      icon="success"
      title="请求已受理"
      sub-title="如果邮箱对应有效账号，重置邮件会很快送达"
    />
    <el-form v-else ref="formRef" :model="form" label-position="top" @keyup.enter="submit">
      <el-alert
        title="为保护账号安全，无论邮箱是否存在，接口都会返回相同结果。"
        type="info"
        :closable="false"
        show-icon
      />
      <el-form-item
        label="账号邮箱"
        prop="email"
        :rules="[{ required: true, type: 'email', message: '请输入有效邮箱', trigger: 'blur' }]"
      >
        <el-input v-model="form.email" autocomplete="email" placeholder="name@example.com" />
      </el-form-item>
      <el-button
        type="primary"
        size="large"
        class="public-form__submit"
        :loading="loading"
        @click="submit"
        >发送重置邮件</el-button
      >
    </el-form>
    <template #footer> 想起密码了？<router-link to="/login">返回登录</router-link> </template>
  </PublicAccountShell>
</template>

<style scoped>
.public-form__submit {
  width: 100%;
  min-height: 46px;
}

:deep(.el-alert) {
  margin-bottom: 22px;
}
</style>
