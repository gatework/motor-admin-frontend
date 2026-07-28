import { ElMessage, ElMessageBox } from 'element-plus'

import { translate } from '@/i18n'

export const SESSION_REMINDER_LEAD_MS = 5 * 60 * 1000
const REFRESH_RETRY_MS = 60 * 1000
const EXPIRY_GRACE_MS = 250

let adapter = {}
let currentToken = ''
let reminderTimer = null
let expiryTimer = null
let promptOpen = false

// 注入刷新和到期处理动作，使计时逻辑不依赖具体路由或状态仓库。
export function configureSessionTimeout(nextAdapter) {
  adapter = nextAdapter || {}
}

// 监听 JWT 变化并按令牌 exp 重新安排提醒和强制到期动作。
export function observeAccessToken(token) {
  currentToken = token || ''
  clearTimers()
  if (!currentToken) return

  const expiresAt = tokenExpirationMs(currentToken)
  if (!expiresAt || expiresAt <= Date.now()) {
    expireToken(currentToken)
    return
  }

  const reminderDelay = Math.max(0, expiresAt - Date.now() - SESSION_REMINDER_LEAD_MS)
  reminderTimer = window.setTimeout(() => promptForRefresh(currentToken, expiresAt), reminderDelay)
  expiryTimer = window.setTimeout(
    () => expireToken(currentToken),
    expiresAt - Date.now() + EXPIRY_GRACE_MS
  )
}

// 清理所有会话计时器，供主动退出和测试收尾复用。
export function stopSessionTimeout() {
  currentToken = ''
  clearTimers()
  promptOpen = false
}

// 从 JWT payload 提取毫秒级到期时间，非法令牌返回空值。
export function tokenExpirationMs(token) {
  try {
    const payload = String(token).split('.')[1]
    if (!payload) return null

    const normalized = payload.replaceAll('-', '+').replaceAll('_', '/')
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=')
    const expiresAt = Number(JSON.parse(window.atob(padded)).exp) * 1000
    return Number.isFinite(expiresAt) ? expiresAt : null
  } catch {
    return null
  }
}

// 在到期前请求用户确认；确认后调用后端刷新，取消则保留原到期时间。
async function promptForRefresh(token, expiresAt) {
  if (token !== currentToken || promptOpen) return

  promptOpen = true
  const minutes = Math.max(1, Math.ceil((expiresAt - Date.now()) / 60_000))
  try {
    await ElMessageBox.confirm(
      translate('session.expiringMessage', { minutes }),
      translate('session.expiringTitle'),
      {
        confirmButtonText: translate('session.continue'),
        cancelButtonText: translate('session.signOutLater'),
        type: 'warning',
        closeOnClickModal: false,
        closeOnPressEscape: false
      }
    )
    if (token !== currentToken) return

    await adapter.refresh?.()
    if (token === currentToken) throw new Error(translate('session.missingRefreshedToken'))
    ElMessage.success(translate('session.refreshed'))
  } catch (error) {
    if (!['cancel', 'close'].includes(error)) scheduleRefreshRetry(token, expiresAt)
  } finally {
    promptOpen = false
  }
}

// 刷新因网络等临时问题失败时，在原 JWT 到期前提供再次确认机会。
function scheduleRefreshRetry(token, expiresAt) {
  if (token !== currentToken) return

  const remaining = expiresAt - Date.now() - EXPIRY_GRACE_MS
  if (remaining <= 0) return expireToken(token)
  reminderTimer = window.setTimeout(
    () => promptForRefresh(token, expiresAt),
    Math.min(REFRESH_RETRY_MS, remaining)
  )
}

// 仅让当前仍生效的令牌触发退出，避免旧计时器清理新会话。
function expireToken(token) {
  if (!token || token !== currentToken) return

  stopSessionTimeout()
  adapter.expire?.()
}

// 释放提醒和到期计时器，确保任一时刻只跟踪一个 JWT。
function clearTimers() {
  if (reminderTimer) window.clearTimeout(reminderTimer)
  if (expiryTimer) window.clearTimeout(expiryTimer)
  reminderTimer = null
  expiryTimer = null
}
