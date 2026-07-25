import request from '@/utils/request'

export function listSessions(params, options = {}) {
  return request.get('/system/sessions', { ...options, params })
}

export function revokeSession(id) {
  return request.delete(`/system/sessions/${id}`)
}

export function revokeUserSessions(userId) {
  return request.delete(`/system/users/${userId}/sessions`)
}

export function updateUserSessionPolicy(userId, allowMultipleSessions) {
  return request.patch(`/system/users/${userId}/session_policy`, {
    allowMultipleSessions
  })
}

export function resetUserMfa(userId) {
  return request.delete(`/system/users/${userId}/mfa`)
}

export function listUserApiKeys(userId) {
  return request.get(`/system/users/${userId}/api_keys`)
}

export function freezeUserApiKey(userId, id) {
  return request.post(`/system/users/${userId}/api_keys/${id}/freeze`)
}

export function revokeUserApiKey(userId, id) {
  return request.delete(`/system/users/${userId}/api_keys/${id}`)
}
