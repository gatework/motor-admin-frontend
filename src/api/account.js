import request from '@/utils/request'

export function getAccount() {
  return request.get('/account')
}

export function updateAccount(data) {
  return request.patch('/account', data)
}

export function updateAvatar(data) {
  return request.patch('/account/avatar', data)
}

export function sendAccountVerificationCode(data) {
  return request.post('/account/verification_code', data)
}

export function changeEmail(data) {
  return request.patch('/account/email', data)
}

export function changePhone(data) {
  return request.patch('/account/phone', data)
}

export function changePassword(data) {
  return request.patch('/account/password', data)
}

export function getSecurityLogs(params) {
  return request.get('/account/security_logs', { params })
}

export function getNotificationPreferences() {
  return request.get('/account/notification_preferences')
}

export function updateNotificationPreferences(data) {
  return request.patch('/account/notification_preferences', data)
}

export function listAccountSessions() {
  return request.get('/account/sessions')
}

export function revokeAccountSession(id) {
  return request.delete(`/account/sessions/${id}`)
}

export function revokeOtherAccountSessions() {
  return request.delete('/account/sessions/others')
}

export function getMfaStatus() {
  return request.get('/account/mfa')
}

export function sendSecurityEmailCode() {
  return request.post('/account/security/email_code')
}

export function createSecurityGrant(data) {
  return request.post('/account/security/step_up', data)
}

export function setupTotp() {
  return request.post('/account/mfa/totp/setup')
}

export function confirmTotp(data) {
  return request.post('/account/mfa/totp/confirm', data)
}

export function setupEmailMfa() {
  return request.post('/account/mfa/email/setup')
}

export function confirmEmailMfa(data) {
  return request.post('/account/mfa/email/confirm', data)
}

export function disableMfa(kind) {
  return request.delete(`/account/mfa/${kind}`)
}

export function regenerateRecoveryCodes() {
  return request.post('/account/mfa/recovery_codes/regenerate')
}

export function listApiKeys() {
  return request.get('/account/api_keys')
}

export function createApiKey(data) {
  return request.post('/account/api_keys', data)
}

export function freezeApiKey(id) {
  return request.post(`/account/api_keys/${id}/freeze`)
}

export function unfreezeApiKey(id) {
  return request.post(`/account/api_keys/${id}/unfreeze`)
}

export function rotateApiKey(id, data) {
  return request.post(`/account/api_keys/${id}/rotate`, data)
}

export function revokeApiKey(id) {
  return request.delete(`/account/api_keys/${id}`)
}

export function listNotifications(params) {
  return request.get('/account/notifications', { params })
}

export function unreadNotificationCount() {
  return request.get('/account/notifications/unread_count')
}

export function readNotification(id) {
  return request.patch(`/account/notifications/${id}/read`)
}

export function readAllNotifications() {
  return request.patch('/account/notifications/read_all')
}
