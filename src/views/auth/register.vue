<script setup>
import { ElMessage } from 'element-plus'
import { onMounted, reactive, ref } from 'vue'

import { getSecurityPolicy, register } from '@/api/auth'
import PublicAccountShell from '@/components/auth/PublicAccountShell.vue'
import PublicCaptchaField from '@/components/auth/PublicCaptchaField.vue'
import PublicPasswordFields from '@/components/auth/PublicPasswordFields.vue'
import { publicPasswordRules } from '@/components/auth/passwordFields'
import { usePasswordPolicy } from '@/composables/usePasswordPolicy'

const formRef = ref()
const captchaRef = ref()
const loading = ref(false)
const policyLoading = ref(true)
const registrationOpen = ref(false)
const submitted = ref(false)
const captcha = ref({})
const { hint, validator: passwordValidator } = usePasswordPolicy()
const form = reactive({
  username: '',
  name: '',
  email: '',
  phone: '',
  password: '',
  passwordConfirmation: ''
})
const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  name: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  email: [{ required: true, type: 'email', message: '请输入有效邮箱', trigger: 'blur' }],
  ...publicPasswordRules(form, passwordValidator)
}

async function submit() {
  await formRef.value.validate()
  if (!captcha.value.token || !captcha.value.code) {
    await captchaRef.value?.refresh()
    return ElMessage.warning('请完成图形验证码')
  }
  loading.value = true
  try {
    await register({
      ...form,
      captchaToken: captcha.value.token,
      captchaCode: captcha.value.code
    })
    submitted.value = true
    ElMessage.success('注册成功，请查收确认邮件')
  } catch (error) {
    await captchaRef.value?.refresh()
    throw error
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
  <PublicAccountShell
    title="创建你的账号"
    description="完成基础资料后，我们会发送 Devise 邮箱确认链接。确认成功前账号不会获得访问权限。"
    eyebrow="CREATE ACCOUNT"
  >
    <el-skeleton v-if="policyLoading" animated :rows="8" />
    <el-result
      v-else-if="!registrationOpen"
      icon="warning"
      title="当前未开放公开注册"
      sub-title="请联系管理员获取邀请链接"
    >
      <template #extra>
        <router-link to="/accept-invitation"><el-button>已有邀请</el-button></router-link>
      </template>
    </el-result>
    <el-result
      v-else-if="submitted"
      icon="success"
      title="确认邮件已发送"
      sub-title="请打开邮箱完成账号确认；链接过期时可在确认页面重新发送。"
    >
      <template #extra>
        <router-link :to="{ path: '/confirm-account', query: { email: form.email } }">
          <el-button type="primary">前往确认页面</el-button>
        </router-link>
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
      <div class="register-form__grid">
        <el-form-item label="用户名" prop="username">
          <el-input v-model="form.username" autocomplete="username" placeholder="用于登录" />
        </el-form-item>
        <el-form-item label="姓名" prop="name">
          <el-input v-model="form.name" autocomplete="name" placeholder="你的显示名称" />
        </el-form-item>
      </div>
      <el-form-item label="邮箱" prop="email"
        ><el-input v-model="form.email" autocomplete="email" placeholder="name@example.com"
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
      <el-form-item label="手机号（可选）"
        ><el-input v-model="form.phone" autocomplete="tel" placeholder="用于账户联系"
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
        >创建账号</el-button
      >
    </el-form>
    <template #footer> 已有账号？<router-link to="/login">直接登录</router-link> </template>
  </PublicAccountShell>
</template>

<style scoped>
.register-form__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}
.public-form__submit {
  width: 100%;
  min-height: 46px;
  margin-top: 4px;
}

@media (max-width: 560px) {
  .register-form__grid {
    grid-template-columns: 1fr;
    gap: 0;
  }
}
</style>
