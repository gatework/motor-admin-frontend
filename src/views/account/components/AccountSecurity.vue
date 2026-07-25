<script setup>
import { ElMessage } from 'element-plus'
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'

import {
  changeEmail,
  changePassword,
  changePhone,
  sendAccountVerificationCode
} from '@/api/account'
import IconRenderer from '@/components/common/IconRenderer.vue'
import { useVerificationCode } from '@/composables/useVerificationCode'
import { usePasswordPolicy } from '@/composables/usePasswordPolicy'
import { useSessionTransition } from '@/composables/useSessionTransition'

const props = defineProps({
  profile: {
    type: Object,
    default: null
  },
  readonly: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['profile-updated', 'dirty-change'])
const router = useRouter()
const { endSession } = useSessionTransition(router)
const passwordPolicy = usePasswordPolicy()
const passwordFormRef = ref()
const emailFormRef = ref()
const phoneFormRef = ref()
const passwordSaving = ref(false)
const emailSaving = ref(false)
const phoneSaving = ref(false)
const initialEmail = ref('')
const initialPhone = ref('')
const errors = reactive({
  password: '',
  email: '',
  phone: ''
})

const passwordForm = reactive({
  currentPassword: '',
  password: '',
  passwordConfirmation: '',
  verificationCode: ''
})
const emailForm = reactive({
  currentPassword: '',
  email: '',
  verificationCode: ''
})
const phoneForm = reactive({
  phone: '',
  verificationCode: ''
})

const passwordCode = useVerificationCode(sendAccountVerificationCode, {
  onSuccess: () => ElMessage.success('验证码已发送')
})
const emailCode = useVerificationCode(sendAccountVerificationCode, {
  onSuccess: () => ElMessage.success('验证码已发送')
})
const phoneCode = useVerificationCode(sendAccountVerificationCode, {
  onSuccess: () => ElMessage.success('验证码已发送')
})

const hasVerificationEmail = computed(() => Boolean(props.profile?.email))
const mailAvailable = computed(() => props.profile?.emailVerificationAvailable !== false)
const passwordDirty = computed(() => Object.values(passwordForm).some(Boolean))
const emailDirty = computed(
  () =>
    emailForm.email.trim() !== initialEmail.value.trim() ||
    Boolean(emailForm.currentPassword) ||
    Boolean(emailForm.verificationCode)
)
const phoneDirty = computed(
  () => phoneForm.phone.trim() !== initialPhone.value.trim() || Boolean(phoneForm.verificationCode)
)
const isDirty = computed(() => passwordDirty.value || emailDirty.value || phoneDirty.value)

const passwordRules = {
  currentPassword: [{ required: true, message: '请输入当前密码', trigger: 'blur' }],
  password: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { validator: passwordPolicy.validator, trigger: 'blur' }
  ],
  passwordConfirmation: [
    { required: true, message: '请确认新密码', trigger: 'blur' },
    {
      validator: (_rule, value, callback) => {
        if (value !== passwordForm.password) callback(new Error('两次密码不一致'))
        else callback()
      },
      trigger: 'blur'
    }
  ],
  verificationCode: [{ required: true, message: '请输入邮箱验证码', trigger: 'blur' }]
}

const emailRules = {
  currentPassword: [{ required: true, message: '请输入当前密码', trigger: 'blur' }],
  email: [
    { required: true, message: '请输入新邮箱', trigger: 'blur' },
    { type: 'email', message: '邮箱格式不正确', trigger: 'blur' }
  ],
  verificationCode: [{ required: true, message: '请输入邮箱验证码', trigger: 'blur' }]
}

const phoneRules = {
  phone: [{ required: true, message: '请输入手机号', trigger: 'blur' }],
  verificationCode: [{ required: true, message: '请输入邮箱验证码', trigger: 'blur' }]
}

watch(
  () => props.profile,
  (profile) => {
    if (!emailDirty.value) syncEmail(profile?.email || '')
    if (!phoneDirty.value) syncPhone(profile?.phone || '')
  },
  { immediate: true }
)

watch(isDirty, (dirty) => emit('dirty-change', dirty), { immediate: true })

function errorMessage(error, fallback) {
  return error?.message || fallback
}

function clearError(key) {
  errors[key] = ''
}

