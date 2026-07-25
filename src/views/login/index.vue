<script setup>
import { ElMessage } from 'element-plus'
import { onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import QRCode from 'qrcode'

import {
  confirmLoginMfaEmail,
  confirmLoginMfaTotp,
  getSecurityPolicy,
  sendLoginMfaEmail,
  sendLoginMfaEnrollmentEmail,
  setupLoginMfaTotp
} from '@/api/auth'
import PublicCaptchaField from '@/components/auth/PublicCaptchaField.vue'
import { useSessionTransition } from '@/composables/useSessionTransition'
import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const sessionTransition = useSessionTransition(router)

const formRef = ref()
const loading = ref(false)
const policy = ref(null)
const captcha = ref(null)
const mfaChallenge = ref(null)
const mfaMethod = ref('')
const mfaCode = ref('')
const verificationToken = ref('')
const sendingEmail = ref(false)
const enrollmentSetup = ref(null)
const enrollmentQr = ref('')
const form = reactive({
  username: 'admin',
  password: '',
  captchaToken: '',
  captchaCode: ''
})

const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }]
}

function applyCaptcha(payload) {
  captcha.value = payload?.captcha || payload || null
  if (captcha.value) {
    captcha.value = {
      ...captcha.value,
      code: '',
      expiresAt: Date.now() + Number(captcha.value.expiresIn || 0) * 1000
    }
  }
}

async function submit() {
  await formRef.value.validate()
  loading.value = true
  try {
    const result = await auth.login({
      ...form,
      captchaToken: captcha.value?.token || '',
      captchaCode: captcha.value?.code || ''
    })
    if (result.mfaRequired || result.mfaEnrollmentRequired) {
      mfaChallenge.value = result
      mfaMethod.value = result.methods.find((item) => item !== 'recovery_code') || 'recovery_code'
      if (result.mfaEnrollmentRequired) await beginEnrollment()
      return
    }
    ElMessage.success('登录成功')
    await sessionTransition.afterTokenSwitch(result, { redirect: route.query.redirect })
  } catch (error) {
    const data = error?.response?.data?.data || error?.data
    if (data?.captchaRequired || data?.captcha) applyCaptcha(data)
  } finally {
    loading.value = false
  }
}

async function beginEnrollment() {
  mfaCode.value = ''
  verificationToken.value = ''
  enrollmentSetup.value = null
  enrollmentQr.value = ''
  if (mfaMethod.value === 'totp') {
    enrollmentSetup.value = await setupLoginMfaTotp({
      challengeToken: mfaChallenge.value.challengeToken
    })
    enrollmentQr.value = await QRCode.toDataURL(enrollmentSetup.value.otpauthUri, {
      width: 220,
      margin: 1
    })
  } else if (mfaMethod.value === 'email') {
    const result = await sendLoginMfaEnrollmentEmail({
      challengeToken: mfaChallenge.value.challengeToken
    })
    verificationToken.value = result.verificationToken
    ElMessage.success('验证码已发送')
  }
}

async function sendMfaEmail() {
  sendingEmail.value = true
  try {
    const sender = mfaChallenge.value.mfaEnrollmentRequired
      ? sendLoginMfaEnrollmentEmail
      : sendLoginMfaEmail
    const result = await sender({ challengeToken: mfaChallenge.value.challengeToken })
    verificationToken.value = result.verificationToken
    ElMessage.success('验证码已发送')
  } finally {
    sendingEmail.value = false
  }
}

async function submitMfa() {
  if (!mfaCode.value) return ElMessage.warning('请输入验证码或恢复码')
  loading.value = true
  try {
    const result = await auth.verifyMfa({
      challengeToken: mfaChallenge.value.challengeToken,
      method: mfaMethod.value,
      code: mfaCode.value,
      verificationToken: verificationToken.value || undefined
    })
    ElMessage.success('登录成功')
    await sessionTransition.afterTokenSwitch(result, { redirect: route.query.redirect })
  } finally {
    loading.value = false
  }
}

async function submitEnrollment() {
  if (!mfaCode.value) return ElMessage.warning('请输入验证码')
  loading.value = true
  try {
    const payload = {
      challengeToken: mfaChallenge.value.challengeToken,
      code: mfaCode.value
    }
    const result =
      mfaMethod.value === 'totp'
        ? await confirmLoginMfaTotp({
            ...payload,
            enrollmentToken: enrollmentSetup.value.enrollmentToken
          })
        : await confirmLoginMfaEmail({ ...payload, verificationToken: verificationToken.value })
    auth.setAccessToken(result.credentials.accessToken)
    ElMessage.success('多因子认证已启用')
    await sessionTransition.afterTokenSwitch(result, { redirect: route.query.redirect })
  } finally {
    loading.value = false
  }
}

