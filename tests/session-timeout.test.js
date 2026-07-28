import { ElMessage, ElMessageBox } from 'element-plus'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  SESSION_REMINDER_LEAD_MS,
  configureSessionTimeout,
  observeAccessToken,
  stopSessionTimeout,
  tokenExpirationMs
} from '@/services/sessionTimeout'

vi.mock('element-plus', () => ({
  ElMessage: { success: vi.fn() },
  ElMessageBox: { confirm: vi.fn() }
}))

function jwt(expiresAt) {
  const payload = window.btoa(JSON.stringify({ exp: Math.floor(expiresAt / 1000) }))
  return `header.${payload}.signature`
}

describe('session timeout', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-07-26T00:00:00Z'))
    vi.clearAllMocks()
    stopSessionTimeout()
  })

  afterEach(() => {
    stopSessionTimeout()
    vi.useRealTimers()
  })

  it('prompts before expiry and tracks the renewed token after confirmation', async () => {
    const expiresAt = Date.now() + 10 * 60 * 1000
    const renewedToken = jwt(Date.now() + 40 * 60 * 1000)
    const refresh = vi.fn(() => observeAccessToken(renewedToken))
    const expire = vi.fn()
    ElMessageBox.confirm.mockResolvedValue('confirm')
    configureSessionTimeout({ refresh, expire })

    observeAccessToken(jwt(expiresAt))
    await vi.advanceTimersByTimeAsync(10 * 60 * 1000 - SESSION_REMINDER_LEAD_MS)

    expect(ElMessageBox.confirm).toHaveBeenCalledOnce()
    expect(refresh).toHaveBeenCalledOnce()
    expect(ElMessage.success).toHaveBeenCalledOnce()
    expect(expire).not.toHaveBeenCalled()
  })

  it('keeps the original deadline after cancellation and expires exactly that session', async () => {
    const expiresAt = Date.now() + 6 * 60 * 1000
    const expire = vi.fn()
    ElMessageBox.confirm.mockRejectedValue('cancel')
    configureSessionTimeout({ refresh: vi.fn(), expire })

    const token = jwt(expiresAt)
    observeAccessToken(token)
    expect(tokenExpirationMs(token)).toBe(expiresAt)
    await vi.advanceTimersByTimeAsync(60 * 1000)
    expect(ElMessageBox.confirm).toHaveBeenCalledOnce()

    await vi.advanceTimersByTimeAsync(5 * 60 * 1000 + 300)
    expect(expire).toHaveBeenCalledOnce()
  })
})