function syncEmail(email) {
  initialEmail.value = email
  emailForm.currentPassword = ''
  emailForm.email = email
  emailForm.verificationCode = ''
  emailCode.clearVerification()
}

function syncPhone(phone) {
  initialPhone.value = phone
  phoneForm.phone = phone
  phoneForm.verificationCode = ''
  phoneCode.clearVerification()
}

function resetPassword() {
  Object.assign(passwordForm, {
    currentPassword: '',
    password: '',
    passwordConfirmation: '',
    verificationCode: ''
  })
  passwordCode.clearVerification()
  clearError('password')
  passwordFormRef.value?.clearValidate()
}

function resetEmail() {
  syncEmail(initialEmail.value)
  clearError('email')
  emailFormRef.value?.clearValidate()
}

function resetPhone() {
  syncPhone(initialPhone.value)
  clearError('phone')
  phoneFormRef.value?.clearValidate()
}

async function sendPasswordCode() {
  if (props.readonly || !hasVerificationEmail.value || !mailAvailable.value) return
  clearError('password')
  try {
    await passwordCode.send({ purpose: 'change_password' })
  } catch (error) {
    errors.password = errorMessage(error, '验证码发送失败，请重试')
  }
}

async function sendEmailCode() {
  if (props.readonly || !mailAvailable.value) return
  try {
    await emailFormRef.value?.validateField('email')
  } catch {
    return
  }

  clearError('email')
  try {
    await emailCode.send({ purpose: 'change_email', email: emailForm.email })
  } catch (error) {
    errors.email = errorMessage(error, '验证码发送失败，请重试')
  }
}

async function sendPhoneCode() {
  if (props.readonly || !hasVerificationEmail.value || !mailAvailable.value) return
  clearError('phone')
  try {
    await phoneCode.send({ purpose: 'change_phone' })
  } catch (error) {
    errors.phone = errorMessage(error, '验证码发送失败，请重试')
  }
}

async function validate(formRef) {
  try {
    await formRef.value?.validate()
    return true
  } catch {
    return false
  }
}

async function savePassword() {
  if (props.readonly || !(await validate(passwordFormRef))) return
  if (!passwordCode.verificationToken.value) {
    errors.password = '请先发送并获取本次操作的验证码'
    return
  }
  passwordSaving.value = true
  clearError('password')
  try {
    await changePassword({
      ...passwordForm,
      verificationToken: passwordCode.verificationToken.value
    })
    resetPassword()
    ElMessage.success('密码已修改，请重新登录')
    await endSession()
  } catch (error) {
    errors.password = errorMessage(error, '密码修改失败，请重试')
  } finally {
    passwordSaving.value = false
  }
}

async function saveEmail() {
  if (props.readonly || !(await validate(emailFormRef))) return
  if (!emailCode.verificationToken.value) {
    errors.email = '请先向新邮箱发送验证码'
    return
  }
  emailSaving.value = true
  clearError('email')
  try {
    const updated = await changeEmail({
      ...emailForm,
      verificationToken: emailCode.verificationToken.value
    })
    syncEmail(updated.email || emailForm.email)
    emit('profile-updated', updated)
    ElMessage.success('邮箱已修改')
  } catch (error) {
    errors.email = errorMessage(error, '邮箱修改失败，请重试')
  } finally {
    emailSaving.value = false
  }
}

async function savePhone() {
  if (props.readonly || !(await validate(phoneFormRef))) return
  if (!phoneCode.verificationToken.value) {
    errors.phone = '请先发送并获取本次操作的验证码'
    return
  }
  phoneSaving.value = true
  clearError('phone')
  try {
    const updated = await changePhone({
      ...phoneForm,
      verificationToken: phoneCode.verificationToken.value
    })
    syncPhone(updated.phone || phoneForm.phone)
    emit('profile-updated', updated)
    ElMessage.success('手机号已修改')
  } catch (error) {
    errors.phone = errorMessage(error, '手机号修改失败，请重试')
  } finally {
    phoneSaving.value = false
  }
}

onBeforeUnmount(() => emit('dirty-change', false))
</script>

