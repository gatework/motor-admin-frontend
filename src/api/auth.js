import request from '@/utils/request'

const publicRequest = { skipAuthorization: true }

export function getCaptcha(data) {
  return request.post('/auth/captcha', data, publicRequest)
}

export function register(data) {
  return request.post('/users', { user: data }, publicRequest)
}

export function login(data) {
  return request.post('/users/sign_in', { user: data }, publicRequest)
}

export function logout() {
  return request.delete('/users/sign_out')
}

export function requestPasswordReset(data) {
  return request.post('/users/password', { user: data }, publicRequest)
}

export function consumePasswordReset(data) {
  return request.put('/users/password', { user: data }, publicRequest)
}

export function getSecurityPolicy() {
  return request.get('/auth/security_policy', publicRequest)
}

export function getAuthContext() {
  return request.get('/auth/context')
}

export function refreshSession() {
  return request.post('/auth/refresh')
}

export function confirmAccount(token) {
  return request.get('/users/confirmation', {
    ...publicRequest,
    params: { confirmation_token: token }
  })
}

export function resendConfirmation(data) {
  return request.post('/users/confirmation', { user: data }, publicRequest)
}

export function acceptInvitation(data) {
  return consumePasswordReset({
    reset_password_token: data.invitation_token,
    password: data.password,
    password_confirmation: data.password_confirmation
  })
}
