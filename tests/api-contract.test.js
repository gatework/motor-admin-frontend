import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  acceptInvitation,
  consumePasswordReset,
  getSecurityPolicy,
  login,
  previewInvitation,
  refreshToken,
  register,
  requestPasswordReset,
  sendRegistrationCode,
  switchRole,
  validatePasswordReset
} from '@/api/auth'
import {
  changeEmail,
  changePhone,
  createApiKey,
  createSecurityGrant,
  getMfaStatus,
  listNotifications,
  readAllNotifications,
  readNotification,
  sendAccountVerificationCode,
  setupTotp
} from '@/api/account'
import {
  getNotificationOverview,
  getSecurityOverview,
  sendTestEmail,
  sendTestWebhook,
  upsertConfig
} from '@/api/system/configs'
import {
  assignUserRoles,
  lockUser,
  resetUserPassword,
  startImpersonation,
  stopImpersonation,
  unlockUser
} from '@/api/system/users'
import { updateRoleDataScope } from '@/api/system/roles'
import {
  createInvitation,
  getInvitationCreateOptions,
  getInvitationFilterOptions,
  getInvitation,
  listInvitations,
  resendInvitation,
  revokeInvitation
} from '@/api/system/invitations'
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

beforeEach(() => {
  Object.values(request).forEach((method) => {
    method.mockReset()
    method.mockResolvedValue({})
  })
})

