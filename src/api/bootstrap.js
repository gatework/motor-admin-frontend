import request from '@/utils/request'

const publicOptions = { skipAuthorization: true, skipAuthRefresh: true }

export function getBootstrapStatus() {
  return request.get('/bootstrap/status', publicOptions)
}

export function unlockBootstrap(code) {
  return request.post('/bootstrap/unlock', { code }, publicOptions)
}

export function validateBootstrapDatabase(url) {
  return request.post('/bootstrap/validate/database', { url }, publicOptions)
}

export function validateBootstrapRedis(url) {
  return request.post('/bootstrap/validate/redis', { url }, publicOptions)
}

export function saveBootstrapConfig(data) {
  return request.put('/bootstrap/config', data, publicOptions)
}

export function createBootstrapUser(data) {
  return request.post('/bootstrap/user', data, publicOptions)
}
