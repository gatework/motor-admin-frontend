import request from '@/utils/request'

export function listConfigs() {
  return request.get('/system/configs')
}

export function getConfig(key) {
  return request.get(`/system/configs/${encodeURIComponent(key)}`)
}

export function upsertConfig(key, value, revision) {
  return request.put(`/system/configs/${encodeURIComponent(key)}`, { value, revision })
}

export function sendTestEmail(recipientEmail) {
  return request.post('/system/notification_tests/email', { recipientEmail })
}

export function sendTestWebhook() {
  return request.post('/system/notification_tests/webhook')
}

export function getNotificationTest(id) {
  return request.get(`/system/notification_tests/${id}`)
}

export function getSecurityOverview() {
  return request.get('/system/security_overview')
}

export function getInfrastructure() {
  return request.get('/system/infrastructure')
}

export function validateInfrastructure(kind, url) {
  return request.post('/system/infrastructure/validate', { kind, url })
}

export function updateInfrastructure(data) {
  return request.put('/system/infrastructure', data)
}

export function getNotificationOverview() {
  return request.get('/system/notification_overview')
}
