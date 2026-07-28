<script setup>
import { ElMessage } from 'element-plus'
import { onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { consumePasswordReset } from '@/api/auth'
import PublicAccountShell from '@/components/auth/PublicAccountShell.vue'
import PublicPasswordFields from '@/components/auth/PublicPasswordFields.vue'
import { publicPasswordRules } from '@/components/auth/passwordFields'
import { usePasswordPolicy } from '@/composables/usePasswordPolicy'

const route = useRoute()
const router = useRouter()
const formRef = ref()
const token = ref('')
const loading = ref(false)
const completed = ref(false)
const { hint, validator: passwordValidator } = usePasswordPolicy()
const form = reactive({ password: '', passwordConfirmation: '' })
const rules = publicPasswordRules(form, passwordValidator)

async function submit() {
  await formRef.value.validate()
  loading.value = true
  try {
    await consumePasswordReset({
      reset_password_token: token.value,
      password: form.password,
      password_confirmation: form.passwordConfirmation
    })
    completed.value = true
    ElMessage.success('密码已重置，请重新登录')
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  token.value = String(route.query.reset_password_token || route.query.token || '')
})
</script>

<template>
  <PublicAccountShell
    title="设置一个新密码"
    description="Devise 会校验重置令牌的有效期和一次性状态，成功后所有旧 JWT 会话立即失效。"
    eyebrow="RESET PASSWORD"
  >
    <el-result v-if="completed" icon="success" title="密码重置成功">
      <template #extra>
        <el-button type="primary" @click="router.replace('/login')">前往登录</el-button>
      </template>
    </el-result>
    <el-result v-else-if="!token" icon="error" title="缺少密码重置令牌">
      <template #extra>
        <el-button type="primary" @click="router.replace('/forgot-password')">重新申请</el-button>
      </template>
    </el-result>
    <el-form
      v-else
      ref="formRef"
      :model="form"
      :rules="rules"
      label-position="top"
      @keyup.enter="submit"
    >
      <el-alert
        title="密码更新后需要重新登录"
        description="为了保护账号，当前设备和其他设备上的旧会话都会结束。"
        type="warning"
        :closable="false"
        show-icon
      />
      <PublicPasswordFields
        v-model:password="form.password"
        v-model:confirmation="form.passwordConfirmation"
        :hint="hint"
        password-label="新密码"
        confirmation-label="确认新密码"
      />
      <el-button
        type="primary"
        size="large"
        class="public-form__submit"
        :loading="loading"
        @click="submit"
      >
        确认重置
      </el-button>
    </el-form>
    <template #footer> 不再需要重置？<router-link to="/login">返回登录</router-link> </template>
  </PublicAccountShell>
</template>

<style scoped>
.public-form__submit {
  width: 100%;
  min-height: 46px;
  margin-top: 6px;
}

:deep(.el-alert) {
  margin-bottom: 22px;
}
</style>