function resetMfaChallenge() {
  mfaChallenge.value = null
  mfaCode.value = ''
  verificationToken.value = ''
  enrollmentSetup.value = null
  enrollmentQr.value = ''
  form.password = ''
}

onMounted(async () => {
  if (route.query.username) form.username = String(route.query.username)
  try {
    policy.value = await getSecurityPolicy()
  } catch {
    policy.value = null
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
        v-if="!mfaChallenge"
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
        <el-form-item v-if="captcha" label="验证码" prop="captchaCode">
          <PublicCaptchaField
            v-model="captcha"
            purpose="login"
            :subject="form.username"
            :disabled="loading"
          />
        </el-form-item>
        <el-alert
          v-if="policy?.captcha?.enabled"
          class="login-panel__policy"
          type="info"
          show-icon
          :closable="false"
          title="多次失败后会启用验证码或账号保护"
        />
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
          <router-link v-if="policy?.passwordRecovery?.enabled" to="/forgot-password">
            忘记密码
          </router-link>
          <router-link v-if="policy?.registration?.open" to="/register">注册账号</router-link>
        </div>
      </el-form>
      <div v-else class="login-panel__mfa">
        <el-alert
          type="info"
          :closable="false"
          show-icon
          :title="
            mfaChallenge.mfaEnrollmentRequired
              ? '当前角色要求先启用多因子认证'
              : '密码验证成功，请完成二次认证'
          "
        />
        <el-form
          label-position="top"
          @keyup.enter="mfaChallenge.mfaEnrollmentRequired ? submitEnrollment() : submitMfa()"
        >
          <el-form-item label="验证方式">
            <el-radio-group
              v-model="mfaMethod"
              @change="mfaChallenge.mfaEnrollmentRequired && beginEnrollment()"
            >
              <el-radio-button v-if="mfaChallenge.methods.includes('totp')" value="totp"
                >Google OTP</el-radio-button
              >
              <el-radio-button v-if="mfaChallenge.methods.includes('email')" value="email"
                >邮箱验证码</el-radio-button
              >
              <el-radio-button v-if="!mfaChallenge.mfaEnrollmentRequired" value="recovery_code"
                >恢复码</el-radio-button
              >
            </el-radio-group>
          </el-form-item>
          <div
            v-if="mfaChallenge.mfaEnrollmentRequired && mfaMethod === 'totp'"
            class="login-panel__enrollment"
          >
            <img v-if="enrollmentQr" :src="enrollmentQr" alt="TOTP QR code" />
            <code v-if="enrollmentSetup">{{ enrollmentSetup.secret }}</code>
          </div>
          <el-form-item :label="mfaMethod === 'recovery_code' ? '恢复码' : '动态验证码'">
            <div class="login-panel__mfa-code">
              <el-input v-model="mfaCode" autocomplete="one-time-code" size="large" />
              <el-button v-if="mfaMethod === 'email'" :loading="sendingEmail" @click="sendMfaEmail"
                >发送验证码</el-button
              >
            </div>
          </el-form-item>
          <el-button
            class="login-panel__submit"
            type="primary"
            size="large"
            :loading="loading"
            @click="mfaChallenge.mfaEnrollmentRequired ? submitEnrollment() : submitMfa()"
            >{{ mfaChallenge.mfaEnrollmentRequired ? '启用并登录' : '完成登录' }}</el-button
          >
          <el-button class="login-panel__submit" text @click="resetMfaChallenge"
            >返回密码登录</el-button
          >
        </el-form>
      </div>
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

.login-panel__captcha {
  display: grid;
  grid-template-columns: 1fr 112px;
  gap: 8px;
  width: 100%;
}

.login-panel__captcha img,
.login-panel__captcha span {
  display: grid;
  height: 40px;
  place-items: center;
  border: 1px solid var(--border-color);
  border-radius: 6px;
  background: var(--app-bg);
}

.login-panel__policy {
  margin-bottom: 14px;
}

.login-panel__submit {
  width: 100%;
}

.login-panel__links {
  display: flex;
  justify-content: space-between;
  margin-top: 14px;
}

.login-panel__mfa,
.login-panel__mfa-code {
  display: grid;
  gap: 12px;
}

.login-panel__mfa-code {
  grid-template-columns: 1fr auto;
  width: 100%;
}
</style>
