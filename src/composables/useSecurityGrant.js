import { ElMessage, ElMessageBox } from 'element-plus'

import { createSecurityGrant, getMfaStatus, sendSecurityEmailCode } from '@/api/account'

export function useSecurityGrant() {
  async function requestGrant(endpointKey) {
    const { value: currentPassword } = await ElMessageBox.prompt(
      '请输入当前密码确认是本人操作',
      '安全验证',
      {
        inputType: 'password',
        inputPlaceholder: '当前密码',
        inputValidator: (value) => Boolean(value) || '请输入当前密码'
      }
    )
    const mfa = await getMfaStatus()
    const payload = { purpose: endpointKey, currentPassword }
    if (mfa.enabled) {
      let method = mfa.methods.includes('totp') ? 'totp' : 'email'
      if (method === 'totp' && mfa.recoveryCodesRemaining > 0) {
        try {
          await ElMessageBox.confirm(
            '使用 Google OTP 验证；如设备不可用可改用恢复码。',
            '选择验证方式',
            {
              confirmButtonText: 'Google OTP',
              cancelButtonText: '使用恢复码',
              distinguishCancelAndClose: true
            }
          )
        } catch (action) {
          if (action === 'cancel') method = 'recovery_code'
          else throw action
        }
      }
      if (method === 'email') {
        const sent = await sendSecurityEmailCode()
        payload.verificationToken = sent.verificationToken
        ElMessage.success('邮箱验证码已发送')
      }
      const { value: code } = await ElMessageBox.prompt(
        method === 'recovery_code' ? '请输入一枚未使用的恢复码' : '请输入二次验证码',
        '二次认证',
        {
          inputPlaceholder: method === 'recovery_code' ? 'XXXX-XXXX-XXXX' : '6 位验证码',
          inputValidator: (value) => Boolean(value) || '请输入验证码'
        }
      )
      Object.assign(payload, { method, code })
    }
    const result = await createSecurityGrant(payload)
    return result.securityGrant
  }

  return { requestGrant }
}
