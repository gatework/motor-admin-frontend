<script setup>
import { ElMessage, ElMessageBox } from 'element-plus'
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'

import {
  changeEmail,
  changePassword,
  changePhone,
  createApiKey,
  getAccount,
  getApiKey,
  revokeApiKey,
  sendAccountVerificationCode,
  updateAccount
} from '@/api/account'
import { endSession } from '@/services/session'
import { useUserStore } from '@/stores/user'

const router = useRouter()
const userStore = useUserStore()
const loading = ref(false)
const apiKey = ref(null)
const revealedApiKey = ref('')
const verification = reactive({ purpose: '', token: '', code: '', value: '' })
const profile = reactive({
  name: '',
  locale: 'zh-CN',
  email: '',
  unconfirmedEmail: '',
  phone: ''
})
const password = reactive({ currentPassword: '', password: '', passwordConfirmation: '' })

function applyProfile(value) {
  Object.assign(profile, {
    name: value?.name || '',
    locale: value?.locale || 'zh-CN',
    email: value?.email || '',
    unconfirmedEmail: value?.unconfirmedEmail || '',
    phone: value?.phone || ''
  })
  userStore.setProfile(value)
}

async function saveProfile() {
  loading.value = true
  try {
    applyProfile(await updateAccount({ name: profile.name, locale: profile.locale }))
    ElMessage.success('个人资料已更新')
  } finally {
    loading.value = false
  }
}

async function sendCode(purpose) {
  verification.purpose = purpose
  const result = await sendAccountVerificationCode({ purpose })
  verification.token = result.token
  ElMessage.success('验证码已发送到当前邮箱')
}

async function saveVerifiedField() {
  const payload = {
    verificationToken: verification.token,
    verificationCode: verification.code
  }
  const value =
    verification.purpose === 'change_email'
      ? await changeEmail({ ...payload, email: verification.value })
      : await changePhone({ ...payload, phone: verification.value })
  applyProfile(value)
  const changedEmail = verification.purpose === 'change_email'
  Object.assign(verification, { purpose: '', token: '', code: '', value: '' })
  ElMessage.success(changedEmail ? '确认邮件已发送，新邮箱确认后生效' : '账号信息已更新')
}

async function savePassword() {
  loading.value = true
  try {
    await changePassword(password)
    Object.assign(password, { currentPassword: '', password: '', passwordConfirmation: '' })
    ElMessage.success('密码已更新，请重新登录')
    endSession()
    await router.replace('/login')
  } finally {
    loading.value = false
  }
}

async function issueApiKey() {
  const result = await createApiKey({})
  apiKey.value = result
  revealedApiKey.value = result.apiKey
}

async function removeApiKey() {
  await ElMessageBox.confirm('撤销后现有 API Key 将立即失效。', '撤销 API Key', {
    type: 'warning'
  })
  await revokeApiKey()
  apiKey.value = await getApiKey()
  revealedApiKey.value = ''
}

onMounted(async () => {
  const [account, key] = await Promise.all([getAccount(), getApiKey()])
  applyProfile(account)
  apiKey.value = key
})
</script>

<template>
  <div class="account-page">
    <el-card shadow="never">
      <template #header><strong>个人资料</strong></template>
      <el-form label-position="top">
        <el-form-item label="姓名"><el-input v-model="profile.name" /></el-form-item>
        <el-form-item label="语言">
          <el-select v-model="profile.locale">
            <el-option label="简体中文" value="zh-CN" />
            <el-option label="English" value="en" />
          </el-select>
        </el-form-item>
        <el-button type="primary" :loading="loading" @click="saveProfile">保存</el-button>
      </el-form>
    </el-card>

    <el-card shadow="never">
      <template #header><strong>邮箱与手机号</strong></template>
      <el-descriptions :column="1" border>
        <el-descriptions-item label="邮箱">{{ profile.email || '未设置' }}</el-descriptions-item>
        <el-descriptions-item v-if="profile.unconfirmedEmail" label="待确认邮箱">
          <el-tag type="warning" effect="light">{{ profile.unconfirmedEmail }}</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="手机号">{{ profile.phone || '未设置' }}</el-descriptions-item>
      </el-descriptions>
      <div class="account-page__actions">
        <el-button @click="sendCode('change_email')">修改邮箱</el-button>
        <el-button @click="sendCode('change_phone')">修改手机号</el-button>
      </div>
      <el-form v-if="verification.purpose" label-position="top">
        <el-form-item :label="verification.purpose === 'change_email' ? '新邮箱' : '新手机号'">
          <el-input v-model="verification.value" />
        </el-form-item>
        <el-form-item label="当前邮箱收到的验证码">
          <el-input v-model="verification.code" autocomplete="one-time-code" />
        </el-form-item>
        <el-button type="primary" @click="saveVerifiedField">确认修改</el-button>
      </el-form>
    </el-card>

    <el-card shadow="never">
      <template #header><strong>修改密码</strong></template>
      <el-form label-position="top">
        <el-form-item label="当前密码">
          <el-input v-model="password.currentPassword" type="password" show-password />
        </el-form-item>
        <el-form-item label="新密码">
          <el-input v-model="password.password" type="password" show-password />
        </el-form-item>
        <el-form-item label="确认新密码">
          <el-input v-model="password.passwordConfirmation" type="password" show-password />
        </el-form-item>
        <el-button type="primary" :loading="loading" @click="savePassword">更新密码</el-button>
      </el-form>
    </el-card>

    <el-card shadow="never">
      <template #header><strong>API Key</strong></template>
      <el-alert
        v-if="revealedApiKey"
        type="warning"
        :closable="false"
        title="请立即复制，离开页面后不会再次显示明文"
      />
      <el-input v-if="revealedApiKey" v-model="revealedApiKey" readonly class="account-page__key" />
      <el-descriptions v-if="apiKey" :column="1" border>
        <el-descriptions-item label="状态">{{
          apiKey.active ? '有效' : '未启用'
        }}</el-descriptions-item>
        <el-descriptions-item label="前缀">{{ apiKey.prefix || '-' }}</el-descriptions-item>
        <el-descriptions-item label="到期时间">{{ apiKey.expiresAt || '-' }}</el-descriptions-item>
        <el-descriptions-item label="最后使用">{{ apiKey.lastUsedAt || '-' }}</el-descriptions-item>
      </el-descriptions>
      <div class="account-page__actions">
        <el-button type="primary" @click="issueApiKey">
          {{ apiKey?.active ? '轮换 API Key' : '创建 API Key' }}
        </el-button>
        <el-button v-if="apiKey?.active" type="danger" plain @click="removeApiKey">撤销</el-button>
      </div>
    </el-card>
  </div>
</template>

<style scoped>
.account-page {
  display: grid;
  max-width: 840px;
  gap: 16px;
}

.account-page__actions {
  display: flex;
  gap: 8px;
  margin-top: 16px;
}

.account-page__key {
  margin: 12px 0;
}
</style>