describe('api contract wrappers', () => {
  it('keeps auth route payloads aligned with backend routes', async () => {
    const payload = { username: 'admin', password: 'password123' }

    await login(payload)
    await getSecurityPolicy()
    await refreshToken({ skipAuthorization: true })
    await switchRole(2)
    await sendRegistrationCode({ email: 'new@example.com' })
    await register({
      email: 'new@example.com',
      verificationToken: 'registration-token',
      verificationCode: '123456'
    })
    await requestPasswordReset({ email: 'admin@example.com' })
    await validatePasswordReset('reset-token')
    await consumePasswordReset({
      token: 'reset-token',
      password: 'Password123!',
      passwordConfirmation: 'Password123!'
    })
    await previewInvitation('invite-token')
    await acceptInvitation({
      token: 'invite-token',
      username: 'invited',
      password: 'Password123!',
      passwordConfirmation: 'Password123!'
    })

    expect(request.post).toHaveBeenCalledWith('/auth/login', payload, {
      skipAuthorization: true,
      skipAuthRefresh: true
    })
    expect(request.get).toHaveBeenCalledWith('/auth/security_policy', {
      skipAuthorization: true,
      skipAuthRefresh: true
    })
    expect(request.post).toHaveBeenCalledWith('/auth/refresh', null, {
      skipAuthRefresh: true,
      skipAuthorization: true
    })
    expect(request.post).toHaveBeenCalledWith('/auth/switch_role', { roleId: 2 })
    expect(request.post).toHaveBeenCalledWith(
      '/auth/registration_code',
      { email: 'new@example.com' },
      { skipAuthorization: true, skipAuthRefresh: true }
    )
    expect(request.post).toHaveBeenCalledWith(
      '/auth/register',
      {
        email: 'new@example.com',
        verificationToken: 'registration-token',
        verificationCode: '123456'
      },
      { skipAuthorization: true, skipAuthRefresh: true }
    )
    const publicOptions = { skipAuthorization: true, skipAuthRefresh: true }
    expect(request.post).toHaveBeenCalledWith(
      '/auth/password_resets',
      { email: 'admin@example.com' },
      publicOptions
    )
    expect(request.post).toHaveBeenCalledWith(
      '/auth/password_resets/validate',
      { token: 'reset-token' },
      publicOptions
    )
    expect(request.post).toHaveBeenCalledWith(
      '/auth/password_resets/consume',
      {
        token: 'reset-token',
        password: 'Password123!',
        passwordConfirmation: 'Password123!'
      },
      publicOptions
    )
    expect(request.post).toHaveBeenCalledWith(
      '/auth/invitations/preview',
      { token: 'invite-token' },
      publicOptions
    )
    expect(request.post).toHaveBeenCalledWith(
      '/auth/invitations/accept',
      {
        token: 'invite-token',
        username: 'invited',
        password: 'Password123!',
        passwordConfirmation: 'Password123!'
      },
      publicOptions
    )
  })

  it('keeps account verification and notification routes wired', async () => {
    await sendAccountVerificationCode({ purpose: 'change_email', email: 'admin@example.com' })
    await changeEmail({
      currentPassword: 'password123',
      email: 'new@example.com',
      verificationToken: 'email-token',
      verificationCode: '123456'
    })
    await changePhone({
      phone: '13800000000',
      verificationToken: 'phone-token',
      verificationCode: '123456'
    })
    await listNotifications({ pageSize: 8 })
    await readNotification(12)
    await readAllNotifications()

    expect(request.post).toHaveBeenCalledWith('/account/verification_code', {
      purpose: 'change_email',
      email: 'admin@example.com'
    })
    expect(request.patch).toHaveBeenCalledWith('/account/email', {
      currentPassword: 'password123',
      email: 'new@example.com',
      verificationToken: 'email-token',
      verificationCode: '123456'
    })
    expect(request.patch).toHaveBeenCalledWith('/account/phone', {
      phone: '13800000000',
      verificationToken: 'phone-token',
      verificationCode: '123456'
    })
    expect(request.get).toHaveBeenCalledWith('/account/notifications', {
      params: { pageSize: 8 }
    })
    expect(request.patch).toHaveBeenCalledWith('/account/notifications/12/read')
    expect(request.patch).toHaveBeenCalledWith('/account/notifications/read_all')
  })

  it('keeps MFA and API key security grant contracts aligned', async () => {
    await getMfaStatus()
    await createSecurityGrant({
      purpose: 'POST /api/v1/account/api_keys',
      currentPassword: 'password123'
    })
    await setupTotp()
    await createApiKey({
      name: 'CI',
      activeRoleId: 2,
      endpointKeys: ['GET /api/v1/dashboard/summary']
    })

    expect(request.get).toHaveBeenCalledWith('/account/mfa')
    expect(request.post).toHaveBeenCalledWith('/account/security/step_up', {
      purpose: 'POST /api/v1/account/api_keys',
      currentPassword: 'password123'
    })
    expect(request.post).toHaveBeenCalledWith('/account/mfa/totp/setup')
    expect(request.post).toHaveBeenCalledWith('/account/api_keys', {
      name: 'CI',
      activeRoleId: 2,
      endpointKeys: ['GET /api/v1/dashboard/summary']
    })
  })

  it('keeps system action payloads aligned with backend routes', async () => {
    await assignUserRoles(1, [2, 3])
    await lockUser(1)
    await unlockUser(1)
    await resetUserPassword(1, 'Password123!', 'Password123!')
    await startImpersonation(4)
    await stopImpersonation()
    await updateRoleDataScope(5, 'current_department', [7, 8])
    await upsertConfig('security.login', { maxFailures: 5 })
    await sendTestEmail('ops@example.com')
    await sendTestWebhook()
    await getSecurityOverview()
    await getNotificationOverview()
    await listInvitations({ page: 2 })
    await getInvitation(9)
    await getInvitationFilterOptions()
    await getInvitationCreateOptions({ departmentId: 4 })
    await createInvitation({ email: 'invite@example.com', roleIds: [2] })
    await resendInvitation(9)
    await revokeInvitation(9)

    expect(request.put).toHaveBeenCalledWith('/system/users/1/roles', { roleIds: [2, 3] })
    expect(request.patch).toHaveBeenCalledWith('/system/users/1/lock')
    expect(request.patch).toHaveBeenCalledWith('/system/users/1/unlock')
    expect(request.post).toHaveBeenCalledWith('/system/users/1/reset_password', {
      password: 'Password123!',
      passwordConfirmation: 'Password123!'
    })
    expect(request.post).toHaveBeenCalledWith('/system/users/4/impersonation')
    expect(request.delete).toHaveBeenCalledWith('/system/impersonation')
    expect(request.put).toHaveBeenCalledWith('/system/roles/5/data_scope', {
      dataScope: 'current_department',
      departmentIds: [7, 8]
    })
    expect(request.put).toHaveBeenCalledWith('/system/configs/security.login', {
      value: { maxFailures: 5 }
    })
    expect(request.post).toHaveBeenCalledWith('/system/notification_tests/email', {
      recipientEmail: 'ops@example.com'
    })
    expect(request.post).toHaveBeenCalledWith('/system/notification_tests/webhook')
    expect(request.get).toHaveBeenCalledWith('/system/security_overview')
    expect(request.get).toHaveBeenCalledWith('/system/notification_overview')
    expect(request.get).toHaveBeenCalledWith('/system/invitations', { params: { page: 2 } })
    expect(request.get).toHaveBeenCalledWith('/system/invitations/9')
    expect(request.get).toHaveBeenCalledWith('/system/invitations/filter_options')
    expect(request.get).toHaveBeenCalledWith('/system/invitations/create_options', {
      params: { departmentId: 4 }
    })
    expect(request.post).toHaveBeenCalledWith('/system/invitations', {
      email: 'invite@example.com',
      roleIds: [2]
    })
    expect(request.post).toHaveBeenCalledWith('/system/invitations/9/resend')
    expect(request.post).toHaveBeenCalledWith('/system/invitations/9/revoke')
  })
})
