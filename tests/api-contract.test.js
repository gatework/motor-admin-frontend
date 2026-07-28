import { beforeEach, describe, expect, it, vi } from 'vitest'

import { createApiKey, getApiKey, revokeApiKey } from '@/api/account'
import {
  consumePasswordReset,
  confirmAccount,
  getAuthContext,
  login,
  logout,
  refreshSession,
  resendConfirmation,
  register,
  requestPasswordReset
} from '@/api/auth'
import { clearCacheGroup, getCacheOverview } from '@/api/system/caches'
import { getLog, listLogs } from '@/api/system/logs'
import {
  inviteUser,
  listOnlineUsers,
  resendUserInvitation,
  revokeUserSession
} from '@/api/system/users'
import request from '@/utils/request'

vi.mock('@/utils/request', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn()
  }
}))

describe('simplified API contract', () => {
  beforeEach(() => vi.clearAllMocks())

  it('uses standard Devise routes', async () => {
    await login({ username: 'admin' })
    await register({ username: 'member' })
    await logout()
    await requestPasswordReset({ email: 'member@example.com' })
    await consumePasswordReset({ reset_password_token: 'token', password: 'new-password' })

    expect(request.post).toHaveBeenCalledWith(
      '/users/sign_in',
      { user: { username: 'admin' } },
      { skipAuthorization: true }
    )
    expect(request.post).toHaveBeenCalledWith(
      '/users',
      { user: { username: 'member' } },
      { skipAuthorization: true }
    )
    expect(request.delete).toHaveBeenCalledWith('/users/sign_out')
    expect(request.post).toHaveBeenCalledWith(
      '/users/password',
      { user: { email: 'member@example.com' } },
      { skipAuthorization: true }
    )
    expect(request.put).toHaveBeenCalledWith(
      '/users/password',
      { user: { reset_password_token: 'token', password: 'new-password' } },
      { skipAuthorization: true }
    )
  })

  it('uses one account API key and one unified log resource', async () => {
    await getApiKey()
    await createApiKey({})
    await revokeApiKey()
    await listLogs({ logType: 'exception' })
    await getLog(7)

    expect(request.get).toHaveBeenCalledWith('/account/api_key')
    expect(request.post).toHaveBeenCalledWith('/account/api_key', {})
    expect(request.delete).toHaveBeenCalledWith('/account/api_key')
    expect(request.get).toHaveBeenCalledWith('/system/logs', {
      params: { logType: 'exception' }
    })
    expect(request.get).toHaveBeenCalledWith('/system/logs/7')
  })

  it('uses the user resource for online state and session revocation', async () => {
    await listOnlineUsers({ page: 2 })
    await revokeUserSession(7)

    expect(request.get).toHaveBeenCalledWith('/system/users/online', { params: { page: 2 } })
    expect(request.delete).toHaveBeenCalledWith('/system/users/7/session')
  })

  it('uses Devise confirmation and recoverable routes for account onboarding', async () => {
    await confirmAccount('confirmation-token')
    await resendConfirmation({ email: 'member@example.com' })
    await inviteUser({ email: 'member@example.com' })
    await resendUserInvitation(7)

    expect(request.get).toHaveBeenCalledWith('/users/confirmation', {
      skipAuthorization: true,
      params: { confirmation_token: 'confirmation-token' }
    })
    expect(request.post).toHaveBeenCalledWith(
      '/users/confirmation',
      { user: { email: 'member@example.com' } },
      { skipAuthorization: true }
    )
    expect(request.post).toHaveBeenCalledWith('/system/users/invite', {
      email: 'member@example.com'
    })
    expect(request.post).toHaveBeenCalledWith('/system/users/7/invitation')
  })

  it('loads identity and authorization from one server context endpoint', async () => {
    await getAuthContext()
    await refreshSession()

    expect(request.get).toHaveBeenCalledWith('/auth/context')
    expect(request.post).toHaveBeenCalledWith('/auth/refresh')
  })

  it('manages only declared runtime cache groups', async () => {
    await getCacheOverview()
    await clearCacheGroup('rate_limits')

    expect(request.get).toHaveBeenCalledWith('/system/caches')
    expect(request.delete).toHaveBeenCalledWith('/system/caches/rate_limits')
  })
})