<template>
  <div class="account-security">
    <el-alert
      v-if="!mailAvailable"
      type="warning"
      show-icon
      :closable="false"
      title="SMTP 尚未配置，邮箱验证码相关操作暂不可用。请联系超级管理员前往配置中心完成连接测试。"
    />
    <el-alert
      type="info"
      show-icon
      :closable="false"
      title="邮箱验证码会发送到当前绑定邮箱；修改邮箱时会发送到新邮箱。"
    />
    <el-alert
      v-if="!hasVerificationEmail"
      type="warning"
      show-icon
      :closable="false"
      title="当前账号未绑定邮箱，暂时无法修改密码或手机号。"
    />

    <details class="account-security__section">
      <summary class="account-security__summary">
        <span class="account-security__icon"><IconRenderer name="Lock" /></span>
        <span><strong>密码</strong><small>定期更新登录密码并撤销旧会话</small></span>
        <span class="account-security__status">已设置</span>
        <span class="account-security__action">更改密码</span>
      </summary>
      <div class="account-security__body">
        <el-alert v-if="errors.password" type="error" :closable="false" show-icon>
          {{ errors.password }}
        </el-alert>
        <el-form
          ref="passwordFormRef"
          :model="passwordForm"
          :rules="passwordRules"
          label-width="112px"
        >
          <el-form-item label="当前密码" prop="currentPassword">
            <el-input
              v-model="passwordForm.currentPassword"
              type="password"
              show-password
              autocomplete="current-password"
              :disabled="readonly || passwordSaving"
            />
          </el-form-item>
          <el-form-item label="新密码" prop="password">
            <el-input
              v-model="passwordForm.password"
              type="password"
              show-password
              autocomplete="new-password"
              :disabled="readonly || passwordSaving"
            />
            <div class="form-hint">{{ passwordPolicy.hint.value }}</div>
          </el-form-item>
          <el-form-item label="确认密码" prop="passwordConfirmation">
            <el-input
              v-model="passwordForm.passwordConfirmation"
              type="password"
              show-password
              autocomplete="new-password"
              :disabled="readonly || passwordSaving"
            />
          </el-form-item>
          <el-form-item label="邮箱验证码" prop="verificationCode">
            <div class="account-security__inline">
              <el-input
                v-model="passwordForm.verificationCode"
                :disabled="readonly || passwordSaving"
              />
              <el-button
                :loading="passwordCode.loading.value"
                :disabled="
                  readonly || !hasVerificationEmail || !mailAvailable || passwordCode.disabled.value
                "
                @click="sendPasswordCode"
              >
                {{ passwordCode.buttonText.value }}
              </el-button>
            </div>
          </el-form-item>
          <el-form-item>
            <el-button
              type="primary"
              :loading="passwordSaving"
              :disabled="readonly"
              @click="savePassword"
            >
              修改密码
            </el-button>
            <el-button :disabled="passwordSaving || !passwordDirty" @click="resetPassword"
              >还原</el-button
            >
          </el-form-item>
        </el-form>
      </div>
    </details>

    <details class="account-security__section">
      <summary class="account-security__summary">
        <span class="account-security__icon"><IconRenderer name="Message" /></span>
        <span><strong>电子邮件认证</strong><small>用于验证码、安全通知与账号恢复</small></span>
        <span class="account-security__status">{{ profile?.email || '未绑定' }}</span>
        <span class="account-security__action">更改邮箱</span>
      </summary>
      <div class="account-security__body">
        <el-alert v-if="errors.email" type="error" :closable="false" show-icon>
          {{ errors.email }}
        </el-alert>
        <el-form ref="emailFormRef" :model="emailForm" :rules="emailRules" label-width="112px">
          <el-form-item label="当前密码" prop="currentPassword">
            <el-input
              v-model="emailForm.currentPassword"
              type="password"
              show-password
              autocomplete="current-password"
              :disabled="readonly || emailSaving"
            />
          </el-form-item>
          <el-form-item label="新邮箱" prop="email">
            <el-input v-model="emailForm.email" :disabled="readonly || emailSaving" />
          </el-form-item>
          <el-form-item label="邮箱验证码" prop="verificationCode">
            <div class="account-security__inline">
              <el-input v-model="emailForm.verificationCode" :disabled="readonly || emailSaving" />
              <el-button
                :loading="emailCode.loading.value"
                :disabled="readonly || !mailAvailable || emailCode.disabled.value"
                @click="sendEmailCode"
              >
                {{ emailCode.buttonText.value }}
              </el-button>
            </div>
          </el-form-item>
          <el-form-item>
            <el-button
              type="primary"
              :loading="emailSaving"
              :disabled="readonly"
              @click="saveEmail"
            >
              修改邮箱
            </el-button>
            <el-button :disabled="emailSaving || !emailDirty" @click="resetEmail">还原</el-button>
          </el-form-item>
        </el-form>
      </div>
    </details>

    <details class="account-security__section">
      <summary class="account-security__summary">
        <span class="account-security__icon"><IconRenderer name="Cellphone" /></span>
        <span><strong>手机号</strong><small>维护用于联系和安全提醒的手机号</small></span>
        <span class="account-security__status">{{ profile?.phone || '未绑定' }}</span>
        <span class="account-security__action">更改手机号</span>
      </summary>
      <div class="account-security__body">
        <el-alert v-if="errors.phone" type="error" :closable="false" show-icon>
          {{ errors.phone }}
        </el-alert>
        <el-form ref="phoneFormRef" :model="phoneForm" :rules="phoneRules" label-width="112px">
          <el-form-item label="新手机号" prop="phone">
            <el-input v-model="phoneForm.phone" :disabled="readonly || phoneSaving" />
          </el-form-item>
          <el-form-item label="邮箱验证码" prop="verificationCode">
            <div class="account-security__inline">
              <el-input v-model="phoneForm.verificationCode" :disabled="readonly || phoneSaving" />
              <el-button
                :loading="phoneCode.loading.value"
                :disabled="
                  readonly || !hasVerificationEmail || !mailAvailable || phoneCode.disabled.value
                "
                @click="sendPhoneCode"
              >
                {{ phoneCode.buttonText.value }}
              </el-button>
            </div>
          </el-form-item>
          <el-form-item>
            <el-button
              type="primary"
              :loading="phoneSaving"
              :disabled="readonly"
              @click="savePhone"
            >
              修改手机号
            </el-button>
            <el-button :disabled="phoneSaving || !phoneDirty" @click="resetPhone">还原</el-button>
          </el-form-item>
        </el-form>
      </div>
    </details>
  </div>
