<script setup>
import { ElMessage, ElMessageBox } from 'element-plus'
import QRCode from 'qrcode'
import { computed, onMounted, ref } from 'vue'

import {
  confirmEmailMfa,
  confirmTotp,
  disableMfa,
  getMfaStatus,
  regenerateRecoveryCodes,
  setupEmailMfa,
  setupTotp
} from '@/api/account'
import CopyText from '@/components/common/CopyText.vue'
import SettingsRow from '@/components/settings/SettingsRow.vue'
import SettingsSection from '@/components/settings/SettingsSection.vue'

defineProps({ readonly: { type: Boolean, default: false } })

const loading = ref(false)
const status = ref(null)
const setupVisible = ref(false)
const setupData = ref(null)
const qrCode = ref('')
const totpCode = ref('')
const recoveryCodes = ref([])
const recoveryVisible = ref(false)
const enrollmentMinutes = computed(() =>
  setupData.value?.expiresIn ? Math.max(1, Math.ceil(setupData.value.expiresIn / 60)) : null
)

async function load() {
  loading.value = true
  try {
    status.value = await getMfaStatus()
  } finally {
    loading.value = false
  }
}

async function beginTotp() {
  setupData.value = await setupTotp()
  totpCode.value = ''
  qrCode.value = await QRCode.toDataURL(setupData.value.otpauthUri, { width: 220, margin: 1 })
  setupVisible.value = true
}

function closeTotpSetup() {
  setupData.value = null
  qrCode.value = ''
  totpCode.value = ''
}

async function finishTotp() {
  const result = await confirmTotp({
    enrollmentToken: setupData.value.enrollmentToken,
    code: totpCode.value
  })
  setupVisible.value = false
  recoveryCodes.value = result.recoveryCodes || []
  recoveryVisible.value = recoveryCodes.value.length > 0
  ElMessage.success('Google OTP 已启用')
  await load()
}

async function enableEmail() {
  const sent = await setupEmailMfa()
  const { value: code } = await ElMessageBox.prompt(
    '验证码已发送到当前已验证邮箱',
    '启用邮箱二次认证',
    { inputPlaceholder: '6 位验证码' }
  )
  const result = await confirmEmailMfa({ verificationToken: sent.verificationToken, code })
  recoveryCodes.value = result.recoveryCodes || []
  recoveryVisible.value = recoveryCodes.value.length > 0
  ElMessage.success('邮箱二次认证已启用')
  await load()
}

async function disable(kind) {
  await ElMessageBox.confirm(
    `确定关闭 ${kind === 'totp' ? 'Google OTP' : '邮箱验证码'}？`,
    '关闭二次认证',
    { type: 'warning' }
  )
  await disableMfa(kind)
  ElMessage.success('二次认证方式已关闭')
  await load()
}

async function regenerate() {
  await ElMessageBox.confirm('重新生成后，现有恢复码会立即失效。', '重新生成恢复码', {
    type: 'warning'
  })
  const result = await regenerateRecoveryCodes()
  recoveryCodes.value = result.recoveryCodes
  recoveryVisible.value = true
  await load()
}

function closeRecoveryCodes() {
  recoveryVisible.value = false
  recoveryCodes.value = []
}

onMounted(load)
</script>

<template>
  <section v-loading="loading" class="mfa-panel">
    <el-alert v-if="!status?.enabled" type="info" :closable="false" title="尚未启用二次认证" />
    <SettingsSection title="二次认证" description="登录时使用动态验证码或一次性恢复码">
      <SettingsRow
        icon="Cellphone"
        title="Google OTP"
        description="兼容 Google Authenticator 等标准 TOTP 应用"
        :status="status?.methods?.includes('totp') ? '已启用' : '未启用'"
      >
        <template #action>
          <el-button
            v-if="status?.methods?.includes('totp')"
            type="danger"
            plain
            :disabled="readonly"
            @click="disable('totp')"
            >关闭</el-button
          >
          <el-button v-else type="primary" plain :disabled="readonly" @click="beginTotp"
            >启用</el-button
          >
        </template>
      </SettingsRow>
      <SettingsRow
        icon="Message"
        title="邮箱验证码"
        description="登录验证码发送到当前已验证邮箱"
        :status="status?.methods?.includes('email') ? '已启用' : '未启用'"
      >
        <template #action>
          <el-button
            v-if="status?.methods?.includes('email')"
            type="danger"
            plain
            :disabled="readonly"
            @click="disable('email')"
            >关闭</el-button
          >
          <el-button
            v-else
            type="primary"
            plain
            :disabled="readonly || !status?.emailAvailable"
            @click="enableEmail"
            >启用</el-button
          >
        </template>
      </SettingsRow>
      <SettingsRow
        v-if="status?.enabled"
        icon="Key"
        title="恢复码"
        description="用于无法访问认证设备时的紧急登录"
        :status="`剩余 ${status.recoveryCodesRemaining} 枚`"
      >
        <template #action
          ><el-button :disabled="readonly" @click="regenerate">重新生成</el-button></template
        >
      </SettingsRow>
    </SettingsSection>

    <el-dialog
      v-model="setupVisible"
      title="绑定 Google OTP"
      width="min(480px, 92vw)"
      @closed="closeTotpSetup"
    >
      <div class="totp-setup">
        <el-alert
          v-if="enrollmentMinutes"
          type="warning"
          :closable="false"
          :title="`请在 ${enrollmentMinutes} 分钟内完成绑定；过期后需重新生成二维码。`"
        />
        <img :src="qrCode" alt="Google OTP 二维码" /><CopyText :value="setupData?.secret" />
        <details>
          <summary>无法扫码？查看标准 otpauth 地址</summary>
          <CopyText :value="setupData?.otpauthUri" />
        </details>
        <el-input v-model="totpCode" placeholder="输入应用显示的 6 位验证码" />
      </div>
      <template #footer
        ><el-button @click="setupVisible = false">取消</el-button
        ><el-button type="primary" :disabled="!totpCode" @click="finishTotp"
          >确认启用</el-button
        ></template
      >
    </el-dialog>
    <el-dialog
      v-model="recoveryVisible"
      title="请立即保存恢复码"
      width="min(520px, 92vw)"
      :close-on-click-modal="false"
    >
      <el-alert type="warning" :closable="false" title="恢复码仅展示一次，每枚只能使用一次。" />
      <div class="recovery-grid">
        <code v-for="code in recoveryCodes" :key="code">{{ code }}</code>
      </div>
      <template #footer
        ><el-button type="primary" @click="closeRecoveryCodes">我已安全保存</el-button></template
      >
    </el-dialog>
  </section>
</template>

<style scoped>
.mfa-panel,
.mfa-method,
.mfa-method > div,
.totp-setup {
  display: grid;
  gap: 12px;
}
.mfa-method > div {
  gap: 4px;
}
.mfa-method span,
.mfa-panel p {
  color: var(--muted-text);
}
.mfa-panel h3,
.mfa-panel p {
  margin: 0;
}
.totp-setup img {
  width: 220px;
}
.totp-setup details {
  width: 100%;
}
.recovery-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
  margin-top: 16px;
}
.recovery-grid code {
  padding: 8px;
  background: var(--app-bg);
  text-align: center;
}
</style>
