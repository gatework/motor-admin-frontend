<script setup>
import { ElMessage } from 'element-plus'
import { computed, onMounted, reactive, ref } from 'vue'

import { getSecurityPolicy, requestPasswordReset } from '@/api/auth'
import PublicAccountShell from '@/components/auth/PublicAccountShell.vue'
import PublicCaptchaField from '@/components/auth/PublicCaptchaField.vue'

const formRef = ref()
const captchaRef = ref()
const loading = ref(false)
const policyLoading = ref(true)
const enabled = ref(false)
const submitted = ref(false)
const captcha = ref({})
const form = reactive({ email: '' })
const emailValid = computed(() => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email))

async function submit() {
  await formRef.value.validate()
  if (!captcha.value.token || !captcha.value.code) {
    await captchaRef.value?.refresh()
    return ElMessage.warning('请完成图形验证码')
  }
  loading.value = true
  try {
    await requestPasswordReset({
      email: form.email,
      captchaToken: captcha.value.token,
      captchaCode: captcha.value.code
    })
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
  <PublicAccountShell title="找回密码" description="系统会向已验证邮箱发送一次性重置链接">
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
      <el-form-item
        label="账号邮箱"
        prop="email"
        :rules="[{ required: true, type: 'email', message: '请输入有效邮箱', trigger: 'blur' }]"
      >
        <el-input v-model="form.email" autocomplete="email" />
      </el-form-item>
      <el-form-item label="图形验证码">
        <PublicCaptchaField
          ref="captchaRef"
          v-model="captcha"
          purpose="password_reset"
          :subject="form.email"
          :disabled="loading || !emailValid"
        />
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
  </PublicAccountShell>
</template>

<style scoped>
.public-form__submit {
  width: 100%;
}
</style>
