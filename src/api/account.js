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

export function getApiKey() {
  return request.get('/account/api_key')
}

export function createApiKey(data) {
  return request.post('/account/api_key', data)
}

export function revokeApiKey() {
  return request.delete('/account/api_key')
}
