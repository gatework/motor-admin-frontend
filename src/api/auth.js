import request from '@/utils/request'

export function getCaptcha(data) {
  return request.post('/auth/captcha', data, { skipAuthorization: true, skipAuthRefresh: true })
}

export function requestPasswordReset(data) {
  return request.post('/auth/password_resets', data, {
    skipAuthorization: true,
    skipAuthRefresh: true
  })
}

export function validatePasswordReset(token) {
  return request.post(
    '/auth/password_resets/validate',
    { token },
    { skipAuthorization: true, skipAuthRefresh: true }
  )
}

export function consumePasswordReset(data) {
  return request.post('/auth/password_resets/consume', data, {
    skipAuthorization: true,
    skipAuthRefresh: true
  })
}

export function previewInvitation(token) {
  return request.post(
    '/auth/invitations/preview',
    { token },
    { skipAuthorization: true, skipAuthRefresh: true }
  )
}

export function acceptInvitation(data) {
  return request.post('/auth/invitations/accept', data, {
    skipAuthorization: true,
    skipAuthRefresh: true
  })
}

export function sendRegistrationCode(data) {
  return request.post('/auth/registration_code', data, {
    skipAuthorization: true,
    skipAuthRefresh: true
  })
}

export function register(data) {
  return request.post('/auth/register', data, { skipAuthorization: true, skipAuthRefresh: true })
}

export function login(data) {
  return request.post('/auth/login', data, { skipAuthorization: true, skipAuthRefresh: true })
}

export function sendLoginMfaEmail(data) {
  return request.post('/auth/mfa/email_code', data, {
    skipAuthorization: true,
    skipAuthRefresh: true
  })
}

export function verifyLoginMfa(data) {
  return request.post('/auth/mfa/verify', data, {
    skipAuthorization: true,
    skipAuthRefresh: true
  })
}

export function setupLoginMfaTotp(data) {
  return request.post('/auth/mfa/enrollment/totp/setup', data, {
    skipAuthorization: true,
    skipAuthRefresh: true
  })
}

export function confirmLoginMfaTotp(data) {
  return request.post('/auth/mfa/enrollment/totp/confirm', data, {
    skipAuthorization: true,
    skipAuthRefresh: true
  })
}

export function sendLoginMfaEnrollmentEmail(data) {
  return request.post('/auth/mfa/enrollment/email_code', data, {
    skipAuthorization: true,
    skipAuthRefresh: true
  })
}

export function confirmLoginMfaEmail(data) {
  return request.post('/auth/mfa/enrollment/email/confirm', data, {
    skipAuthorization: true,
    skipAuthRefresh: true
  })
}

export function refreshToken(options = {}) {
  return request.post('/auth/refresh', null, {
    skipAuthRefresh: true,
    ...options
  })
}

export function switchRole(roleId) {
  return request.post('/auth/switch_role', { roleId })
}

export function logout() {
  return request.delete('/auth/logout')
}

export function getSecurityPolicy() {
  return request.get('/auth/security_policy', { skipAuthorization: true, skipAuthRefresh: true })
}

export function getAuthContext() {
  return request.get('/auth/context')
}
