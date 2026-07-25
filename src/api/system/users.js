import request from '@/utils/request'

export function listUsers(params, options = {}) {
  return request.get('/system/users', { ...options, params })
}

export function getUser(id) {
  return request.get(`/system/users/${id}`)
}

export function getUserFilterOptions(options = {}) {
  return request.get('/system/users/filter_options', options)
}

export function getUserAssignmentOptions(params, options = {}) {
  return request.get('/system/users/assignment_options', { ...options, params })
}

export function createUser(data) {
  return request.post('/system/users', data)
}

export function updateUser(id, data) {
  return request.patch(`/system/users/${id}`, data)
}

export function deleteUser(id) {
  return request.delete(`/system/users/${id}`)
}

export function updateUserStatus(id, status) {
  return request.patch(`/system/users/${id}/status`, { status })
}

export function lockUser(id) {
  return request.patch(`/system/users/${id}/lock`)
}

export function unlockUser(id) {
  return request.patch(`/system/users/${id}/unlock`)
}

export function resetUserPassword(id, password, passwordConfirmation) {
  return request.post(`/system/users/${id}/reset_password`, {
    password,
    passwordConfirmation
  })
}

export function assignUserRoles(id, roleIds) {
  return request.put(`/system/users/${id}/roles`, { roleIds })
}

export function startImpersonation(id) {
  return request.post(`/system/users/${id}/impersonation`)
}

export function stopImpersonation() {
  return request.delete('/system/impersonation')
}

export function exportUsers(params) {
  return request.post(
    '/system/users/export',
    { params },
    { rawResponse: true, responseType: 'blob' }
  )
}