</template>

<style scoped>
.account-security {
  display: grid;
  gap: 18px;
}

.account-security__section {
  border: 1px solid var(--border-color);
  background: var(--card-bg);
}

.account-security__section + .account-security__section {
  margin-top: -19px;
  border-top: 0;
}

.account-security__section:first-of-type {
  border-radius: var(--radius-md) var(--radius-md) 0 0;
}

.account-security__section:last-of-type {
  border-radius: 0 0 var(--radius-md) var(--radius-md);
}

.account-security__summary {
  display: grid;
  grid-template-columns: auto minmax(170px, 0.7fr) minmax(160px, 1fr) auto;
  gap: var(--space-3);
  align-items: center;
  min-height: 72px;
  padding: var(--space-3) var(--space-4);
  cursor: pointer;
  list-style: none;
}

.account-security__summary::-webkit-details-marker {
  display: none;
}

.account-security__summary strong,
.account-security__summary small {
  display: block;
}

.account-security__summary small,
.account-security__status {
  margin-top: 3px;
  color: var(--muted-text);
  font-size: 12px;
}

.account-security__icon {
  display: grid;
  width: 34px;
  height: 34px;
  place-items: center;
  border-radius: 50%;
  background: var(--primary-soft-bg);
  color: var(--primary-color);
}

.account-security__action {
  padding: 7px 11px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
  font-size: 12px;
}

.account-security__section[open] .account-security__summary {
  border-bottom: 1px solid var(--border-color);
}

.account-security__body {
  display: grid;
  gap: 12px;
  max-width: 720px;
  padding: var(--space-5) var(--space-4);
}

.account-security__inline {
  display: flex;
  width: 100%;
  gap: 8px;
}

@media (max-width: 767px) {
  .account-security__section {
    border-radius: var(--radius-md);
  }

  .account-security__section + .account-security__section {
    margin-top: 0;
    border-top: 1px solid var(--border-color);
  }

  .account-security__summary {
    grid-template-columns: auto minmax(0, 1fr) auto;
  }

  .account-security__status {
    display: none;
  }

  .account-security__section :deep(.el-form-item) {
    display: block;
  }

  .account-security__inline {
    flex-direction: column;
  }
}
</style>
