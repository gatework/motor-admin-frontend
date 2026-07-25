import request from '@/utils/request'

export function listPermissions(params, options = {}) {
  return request.get('/system/permissions', { ...options, params })
}

export function getPermission(id) {
  return request.get(`/system/permissions/${id}`)
}

export function createPermission(data) {
  return request.post('/system/permissions', data)
}

export function updatePermission(id, data) {
  return request.patch(`/system/permissions/${id}`, data)
}

export function deletePermission(id) {
  return request.delete(`/system/permissions/${id}`)
}

export function updatePermissionStatus(id, status) {
  return request.patch(`/system/permissions/${id}/status`, { status })
}

export function reorderPermissions(items) {
  return request.put('/system/permissions/reorder', { items })
}
