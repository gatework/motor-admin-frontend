<script setup>
import { ElMessage } from 'element-plus'
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'

import { getSecurityPolicy, register, sendRegistrationCode } from '@/api/auth'
import PublicAccountShell from '@/components/auth/PublicAccountShell.vue'
import PublicCaptchaField from '@/components/auth/PublicCaptchaField.vue'
import PublicPasswordFields from '@/components/auth/PublicPasswordFields.vue'
import { publicPasswordRules } from '@/components/auth/passwordFields'
import { usePasswordPolicy } from '@/composables/usePasswordPolicy'
import { useVerificationCode } from '@/composables/useVerificationCode'

const router = useRouter()
const formRef = ref()
const captchaRef = ref()
const loading = ref(false)
const policyLoading = ref(true)
const registrationOpen = ref(false)
const captcha = ref({})
const { hint, validator: passwordValidator } = usePasswordPolicy()
const form = reactive({
  username: '',
  name: '',
  email: '',
  phone: '',
  password: '',
  passwordConfirmation: '',
  verificationCode: ''
})
const emailValid = computed(() => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email))
const {
  buttonText: codeButtonText,
  disabled: codeDisabled,
  loading: codeLoading,
  send: sendCodeRequest,
  verificationToken
} = useVerificationCode(sendRegistrationCode, {
  onSuccess: () => ElMessage.success('邮箱验证码已发送')
})
const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  name: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  email: [{ required: true, type: 'email', message: '请输入有效邮箱', trigger: 'blur' }],
  ...publicPasswordRules(form, passwordValidator),
  verificationCode: [{ required: true, message: '请输入邮箱验证码', trigger: 'blur' }]
}

async function sendCode() {
  if (!emailValid.value) return ElMessage.warning('请先填写有效邮箱')
  if (!captcha.value.token || !captcha.value.code) {
    await captchaRef.value?.refresh()
    return ElMessage.warning('请完成图形验证码')
  }
  await sendCodeRequest({
    email: form.email,
    captchaToken: captcha.value.token,
    captchaCode: captcha.value.code
  })
  captcha.value = {}
}

async function submit() {
  await formRef.value.validate()
  if (!verificationToken.value) return ElMessage.warning('请先获取邮箱验证码')
  loading.value = true
  try {
    await register({ ...form, verificationToken: verificationToken.value })
    ElMessage.success('注册成功，请登录')
    await router.replace({ path: '/login', query: { username: form.username } })
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  try {
    const policy = await getSecurityPolicy()
    registrationOpen.value = policy?.registration?.open === true
  } finally {
    policyLoading.value = false
  }
})
</script>

<template>
  <PublicAccountShell title="注册账号" description="验证邮箱并创建低权限账号">
    <el-skeleton v-if="policyLoading" animated :rows="8" />
    <el-result
      v-else-if="!registrationOpen"
      icon="warning"
      title="当前未开放公开注册"
      sub-title="请联系管理员获取邀请链接"
    />
    <el-form
      v-else
      ref="formRef"
      :model="form"
      :rules="rules"
      label-position="top"
      @keyup.enter="submit"
    >
      <el-form-item label="用户名" prop="username"
        ><el-input v-model="form.username" autocomplete="username"
      /></el-form-item>
      <el-form-item label="姓名" prop="name"><el-input v-model="form.name" /></el-form-item>
      <el-form-item label="邮箱" prop="email"
        ><el-input v-model="form.email" autocomplete="email"
      /></el-form-item>
      <el-form-item label="图形验证码">
        <PublicCaptchaField
          ref="captchaRef"
          v-model="captcha"
          purpose="registration"
          :subject="form.email"
          :disabled="loading"
        />
      </el-form-item>
      <el-form-item label="邮箱验证码" prop="verificationCode">
        <div class="public-form__inline">
          <el-input v-model="form.verificationCode" autocomplete="one-time-code" /><el-button
            :loading="codeLoading"
            :disabled="codeDisabled"
            @click="sendCode"
            >{{ codeButtonText }}</el-button
          >
        </div>
      </el-form-item>
      <el-form-item label="手机号（可选）"
        ><el-input v-model="form.phone" autocomplete="tel"
      /></el-form-item>
      <PublicPasswordFields
        v-model:password="form.password"
        v-model:confirmation="form.passwordConfirmation"
        :hint="hint"
      />
      <el-button
        type="primary"
        size="large"
        class="public-form__submit"
        :loading="loading"
        @click="submit"
        >完成注册</el-button
      >
    </el-form>
  </PublicAccountShell>
</template>

<style scoped>
.public-form__inline {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 8px;
  width: 100%;
}
.public-form__submit {
  width: 100%;
}
</style>
