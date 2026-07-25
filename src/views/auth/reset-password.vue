<script setup>
import { ElMessage } from 'element-plus'
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'

import { consumePasswordReset, validatePasswordReset } from '@/api/auth'
import PublicAccountShell from '@/components/auth/PublicAccountShell.vue'
import PublicPasswordFields from '@/components/auth/PublicPasswordFields.vue'
import { publicPasswordRules } from '@/components/auth/passwordFields'
import { usePasswordPolicy } from '@/composables/usePasswordPolicy'

const router = useRouter()
const formRef = ref()
const token = ref('')
const checking = ref(true)
const valid = ref(false)
const loading = ref(false)
const completed = ref(false)
const { hint, validator: passwordValidator } = usePasswordPolicy()
const form = reactive({ password: '', passwordConfirmation: '' })
const rules = publicPasswordRules(form, passwordValidator)

async function submit() {
  await formRef.value.validate()
  loading.value = true
  try {
    await consumePasswordReset({ token: token.value, ...form })
    completed.value = true
    ElMessage.success('密码已重置，请重新登录')
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  const params = new URLSearchParams(window.location.hash.replace(/^#/, ''))
  token.value = params.get('token') || ''
  window.history.replaceState({}, document.title, '/reset-password')
  try {
    valid.value = token.value ? Boolean((await validatePasswordReset(token.value))?.valid) : false
  } finally {
    checking.value = false
  }
})
</script>

<template>
  <PublicAccountShell title="重置密码" description="设置新密码后，现有会话会退出，API 密钥会被冻结">
    <el-skeleton v-if="checking" animated :rows="4" />
    <el-result v-else-if="completed" icon="success" title="密码重置成功"
      ><template #extra
        ><el-button type="primary" @click="router.replace('/login')">前往登录</el-button></template
      ></el-result
    >
    <el-result v-else-if="!valid" icon="error" title="重置链接无效或已过期"
      ><template #extra
        ><el-button type="primary" @click="router.replace('/forgot-password')"
          >重新申请</el-button
        ></template
      ></el-result
    >
    <el-form
      v-else
      ref="formRef"
      :model="form"
      :rules="rules"
      label-position="top"
      @keyup.enter="submit"
    >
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
        >确认重置</el-button
      >
    </el-form>
  </PublicAccountShell>
</template>

<style scoped>
.public-form__submit {
  width: 100%;
}
</style>
